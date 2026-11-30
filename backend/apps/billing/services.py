from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError
from .models import Invoice, Payment
from apps.sales.models import SalesOrder

def generate_inv_number():
    last_inv = Invoice.objects.order_by('-id').first()
    next_id = (last_inv.id + 1) if last_inv else 1
    return f"INV-2026-{next_id:04d}"

class BillingService:
    @staticmethod
    def generate_invoice(order: SalesOrder, user) -> Invoice:
        """
        Generates an Invoice for a confirmed or shipped SalesOrder.
        """
        if order.status in (SalesOrder.Status.DRAFT, SalesOrder.Status.CANCELLED):
            raise ValidationError({'detail': f"Cannot invoice an order with status '{order.status}'. Must be CONFIRMED or SHIPPED."})

        # Check if already fully invoiced
        existing = Invoice.objects.filter(sales_order=order, status__in=[Invoice.Status.ISSUED, Invoice.Status.PARTIALLY_PAID, Invoice.Status.PAID]).first()
        if existing:
            raise ValidationError({'detail': f"An active invoice '{existing.invoice_number}' already exists for this order."})

        invoice = Invoice.objects.create(
            invoice_number=generate_inv_number(),
            sales_order=order,
            customer=order.customer,
            status=Invoice.Status.ISSUED,
            due_date=timezone.now().date() + timedelta(days=30),
            total_amount=order.total_amount,
            amount_paid=Decimal('0.00'),
            created_by=user
        )
        return invoice

    @staticmethod
    def record_payment(invoice: Invoice, amount: Decimal, payment_method: str, payment_reference: str, notes: str, user) -> Payment:
        """
        Records a payment installment against an Invoice.
        Updates amount_paid and recomputes status (PARTIALLY_PAID or PAID).
        """
        if invoice.status in (Invoice.Status.PAID, Invoice.Status.VOID):
            raise ValidationError({'detail': f"Cannot apply payment to invoice with status '{invoice.status}'."})

        amount = Decimal(str(amount))
        if amount <= Decimal('0.00'):
            raise ValidationError({'amount': 'Payment amount must be greater than 0.'})

        with transaction.atomic():
            locked_invoice = Invoice.objects.select_for_update().get(id=invoice.id)

            if locked_invoice.amount_paid + amount > locked_invoice.total_amount:
                excess = (locked_invoice.amount_paid + amount) - locked_invoice.total_amount
                raise ValidationError({
                    'detail': f"Payment amount ${amount} exceeds remaining balance (${locked_invoice.balance_due}) by ${excess}."
                })

            payment = Payment.objects.create(
                payment_reference=payment_reference or f"PAY-{timezone.now().strftime('%y%m%d%H%M%S')}",
                invoice=locked_invoice,
                amount=amount,
                payment_method=payment_method,
                notes=notes,
                recorded_by=user
            )

            locked_invoice.amount_paid += amount
            if locked_invoice.amount_paid >= locked_invoice.total_amount:
                locked_invoice.status = Invoice.Status.PAID
            else:
                locked_invoice.status = Invoice.Status.PARTIALLY_PAID

            locked_invoice.save(update_fields=['amount_paid', 'status', 'updated_at'])
            return payment
