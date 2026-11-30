from django.db import models
from django.conf import settings
from apps.common.models import TimeStampedModel
from apps.inventory.models import Product, Supplier

class PurchaseOrder(TimeStampedModel):
    """
    Formal procurement order placed with a Supplier to replenish inventory.
    """
    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        ORDERED = 'ORDERED', 'Ordered'
        PARTIALLY_RECEIVED = 'PARTIALLY_RECEIVED', 'Partially Received'
        RECEIVED = 'RECEIVED', 'Fully Received'
        CANCELLED = 'CANCELLED', 'Cancelled'

    po_number = models.CharField(max_length=30, unique=True, help_text="e.g. PO-2026-0001")
    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.PROTECT,
        related_name='purchase_orders'
    )
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.DRAFT
    )
    order_date = models.DateField(auto_now_add=True)
    expected_delivery_date = models.DateField(null=True, blank=True)
    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0.00,
        help_text="Server-calculated sum of all line item totals"
    )
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_purchase_orders'
    )

    class Meta:
        db_table = 'purchase_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.po_number} - {self.supplier.company_name} ({self.status})"


class PurchaseOrderItem(TimeStampedModel):
    """
    Line items on a Purchase Order.
    Crucial: Snapshots unit_cost at order time and tracks quantity_received separately.
    """
    purchase_order = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.CASCADE,
        related_name='items'
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name='po_items'
    )
    quantity_ordered = models.PositiveIntegerField(help_text="Units ordered")
    quantity_received = models.PositiveIntegerField(default=0, help_text="Units received so far")
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, help_text="Snapshot cost price at creation")
    line_total = models.DecimalField(max_digits=12, decimal_places=2, help_text="quantity_ordered * unit_cost")

    class Meta:
        db_table = 'purchase_order_items'
        unique_together = ('purchase_order', 'product')
        ordering = ['id']

    @property
    def quantity_pending(self):
        """Computed property: units remaining to be delivered."""
        return max(0, self.quantity_ordered - self.quantity_received)

    @property
    def is_fully_received(self):
        return self.quantity_received >= self.quantity_ordered

    def __str__(self):
        return f"{self.purchase_order.po_number}: {self.product.sku} ({self.quantity_received}/{self.quantity_ordered})"


class PurchaseReceipt(TimeStampedModel):
    """
    Goods Received Note (GRN) recording a physical warehouse delivery against a PO.
    Supports partial deliveries.
    """
    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        CONFIRMED = 'CONFIRMED', 'Confirmed'

    receipt_number = models.CharField(max_length=30, unique=True, help_text="e.g. GRN-2026-0001")
    purchase_order = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.PROTECT,
        related_name='receipts'
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    received_date = models.DateField(auto_now_add=True)
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='received_shipments'
    )
    notes = models.TextField(blank=True, default='')
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'purchase_receipts'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.receipt_number} for {self.purchase_order.po_number} ({self.status})"


class PurchaseReceiptItem(TimeStampedModel):
    """
    Quantities received per PO line in a specific delivery.
    """
    purchase_receipt = models.ForeignKey(
        PurchaseReceipt,
        on_delete=models.CASCADE,
        related_name='items'
    )
    purchase_order_item = models.ForeignKey(
        PurchaseOrderItem,
        on_delete=models.PROTECT,
        related_name='receipt_records'
    )
    quantity_received = models.PositiveIntegerField(help_text="Units received in this specific delivery batch")

    class Meta:
        db_table = 'purchase_receipt_items'
        unique_together = ('purchase_receipt', 'purchase_order_item')

    def __str__(self):
        return f"{self.purchase_receipt.receipt_number}: {self.purchase_order_item.product.sku} (+{self.quantity_received})"
