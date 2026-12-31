import os
from django.conf import settings
from django.db import models
from django.core.validators import RegexValidator
from django.contrib.auth.hashers import make_password, check_password
from django.db.models.signals import post_save
from django.dispatch import receiver

# Create your models here.

def remove_emp_files_in_dir(subdir, emp_id, prefix):
    target_dir = os.path.join(settings.MEDIA_ROOT, subdir)
    if os.path.exists(target_dir):
        for f in os.listdir(target_dir):
            if f.startswith(f"{emp_id}_{prefix}"):
                try:
                    os.remove(os.path.join(target_dir, f))
                except OSError:
                    pass

def employee_profile_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    emp_id = getattr(instance, 'emp_id', None)
    if not emp_id and hasattr(instance, 'employee') and instance.employee:
        emp_id = instance.employee.emp_id
    if not emp_id:
        last_emp = employee_details.objects.all().order_by('id').last()
        if last_emp and last_emp.emp_id:
            try:
                numeric_part = int(last_emp.emp_id.replace('TW', ''))
                emp_id = f"TW{numeric_part + 1:04d}"
            except ValueError:
                emp_id = "TW0001"
        else:
            emp_id = "TW0001"
        instance.emp_id = emp_id
    remove_emp_files_in_dir("employee_profiles", emp_id, "profile")
    return f"employee_profiles/{emp_id}_profile{ext}"

def bank_passbook_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    emp_id = getattr(instance, 'emp_id', None) or (instance.employee.emp_id if getattr(instance, 'employee', None) else "EMP")
    remove_emp_files_in_dir("employee_documents/passbook", emp_id, "bank_passbook")
    return f"employee_documents/passbook/{emp_id}_bank_passbook{ext}"

def aadhar_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    emp_id = getattr(instance, 'emp_id', None) or (instance.employee.emp_id if getattr(instance, 'employee', None) else "EMP")
    remove_emp_files_in_dir("employee_documents/aadhar", emp_id, "aadhar")
    return f"employee_documents/aadhar/{emp_id}_aadhar{ext}"

def pan_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    emp_id = getattr(instance, 'emp_id', None) or (instance.employee.emp_id if getattr(instance, 'employee', None) else "EMP")
    remove_emp_files_in_dir("employee_documents/pan", emp_id, "pan")
    return f"employee_documents/pan/{emp_id}_pan{ext}"

def uan_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    emp_id = getattr(instance, 'emp_id', None) or (instance.employee.emp_id if getattr(instance, 'employee', None) else "EMP")
    remove_emp_files_in_dir("employee_documents/uan", emp_id, "uan")
    return f"employee_documents/uan/{emp_id}_uan{ext}"

class employee_details(models.Model):
    emp_id = models.CharField(max_length=20, unique=True, blank=True, editable=False)
    emp_firstname = models.CharField(max_length=100)
    emp_lastname = models.CharField(max_length=100)
    emp_official_email = models.EmailField(unique=True)
    emp_phone = models.CharField(max_length=10, unique=True, validators=[
            RegexValidator(
                regex=r'^\d{10}$',
                message="Phone number must be exactly 10 digits."
            )
        ])
    emp_department = models.CharField(max_length=100, blank=True, null=True)
    emp_designation = models.TextField(blank=True, null=True)
    emp_profile_picture = models.ImageField(upload_to=employee_profile_upload_path, blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def save(self, *args, **kwargs):
        if not self.emp_id:
            last_emp = employee_details.objects.all().order_by('id').last()
            if last_emp and last_emp.emp_id:
                try:
                    numeric_part = int(last_emp.emp_id.replace('TW', ''))
                    self.emp_id = f"TW{numeric_part + 1:04d}"
                except ValueError:
                    self.emp_id = "TW0001"
            else:
                self.emp_id = "TW0001"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.emp_id} - {self.emp_firstname} {self.emp_lastname}"

