from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import SalesOrder, Shipment
from .serializers import (
    SalesOrderSerializer,
    ShipmentSerializer,
    DispatchShipmentSerializer
)
from .services import SalesService

class SalesOrderViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Sales Orders, plus actions:
    - confirm (reserves stock)
    - dispatch_shipment (dispatches goods, decrements on_hand + reserved)
    """
    serializer_class = SalesOrderSerializer
    permission_classes = [IsAuthenticated]
    queryset = SalesOrder.objects.select_related('customer', 'created_by').prefetch_related('items__product').all()

    @action(detail=True, methods=['post'], url_path='confirm')
    def confirm(self, request, pk=None):
        """
        POST /api/sales/sales-orders/{id}/confirm/
        Workflow Action: Checks available stock & reserves units atomically.
        """
        order = self.get_object()
        order = SalesService.confirm_sales_order(order)
        return Response({
            'message': f"Sales Order '{order.so_number}' confirmed! Stock reserved.",
            'sales_order': SalesOrderSerializer(order).data
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='dispatch-shipment')
    def dispatch_shipment(self, request, pk=None):
        """
        POST /api/sales/sales-orders/{id}/dispatch-shipment/
        Workflow Action: Dispatches shipment, deducts physical stock and releases reservation.
        """
        order = self.get_object()
        serializer = DispatchShipmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        shipment = SalesService.dispatch_shipment(
            order=order,
            items_data=serializer.validated_data['items'],
            carrier=serializer.validated_data.get('carrier', 'FedEx Ground'),
            tracking_number=serializer.validated_data.get('tracking_number', ''),
            user=request.user
        )

        order.refresh_from_db()
        return Response({
            'message': f"Shipment '{shipment.shipment_number}' dispatched! Warehouse stock updated.",
            'shipment': ShipmentSerializer(shipment).data,
            'sales_order': SalesOrderSerializer(order).data
        }, status=status.HTTP_201_CREATED)


class ShipmentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for Shipments.
    """
    serializer_class = ShipmentSerializer
    permission_classes = [IsAuthenticated]
    queryset = Shipment.objects.select_related('sales_order__customer', 'dispatched_by').prefetch_related('items__sales_order_item__product').all()
