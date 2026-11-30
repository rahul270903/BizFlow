from django.core.management.base import BaseCommand
from django.db import transaction
from apps.accounts.models import User, EmployeeProfile

class Command(BaseCommand):
    help = 'Seeds initial test users across all 5 BizFlow RBAC roles.'

    def handle(self, *args, **options):
        self.stdout.write("Seeding BizFlow test accounts...")

        users_data = [
            {
                'username': 'admin',
                'email': 'admin@bizflow.local',
                'first_name': 'System',
                'last_name': 'Administrator',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'emp_code': 'EMP-ADM-001',
                'dept': 'Executive',
                'job': 'Platform Administrator'
            },
            {
                'username': 'sales_rep',
                'email': 'sales@bizflow.local',
                'first_name': 'Alice',
                'last_name': 'Walker',
                'role': User.Role.SALES_REP,
                'is_staff': False,
                'is_superuser': False,
                'emp_code': 'EMP-SLS-001',
                'dept': 'Sales',
                'job': 'Account Executive'
            },
            {
                'username': 'purchasing_user',
                'email': 'purchasing@bizflow.local',
                'first_name': 'Bob',
                'last_name': 'Vance',
                'role': User.Role.PURCHASING_OFFICER,
                'is_staff': False,
                'is_superuser': False,
                'emp_code': 'EMP-PUR-001',
                'dept': 'Procurement',
                'job': 'Purchasing Specialist'
            },
            {
                'username': 'warehouse_user',
                'email': 'warehouse@bizflow.local',
                'first_name': 'Charlie',
                'last_name': 'Bucket',
                'role': User.Role.WAREHOUSE_MANAGER,
                'is_staff': False,
                'is_superuser': False,
                'emp_code': 'EMP-LOG-001',
                'dept': 'Logistics',
                'job': 'Warehouse Supervisor'
            },
            {
                'username': 'finance_user',
                'email': 'finance@bizflow.local',
                'first_name': 'Diana',
                'last_name': 'Prince',
                'role': User.Role.FINANCE,
                'is_staff': False,
                'is_superuser': False,
                'emp_code': 'EMP-FIN-001',
                'dept': 'Finance',
                'job': 'Billing Specialist'
            },
        ]

        default_password = 'Password123!'

        with transaction.atomic():
            for item in users_data:
                user, created = User.objects.get_or_create(
                    username=item['username'],
                    defaults={
                        'email': item['email'],
                        'first_name': item['first_name'],
                        'last_name': item['last_name'],
                        'role': item['role'],
                        'is_staff': item['is_staff'],
                        'is_superuser': item['is_superuser'],
                    }
                )

                if created:
                    user.set_password(default_password)
                    user.save()

                    EmployeeProfile.objects.create(
                        user=user,
                        employee_code=item['emp_code'],
                        department=item['dept'],
                        job_title=item['job'],
                        phone='+1-555-0100'
                    )
                    self.stdout.write(self.style.SUCCESS(f"  [+] Created user: {user.username} ({user.role})"))
                else:
                    self.stdout.write(self.style.WARNING(f"  [-] User already exists: {user.username}"))

        self.stdout.write(self.style.SUCCESS("\nSeeding complete! Default password for all seed accounts is: Password123!"))