class employee_login(models.Model):
    employee = models.OneToOneField(
        employee_details,
        on_delete=models.CASCADE,
        related_name='login_account'
    )
    emp_id = models.CharField(max_length=20, unique=True, blank=True)
    emp_fullname = models.CharField(max_length=200, blank=True)
    emp_official_email = models.EmailField(unique=True)
    emp_phone = models.CharField(max_length=15, blank=True)
    emp_department = models.CharField(max_length=100, blank=True, null=True)
    emp_designation = models.TextField(blank=True, null=True)
    emp_profile = models.ImageField(upload_to=employee_profile_upload_path, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    emp_password = models.CharField(max_length=128)
    must_change_password = models.BooleanField(default=True)

    def set_password(self, raw_password):
        self.emp_password = make_password(raw_password)

    def check_password(self, raw_password):
        return check_password(raw_password, self.emp_password)

    def reset_to_default_password(self, default_password="Welcome123"):
        self.emp_password = make_password(default_password)
        self.must_change_password = True
        self.save()

    def sync_from_employee(self):
        if self.employee:
            self.emp_id = self.employee.emp_id
            self.emp_fullname = f"{self.employee.emp_firstname} {self.employee.emp_lastname}".strip()
            self.emp_official_email = self.employee.emp_official_email
            self.emp_phone = self.employee.emp_phone
            self.emp_department = self.employee.emp_department
            self.emp_designation = self.employee.emp_designation
            self.emp_profile = self.employee.emp_profile_picture
            self.is_active = self.employee.is_active

    def save(self, *args, **kwargs):
        if self.employee:
            self.sync_from_employee()
        if not self.emp_password:
            self.emp_password = make_password("Welcome123")
            self.must_change_password = True
        elif not self.emp_password.startswith(('pbkdf2_sha256$', 'argon2', 'bcrypt')):
            self.emp_password = make_password(self.emp_password)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.emp_id} - {self.emp_official_email}"


@receiver(post_save, sender=employee_details)
def create_or_update_employee_related_records(sender, instance, created, **kwargs):
    if created:
        login_obj = employee_login(
            employee=instance,
            emp_password=make_password("Welcome123"),
            must_change_password=True,
        )
        login_obj.sync_from_employee()
        login_obj.save()

        personal_obj = employee_personal_details(employee=instance)
        personal_obj.sync_from_employee()
        personal_obj.save()

        account_obj = employee_account_details(employee=instance)
        account_obj.sync_from_employee()
        account_obj.save()
    else:
        login_obj, _ = employee_login.objects.get_or_create(
            employee=instance,
            defaults={
                'emp_password': make_password("Welcome123"),
                'must_change_password': True,
            }
        )
        login_obj.sync_from_employee()
        login_obj.save()

        personal_obj, _ = employee_personal_details.objects.get_or_create(employee=instance)
        personal_obj.sync_from_employee()
        personal_obj.save()

        account_obj, _ = employee_account_details.objects.get_or_create(employee=instance)
        account_obj.sync_from_employee()
        account_obj.save()


class employee_personal_details(models.Model):
    employee = models.OneToOneField(
        employee_details,
        on_delete=models.CASCADE,
        related_name='personal_details'
    )
    emp_id = models.CharField(max_length=20, unique=True, blank=True)
    emp_full_name = models.CharField(max_length=200, blank=True)
    gender = models.CharField(max_length=20, blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    blood_group = models.CharField(max_length=20, blank=True, null=True)
    height = models.CharField(max_length=20, blank=True, null=True, help_text="e.g. 175 cm")
    weight = models.CharField(max_length=20, blank=True, null=True, help_text="e.g. 70 kg")
    father_name = models.CharField(max_length=150, blank=True, null=True)
    mother_name = models.CharField(max_length=150, blank=True, null=True)
    marital_status = models.CharField(max_length=50, blank=True, null=True)
    spouse_name = models.CharField(max_length=150, blank=True, null=True, help_text="Spouse (Husband / Wife) Name")
    religion = models.CharField(max_length=50, blank=True, null=True)
    nationality = models.CharField(max_length=50, default='Indian', blank=True, null=True)
    international_employee = models.BooleanField(default=False)
    physically_challenged = models.BooleanField(default=False)
    identification_mark = models.CharField(max_length=255, blank=True, null=True)
    current_address = models.TextField(blank=True, null=True)
    permanent_address = models.TextField(blank=True, null=True)
    emergency_contact_number = models.CharField(max_length=15, blank=True, null=True)
    education_details = models.TextField(blank=True, null=True, help_text="Degree, Institution, Year, etc.")
    is_submitted = models.BooleanField(default=False)

    def sync_from_employee(self):
        if self.employee:
            self.emp_id = self.employee.emp_id
            self.emp_full_name = f"{self.employee.emp_firstname} {self.employee.emp_lastname}".strip()

    def save(self, *args, **kwargs):
        if self.employee:
            self.sync_from_employee()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.emp_id} - {self.emp_full_name} (Personal Details)"


