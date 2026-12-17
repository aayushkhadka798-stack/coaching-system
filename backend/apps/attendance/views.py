from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import Batch, Enrollment
from apps.core.permissions import IsAdminOrTeacher, IsStudent

from .models import Attendance
from .serializers import StudentAttendanceSerializer


class StudentAttendanceView(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = StudentAttendanceSerializer

    def get_queryset(self):
        queryset = Attendance.objects.filter(enrollment__student=self.request.user).select_related("enrollment__batch")
        if self.request.query_params.get("batch"):
            queryset = queryset.filter(enrollment__batch_id=self.request.query_params["batch"])
        if self.request.query_params.get("month"):
            year, month = self.request.query_params["month"].split("-")
            queryset = queryset.filter(date__year=year, date__month=month)
        return queryset.order_by("-date")


class StudentAttendanceSummaryView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        rows = Attendance.objects.filter(enrollment__student=request.user).values(
            "enrollment__batch_id", "enrollment__batch__name"
        ).annotate(
            present=Count("id", filter=Q(status=Attendance.Status.PRESENT)),
            late=Count("id", filter=Q(status=Attendance.Status.LATE)),
            absent=Count("id", filter=Q(status=Attendance.Status.ABSENT)),
            total=Count("id"),
        )
        results = [{
            "batch_id": row["enrollment__batch_id"],
            "batch": row["enrollment__batch__name"],
            "present": row["present"],
            "late": row["late"],
            "absent": row["absent"],
            "total": row["total"],
            "percentage": round(((row["present"] + row["late"]) / row["total"]) * 100, 2) if row["total"] else 0,
        } for row in rows]
        return Response({"count": len(results), "next": None, "previous": None, "results": results})


def _get_teacher_or_admin_batch(request, batch_id):
    qs = Batch.objects.filter(center=request.user.center)
    if request.user.role == "teacher":
        qs = qs.filter(teacher=request.user)
    return get_object_or_404(qs, pk=batch_id)


def _batch_attendance_payload(batch, date_str):
    enrollments = (
        Enrollment.objects.filter(center=batch.center, batch=batch, status=Enrollment.Status.ACTIVE)
        .select_related("student", "student__student_profile")
        .order_by("student__first_name", "student__last_name", "student__email")
    )
    existing = {
        att.enrollment_id: att.status
        for att in Attendance.objects.filter(enrollment__batch=batch, date=date_str)
    }
    return {
        "batch": {"id": batch.id, "name": batch.name, "course": batch.course.name},
        "date": date_str,
        "students": [
            {
                "enrollment_id": enr.id,
                "student_id": enr.student_id,
                "student_name": enr.student.get_full_name().strip() or enr.student.email,
                "student_email": enr.student.email,
                "roll_no": getattr(getattr(enr.student, "student_profile", None), "roll_no", ""),
                "status": existing.get(enr.id, ""),
            }
            for enr in enrollments
        ],
    }


class BatchAttendanceManageView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def get(self, request):
        batch_id = request.query_params.get("batch")
        date_str = request.query_params.get("date")
        if not batch_id or not date_str:
            return Response({"detail": "batch and date query parameters are required."}, status=status.HTTP_400_BAD_REQUEST)
        batch = _get_teacher_or_admin_batch(request, batch_id)
        return Response(_batch_attendance_payload(batch, date_str))

    def post(self, request):
        batch_id = request.data.get("batch")
        date_str = request.data.get("date")
        records = request.data.get("records", [])
        if not batch_id or not date_str or not isinstance(records, list):
            return Response({"detail": "batch, date, and records are required."}, status=status.HTTP_400_BAD_REQUEST)
        batch = _get_teacher_or_admin_batch(request, batch_id)
        valid_statuses = {choice for choice, _ in Attendance.Status.choices}
        active_enrollments = {
            enr.id: enr
            for enr in Enrollment.objects.filter(center=batch.center, batch=batch, status=Enrollment.Status.ACTIVE)
        }
        with transaction.atomic():
            for row in records:
                enr_id = row.get("enrollment_id")
                att_status = row.get("status")
                if enr_id not in active_enrollments or att_status not in valid_statuses:
                    return Response(
                        {"detail": "Each record must reference an active batch enrollment and valid status (present, absent, late)."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                Attendance.objects.update_or_create(
                    enrollment=active_enrollments[enr_id],
                    date=date_str,
                    defaults={"status": att_status, "marked_by": request.user},
                )
        return Response(_batch_attendance_payload(batch, date_str), status=status.HTTP_200_OK)
