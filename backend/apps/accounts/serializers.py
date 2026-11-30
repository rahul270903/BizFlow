from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, EmployeeProfile

class EmployeeProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for the EmployeeProfile model.
    Nested inside UserSerializer to provide complete profile information.
    """
    class Meta:
        model = EmployeeProfile
        fields = ['id', 'employee_code', 'department', 'phone', 'job_title', 'hired_date']


class UserSerializer(serializers.ModelSerializer):
    """
    Serializer for the User model, including the nested 1:1 EmployeeProfile.
    """
    employee_profile = EmployeeProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'employee_profile',
            'date_joined'
        ]
        read_only_fields = ['id', 'date_joined']


class AdminUserManageSerializer(serializers.ModelSerializer):
    """
    Allows Admins to create users, assign RBAC roles, toggle active status,
    and manage linked 1:1 EmployeeProfile fields.
    """
    employee_code = serializers.CharField(write_only=True, required=False, allow_blank=True)
    department = serializers.CharField(write_only=True, required=False, default='General')
    job_title = serializers.CharField(write_only=True, required=False, allow_blank=True, default='')
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True, default='')
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    employee_profile = EmployeeProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'password',
            'employee_code',
            'department',
            'job_title',
            'phone',
            'employee_profile',
            'date_joined',
            'last_login',
        ]
        read_only_fields = ['id', 'date_joined', 'last_login']

    def create(self, validated_data):
        emp_code = validated_data.pop('employee_code', '')
        dept = validated_data.pop('department', 'General')
        job_title = validated_data.pop('job_title', '')
        phone = validated_data.pop('phone', '')
        password = validated_data.pop('password', 'Password123!')

        user = User.objects.create_user(password=password, **validated_data)
        if not emp_code:
            emp_code = f"EMP-{user.id:04d}"
        EmployeeProfile.objects.create(
            user=user,
            employee_code=emp_code,
            department=dept,
            job_title=job_title,
            phone=phone,
        )
        return user

    def update(self, instance, validated_data):
        emp_code = validated_data.pop('employee_code', None)
        dept = validated_data.pop('department', None)
        job_title = validated_data.pop('job_title', None)
        phone = validated_data.pop('phone', None)
        password = validated_data.pop('password', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()

        profile, _ = EmployeeProfile.objects.get_or_create(
            user=instance,
            defaults={
                'employee_code': emp_code or f"EMP-{instance.id:04d}",
                'department': dept or 'General',
            },
        )
        if emp_code is not None:
            profile.employee_code = emp_code
        if dept is not None:
            profile.department = dept
        if job_title is not None:
            profile.job_title = job_title
        if phone is not None:
            profile.phone = phone
        profile.save()
        return instance


class SelfProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False)
    last_name = serializers.CharField(max_length=150, required=False)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=8)


class BizFlowTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT serializer that injects user metadata directly into the JWT payload
    and the login response body.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Custom claims added to the JWT payload
        token['username'] = user.username
        token['email'] = user.email
        token['role'] = user.role
        token['full_name'] = user.get_full_name() or user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)

        # Also return user info directly in the JSON response on login
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'role': self.user.role,
            'full_name': self.user.get_full_name() or self.user.username,
        }
        return data
