from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    BizFlowTokenObtainPairView,
    BizFlowTokenRefreshView,
    CurrentUserView,
    ChangePasswordView,
    PermissionsMatrixView,
    AdminUserViewSet,
)

router = DefaultRouter()
router.register(r'users', AdminUserViewSet, basename='admin-user')

urlpatterns = [
    path('auth/login/', BizFlowTokenObtainPairView.as_view(), name='auth-login'),
    path('auth/refresh/', BizFlowTokenRefreshView.as_view(), name='auth-refresh'),
    path('auth/me/', CurrentUserView.as_view(), name='auth-me'),
    path('auth/change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('auth/permissions-matrix/', PermissionsMatrixView.as_view(), name='auth-permissions-matrix'),
    path('', include(router.urls)),
]
