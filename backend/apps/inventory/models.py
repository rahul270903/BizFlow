from django.db import models
from django.conf import settings
from apps.common.models import TimeStampedModel

class Product(TimeStampedModel):
    """
    Master product catalog entity storing static and commercial attributes.
    """
    sku = models.CharField(max_length=50, unique=True, help_text="Stock Keeping Unit (e.g. SKU-MON-27)")
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    category = models.CharField(max_length=100)
    unit_of_measure = models.CharField(max_length=20, default='PCS')
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, help_text="Standard selling price")
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, help_text="Standard purchase cost")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'products'
        ordering = ['sku']

    def __str__(self):
        return f"{self.sku} - {self.name}"


class ProductInventory(models.Model):
    """
    Operational stock counters separated 1:1 from Product to avoid locking
    the product catalog table during high-concurrency order processing.
    """
    product = models.OneToOneField(
        Product,
        on_delete=models.PROTECT,
        related_name='inventory',
        db_column='product_id'
    )
    quantity_on_hand = models.PositiveIntegerField(default=0, help_text="Physical units in warehouse")
    quantity_reserved = models.PositiveIntegerField(default=0, help_text="Units committed to confirmed orders")
    reorder_level = models.PositiveIntegerField(default=10, help_text="Minimum threshold before reorder alert")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'product_inventory'
        verbose_name_plural = 'Product Inventories'

    @property
    def quantity_available(self):
        """Computed property: physically available stock to promise."""
        return max(0, self.quantity_on_hand - self.quantity_reserved)

    @property
    def is_low_stock(self):
        """True if on-hand quantity is at or below reorder threshold."""
        return self.quantity_on_hand <= self.reorder_level

    def __str__(self):
        return f"Inventory for {self.product.sku}: On Hand={self.quantity_on_hand}, Reserved={self.quantity_reserved}"


class Supplier(TimeStampedModel):
    """
    Vendors and manufacturers supplying inventory products.
    """
    supplier_code = models.CharField(max_length=30, unique=True, help_text="e.g. SUP-0001")
    company_name = models.CharField(max_length=200)
    contact_name = models.CharField(max_length=150, blank=True, default='')
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True, default='')
    address = models.TextField(blank=True, default='')
    payment_terms_days = models.PositiveSmallIntegerField(default=30, help_text="Net payment terms (e.g. 30 days)")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'suppliers'
        ordering = ['company_name']

    def __str__(self):
        return f"{self.supplier_code} - {self.company_name}"


class SupplierProduct(TimeStampedModel):
    """
    Explicit M:N junction table between Suppliers and Products.
    Stores relationship-specific data (vendor SKU, negotiated cost, lead time).
    """
    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.CASCADE,
        related_name='supplied_products'
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='supplier_products'
    )
    supplier_sku = models.CharField(max_length=60, blank=True, default='', help_text="Vendor's internal part #")
    supplier_unit_cost = models.DecimalField(max_digits=12, decimal_places=2, help_text="Contracted vendor cost")
    lead_time_days = models.PositiveSmallIntegerField(default=7, help_text="Delivery lead time in days")
    is_preferred = models.BooleanField(default=False)

    class Meta:
        db_table = 'supplier_products'
        unique_together = ('supplier', 'product')
        ordering = ['supplier_unit_cost']

    def __str__(self):
        return f"{self.supplier.company_name} -> {self.product.sku} (${self.supplier_unit_cost})"


class StockMovement(models.Model):
    """
    Immutable audit ledger of every inventory change.
    Never update or delete rows in this table!
    """
    class MovementType(models.TextChoices):
        PURCHASE_RECEIPT = 'PURCHASE_RECEIPT', 'Purchase Receipt (Goods In)'
        RESERVATION = 'RESERVATION', 'Reservation (Order Confirmed)'
        RELEASE_RESERVATION = 'RELEASE_RESERVATION', 'Release Reservation (Order Cancelled)'
        SHIPMENT_OUT = 'SHIPMENT_OUT', 'Shipment Dispatch (Goods Out)'
        ADJUSTMENT = 'ADJUSTMENT', 'Manual Inventory Count Adjustment'

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name='stock_movements'
    )
    movement_type = models.CharField(max_length=30, choices=MovementType.choices)
    quantity_delta = models.IntegerField(help_text="Signed delta (+50 for inbound, -10 for outbound)")
    reference_type = models.CharField(max_length=30, help_text="Source doc: PURCHASE_RECEIPT, SALES_ORDER, MANUAL")
    reference_id = models.BigIntegerField(null=True, blank=True, help_text="ID of source document")
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='recorded_stock_movements'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'stock_movements'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.created_at.strftime('%Y-%m-%d %H:%M')}: {self.product.sku} ({self.movement_type}: {self.quantity_delta:+d})"
