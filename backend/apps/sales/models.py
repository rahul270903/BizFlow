from django.db import models
from django.conf import settings
from apps.common.models import TimeStampedModel
from apps.crm.models import Customer, Opportunity
from apps.inventory.models import Product

class SalesOrder(TimeStampedModel):
    """
    Binding commercial customer sales order.
    Originates directly or from a WON Opportunity.
    """
    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        CONFIRMED = 'CONFIRMED', 'Confirmed (Stock Reserved)'
        PARTIALLY_SHIPPED = 'PARTIALLY_SHIPPED', 'Partially Shipped'
        SHIPPED = 'SHIPPED', 'Fully Shipped'
        CANCELLED = 'CANCELLED', 'Cancelled (Stock Released)'

    so_number = models.CharField(max_length=30, unique=True, help_text="e.g. SO-2026-0001")
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name='sales_orders'
    )
    opportunity = models.OneToOneField(
        Opportunity,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sales_order'
    )
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.DRAFT
    )
    order_date = models.DateField(auto_now_add=True)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_sales_orders'
    )

    class Meta:
        db_table = 'sales_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.so_number} - {self.customer.company_name} ({self.status})"


class SalesOrderItem(TimeStampedModel):
    """
    Line items on a Sales Order.
    Snapshots unit_price at order time and tracks quantity_shipped separately.
    """
    sales_order = models.ForeignKey(
        SalesOrder,
        on_delete=models.CASCADE,
        related_name='items'
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name='so_items'
    )
    quantity_ordered = models.PositiveIntegerField(help_text="Units ordered by customer")
    quantity_shipped = models.PositiveIntegerField(default=0, help_text="Units dispatched so far")
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, help_text="Snapshot selling price at order time")
    line_total = models.DecimalField(max_digits=12, decimal_places=2, help_text="quantity_ordered * unit_price")

    class Meta:
        db_table = 'sales_order_items'
        unique_together = ('sales_order', 'product')
        ordering = ['id']

    @property
    def quantity_unshipped(self):
        return max(0, self.quantity_ordered - self.quantity_shipped)

    @property
    def is_fully_shipped(self):
        return self.quantity_shipped >= self.quantity_ordered

    def __str__(self):
        return f"{self.sales_order.so_number}: {self.product.sku} ({self.quantity_shipped}/{self.quantity_ordered})"


class Shipment(TimeStampedModel):
    """
    Physical dispatch record / packing slip for customer delivery.
    """
    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending Packing'
        DISPATCHED = 'DISPATCHED', 'Dispatched / In Transit'
        DELIVERED = 'DELIVERED', 'Delivered'

    shipment_number = models.CharField(max_length=30, unique=True, help_text="e.g. SHP-2026-0001")
    sales_order = models.ForeignKey(
        SalesOrder,
        on_delete=models.PROTECT,
        related_name='shipments'
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    carrier = models.CharField(max_length=100, default='FedEx Ground')
    tracking_number = models.CharField(max_length=100, blank=True, default='')
    shipped_at = models.DateTimeField(null=True, blank=True)
    dispatched_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='dispatched_shipments'
    )
    notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'shipments'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.shipment_number} for {self.sales_order.so_number} ({self.status})"


class ShipmentItem(TimeStampedModel):
    """
    Quantities packed and shipped per Sales Order line.
    """
    shipment = models.ForeignKey(
        Shipment,
        on_delete=models.CASCADE,
        related_name='items'
    )
    sales_order_item = models.ForeignKey(
        SalesOrderItem,
        on_delete=models.PROTECT,
        related_name='shipment_records'
    )
    quantity_shipped = models.PositiveIntegerField(help_text="Units packed in this specific dispatch")

    class Meta:
        db_table = 'shipment_items'
        unique_together = ('shipment', 'sales_order_item')

    def __str__(self):
        return f"{self.shipment.shipment_number}: {self.sales_order_item.product.sku} ({self.quantity_shipped} units)"
