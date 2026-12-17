from rest_framework import serializers

from apps.academics.models import Batch

from .models import Exam, Result


class StudentResultSerializer(serializers.ModelSerializer):
    exam = serializers.CharField(source="exam.title", read_only=True)
    batch_name = serializers.CharField(source="exam.batch.name", read_only=True)
    exam_date = serializers.DateField(source="exam.exam_date", read_only=True)
    total_marks = serializers.DecimalField(source="exam.total_marks", max_digits=8, decimal_places=2, read_only=True)
    percentage = serializers.ReadOnlyField()
    grade = serializers.ReadOnlyField()

    class Meta:
        model = Result
        fields = ("id", "exam", "batch_name", "exam_date", "total_marks", "marks_obtained", "percentage", "grade")


class ExamSerializer(serializers.ModelSerializer):
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    course_name = serializers.CharField(source="batch.course.name", read_only=True)
    results_count = serializers.SerializerMethodField()

    def get_results_count(self, obj):
        return obj.results.count()

    class Meta:
        model = Exam
        fields = ("id", "batch", "batch_name", "course_name", "title", "exam_date", "total_marks", "results_count")
        read_only_fields = ("id", "batch_name", "course_name", "results_count")

    def validate_batch(self, value):
        user = self.context["request"].user
        if value.center_id != user.center_id:
            raise serializers.ValidationError("Batch must belong to your center.")
        if user.role == "teacher" and value.teacher_id != user.id:
            raise serializers.ValidationError("You can only manage exams for your assigned batches.")
        return value