class employee_account_details(models.Model):
    BANK_TYPE_CHOICES = [
        ('Savings', 'Savings'),
        ('Current', 'Current'),
        ('Salary', 'Salary'),
    ]

    employee = models.OneToOneField(
        employee_details,
        on_delete=models.CASCADE,
        related_name='account_details'
    )
    emp_id = models.CharField(max_length=20, unique=True, blank=True)
    name_in_bank = models.CharField(max_length=150, blank=True, null=True)
    bank_name = models.CharField(max_length=150, blank=True, null=True)
    bank_branch = models.CharField(max_length=150, blank=True, null=True)
    bank_account_number = models.CharField(max_length=50, blank=True, null=True)
    bank_ifsc = models.CharField(max_length=20, blank=True, null=True)
    bank_type = models.CharField(max_length=20, choices=BANK_TYPE_CHOICES, default='Savings', blank=True, null=True)
    uan_number = models.CharField(max_length=30, blank=True, null=True)
    pf_join_date = models.DateField(blank=True, null=True)
    pf_number = models.CharField(max_length=50, blank=True, null=True)
    pan_card_number = models.CharField(max_length=20, blank=True, null=True)
    name_in_pan_card = models.CharField(max_length=150, blank=True, null=True)
    aadhar_card_no = models.CharField(max_length=20, blank=True, null=True)
    name_in_aadhar_card = models.CharField(max_length=150, blank=True, null=True)
    bank_passbook_copy = models.FileField(upload_to=bank_passbook_upload_path, blank=True, null=True)
    aadhar_copy = models.FileField(upload_to=aadhar_upload_path, blank=True, null=True)
    pan_copy = models.FileField(upload_to=pan_upload_path, blank=True, null=True)
    uan_card_copy = models.FileField(upload_to=uan_upload_path, blank=True, null=True)
    bank_is_verified = models.BooleanField(default=False)
    aadhar_is_verified = models.BooleanField(default=False)
    pan_is_verified = models.BooleanField(default=False)
    uan_is_verified = models.BooleanField(default=False)
    is_submitted = models.BooleanField(default=False)

    def sync_from_employee(self):
        if self.employee:
            self.emp_id = self.employee.emp_id

    def save(self, *args, **kwargs):
        if self.employee:
            self.sync_from_employee()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.emp_id} - Bank & Account Details"


def ticket_attachment_upload_path(instance, filename):
    return f"ticket_attachments/{filename}"


class Ticket(models.Model):
    ticket_id = models.CharField(max_length=30, unique=True, blank=True)
    emp_id = models.CharField(max_length=30, default='TW0001')
    emp_name = models.CharField(max_length=150, default='Employee')
    emp_email = models.CharField(max_length=150, blank=True, null=True)
    emp_department = models.CharField(max_length=100, blank=True, null=True, default='General')
    target_department = models.CharField(max_length=100, default='IT')
    category = models.CharField(max_length=150, default='General Query')
    priority = models.CharField(max_length=50, default='Medium', blank=True, null=True)
    subject = models.CharField(max_length=255)
    description = models.TextField()
    attachment = models.FileField(upload_to=ticket_attachment_upload_path, blank=True, null=True)
    attachment_name = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=50, default='Open', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(blank=True, null=True)
    closed_at = models.DateTimeField(blank=True, null=True)
    closed_by = models.CharField(max_length=150, blank=True, null=True)
    resolution_notes = models.TextField(blank=True, null=True)



    def save(self, *args, **kwargs):
        if not self.ticket_id:
            import datetime
            year = datetime.datetime.now().year
            last_ticket = Ticket.objects.filter(ticket_id__startswith=f"TCK-{year}-").order_by('id').last()
            if last_ticket and last_ticket.ticket_id:
                try:
                    num = int(last_ticket.ticket_id.split('-')[-1])
                    self.ticket_id = f"TCK-{year}-{num + 1:04d}"
                except (ValueError, IndexError):
                    self.ticket_id = f"TCK-{year}-{Ticket.objects.count() + 1:04d}"
            else:
                total = Ticket.objects.count() + 1
                self.ticket_id = f"TCK-{year}-{total:04d}"

        if self.attachment and not self.attachment_name:
            import os
            self.attachment_name = os.path.basename(self.attachment.name)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.ticket_id} - {self.subject} ({self.status})"


