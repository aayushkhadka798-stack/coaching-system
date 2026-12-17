from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ExamResultsManageView, ExamViewSet, StudentReportCardView, StudentResultListView

router = DefaultRouter()
router.register("manage", ExamViewSet, basename="exam-manage")

urlpatterns = [
    path("student/results/", StudentResultListView.as_view()),
    path("student/results/report-card/", StudentReportCardView.as_view()),
    path("manage/<int:exam_id>/results/", ExamResultsManageView.as_view()),
    *router.urls,
]
