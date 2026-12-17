from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsAdmin, IsStudent, IsTeacher


class DashboardView(APIView):
    permission_classes = []
    role = ""

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def get(self, request):
        center = request.user.center
        if not center:
            return Response({"detail": "A center is required for dashboard data."}, status=400)

        from apps.accounts.models import User
        from apps.academics.models import Batch, BatchSchedule, Course, Enrollment
        from apps.attendance.models import Attendance
        from apps.exams.models import Exam, Result
        from apps.fees.models import Fee, Payment
        from apps.notices.models import Notice

        students = User.objects.filter(center=center, role=User.Role.STUDENT, is_active=True)
        teachers = User.objects.filter(center=center, role=User.Role.TEACHER, is_active=True)
        courses = Course.objects.filter(center=center, is_active=True)
        batches = Batch.objects.filter(center=center, is_active=True)
        enrollments = Enrollment.objects.filter(center=center, status=Enrollment.Status.ACTIVE)

        upcoming_classes = []
        recent_notices = []
        extra = {}

        if self.role == "admin":
            now = timezone.now()
            month_payments = Payment.objects.filter(
                fee__center=center,
                status=Payment.Status.CONFIRMED,
                created_at__year=now.year,
                created_at__month=now.month,
            )
            monthly_revenue = sum((p.amount for p in month_payments), 0)
            center_attendance = Attendance.objects.filter(enrollment__center=center)
            att_total = center_attendance.count()
            att_rate = (
                round((center_attendance.filter(status__in=["present", "late"]).count() / att_total) * 100, 2)
                if att_total
                else None
            )
            center_fees = Fee.objects.filter(center=center)
            pending_fees_count = sum(1 for fee in center_fees if fee.balance > 0)

            metrics = {
                "students": students.count(),
                "teachers": teachers.count(),
                "courses": courses.count(),
                "active_batches": batches.count(),
                "enrollments": enrollments.count(),
                "pending_fees": pending_fees_count,
                "monthly_revenue": f"{monthly_revenue:.2f}",
                "attendance_rate": att_rate,
            }

            activity = []
            recent_users = User.objects.filter(
                center=center, role__in=[User.Role.STUDENT, User.Role.TEACHER]
            ).order_by("-date_joined")[:4]
            for user in recent_users:
                full_name = user.get_full_name().strip() or user.email
                activity.append({
                    "title": f"{user.get_role_display()} joined",
                    "detail": full_name,
                    "created_at": user.date_joined,
                })
            recent_payments = (
                Payment.objects.filter(fee__center=center, status=Payment.Status.CONFIRMED)
                .select_related("fee__student")
                .order_by("-created_at")[:3]
            )
            for payment in recent_payments:
                student_name = payment.fee.student.get_full_name().strip() or payment.fee.student.email
                activity.append({
                    "title": f"Payment received (NPR {payment.amount})",
                    "detail": f"{student_name} · {payment.get_method_display()}",
                    "created_at": payment.created_at,
                })
            activity.sort(key=lambda item: item["created_at"], reverse=True)
            activity = activity[:6]

            data_availability = {
                "attendance": att_total > 0,
                "fees": center_fees.exists(),
                "payments": Payment.objects.filter(fee__center=center).exists(),
            }
            extra = {
                "center_code": center.code,
                "today_schedule": [
                    {
                        "id": slot.id,
                        "batch_name": slot.batch.name,
                        "course_name": slot.batch.course.name,
                        "teacher_name": slot.batch.teacher.get_full_name() or slot.batch.teacher.email,
                        "day_of_week": slot.day_of_week,
                        "start_time": slot.start_time.strftime("%H:%M"),
                        "end_time": slot.end_time.strftime("%H:%M"),
                        "room": slot.room,
                    }
                    for slot in BatchSchedule.objects.filter(batch__center=center, batch__is_active=True)
                    .select_related("batch", "batch__course", "batch__teacher")
                    .order_by("day_of_week", "start_time")[:8]
                ],
            }

        elif self.role == "teacher":
            teacher_batches = batches.filter(teacher=request.user).select_related("course")
            teacher_batch_ids = teacher_batches.values_list("id", flat=True)
            teacher_schedules = (
                BatchSchedule.objects.filter(batch_id__in=teacher_batch_ids)
                .select_related("batch", "batch__course")
                .order_by("day_of_week", "start_time")
            )
            teacher_attendance = Attendance.objects.filter(enrollment__batch__teacher=request.user)
            att_total = teacher_attendance.count()
            att_rate = (
                round((teacher_attendance.filter(status__in=["present", "late"]).count() / att_total) * 100, 2)
                if att_total
                else None
            )
            teacher_exams = Exam.objects.filter(batch__teacher=request.user).select_related("batch").order_by("-exam_date")
            teacher_notices = (
                Notice.objects.filter(center=center)
                .filter(Q(target_role=Notice.Target.ALL) | Q(target_role=Notice.Target.TEACHER))
                .filter(Q(batch__isnull=True) | Q(batch_id__in=teacher_batch_ids))
                .select_related("batch")
                .order_by("-created_at")
                .distinct()
            )
            metrics = {
                "students": enrollments.filter(batch__teacher=request.user).values("student_id").distinct().count(),
                "teachers": None,
                "active_batches": teacher_batches.count(),
                "classes": teacher_schedules.count(),
                "exams": teacher_exams.count(),
                "monthly_revenue": None,
                "attendance_rate": att_rate,
            }
            upcoming_classes = [
                {
                    "id": slot.id,
                    "batch_id": slot.batch_id,
                    "batch_name": slot.batch.name,
                    "course_name": slot.batch.course.name,
                    "day_of_week": slot.day_of_week,
                    "start_time": slot.start_time.strftime("%H:%M"),
                    "end_time": slot.end_time.strftime("%H:%M"),
                    "room": slot.room,
                }
                for slot in teacher_schedules[:8]
            ]
            recent_notices = [
                {
                    "id": n.id,
                    "title": n.title,
                    "body": n.body,
                    "target_role": n.target_role,
                    "batch_name": n.batch.name if n.batch_id else None,
                    "created_at": n.created_at,
                    "is_read": n.reads.filter(user=request.user).exists(),
                }
                for n in teacher_notices[:4]
            ]
            activity = []
            for exam in teacher_exams[:3]:
                activity.append({
                    "title": f"Exam: {exam.title}",
                    "detail": f"{exam.batch.name} · {exam.total_marks} marks",
                    "created_at": exam.exam_date,
                })
            for n in teacher_notices[:3]:
                activity.append({
                    "title": f"Notice: {n.title}",
                    "detail": n.batch.name if n.batch_id else "Center-wide",
                    "created_at": n.created_at,
                })
            batch_cards = [
                {
                    "id": b.id,
                    "name": b.name,
                    "course_name": b.course.name,
                    "capacity": b.capacity,
                    "enrolled_count": b.enrollments.filter(status=Enrollment.Status.ACTIVE).count(),
                    "start_date": b.start_date,
                }
                for b in teacher_batches
            ]
            extra = {"batches": batch_cards}
            data_availability = {
                "attendance": att_total > 0,
                "fees": False,
                "payments": False,
            }

        else:
            student_enrollments = enrollments.filter(student=request.user).select_related("batch", "batch__course", "batch__teacher")
            student_batch_ids = student_enrollments.values_list("batch_id", flat=True)
            attendance = Attendance.objects.filter(enrollment__student=request.user)
            attendance_total = attendance.count()
            present_count = attendance.filter(status=Attendance.Status.PRESENT).count()
            late_count = attendance.filter(status=Attendance.Status.LATE).count()
            absent_count = attendance.filter(status=Attendance.Status.ABSENT).count()
            attendance_rate = (
                round(((present_count + late_count) / attendance_total) * 100, 2)
                if attendance_total
                else None
            )
            student_fees = Fee.objects.filter(center=center, student=request.user)
            outstanding = sum((fee.balance for fee in student_fees), 0)
            student_results = Result.objects.filter(student=request.user).select_related("exam", "exam__batch").order_by("-exam__exam_date")
            latest_result = student_results.first()
            student_notices = (
                Notice.objects.filter(center=center)
                .filter(Q(target_role=Notice.Target.ALL) | Q(target_role=Notice.Target.STUDENT))
                .filter(Q(batch__isnull=True) | Q(batch_id__in=student_batch_ids))
                .select_related("batch")
                .order_by("-created_at")
                .distinct()
            )
            unread_notices = student_notices.exclude(reads__user=request.user).count()
            student_schedules = (
                BatchSchedule.objects.filter(batch_id__in=student_batch_ids)
                .select_related("batch", "batch__course", "batch__teacher")
                .order_by("day_of_week", "start_time")
            )
            metrics = {
                "students": None,
                "teachers": None,
                "active_batches": student_enrollments.values("batch_id").distinct().count(),
                "monthly_revenue": str(outstanding),
                "attendance_rate": attendance_rate,
                "attendance_breakdown": {
                    "present": present_count,
                    "late": late_count,
                    "absent": absent_count,
                    "total": attendance_total,
                },
                "outstanding_fees": str(outstanding),
                "latest_result": latest_result.percentage if latest_result else None,
                "latest_grade": latest_result.grade if latest_result else None,
                "unread_notices": unread_notices,
            }
            upcoming_classes = [
                {
                    "id": slot.id,
                    "batch_name": slot.batch.name,
                    "course_name": slot.batch.course.name,
                    "teacher_name": slot.batch.teacher.get_full_name() or slot.batch.teacher.email,
                    "day_of_week": slot.day_of_week,
                    "start_time": slot.start_time.strftime("%H:%M"),
                    "end_time": slot.end_time.strftime("%H:%M"),
                    "room": slot.room,
                }
                for slot in student_schedules[:8]
            ]
            recent_notices = [
                {
                    "id": n.id,
                    "title": n.title,
                    "body": n.body,
                    "target_role": n.target_role,
                    "batch_name": n.batch.name if n.batch_id else None,
                    "created_at": n.created_at,
                    "is_read": n.reads.filter(user=request.user).exists(),
                }
                for n in student_notices[:4]
            ]
            activity = [
                {
                    "title": res.exam.title,
                    "detail": f"{res.marks_obtained}/{res.exam.total_marks} ({res.percentage}% · Grade {res.grade})",
                    "created_at": res.exam.exam_date,
                }
                for res in student_results[:4]
            ]
            if not activity:
                activity = [{
                    "title": "Enrolled in center",
                    "detail": f"{center.name} · Ready for classes",
                    "created_at": center.created_at,
                }]
            data_availability = {
                "attendance": attendance_total > 0,
                "fees": student_fees.exists(),
                "payments": Payment.objects.filter(fee__student=request.user).exists(),
            }

        return Response(
            {
                "message": f"Welcome to the {self.role} dashboard.",
                "role": request.user.role,
                "center": center.name,
                "center_code": center.code,
                "metrics": metrics,
                "activity": activity,
                "upcoming_classes": upcoming_classes,
                "recent_notices": recent_notices,
                **extra,
                "data_availability": data_availability,
            }
        )


class AdminDashboardView(DashboardView):
    permission_classes = [IsAdmin]
    role = "admin"


class TeacherDashboardView(DashboardView):
    permission_classes = [IsTeacher]
    role = "teacher"


class StudentDashboardView(DashboardView):
    permission_classes = [IsStudent]
    role = "student"