def leave_attachment_upload_path(instance, filename):
    return f"leave_attachments/{filename}"


DEFAULT_LEAVE_TYPES = [
    ("Loss Of Pay", 0.0),
    ("Casual Leave", 11.0),
    ("Comp - Off", 0.0),
    ("On Duty", 0.0),
    ("Sick Leave", 5.0),
    ("Work From Home", 0.0),
    ("Marriage Leave", 0.0),
    ("Special Leave", 0.0),
    ("Bereavement Leave", 0.0),
]


class LeaveBalance(models.Model):
    emp_id = models.CharField(max_length=30)
    year = models.IntegerField(default=2026)
    leave_type = models.CharField(max_length=80)
    granted = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    consumed = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('emp_id', 'year', 'leave_type')
        ordering = ['id']

    @property
    def balance(self):
        rem = float(self.granted) - float(self.consumed)
        return max(0.0, round(rem, 1))

    @classmethod
    def ensure_defaults_for_employee(cls, emp_id, year):
        existing = {lb.leave_type: lb for lb in cls.objects.filter(emp_id=emp_id, year=year)}
        created_any = False
        for ltype, default_granted in DEFAULT_LEAVE_TYPES:
            if ltype not in existing:
                cls.objects.create(
                    emp_id=emp_id,
                    year=year,
                    leave_type=ltype,
                    granted=default_granted,
                    consumed=0,
                )
                created_any = True
        return cls.objects.filter(emp_id=emp_id, year=year).order_by('id')

    def __str__(self):
        return f"{self.emp_id} ({self.year}) - {self.leave_type}: {self.balance}/{self.granted}"


class LeaveApplication(models.Model):
    leave_id = models.CharField(max_length=30, unique=True, blank=True)
    emp_id = models.CharField(max_length=30, default='TW0001')
    emp_name = models.CharField(max_length=150, default='Employee')
    emp_email = models.CharField(max_length=150, blank=True, null=True)
    emp_department = models.CharField(max_length=100, blank=True, null=True, default='General')
    leave_type = models.CharField(max_length=80)
    from_date = models.DateField()
    from_session = models.CharField(max_length=20, default='Session 1')
    to_date = models.DateField()
    to_session = models.CharField(max_length=20, default='Session 2')
    days = models.DecimalField(max_digits=5, decimal_places=1, default=1.0)
    applying_to = models.CharField(max_length=150, blank=True, null=True)
    applying_to_emp_id = models.CharField(max_length=30, blank=True, null=True)
    cc_to = models.TextField(blank=True, null=True)
    contact_details = models.CharField(max_length=150, blank=True, null=True)
    reason = models.TextField()
    attachment = models.FileField(upload_to=leave_attachment_upload_path, blank=True, null=True)
    attachment_name = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=30, default='Pending')
    reviewed_by = models.CharField(max_length=150, blank=True, null=True)
    reviewed_at = models.DateTimeField(blank=True, null=True)
    review_remarks = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.leave_id:
            import datetime
            year = datetime.datetime.now().year
            last_leave = LeaveApplication.objects.filter(leave_id__startswith=f"LV-{year}-").order_by('id').last()
            if last_leave and last_leave.leave_id:
                try:
                    num = int(last_leave.leave_id.split('-')[-1])
                    self.leave_id = f"LV-{year}-{num + 1:04d}"
                except (ValueError, IndexError):
                    self.leave_id = f"LV-{year}-{LeaveApplication.objects.count() + 1:04d}"
            else:
                self.leave_id = f"LV-{year}-{LeaveApplication.objects.count() + 1:04d}"

        if self.attachment and not self.attachment_name:
            self.attachment_name = os.path.basename(self.attachment.name)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.leave_id} - {self.emp_name} ({self.leave_type} - {self.status})"


