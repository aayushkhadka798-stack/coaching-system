from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import Enrollment
from apps.core.permissions import IsAdminOrTeacher, IsStudent

from .models import Exam, Result
from .serializers import ExamSerializer, StudentResultSerializer


class StudentResultListView(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = StudentResultSerializer

    def get_queryset(self):
        return Result.objects.filter(student=self.request.user, exam__batch__center=self.request.user.center).select_related("exam", "exam__batch").order_by("-exam__exam_date")


class StudentReportCardView(StudentResultListView):
    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.query_params.get("batch"):
            queryset = queryset.filter(exam__batch_id=self.request.query_params["batch"])
        return queryset


class ExamViewSet(viewsets.ModelViewSet):
    serializer_class = ExamSerializer
    permission_classes = [IsAdminOrTeacher]
    filterset_fields = ["batch"]
    search_fields = ["title", "batch__name"]
    ordering = ["-exam_date"]

    def get_queryset(self):
        queryset = Exam.objects.filter(batch__center=self.request.user.center).select_related("batch", "batch__course")
        if self.request.user.role == "teacher":
            queryset = queryset.filter(batch__teacher=self.request.user)
        return queryset


def _exam_results_payload(exam):
    enrollments = (
        Enrollment.objects.filter(center=exam.batch.center, batch=exam.batch, status=Enrollment.Status.ACTIVE)
        .select_related("student", "student__student_profile")
        .order_by("student__first_name", "student__last_name", "student__email")
    )
    existing = {res.student_id: res for res in Result.objects.filter(exam=exam)}
    return {
        "exam": {
            "id": exam.id,
            "title": exam.title,
            "batch": exam.batch_id,
            "batch_name": exam.batch.name,
            "exam_date": exam.exam_date,
            "total_marks": str(exam.total_marks),
        },
        "students": [
            {
                "student_id": enr.student_id,
                "student_name": enr.student.get_full_name().strip() or enr.student.email,
                "student_email": enr.student.email,
                "roll_no": getattr(getattr(enr.student, "student_profile", None), "roll_no", ""),
                "marks_obtained": str(existing[enr.student_id].marks_obtained) if enr.student_id in existing else "",
                "percentage": existing[enr.student_id].percentage if enr.student_id in existing else None,
                "grade": existing[enr.student_id].grade if enr.student_id in existing else None,
            }
            for enr in enrollments
        ],
    }


class ExamResultsManageView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def _get_exam(self, request, exam_id):
        qs = Exam.objects.filter(batch__center=request.user.center).select_related("batch")
        if request.user.role == "teacher":
            qs = qs.filter(batch__teacher=request.user)
        return get_object_or_404(qs, pk=exam_id)

    def get(self, request, exam_id):
        exam = self._get_exam(request, exam_id)
        return Response(_exam_results_payload(exam))

    def post(self, request, exam_id):
        exam = self._get_exam(request, exam_id)
        rows = request.data.get("results", [])
        if not isinstance(rows, list):
            return Response({"detail": "results must be a list."}, status=status.HTTP_400_BAD_REQUEST)
        enrolled_students = {
            enr.student_id: enr.student
            for enr in Enrollment.objects.filter(center=exam.batch.center, batch=exam.batch, status=Enrollment.Status.ACTIVE).select_related("student")
        }
        with transaction.atomic():
            for row in rows:
                student_id = row.get("student_id")
                raw_marks = row.get("marks_obtained")
                if raw_marks in ("", None):
                    continue
                if student_id not in enrolled_students:
                    return Response({"detail": "Student must be actively enrolled in this batch."}, status=status.HTTP_400_BAD_REQUEST)
                try:
                    marks = Decimal(str(raw_marks))
                except (InvalidOperation, ValueError, TypeError):
                    return Response({"detail": "Marks must be a valid number."}, status=status.HTTP_400_BAD_REQUEST)
                if marks < 0 or marks > exam.total_marks:
                    return Response({"detail": f"Marks must be between 0 and {exam.total_marks}."}, status=status.HTTP_400_BAD_REQUEST)
                Result.objects.update_or_create(
                    exam=exam,
                    student=enrolled_students[student_id],
                    defaults={"marks_obtained": marks},
                )
        return Response(_exam_results_payload(exam), status=status.HTTP_200_OK)
