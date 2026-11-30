from rest_framework import serializers
from .models import PurchaseOrder, PurchaseOrderItem, PurchaseReceipt, PurchaseReceiptItem
from apps.inventory.serializers import SupplierSerializer, ProductSerializer

class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    quantity_pending = serializers.IntegerField(read_only=True)
    is_fully_received = serializers.BooleanField(read_only=True)

    class Meta:
        model = PurchaseOrderItem
        fields = [
            'id',
            'product',
            'product_sku',
            'product_name',
            'quantity_ordered',
            'quantity_received',
            'quantity_pending',
            'is_fully_received',
            'unit_cost',
            'line_total'
        ]
        read_only_fields = ['id', 'quantity_received', 'line_total']


class PurchaseOrderSerializer(serializers.ModelSerializer):
    items = PurchaseOrderItemSerializer(many=True, required=False)
    supplier_name = serializers.CharField(source='supplier.company_name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = [
            'id',
            'po_number',
            'supplier',
            'supplier_name',
            'status',
            'order_date',
            'expected_delivery_date',
            'total_amount',
            'notes',
            'created_by',
            'created_by_name',
            'items',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'po_number', 'status', 'total_amount', 'created_at', 'updated_at']

    def create(self, validated_data):
        # Remove nested reverse relation 'items' from validated_data before creating PO
        validated_data.pop('items', None)
        items_data = self.context['request'].data.get('items', [])
        if not items_data:
            raise serializers.ValidationError({'items': 'A Purchase Order must contain at least one line item.'})

        # Generate sequential PO number (PO-2026-0001)
        last_po = PurchaseOrder.objects.order_by('-id').first()
        next_id = (last_po.id + 1) if last_po else 1
        po_number = f"PO-2026-{next_id:04d}"

        po = PurchaseOrder.objects.create(
            po_number=po_number,
            created_by=self.context['request'].user,
            **validated_data
        )

        total_amount = 0
        from apps.inventory.models import Product
        for item_data in items_data:
            product = Product.objects.get(id=item_data['product'])
            qty = int(item_data['quantity_ordered'])
            cost = float(item_data.get('unit_cost', product.cost_price))
            line_tot = qty * cost
            total_amount += line_tot

            PurchaseOrderItem.objects.create(
                purchase_order=po,
                product=product,
                quantity_ordered=qty,
                quantity_received=0,
                unit_cost=cost,
                line_total=line_tot
            )

        po.total_amount = total_amount
        po.save(update_fields=['total_amount'])
        return po


class PurchaseReceiptItemSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='purchase_order_item.product.sku', read_only=True)
    product_name = serializers.CharField(source='purchase_order_item.product.name', read_only=True)

    class Meta:
        model = PurchaseReceiptItem
        fields = [
            'id',
            'purchase_order_item',
            'product_sku',
            'product_name',
            'quantity_received'
        ]
        read_only_fields = ['id']


class PurchaseReceiptSerializer(serializers.ModelSerializer):
    items = PurchaseReceiptItemSerializer(many=True, read_only=True)
    po_number = serializers.CharField(source='purchase_order.po_number', read_only=True)
    supplier_name = serializers.CharField(source='purchase_order.supplier.company_name', read_only=True)
    received_by_name = serializers.CharField(source='received_by.get_full_name', read_only=True)

    class Meta:
        model = PurchaseReceipt
        fields = [
            'id',
            'receipt_number',
            'purchase_order',
            'po_number',
            'supplier_name',
            'status',
            'received_date',
            'received_by',
            'received_by_name',
            'notes',
            'confirmed_at',
            'items',
            'created_at'
        ]
        read_only_fields = ['id', 'receipt_number', 'status', 'confirmed_at', 'created_at']


class ConfirmReceiptSerializer(serializers.Serializer):
    """
    Validates receiving payload: array of { po_item_id: X, quantity_received: Y }
    """
    items = serializers.ListField(
        child=serializers.DictField(),
        allow_empty=False,
        help_text="List of items with 'purchase_order_item' and 'quantity_received'"
    )
    notes = serializers.CharField(required=False, allow_blank=True, default='')
