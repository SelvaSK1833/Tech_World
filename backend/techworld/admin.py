from django.contrib import admin
from django.utils.html import format_html
from django.urls import path, reverse
from django.shortcuts import redirect, get_object_or_404
from django.contrib import messages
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


@admin.register(employee_details)
class EmployeeDetailsAdmin(admin.ModelAdmin):
    list_display = ('emp_id', 'emp_firstname', 'emp_lastname', 'emp_official_email', 'emp_phone', 'emp_department', 'is_active')
    search_fields = ('emp_id', 'emp_firstname', 'emp_lastname', 'emp_official_email', 'emp_phone')
    list_filter = ('is_active', 'emp_department')
    readonly_fields = ('emp_id',)


@admin.register(employee_login)
class EmployeeLoginAdmin(admin.ModelAdmin):
    list_display = (
        'emp_id',
        'emp_fullname',
        'emp_official_email',
        'emp_phone',
        'emp_department',
        'is_active',
        'must_change_password',
        'reset_password_action_button'
    )
    search_fields = ('emp_id', 'emp_fullname', 'emp_official_email', 'emp_phone')
    list_filter = ('must_change_password', 'is_active', 'emp_department')
    readonly_fields = (
        'emp_id',
        'emp_fullname',
        'emp_official_email',
        'emp_phone',
        'emp_department',
        'emp_designation',
        'emp_profile'
    )
    actions = ['reset_password_to_default']

    @admin.action(description="Reset password to default (Welcome123)")
    def reset_password_to_default(self, request, queryset):
        for obj in queryset:
            obj.reset_to_default_password("Welcome123")
        self.message_user(
            request,
            f"Successfully reset password to 'Welcome123' for {queryset.count()} employee(s). They must change it upon next login.",
            messages.SUCCESS
        )

    def reset_password_action_button(self, obj):
        url = reverse('admin:reset_single_employee_password', args=[obj.pk])
        return format_html(
            '<a class="button" style="background:#dc2626; color:#ffffff; font-weight:600; padding:4px 10px; border-radius:4px; text-decoration:none;" href="{}">Reset Password</a>',
            url
        )
    reset_password_action_button.short_description = "Password Action"

    def get_urls(self):
        urls = super().get_urls()
        custom_urls = [
            path(
                '<int:pk>/reset-password/',
                self.admin_site.admin_view(self.reset_single_password_view),
                name='reset_single_employee_password'
            ),
        ]
        return custom_urls + urls

    def reset_single_password_view(self, request, pk):
        emp_login = get_object_or_404(employee_login, pk=pk)
        emp_login.reset_to_default_password("Welcome123")
        messages.success(
            request,
            f"Password for {emp_login.emp_fullname} ({emp_login.emp_official_email}) was reset to 'Welcome123'. Must change password upon login."
        )
        return redirect(reverse('admin:techworld_employee_login_changelist'))


@admin.register(employee_personal_details)
class EmployeePersonalDetailsAdmin(admin.ModelAdmin):
    list_display = (
        'emp_id',
        'emp_full_name',
        'date_of_birth',
        'blood_group',
        'marital_status',
        'nationality',
        'emergency_contact_number',
    )
    search_fields = ('emp_id', 'emp_full_name', 'emergency_contact_number', 'father_name', 'mother_name')
    list_filter = ('blood_group', 'marital_status', 'international_employee', 'physically_challenged')
    readonly_fields = ('emp_id', 'emp_full_name')


@admin.register(employee_account_details)
class EmployeeAccountDetailsAdmin(admin.ModelAdmin):
    list_display = (
        'emp_id',
        'bank_name',
        'bank_account_number',
        'bank_ifsc',
        'pan_card_number',
        'aadhar_card_no',
        'bank_is_verified',
        'aadhar_is_verified',
        'pan_is_verified',
        'uan_is_verified',
    )
    search_fields = (
        'emp_id',
        'name_in_bank',
        'bank_account_number',
        'pan_card_number',
        'aadhar_card_no',
        'uan_number',
    )
    list_filter = (
        'bank_type',
        'bank_is_verified',
        'aadhar_is_verified',
        'pan_is_verified',
        'uan_is_verified',
    )
    readonly_fields = ('emp_id',)


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = (
        'ticket_id',
        'subject',
        'emp_id',
        'emp_name',
        'target_department',
        'category',
        'priority',
        'status',
        'created_at',
        'closed_at',
        'closed_by',
    )
    search_fields = (
        'ticket_id',
        'subject',
        'emp_id',
        'emp_name',
        'emp_email',
        'closed_by',
        'description',
        'resolution_notes',
    )
    list_filter = (
        'status',
        'target_department',
        'priority',
        'created_at',
    )
    readonly_fields = ('ticket_id', 'created_at')


@admin.register(LeaveBalance)
class LeaveBalanceAdmin(admin.ModelAdmin):
    list_display = ('emp_id', 'year', 'leave_type', 'granted', 'consumed', 'updated_at')
    search_fields = ('emp_id', 'leave_type')
    list_filter = ('year', 'leave_type')


@admin.register(LeaveApplication)
class LeaveApplicationAdmin(admin.ModelAdmin):
    list_display = ('leave_id', 'emp_id', 'emp_name', 'leave_type', 'from_date', 'to_date', 'days', 'status', 'created_at')
    search_fields = ('leave_id', 'emp_id', 'emp_name', 'leave_type', 'reason')
    list_filter = ('status', 'leave_type', 'from_date')
    readonly_fields = ('leave_id', 'created_at')


@admin.register(Holiday)
class HolidayAdmin(admin.ModelAdmin):
    list_display = ('date', 'name', 'year', 'holiday_type')
    search_fields = ('name', 'holiday_type')
    list_filter = ('year', 'holiday_type')


@admin.register(AttendanceLog)
class AttendanceLogAdmin(admin.ModelAdmin):
    list_display = ('emp_id', 'emp_name', 'emp_department', 'date', 'login_time', 'logout_time', 'status')
    search_fields = ('emp_id', 'emp_name', 'emp_department')
    list_filter = ('status', 'date')


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ('task_id', 'title', 'department', 'assigned_by_name', 'assigned_to_name', 'priority', 'status', 'due_date', 'created_at')
    search_fields = ('task_id', 'title', 'department', 'assigned_by_id', 'assigned_by_name', 'assigned_to_id', 'assigned_to_name')
    list_filter = ('status', 'priority', 'department', 'created_at')
    readonly_fields = ('task_id', 'created_at')


