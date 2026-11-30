from rest_framework import permissions

class IsAdmin(permissions.BasePermission):
    """Allows access only to users with the ADMIN role or superusers."""
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role == 'ADMIN' or request.user.is_superuser)
        )

class IsSalesRep(permissions.BasePermission):
    """Allows access to Sales Representatives and Admins."""
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role in ('SALES_REP', 'ADMIN') or request.user.is_superuser)
        )

class IsPurchasingOfficer(permissions.BasePermission):
    """Allows access to Purchasing Officers and Admins."""
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role in ('PURCHASING_OFFICER', 'ADMIN') or request.user.is_superuser)
        )

class IsWarehouseManager(permissions.BasePermission):
    """Allows access to Warehouse Managers and Admins."""
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role in ('WAREHOUSE_MANAGER', 'ADMIN') or request.user.is_superuser)
        )

class IsFinance(permissions.BasePermission):
    """Allows access to Finance users and Admins."""
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role in ('FINANCE', 'ADMIN') or request.user.is_superuser)
        )
