from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import PurchaseOrder, PurchaseOrderItem, PurchaseReceipt
from .serializers import (
    PurchaseOrderSerializer,
    PurchaseOrderItemSerializer,
    PurchaseReceiptSerializer,
    ConfirmReceiptSerializer
)
from .services import PurchasingService

class PurchaseOrderViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Purchase Orders, plus workflow actions 'submit' and 'receive_goods'.
    """
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated]
    queryset = PurchaseOrder.objects.select_related('supplier', 'created_by').prefetch_related('items__product').all()

    @action(detail=True, methods=['post'], url_path='submit')
    def submit(self, request, pk=None):
        """
        POST /api/purchasing/purchase-orders/{id}/submit/
        Workflow Action: DRAFT -> ORDERED
        """
        po = self.get_object()
        po = PurchasingService.submit_purchase_order(po)
        return Response({
            'message': f"Purchase Order '{po.po_number}' submitted successfully to '{po.supplier.company_name}'.",
            'purchase_order': PurchaseOrderSerializer(po).data
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='receive-goods')
    def receive_goods(self, request, pk=None):
        """
        POST /api/purchasing/purchase-orders/{id}/receive-goods/
        Workflow Action: Inbound Goods Receiving (GRN)
        Atomically updates on-hand stock and logs StockMovement ledger entry.
        """
        po = self.get_object()
        serializer = ConfirmReceiptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        receipt = PurchasingService.receive_goods(
            po=po,
            items_data=serializer.validated_data['items'],
            notes=serializer.validated_data.get('notes', ''),
            user=request.user
        )

        # Refresh PO
        po.refresh_from_db()

        return Response({
            'message': f"Receipt '{receipt.receipt_number}' confirmed! Stock updated.",
            'receipt': PurchaseReceiptSerializer(receipt).data,
            'purchase_order': PurchaseOrderSerializer(po).data
        }, status=status.HTTP_201_CREATED)


class PurchaseReceiptViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for Goods Received Notes (GRN).
    """
    serializer_class = PurchaseReceiptSerializer
    permission_classes = [IsAuthenticated]
    queryset = PurchaseReceipt.objects.select_related('purchase_order__supplier', 'received_by').prefetch_related('items__purchase_order_item__product').all()
