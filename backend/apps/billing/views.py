from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Invoice, Payment
from .serializers import (
    InvoiceSerializer,
    PaymentSerializer,
    RecordPaymentSerializer
)
from .services import BillingService
from apps.sales.models import SalesOrder

class InvoiceViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Invoices, plus custom actions:
    - generate_from_order (creates invoice from SO)
    - record_payment (applies installment payment)
    """
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]
    queryset = Invoice.objects.select_related('customer', 'sales_order', 'created_by').prefetch_related('payments').all()

    @action(detail=False, methods=['post'], url_path='generate-from-order')
    def generate_from_order(self, request):
        """
        POST /api/billing/invoices/generate-from-order/
        Workflow Action: Generates an Invoice from a confirmed or shipped SalesOrder.
        """
        so_id = request.data.get('sales_order_id')
        if not so_id:
            return Response({'detail': 'sales_order_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        order = SalesOrder.objects.get(id=so_id)
        invoice = BillingService.generate_invoice(order=order, user=request.user)

        return Response({
            'message': f"Invoice '{invoice.invoice_number}' issued for Sales Order '{order.so_number}'.",
            'invoice': InvoiceSerializer(invoice).data
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='record-payment')
    def record_payment(self, request, pk=None):
        """
        POST /api/billing/invoices/{id}/record-payment/
        Workflow Action: Applies payment installment towards an invoice.
        """
        invoice = self.get_object()
        serializer = RecordPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payment = BillingService.record_payment(
            invoice=invoice,
            amount=float(serializer.validated_data['amount']),
            payment_method=serializer.validated_data['payment_method'],
            payment_reference=serializer.validated_data.get('payment_reference', ''),
            notes=serializer.validated_data.get('notes', ''),
            user=request.user
        )

        invoice.refresh_from_db()
        return Response({
            'message': f"Payment of ${payment.amount} recorded! Invoice balance updated.",
            'payment': PaymentSerializer(payment).data,
            'invoice': InvoiceSerializer(invoice).data
        }, status=status.HTTP_201_CREATED)


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for Payments audit trail.
    """
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    queryset = Payment.objects.select_related('invoice__customer', 'recorded_by').all()
