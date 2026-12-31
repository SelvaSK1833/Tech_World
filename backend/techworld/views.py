from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status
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
from .serializers import (
    EmployeeSerializer,
    EmployeeLoginSerializer,
    EmployeePersonalDetailsSerializer,
    EmployeeAccountDetailsSerializer,
    TicketSerializer,
    LeaveBalanceSerializer,
    LeaveApplicationSerializer,
    HolidaySerializer,
    AttendanceLogSerializer,
    TaskSerializer,
)


@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def employee_list(request):
    if request.method == 'GET':
        employees = employee_details.objects.all().order_by('id')
        serializer = EmployeeSerializer(employees, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        serializer = EmployeeSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def employee_detail(request, pk):
    try:
        employee = employee_details.objects.get(pk=pk)
    except employee_details.DoesNotExist:
        return Response({'error': 'Employee not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = EmployeeSerializer(employee)
        return Response(serializer.data)

    elif request.method == 'PUT':
        serializer = EmployeeSerializer(employee, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        employee.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def employee_login_view(request):
    """
    Login endpoint using employee official email and password.
    If must_change_password is True, prompts user to change password before full login.
    """
    email = request.data.get('email', '').strip()
    password = request.data.get('password', '')

    if not email or not password:
        return Response(
            {'error': 'Both email and password are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        user_account = employee_login.objects.get(emp_official_email__iexact=email)
    except employee_login.DoesNotExist:
        return Response(
            {'error': 'Invalid email address or password.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not user_account.is_active:
        return Response(
            {'error': 'This employee account is deactivated. Please contact your administrator.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if not user_account.check_password(password):
        return Response(
            {'error': 'Invalid email address or password.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check if this user needs to change their password (e.g. after reset to Welcome123)
    if user_account.must_change_password:
        return Response({
            'status': 'must_change_password',
            'message': 'Default or reset password detected. Please change your password from the common password to your own password to continue.',
            'email': user_account.emp_official_email,
            'emp_id': user_account.emp_id,
            'emp_fullname': user_account.emp_fullname
        }, status=status.HTTP_200_OK)

    serializer = EmployeeLoginSerializer(user_account)
    return Response({
        'status': 'success',
        'message': 'Login successful.',
        'employee': serializer.data
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
def employee_change_password_view(request):
    """
    Change password from default/temporary password to a custom user password.
    """
    email = request.data.get('email', '').strip()
    current_password = request.data.get('current_password', '')
    new_password = request.data.get('new_password', '')
    confirm_password = request.data.get('confirm_password', '')

    if not email or not current_password or not new_password:
        return Response(
            {'error': 'Email, current password, and new password are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if confirm_password and new_password != confirm_password:
        return Response(
            {'error': 'New password and confirm password do not match.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if new_password == "Welcome123":
        return Response(
            {'error': 'Your new password cannot be the common default password (Welcome123). Please choose a different password.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(new_password) < 6:
        return Response(
            {'error': 'New password must be at least 6 characters long.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        user_account = employee_login.objects.get(emp_official_email__iexact=email)
    except employee_login.DoesNotExist:
        return Response(
            {'error': 'Employee account not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    if not user_account.check_password(current_password):
        return Response(
            {'error': 'Current password is incorrect.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Set new password and clear the reset flag
    user_account.set_password(new_password)
    user_account.must_change_password = False
    user_account.save()

    serializer = EmployeeLoginSerializer(user_account)
    return Response({
        'status': 'success',
        'message': 'Password changed successfully! You can now log in with your new password.',
        'employee': serializer.data
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
def employee_login_list_view(request):
    """
    List all employee_login accounts with active and password status.
    """
    accounts = employee_login.objects.all().order_by('id')
    serializer = EmployeeLoginSerializer(accounts, many=True)
    return Response(serializer.data)


@api_view(['POST'])
def employee_login_reset_password_view(request, pk):
    """
    Reset an employee's password to default 'Welcome123' and set must_change_password to True.
    """
    try:
        user_account = employee_login.objects.get(pk=pk)
    except employee_login.DoesNotExist:
        return Response({'error': 'Employee login record not found.'}, status=status.HTTP_404_NOT_FOUND)

    user_account.reset_to_default_password("Welcome123")
    serializer = EmployeeLoginSerializer(user_account)
    return Response({
        'status': 'success',
        'message': f"Password for {user_account.emp_fullname} ({user_account.emp_official_email}) has been reset to 'Welcome123'.",
        'employee': serializer.data
    }, status=status.HTTP_200_OK)


# ==========================================
# EMPLOYEE PERSONAL DETAILS VIEWS
# ==========================================

@api_view(['GET'])
def employee_personal_details_list(request):
    """
    List all employee personal details or filter by emp_id.
    """
    emp_id = request.query_params.get('emp_id')
    if emp_id:
        records = employee_personal_details.objects.filter(emp_id__iexact=emp_id)
    else:
        records = employee_personal_details.objects.all().order_by('id')
    serializer = EmployeePersonalDetailsSerializer(records, many=True)
    return Response(serializer.data)


@api_view(['GET', 'PUT'])
def employee_personal_details_detail(request, pk):
    """
    Retrieve or update an employee's personal details by id, employee_id, or emp_id string.
    """
    record = None
    if str(pk).isdigit():
        record = employee_personal_details.objects.filter(pk=pk).first() or employee_personal_details.objects.filter(employee_id=pk).first()
    if not record:
        record = employee_personal_details.objects.filter(emp_id__iexact=str(pk)).first()

    if not record:
        return Response({'error': 'Personal details record not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = EmployeePersonalDetailsSerializer(record)
        return Response(serializer.data)

    elif request.method == 'PUT':
        serializer = EmployeePersonalDetailsSerializer(record, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# EMPLOYEE ACCOUNT DETAILS VIEWS
# ==========================================

@api_view(['GET'])
def employee_account_details_list(request):
    """
    List all employee account & statutory details or filter by emp_id.
    """
    emp_id = request.query_params.get('emp_id')
    if emp_id:
        records = employee_account_details.objects.filter(emp_id__iexact=emp_id)
    else:
        records = employee_account_details.objects.all().order_by('id')
    serializer = EmployeeAccountDetailsSerializer(records, many=True)
    return Response(serializer.data)


@api_view(['GET', 'PUT'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def employee_account_details_detail(request, pk):
    """
    Retrieve or update an employee's account details and verification statuses.
    """
    record = None
    if str(pk).isdigit():
        record = employee_account_details.objects.filter(pk=pk).first() or employee_account_details.objects.filter(employee_id=pk).first()
    if not record:
        record = employee_account_details.objects.filter(emp_id__iexact=str(pk)).first()

    if not record:
        return Response({'error': 'Account details record not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = EmployeeAccountDetailsSerializer(record)
        return Response(serializer.data)

    elif request.method == 'PUT':
        serializer = EmployeeAccountDetailsSerializer(record, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def ticket_list(request):
    """
    List all tickets or create a new ticket with optional file attachments.
    """
    if request.method == 'GET':
        tickets = Ticket.objects.all().order_by('-created_at')

        # Filter by employee (ID, email, or name)
        emp_id = request.query_params.get('emp_id')
        email = request.query_params.get('email')
        emp_name = request.query_params.get('emp_name')
        dept = request.query_params.get('target_department')
        status_param = request.query_params.get('status')
        priority = request.query_params.get('priority')

        if emp_id or email or emp_name:
            from django.db.models import Q
            q_filter = Q()
            if emp_id:
                q_filter |= Q(emp_id__iexact=emp_id)
            if email:
                q_filter |= Q(emp_email__iexact=email)
            if emp_name:
                q_filter |= Q(emp_name__icontains=emp_name)
            tickets = tickets.filter(q_filter)

        if dept and dept != 'ALL':
            tickets = tickets.filter(target_department__iexact=dept)
        if status_param and status_param != 'ALL':
            tickets = tickets.filter(status__iexact=status_param)
        if priority and priority != 'ALL':
            tickets = tickets.filter(priority__iexact=priority)

        serializer = TicketSerializer(tickets, many=True, context={'request': request})
        return Response(serializer.data)

    elif request.method == 'POST':
        # Accept file attachment or attachment_name
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        
        # If attachment is provided in FILES
        if 'attachment' in request.FILES:
            data['attachment'] = request.FILES['attachment']
            if not data.get('attachment_name'):
                data['attachment_name'] = request.FILES['attachment'].name

        serializer = TicketSerializer(data=data, context={'request': request})
        if serializer.is_valid():
            ticket = serializer.save()
            return Response(TicketSerializer(ticket, context={'request': request}).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def ticket_detail(request, ticket_identifier):
    """
    Retrieve, update (status/notes), or delete a ticket by ticket_id (e.g. TCK-2026-0001) or pk ID.
    """
    ticket = None
    if str(ticket_identifier).isdigit():
        ticket = Ticket.objects.filter(pk=int(ticket_identifier)).first()
    if not ticket:
        ticket = Ticket.objects.filter(ticket_id__iexact=str(ticket_identifier)).first()

    if not ticket:
        return Response({'error': f'Ticket "{ticket_identifier}" not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = TicketSerializer(ticket, context={'request': request})
        return Response(serializer.data)

    elif request.method in ['PUT', 'PATCH']:
        from django.utils import timezone

        if ticket.status == 'Closed':
            return Response(
                {'error': 'Closed tickets are locked and cannot be reopened or modified.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)

        # Avoid FileField validation errors if frontend sends attachment URL string on PUT
        if 'attachment' in data and isinstance(data.get('attachment'), str):
            data.pop('attachment', None)

        new_status = data.get('status')

        if new_status and new_status in ['Resolved', 'Closed']:
            now = timezone.now()
            ticket.resolved_at = now
            ticket.closed_at = now
            if data.get('closed_by'):
                ticket.closed_by = str(data.get('closed_by')).strip()
        elif new_status and new_status in ['Open', 'In Progress']:
            ticket.resolved_at = None
            ticket.closed_at = None
            ticket.closed_by = None

        serializer = TicketSerializer(ticket, data=data, partial=True, context={'request': request})
        if serializer.is_valid():
            ticket = serializer.save()
            return Response(TicketSerializer(ticket, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        ticket.delete()
        return Response({'message': 'Ticket deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)


def _sync_leave_consumed(emp_id, year, leave_type):
    from decimal import Decimal
    from django.db.models import Sum

    LeaveBalance.ensure_defaults_for_employee(emp_id, year)
    total = (
        LeaveApplication.objects.filter(
            emp_id__iexact=emp_id,
            from_date__year=year,
            leave_type=leave_type,
            status='Approved',
        ).aggregate(total=Sum('days'))['total']
        or Decimal('0.0')
    )
    LeaveBalance.objects.filter(emp_id=emp_id, year=year, leave_type=leave_type).update(consumed=total)


@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def leave_list(request):
    if request.method == 'GET':
        leaves = LeaveApplication.objects.all().order_by('-created_at')
        emp_id = request.query_params.get('emp_id')
        applying_to_emp_id = request.query_params.get('applying_to_emp_id')
        status_param = request.query_params.get('status')
        year = request.query_params.get('year')

        if emp_id and applying_to_emp_id:
            from django.db.models import Q
            leaves = leaves.filter(Q(emp_id__iexact=emp_id) | Q(applying_to_emp_id__iexact=applying_to_emp_id))
        elif emp_id:
            leaves = leaves.filter(emp_id__iexact=emp_id)
        elif applying_to_emp_id:
            leaves = leaves.filter(applying_to_emp_id__iexact=applying_to_emp_id)

        if status_param and status_param != 'ALL':
            leaves = leaves.filter(status__iexact=status_param)
        if year:
            try:
                leaves = leaves.filter(from_date__year=int(year))
            except ValueError:
                pass

        serializer = LeaveApplicationSerializer(leaves, many=True, context={'request': request})
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)

        if 'attachment' in request.FILES:
            data['attachment'] = request.FILES['attachment']
            if not data.get('attachment_name'):
                data['attachment_name'] = request.FILES['attachment'].name

        serializer = LeaveApplicationSerializer(data=data, context={'request': request})
        if serializer.is_valid():
            leave = serializer.save()
            LeaveBalance.ensure_defaults_for_employee(leave.emp_id, leave.from_date.year)
            return Response(
                LeaveApplicationSerializer(leave, context={'request': request}).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def leave_detail(request, leave_identifier):
    leave = None
    if str(leave_identifier).isdigit():
        leave = LeaveApplication.objects.filter(pk=int(leave_identifier)).first()
    if not leave:
        leave = LeaveApplication.objects.filter(leave_id__iexact=str(leave_identifier)).first()

    if not leave:
        return Response({'error': f'Leave "{leave_identifier}" not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(LeaveApplicationSerializer(leave, context={'request': request}).data)

    elif request.method in ['PUT', 'PATCH']:
        from django.utils import timezone
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)

        if 'attachment' in data and isinstance(data.get('attachment'), str):
            data.pop('attachment', None)

        new_status = data.get('status')
        if new_status and new_status in ['Approved', 'Rejected', 'Withdrawn']:
            leave.reviewed_at = timezone.now()

        serializer = LeaveApplicationSerializer(leave, data=data, partial=True, context={'request': request})
        if serializer.is_valid():
            leave = serializer.save()
            _sync_leave_consumed(leave.emp_id, leave.from_date.year, leave.leave_type)
            return Response(LeaveApplicationSerializer(leave, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        emp_id, year, ltype = leave.emp_id, leave.from_date.year, leave.leave_type
        leave.delete()
        _sync_leave_consumed(emp_id, year, ltype)
        return Response({'message': 'Leave application deleted.'}, status=status.HTTP_204_NO_CONTENT)


@api_view(['GET', 'POST'])
def leave_balance_list(request):
    if request.method == 'GET':
        import datetime
        emp_id = (request.query_params.get('emp_id') or 'TW0001').strip()
        try:
            year = int(request.query_params.get('year') or datetime.datetime.now().year)
        except ValueError:
            year = datetime.datetime.now().year

        if emp_id.upper() == 'ALL':
            active_emp_ids = list(
                employee_details.objects.filter(is_active=True).values_list('emp_id', flat=True)
            )
            for eid in active_emp_ids:
                balances = LeaveBalance.ensure_defaults_for_employee(eid, year)
                for b in balances:
                    _sync_leave_consumed(eid, year, b.leave_type)
            all_balances = LeaveBalance.objects.filter(emp_id__in=active_emp_ids, year=year).order_by('emp_id', 'id')
            return Response(LeaveBalanceSerializer(all_balances, many=True).data)

        balances = LeaveBalance.ensure_defaults_for_employee(emp_id, year)
        # Re-sync consumed counts from approved leaves so numbers are always exact
        for b in balances:
            _sync_leave_consumed(emp_id, year, b.leave_type)
        balances = LeaveBalance.objects.filter(emp_id=emp_id, year=year).order_by('id')
        serializer = LeaveBalanceSerializer(balances, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        emp_id = (request.data.get('emp_id') or 'TW0001').strip()
        year = int(request.data.get('year') or 2026)
        leave_type = (request.data.get('leave_type') or '').strip()
        granted = request.data.get('granted')
        if not leave_type or granted is None:
            return Response({'error': 'leave_type and granted are required.'}, status=status.HTTP_400_BAD_REQUEST)

        obj, _ = LeaveBalance.objects.get_or_create(
            emp_id=emp_id,
            year=year,
            leave_type=leave_type,
            defaults={'granted': granted, 'consumed': 0},
        )
        obj.granted = granted
        obj.save()
        return Response(LeaveBalanceSerializer(obj).data)


@api_view(['POST'])
def leave_balance_grant(request):
    from decimal import Decimal, InvalidOperation
    import datetime

    leave_type = (request.data.get('leave_type') or '').strip()
    scope = (request.data.get('scope') or 'everyone').strip().lower()
    emp_ids = request.data.get('emp_ids') or []
    try:
        year = int(request.data.get('year') or datetime.datetime.now().year)
    except (TypeError, ValueError):
        year = datetime.datetime.now().year

    try:
        increment_by = Decimal(str(request.data.get('increment_by', 0)))
    except (InvalidOperation, TypeError, ValueError):
        return Response({'error': 'Invalid increment_by value.'}, status=status.HTTP_400_BAD_REQUEST)

    if not leave_type:
        return Response({'error': 'leave_type is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if increment_by <= 0:
        return Response({'error': 'increment_by must be greater than 0.'}, status=status.HTTP_400_BAD_REQUEST)

    if scope == 'everyone':
        target_emp_ids = list(
            employee_details.objects.filter(is_active=True).values_list('emp_id', flat=True)
        )
        if not target_emp_ids:
            target_emp_ids = list(
                LeaveBalance.objects.filter(year=year).values_list('emp_id', flat=True).distinct()
            )
    elif scope == 'selected':
        if not isinstance(emp_ids, list) or len(emp_ids) == 0:
            return Response({'error': 'Please select at least one employee.'}, status=status.HTTP_400_BAD_REQUEST)
        target_emp_ids = [str(eid).strip() for eid in emp_ids if str(eid).strip()]
    else:
        return Response({'error': 'scope must be "everyone" or "selected".'}, status=status.HTTP_400_BAD_REQUEST)

    updated_count = 0
    for target_emp_id in target_emp_ids:
        LeaveBalance.ensure_defaults_for_employee(target_emp_id, year)
        obj, _ = LeaveBalance.objects.get_or_create(
            emp_id=target_emp_id,
            year=year,
            leave_type=leave_type,
            defaults={'granted': Decimal('0.0'), 'consumed': Decimal('0.0')},
        )
        obj.granted = Decimal(str(obj.granted)) + increment_by
        obj.save()
        updated_count += 1

    return Response({
        'message': f'Increased {leave_type} granted count by {float(increment_by)} for {updated_count} employee(s).',
        'updated_count': updated_count,
        'leave_type': leave_type,
        'increment_by': float(increment_by),
        'year': year,
    })


@api_view(['GET', 'POST'])
def holiday_list(request):
    if request.method == 'GET':
        import datetime
        try:
            year = int(request.query_params.get('year') or datetime.datetime.now().year)
        except ValueError:
            year = datetime.datetime.now().year

        holidays = Holiday.ensure_defaults_for_year(year)
        serializer = HolidaySerializer(holidays, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        serializer = HolidaySerializer(data=request.data)
        if serializer.is_valid():
            holiday = serializer.save()
            return Response(HolidaySerializer(holiday).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE'])
def holiday_detail(request, pk):
    holiday = Holiday.objects.filter(pk=pk).first()
    if not holiday:
        return Response({'error': 'Holiday not found.'}, status=status.HTTP_404_NOT_FOUND)
    holiday.delete()
    return Response({'message': 'Holiday deleted.'}, status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
def attendance_list(request):
    from django.utils import timezone
    emp_id = (request.query_params.get('emp_id') or 'TW0001').strip()
    today = timezone.localdate()

    date_param = request.query_params.get('date')
    from_date_param = request.query_params.get('from_date')
    to_date_param = request.query_params.get('to_date')
    year_param = request.query_params.get('year')
    month_param = request.query_params.get('month')

    if emp_id.upper() == 'ALL':
        qs = AttendanceLog.objects.all().order_by('-date', '-login_time')
        if from_date_param and to_date_param:
            qs = qs.filter(date__gte=from_date_param, date__lte=to_date_param)
        elif date_param:
            qs = qs.filter(date=date_param)
        elif year_param and month_param:
            try:
                qs = qs.filter(date__year=int(year_param), date__month=int(month_param))
            except ValueError:
                pass
        elif year_param:
            try:
                qs = qs.filter(date__year=int(year_param))
            except ValueError:
                pass
        return Response({
            'logs': AttendanceLogSerializer(qs, many=True).data,
        })

    logs_qs = AttendanceLog.objects.filter(emp_id__iexact=emp_id).order_by('-date')
    month_logs = []
    if year_param and month_param:
        try:
            y = int(year_param)
            m = int(month_param)
            month_qs = logs_qs.filter(date__year=y, date__month=m).order_by('date')
            month_logs = AttendanceLogSerializer(month_qs, many=True).data
        except ValueError:
            month_logs = []

    recent_logs = logs_qs[:10]
    today_log = AttendanceLog.objects.filter(emp_id__iexact=emp_id, date=today).first()

    return Response({
        'today': AttendanceLogSerializer(today_log).data if today_log else None,
        'recent': AttendanceLogSerializer(recent_logs, many=True).data,
        'month_logs': month_logs,
    })


@api_view(['POST'])
def attendance_signin(request):
    from django.utils import timezone
    emp_id = (request.data.get('emp_id') or 'TW0001').strip()
    emp_name = (request.data.get('emp_name') or 'Employee').strip()
    emp_department = (request.data.get('emp_department') or 'General').strip()
    today = timezone.localdate()
    now = timezone.now()

    log, created = AttendanceLog.objects.get_or_create(
        emp_id=emp_id,
        date=today,
        defaults={
            'emp_name': emp_name,
            'emp_department': emp_department,
            'login_time': now,
            'status': 'Signed In',
        },
    )
    if not created and not log.login_time:
        log.login_time = now
        log.status = 'Signed In'
        log.save()

    return Response(AttendanceLogSerializer(log).data, status=status.HTTP_200_OK)


@api_view(['POST'])
def attendance_signout(request):
    from django.utils import timezone
    emp_id = (request.data.get('emp_id') or 'TW0001').strip()
    today = timezone.localdate()
    now = timezone.now()

    log = AttendanceLog.objects.filter(emp_id__iexact=emp_id, date=today).first()
    if not log or not log.login_time:
        return Response({'error': 'You need to Sign In first before signing out.'}, status=status.HTTP_400_BAD_REQUEST)

    if not log.logout_time:
        log.logout_time = now
        log.status = 'Signed Out'
        log.save()

    return Response(AttendanceLogSerializer(log).data, status=status.HTTP_200_OK)


@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def task_list(request):
    if request.method == 'GET':
        tasks = Task.objects.all().order_by('-created_at')
        dept = request.query_params.get('department')
        assigned_to_id = request.query_params.get('assigned_to_id')
        assigned_by_id = request.query_params.get('assigned_by_id')
        status_param = request.query_params.get('status')

        if dept and dept != 'ALL':
            tasks = tasks.filter(department__iexact=dept)
        if assigned_to_id:
            tasks = tasks.filter(assigned_to_id__iexact=assigned_to_id)
        if assigned_by_id:
            tasks = tasks.filter(assigned_by_id__iexact=assigned_by_id)
        if status_param and status_param != 'ALL':
            tasks = tasks.filter(status__iexact=status_param)

        serializer = TaskSerializer(tasks, many=True, context={'request': request})
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)

        # Enforce same-team rule in backend if both employees exist in employee_details
        by_id = (data.get('assigned_by_id') or '').strip()
        to_id = (data.get('assigned_to_id') or '').strip()
        by_emp = employee_details.objects.filter(emp_id__iexact=by_id).first()
        to_emp = employee_details.objects.filter(emp_id__iexact=to_id).first()
        if by_emp and to_emp:
            if (by_emp.emp_department or '').strip().lower() != (to_emp.emp_department or '').strip().lower():
                return Response(
                    {'error': 'Tasks can only be assigned between members of the same team.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not data.get('department'):
                data['department'] = by_emp.emp_department

        if 'attachment' in request.FILES:
            data['attachment'] = request.FILES['attachment']
            if not data.get('attachment_name'):
                data['attachment_name'] = request.FILES['attachment'].name

        serializer = TaskSerializer(data=data, context={'request': request})
        if serializer.is_valid():
            task = serializer.save()
            return Response(TaskSerializer(task, context={'request': request}).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def task_detail(request, task_identifier):
    task = None
    if str(task_identifier).isdigit():
        task = Task.objects.filter(pk=int(task_identifier)).first()
    if not task:
        task = Task.objects.filter(task_id__iexact=str(task_identifier)).first()

    if not task:
        return Response({'error': f'Task "{task_identifier}" not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(TaskSerializer(task, context={'request': request}).data)

    elif request.method in ['PUT', 'PATCH']:
        from django.utils import timezone
        if task.status == 'Closed':
            return Response(
                {'error': 'Closed tasks are locked (read-only) and cannot be edited or reopened.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        if 'attachment' in data and isinstance(data.get('attachment'), str):
            data.pop('attachment', None)

        new_status = data.get('status')
        if new_status == 'Closed':
            task.closed_at = timezone.now()
            if data.get('closed_by'):
                task.closed_by = str(data.get('closed_by')).strip()

        serializer = TaskSerializer(task, data=data, partial=True, context={'request': request})
        if serializer.is_valid():
            task = serializer.save()
            return Response(TaskSerializer(task, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        task.delete()
        return Response({'message': 'Task deleted.'}, status=status.HTTP_204_NO_CONTENT)