DEFAULT_ANNUAL_HOLIDAYS = [
    (1, 1, "New Year's Day", "Public Holiday"),
    (1, 26, "Republic Day", "National Holiday"),
    (5, 1, "May Day", "Public Holiday"),
    (8, 15, "Independence Day", "National Holiday"),
    (9, 14, "Vinayakar Chathurthi", "Festival Holiday"),
    (10, 2, "Gandhi Jayanthi", "National Holiday"),
    (10, 19, "Ayudha Pooja", "Festival Holiday"),
    (11, 7, "Diwali", "Festival Holiday"),
    (11, 9, "Diwali", "Festival Holiday"),
]


class Holiday(models.Model):
    year = models.IntegerField(default=2026)
    date = models.DateField()
    name = models.CharField(max_length=150)
    holiday_type = models.CharField(max_length=80, default='Public Holiday', blank=True)

    class Meta:
        ordering = ['date']
        unique_together = ('date', 'name')

    @classmethod
    def ensure_defaults_for_year(cls, year):
        target_year = int(year)
        if not cls.objects.filter(year=target_year).exists():
            import datetime
            for month, day, name, htype in DEFAULT_ANNUAL_HOLIDAYS:
                d = datetime.date(target_year, month, day)
                cls.objects.get_or_create(
                    year=target_year,
                    date=d,
                    name=name,
                    defaults={'holiday_type': htype},
                )
        return cls.objects.filter(year=target_year).order_by('date')

    def save(self, *args, **kwargs):
        if self.date:
            self.year = self.date.year
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.date} - {self.name}"


class AttendanceLog(models.Model):
    emp_id = models.CharField(max_length=30)
    emp_name = models.CharField(max_length=150, default='Employee')
    emp_department = models.CharField(max_length=100, blank=True, null=True, default='General')
    date = models.DateField()
    login_time = models.DateTimeField(blank=True, null=True)
    logout_time = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=30, default='Not Signed In')

    class Meta:
        unique_together = ('emp_id', 'date')
        ordering = ['-date', '-login_time']

    def __str__(self):
        return f"{self.emp_id} - {self.date} ({self.status})"


def task_attachment_upload_path(instance, filename):
    return f"task_attachments/{filename}"


class Task(models.Model):
    task_id = models.CharField(max_length=30, unique=True, blank=True)
    department = models.CharField(max_length=100, default='General')
    assigned_by_id = models.CharField(max_length=30)
    assigned_by_name = models.CharField(max_length=150, default='Employee')
    assigned_to_id = models.CharField(max_length=30)
    assigned_to_name = models.CharField(max_length=150, default='Employee')
    priority = models.CharField(max_length=30, default='Medium')
    due_date = models.DateField(blank=True, null=True)
    title = models.CharField(max_length=255)
    description = models.TextField()
    attachment = models.FileField(upload_to=task_attachment_upload_path, blank=True, null=True)
    attachment_name = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=30, default='Open')
    completion_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(blank=True, null=True)
    closed_by = models.CharField(max_length=150, blank=True, null=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.task_id:
            import datetime
            year = datetime.datetime.now().year
            last_task = Task.objects.filter(task_id__startswith=f"TSK-{year}-").order_by('id').last()
            if last_task and last_task.task_id:
                try:
                    num = int(last_task.task_id.split('-')[-1])
                    self.task_id = f"TSK-{year}-{num + 1:04d}"
                except (ValueError, IndexError):
                    self.task_id = f"TSK-{year}-{Task.objects.count() + 1:04d}"
            else:
                self.task_id = f"TSK-{year}-{Task.objects.count() + 1:04d}"

        if self.attachment and not self.attachment_name:
            self.attachment_name = os.path.basename(self.attachment.name)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.task_id} - {self.title} ({self.status})"




