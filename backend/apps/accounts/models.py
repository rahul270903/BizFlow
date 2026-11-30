from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    """
    Custom user model for BizFlow authentication and primary RBAC role assignment.
    """
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'Admin'
        SALES_REP = 'SALES_REP', 'Sales Rep'
        PURCHASING_OFFICER = 'PURCHASING_OFFICER', 'Purchasing Officer'
        WAREHOUSE_MANAGER = 'WAREHOUSE_MANAGER', 'Warehouse Manager'
        FINANCE = 'FINANCE', 'Finance'

    email = models.EmailField(unique=True, help_text="Unique business email address used for login and notifications.")
    role = models.CharField(
        max_length=30,
        choices=Role.choices,
        default=Role.SALES_REP,
        help_text="Primary RBAC role controlling module authorization."
    )

    class Meta:
        db_table = 'users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"


class EmployeeProfile(models.Model):
    """
    Operational employee metadata linked 1:1 with User.
    Separates HR/operational records from authentication credentials.
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='employee_profile',
        db_column='user_id'
    )
    employee_code = models.CharField(max_length=20, unique=True, help_text="Unique employee identifier (e.g. EMP-001)")
    department = models.CharField(max_length=50, help_text="e.g. Sales, Purchasing, Logistics, Finance")
    phone = models.CharField(max_length=20, blank=True, default='')
    job_title = models.CharField(max_length=100, blank=True, default='')
    hired_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'employee_profiles'
        verbose_name = 'Employee Profile'
        verbose_name_plural = 'Employee Profiles'

    def __str__(self):
        return f"{self.employee_code} - {self.user.get_full_name() or self.user.username}"
