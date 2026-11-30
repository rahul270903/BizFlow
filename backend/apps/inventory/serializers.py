from rest_framework import serializers
from .models import Product, ProductInventory, Supplier, SupplierProduct, StockMovement
from apps.accounts.serializers import UserSerializer

class ProductInventorySerializer(serializers.ModelSerializer):
    quantity_available = serializers.IntegerField(read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = ProductInventory
        fields = [
            'id',
            'quantity_on_hand',
            'quantity_reserved',
            'quantity_available',
            'reorder_level',
            'is_low_stock',
            'updated_at'
        ]
        read_only_fields = ['id', 'quantity_reserved', 'updated_at']


class SupplierProductSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.company_name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = SupplierProduct
        fields = [
            'id',
            'supplier',
            'supplier_name',
            'product',
            'product_sku',
            'product_name',
            'supplier_sku',
            'supplier_unit_cost',
            'lead_time_days',
            'is_preferred',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ProductSerializer(serializers.ModelSerializer):
    inventory = ProductInventorySerializer(read_only=True)
    supplier_links = SupplierProductSerializer(source='supplier_products', many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id',
            'sku',
            'name',
            'description',
            'category',
            'unit_of_measure',
            'unit_price',
            'cost_price',
            'is_active',
            'inventory',
            'supplier_links',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class SupplierSerializer(serializers.ModelSerializer):
    supplied_products_count = serializers.IntegerField(source='supplied_products.count', read_only=True)

    class Meta:
        model = Supplier
        fields = [
            'id',
            'supplier_code',
            'company_name',
            'contact_name',
            'email',
            'phone',
            'address',
            'payment_terms_days',
            'is_active',
            'supplied_products_count',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'supplier_code', 'created_at', 'updated_at']


class StockMovementSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)

    class Meta:
        model = StockMovement
        fields = [
            'id',
            'product',
            'product_sku',
            'product_name',
            'movement_type',
            'quantity_delta',
            'reference_type',
            'reference_id',
            'notes',
            'created_by',
            'created_by_name',
            'created_at'
        ]
        read_only_fields = fields


class StockAdjustmentSerializer(serializers.Serializer):
    """
    Validates manual stock adjustment requests.
    """
    quantity_delta = serializers.IntegerField(
        required=True,
        help_text="Signed delta (+15 to add stock, -5 to write off damaged stock)"
    )
    notes = serializers.CharField(
        required=True,
        allow_blank=False,
        help_text="Reason for the adjustment (e.g. Annual physical count variance, damaged stock)"
    )

    def validate_quantity_delta(self, value):
        if value == 0:
            raise serializers.ValidationError("Quantity delta cannot be 0.")
        return value
