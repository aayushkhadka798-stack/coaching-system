from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsAdminOrTeacher, IsStudent, IsTeacher

from .models import Notice, NoticeRead
from .serializers import NoticeManageSerializer, StudentNoticeSerializer


class StudentNoticeListView(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = StudentNoticeSerializer

    def get_queryset(self):
        user = self.request.user
        batch_ids = user.enrollments.filter(status="active").values("batch_id")
        return Notice.objects.filter(center=user.center).filter(
            Q(target_role=Notice.Target.ALL) | Q(target_role=Notice.Target.STUDENT),
            Q(batch__isnull=True) | Q(batch_id__in=batch_ids),
        ).select_related("batch", "posted_by").order_by("-created_at").distinct()


class StudentNoticeReadView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        batch_ids = request.user.enrollments.filter(status="active").values("batch_id")
        notice = get_object_or_404(
            Notice.objects.filter(center=request.user.center).filter(
                Q(target_role=Notice.Target.ALL) | Q(target_role=Notice.Target.STUDENT),
                Q(batch__isnull=True) | Q(batch_id__in=batch_ids),
            ),
            pk=pk,
        )
        NoticeRead.objects.get_or_create(notice=notice, user=request.user, defaults={"read_at": timezone.now()})
        return Response({"detail": "Notice marked as read."}, status=status.HTTP_200_OK)


class TeacherNoticeListView(generics.ListAPIView):
    permission_classes = [IsTeacher]
    serializer_class = StudentNoticeSerializer

    def get_queryset(self):
        user = self.request.user
        batch_ids = user.batches.values("id")
        return Notice.objects.filter(center=user.center).filter(
            Q(target_role=Notice.Target.ALL) | Q(target_role=Notice.Target.TEACHER) | Q(posted_by=user),
            Q(batch__isnull=True) | Q(batch_id__in=batch_ids),
        ).select_related("batch", "posted_by").order_by("-created_at").distinct()


class TeacherNoticeReadView(APIView):
    permission_classes = [IsTeacher]

    def post(self, request, pk):
        batch_ids = request.user.batches.values("id")
        notice = get_object_or_404(
            Notice.objects.filter(center=request.user.center).filter(
                Q(target_role=Notice.Target.ALL) | Q(target_role=Notice.Target.TEACHER) | Q(posted_by=request.user),
                Q(batch__isnull=True) | Q(batch_id__in=batch_ids),
            ),
            pk=pk,
        )
        NoticeRead.objects.get_or_create(notice=notice, user=request.user, defaults={"read_at": timezone.now()})
        return Response({"detail": "Notice marked as read."}, status=status.HTTP_200_OK)


class NoticeViewSet(viewsets.ModelViewSet):
    serializer_class = NoticeManageSerializer
    permission_classes = [IsAdminOrTeacher]
    search_fields = ["title", "body"]
    filterset_fields = ["target_role", "batch"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Notice.objects.filter(center=self.request.user.center).select_related("batch", "posted_by").order_by("-created_at")
        if self.request.user.role == "teacher":
            qs = qs.filter(posted_by=self.request.user)
        return qs

    def perform_create(self, serializer):
        serializer.save(center=self.request.user.center, posted_by=self.request.user)
