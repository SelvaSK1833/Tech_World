from django.urls import path
from . import views

urlpatterns = [
    path('employees/', views.employee_list, name='employee-list'),
    path('employees/<int:pk>/', views.employee_detail, name='employee-detail'),
    path('employee/login/', views.employee_login_view, name='employee-login'),
    path('employee/change-password/', views.employee_change_password_view, name='employee-change-password'),
    path('employee-logins/', views.employee_login_list_view, name='employee-login-list'),
    path('employee-logins/<int:pk>/reset-password/', views.employee_login_reset_password_view, name='employee-login-reset-password'),
    path('employee-personal-details/', views.employee_personal_details_list, name='employee-personal-details-list'),
    path('employee-personal-details/<int:pk>/', views.employee_personal_details_detail, name='employee-personal-details-detail'),
    path('employee-account-details/', views.employee_account_details_list, name='employee-account-details-list'),
    path('employee-account-details/<int:pk>/', views.employee_account_details_detail, name='employee-account-details-detail'),
    path('tickets/', views.ticket_list, name='ticket-list'),
    path('tickets/<str:ticket_identifier>/', views.ticket_detail, name='ticket-detail'),
    path('leaves/', views.leave_list, name='leave-list'),
    path('leaves/<str:leave_identifier>/', views.leave_detail, name='leave-detail'),
    path('leave-balances/', views.leave_balance_list, name='leave-balance-list'),
    path('leave-balances/grant/', views.leave_balance_grant, name='leave-balance-grant'),
    path('holidays/', views.holiday_list, name='holiday-list'),
    path('holidays/<int:pk>/', views.holiday_detail, name='holiday-detail'),
    path('attendance/', views.attendance_list, name='attendance-list'),
    path('attendance/signin/', views.attendance_signin, name='attendance-signin'),
    path('attendance/signout/', views.attendance_signout, name='attendance-signout'),
    path('tasks/', views.task_list, name='task-list'),
    path('tasks/<str:task_identifier>/', views.task_detail, name='task-detail'),
]
