from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, F, Q
from decimal import Decimal

from apps.crm.models import Lead, Customer, Opportunity
from apps.inventory.models import Product, ProductInventory
from apps.purchasing.models import PurchaseOrder
from apps.sales.models import SalesOrder
from apps.billing.models import Invoice, Payment

class DashboardKPIView(APIView):
    """
    GET /api/common/dashboard-kpis/
    Aggregates high-level business intelligence across all 5 BizFlow modules
    in optimized SQL aggregation queries.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # 1. CRM Metrics
        total_leads = Lead.objects.count()
        converted_leads = Lead.objects.filter(status=Lead.Status.CONVERTED).count()
        lead_conv_rate = round((converted_leads / total_leads * 100), 1) if total_leads > 0 else 0
        total_customers = Customer.objects.filter(is_active=True).count()

        open_deals = Opportunity.objects.filter(stage__in=['PROSPECTING', 'PROPOSAL', 'NEGOTIATION'])
        pipeline_value = open_deals.aggregate(total=Sum('expected_amount'))['total'] or Decimal('0.00')

        # 2. Inventory Metrics
        total_products = Product.objects.filter(is_active=True).count()
        inv_aggregates = ProductInventory.objects.aggregate(
            total_on_hand=Sum('quantity_on_hand'),
            total_reserved=Sum('quantity_reserved')
        )
        total_on_hand = inv_aggregates['total_on_hand'] or 0
        total_reserved = inv_aggregates['total_reserved'] or 0
        total_available = max(0, total_on_hand - total_reserved)

        low_stock_count = ProductInventory.objects.filter(quantity_on_hand__lte=F('reorder_level')).count()

        # 3. Procurement Metrics (Inbound)
        pending_pos = PurchaseOrder.objects.filter(status__in=[PurchaseOrder.Status.ORDERED, PurchaseOrder.Status.PARTIALLY_RECEIVED])
        pending_pos_count = pending_pos.count()
        committed_procurement_val = pending_pos.aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')

        # 4. Sales & Fulfillment (Outbound)
        pending_fulfillment_orders = SalesOrder.objects.filter(status__in=[SalesOrder.Status.CONFIRMED, SalesOrder.Status.PARTIALLY_SHIPPED])
        pending_fulfillment_count = pending_fulfillment_orders.count()

        # 5. Billing & Accounts Receivable (Finance)
        unpaid_invoices = Invoice.objects.filter(status__in=[Invoice.Status.ISSUED, Invoice.Status.PARTIALLY_PAID])
        total_receivables = sum(inv.balance_due for inv in unpaid_invoices)
        total_revenue_collected = Payment.objects.aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        return Response({
            'crm': {
                'total_leads': total_leads,
                'converted_leads': converted_leads,
                'lead_conv_rate': lead_conv_rate,
                'total_customers': total_customers,
                'pipeline_value': pipeline_value,
                'open_deals_count': open_deals.count()
            },
            'inventory': {
                'total_products': total_products,
                'total_on_hand': total_on_hand,
                'total_reserved': total_reserved,
                'total_available': total_available,
                'low_stock_count': low_stock_count
            },
            'procurement': {
                'pending_pos_count': pending_pos_count,
                'committed_procurement_val': committed_procurement_val
            },
            'sales': {
                'pending_fulfillment_count': pending_fulfillment_count
            },
            'finance': {
                'total_receivables': total_receivables,
                'total_revenue_collected': total_revenue_collected,
                'open_invoices_count': unpaid_invoices.count()
            }
        })
