from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SalesOrderViewSet, ShipmentViewSet

router = DefaultRouter()
router.register(r'sales-orders', SalesOrderViewSet, basename='sales-order')
router.register(r'shipments', ShipmentViewSet, basename='shipment')

urlpatterns = [
    path('', include(router.urls)),
]
