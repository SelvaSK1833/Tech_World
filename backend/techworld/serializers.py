from rest_framework import serializers
from .models import (
    employee_details,
    employee_login,
    employee_personal_details,
    employee_account_details,
    Ticket,
    LeaveBalance,
    LeaveApplication,
    Holiday,
    AttendanceLog,
    Task,
)

class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = employee_details
        fields = '__all__'
        read_only_fields = ['emp_id']

class EmployeeLoginSerializer(serializers.ModelSerializer):
    class Meta:
        model = employee_login
        fields = [
            'id',
            'emp_id',
            'emp_fullname',
            'emp_official_email',
            'emp_phone',
            'emp_department',
            'emp_designation',
            'emp_profile',
            'is_active',
            'must_change_password'
        ]
        read_only_fields = fields

class EmployeePersonalDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = employee_personal_details
        fields = '__all__'
        read_only_fields = ['emp_id', 'emp_full_name']

class EmployeeAccountDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = employee_account_details
        fields = '__all__'
        read_only_fields = ['emp_id']


class TicketSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='ticket_id', read_only=True)
    pk_id = serializers.IntegerField(source='id', read_only=True)
    attachment_url = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = [
            'id',
            'pk_id',
            'ticket_id',
            'emp_id',
            'emp_name',
            'emp_email',
            'emp_department',
            'target_department',
            'category',
            'priority',
            'subject',
            'description',
            'attachment',
            'attachment_name',
            'attachment_url',
            'status',
            'created_at',
            'resolved_at',
            'closed_at',
            'closed_by',
            'resolution_notes',
        ]
        read_only_fields = ['id', 'pk_id', 'ticket_id', 'created_at']

    def get_attachment_url(self, obj):
        if obj.attachment:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.attachment.url)
            return obj.attachment.url
        return None


class LeaveBalanceSerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()
    granted = serializers.FloatField()
    consumed = serializers.FloatField()

    class Meta:
        model = LeaveBalance
        fields = ['id', 'emp_id', 'year', 'leave_type', 'granted', 'consumed', 'balance', 'updated_at']

    def get_balance(self, obj):
        return obj.balance


class LeaveApplicationSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='leave_id', read_only=True)
    pk_id = serializers.IntegerField(source='id', read_only=True)
    days = serializers.FloatField()
    attachment_url = serializers.SerializerMethodField()

    class Meta:
        model = LeaveApplication
        fields = [
            'id',
            'pk_id',
            'leave_id',
            'emp_id',
            'emp_name',
            'emp_email',
            'emp_department',
            'leave_type',
            'from_date',
            'from_session',
            'to_date',
            'to_session',
            'days',
            'applying_to',
            'applying_to_emp_id',
            'cc_to',
            'contact_details',
            'reason',
            'attachment',
            'attachment_name',
            'attachment_url',
            'status',
            'reviewed_by',
            'reviewed_at',
            'review_remarks',
            'created_at',
        ]
        read_only_fields = ['id', 'pk_id', 'leave_id', 'created_at']

    def get_attachment_url(self, obj):
        if obj.attachment:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.attachment.url)
            return obj.attachment.url
        return None


class HolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = ['id', 'year', 'date', 'name', 'holiday_type']


class AttendanceLogSerializer(serializers.ModelSerializer):
    worked_minutes = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceLog
        fields = ['id', 'emp_id', 'emp_name', 'emp_department', 'date', 'login_time', 'logout_time', 'status', 'worked_minutes']

    def get_worked_minutes(self, obj):
        if obj.login_time and obj.logout_time:
            diff = obj.logout_time - obj.login_time
            return max(0, int(diff.total_seconds() // 60))
        return None


class TaskSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='task_id', read_only=True)
    pk_id = serializers.IntegerField(source='id', read_only=True)
    attachment_url = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id',
            'pk_id',
            'task_id',
            'department',
            'assigned_by_id',
            'assigned_by_name',
            'assigned_to_id',
            'assigned_to_name',
            'priority',
            'due_date',
            'title',
            'description',
            'attachment',
            'attachment_name',
            'attachment_url',
            'status',
            'completion_notes',
            'created_at',
            'closed_at',
            'closed_by',
        ]
        read_only_fields = ['id', 'pk_id', 'task_id', 'created_at']

    def get_attachment_url(self, obj):
        if obj.attachment:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.attachment.url)
            return obj.attachment.url
        return None

