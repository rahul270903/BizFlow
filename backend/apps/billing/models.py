from django.db import models
from django.conf import settings
from apps.common.models import TimeStampedModel
from apps.crm.models import Customer
from apps.sales.models import SalesOrder

class Invoice(TimeStampedModel):
    """
    Financial demand for payment issued to the Customer for an order.
    """
    class Status(models.TextChoices):
        ISSUED = 'ISSUED', 'Issued (Payment Pending)'
        PARTIALLY_PAID = 'PARTIALLY_PAID', 'Partially Paid'
        PAID = 'PAID', 'Fully Paid'
        VOID = 'VOID', 'Void / Cancelled'

    invoice_number = models.CharField(max_length=30, unique=True, help_text="e.g. INV-2026-0001")
    sales_order = models.ForeignKey(
        SalesOrder,
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.ISSUED)
    issue_date = models.DateField(auto_now_add=True)
    due_date = models.DateField(help_text="Payment deadline")
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, help_text="Total amount billed")
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0.00, help_text="Cumulative payments received")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_invoices'
    )

    class Meta:
        db_table = 'invoices'
        ordering = ['-created_at']

    @property
    def balance_due(self):
        return max(0, self.total_amount - self.amount_paid)

    @property
    def is_fully_paid(self):
        return self.amount_paid >= self.total_amount

    def __str__(self):
        return f"{self.invoice_number} - {self.customer.company_name} (${self.amount_paid}/${self.total_amount})"


class Payment(TimeStampedModel):
    """
    Payment receipts applied to an Invoice (supports partial installments).
    """
    class PaymentMethod(models.TextChoices):
        BANK_TRANSFER = 'BANK_TRANSFER', 'Bank Wire Transfer'
        CARD = 'CARD', 'Credit / Debit Card'
        CHECK = 'CHECK', 'Business Check'
        CASH = 'CASH', 'Cash'

    payment_reference = models.CharField(max_length=60, unique=True, help_text="Bank transaction ref / check #")
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.PROTECT,
        related_name='payments'
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2, help_text="Payment installment amount")
    payment_method = models.CharField(max_length=25, choices=PaymentMethod.choices, default=PaymentMethod.BANK_TRANSFER)
    payment_date = models.DateField(auto_now_add=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='recorded_payments'
    )
    notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'payments'
        ordering = ['-payment_date']

    def __str__(self):
        return f"{self.payment_reference}: ${self.amount} via {self.payment_method} on {self.invoice.invoice_number}"
