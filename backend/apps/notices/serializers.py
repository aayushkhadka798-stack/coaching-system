from rest_framework import serializers

from .models import Notice


class StudentNoticeSerializer(serializers.ModelSerializer):
    is_read = serializers.SerializerMethodField()
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    posted_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Notice
        fields = ("id", "title", "body", "target_role", "batch", "batch_name", "posted_by_name", "created_at", "is_read")

    def get_is_read(self, obj):
        return obj.reads.filter(user=self.context["request"].user).exists()

    def get_posted_by_name(self, obj):
        return obj.posted_by.get_full_name().strip() or obj.posted_by.email


class NoticeManageSerializer(serializers.ModelSerializer):
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    posted_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Notice
        fields = ("id", "title", "body", "target_role", "batch", "batch_name", "posted_by_name", "created_at")
        read_only_fields = ("id", "batch_name", "posted_by_name", "created_at")

    def get_posted_by_name(self, obj):
        return obj.posted_by.get_full_name().strip() or obj.posted_by.email

    def validate(self, attrs):
        user = self.context["request"].user
        batch = attrs.get("batch", getattr(self.instance, "batch", None))
        target_role = attrs.get("target_role", getattr(self.instance, "target_role", Notice.Target.ALL))
        if batch and batch.center_id != user.center_id:
            raise serializers.ValidationError({"batch": "Batch must belong to your center."})
        if user.role == "teacher":
            if not batch or batch.teacher_id != user.id:
                raise serializers.ValidationError({"batch": "Teachers can only publish notices to their assigned batches."})
            if target_role == Notice.Target.TEACHER:
                raise serializers.ValidationError({"target_role": "Batch notices must target students or everyone in the batch."})
        return attrs
