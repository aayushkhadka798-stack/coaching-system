from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    NoticeViewSet,
    StudentNoticeListView,
    StudentNoticeReadView,
    TeacherNoticeListView,
    TeacherNoticeReadView,
)

router = DefaultRouter()
router.register("manage", NoticeViewSet, basename="notice-manage")

urlpatterns = [
    path("student/notices/", StudentNoticeListView.as_view()),
    path("student/notices/<int:pk>/read/", StudentNoticeReadView.as_view()),
    path("teacher/", TeacherNoticeListView.as_view()),
    path("teacher/<int:pk>/read/", TeacherNoticeReadView.as_view()),
    *router.urls,
]
