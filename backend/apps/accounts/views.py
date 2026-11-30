from rest_framework import status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .models import User, EmployeeProfile
from .permissions import IsAdmin
from .serializers import (
    BizFlowTokenObtainPairSerializer,
    UserSerializer,
    AdminUserManageSerializer,
    SelfProfileUpdateSerializer,
    ChangePasswordSerializer,
)

ROLE_PERMISSIONS_MATRIX = [
    {
        'role': 'ADMIN',
        'label': 'Administrator',
        'description': 'Full unrestricted system access including User & Access Control.',
        'modules': {
            'dashboard': 'Full',
            'crm': 'Full',
            'inventory': 'Full',
            'purchasing': 'Full',
            'sales': 'Full',
            'billing': 'Full',
            'settings': 'Full (User & Role Admin)',
        },
    },
    {
        'role': 'SALES_REP',
        'label': 'Sales Representative',
        'description': 'Manages assigned leads, customers, opportunities, and sales orders.',
        'modules': {
            'dashboard': 'KPI Summary',
            'crm': 'Read & Write (Own/Unassigned)',
            'inventory': 'Read Only',
            'purchasing': 'None',
            'sales': 'Create & Confirm Orders',
            'billing': 'Read Only',
            'settings': 'Own Profile',
        },
    },
    {
        'role': 'PURCHASING_OFFICER',
        'label': 'Purchasing Officer',
        'description': 'Manages suppliers, product catalog, and inbound purchase orders.',
        'modules': {
            'dashboard': 'KPI Summary',
            'crm': 'None',
            'inventory': 'Catalog & Suppliers',
            'purchasing': 'Create & Submit POs',
            'sales': 'None',
            'billing': 'None',
            'settings': 'Own Profile',
        },
    },
    {
        'role': 'WAREHOUSE_MANAGER',
        'label': 'Warehouse Manager',
        'description': 'Handles physical stock adjustments, goods receipts, and shipments.',
        'modules': {
            'dashboard': 'KPI Summary',
            'crm': 'Shipping Read Only',
            'inventory': 'Full Stock & Adjustments',
            'purchasing': 'Confirm Goods Receipts (GRN)',
            'sales': 'Dispatch Shipments',
            'billing': 'None',
            'settings': 'Own Profile',
        },
    },
    {
        'role': 'FINANCE',
        'label': 'Finance & Billing',
        'description': 'Generates customer invoices, records payments, and monitors receivables.',
        'modules': {
            'dashboard': 'KPI Summary',
            'crm': 'Read Only',
            'inventory': 'Read Only',
            'purchasing': 'Read Only',
            'sales': 'Read Only',
            'billing': 'Full (Invoices & Payments)',
            'settings': 'Own Profile',
        },
    },
]


class BizFlowTokenObtainPairView(TokenObtainPairView):
    """
    POST /api/auth/login/
    Takes username and password; returns JWT access + refresh tokens and user metadata.
    """
    serializer_class = BizFlowTokenObtainPairSerializer


class BizFlowTokenRefreshView(TokenRefreshView):
    """
    POST /api/auth/refresh/
    Takes refresh token; returns fresh access token.
    """
    pass


class CurrentUserView(APIView):
    """
    GET /api/auth/me/
    PATCH /api/auth/me/
    Returns or updates the authenticated user's profile and employee info.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = SelfProfileUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = request.user
        if 'first_name' in data:
            user.first_name = data['first_name']
        if 'last_name' in data:
            user.last_name = data['last_name']
        user.save(update_fields=['first_name', 'last_name'])

        if 'phone' in data:
            profile, _ = EmployeeProfile.objects.get_or_create(
                user=user,
                defaults={'employee_code': f"EMP-{user.id:04d}", 'department': 'General'},
            )
            profile.phone = data['phone']
            profile.save(update_fields=['phone'])

        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """
    POST /api/auth/change-password/
    Allows any authenticated user to update their password.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data['current_password']):
            raise ValidationError({'current_password': 'Current password is incorrect.'})

        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'message': 'Password updated successfully.'}, status=status.HTTP_200_OK)


class PermissionsMatrixView(APIView):
    """
    GET /api/auth/permissions-matrix/
    Returns the RBAC role-to-module access matrix for monitoring and transparency.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(ROLE_PERMISSIONS_MATRIX, status=status.HTTP_200_OK)


class AdminUserViewSet(viewsets.ModelViewSet):
    """
    Admin-only ViewSet to list users, provision new accounts, change RBAC roles,
    and activate/deactivate access.
    """
    serializer_class = AdminUserManageSerializer
    permission_classes = [IsAdmin]
    queryset = User.objects.select_related('employee_profile').order_by('id')

    def perform_update(self, serializer):
        target_user = self.get_object()
        new_active = serializer.validated_data.get('is_active', target_user.is_active)
        if target_user.id == self.request.user.id and not new_active:
            raise ValidationError({'is_active': 'You cannot deactivate your own Admin account.'})
        serializer.save()
