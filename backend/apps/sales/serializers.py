from rest_framework import serializers
from .models import SalesOrder, SalesOrderItem, Shipment, ShipmentItem
from apps.inventory.models import Product

class SalesOrderItemSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    quantity_unshipped = serializers.IntegerField(read_only=True)
    is_fully_shipped = serializers.BooleanField(read_only=True)

    class Meta:
        model = SalesOrderItem
        fields = [
            'id',
            'product',
            'product_sku',
            'product_name',
            'quantity_ordered',
            'quantity_shipped',
            'quantity_unshipped',
            'is_fully_shipped',
            'unit_price',
            'line_total'
        ]
        read_only_fields = ['id', 'quantity_shipped', 'line_total']


class SalesOrderSerializer(serializers.ModelSerializer):
    items = SalesOrderItemSerializer(many=True, required=False)
    customer_name = serializers.CharField(source='customer.company_name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)

    class Meta:
        model = SalesOrder
        fields = [
            'id',
            'so_number',
            'customer',
            'customer_name',
            'opportunity',
            'status',
            'order_date',
            'subtotal',
            'tax_amount',
            'total_amount',
            'notes',
            'created_by',
            'created_by_name',
            'items',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'so_number', 'status', 'subtotal', 'tax_amount', 'total_amount', 'created_at', 'updated_at']

    def create(self, validated_data):
        validated_data.pop('items', None)
        items_data = self.context['request'].data.get('items', [])
        if not items_data:
            raise serializers.ValidationError({'items': 'A Sales Order must contain at least one line item.'})

        from .services import generate_so_number
        po_number = generate_so_number()

        order = SalesOrder.objects.create(
            so_number=po_number,
            created_by=self.context['request'].user,
            **validated_data
        )

        subtotal = 0
        for item_data in items_data:
            product = Product.objects.get(id=item_data['product'])
            qty = int(item_data['quantity_ordered'])
            price = float(item_data.get('unit_price', product.unit_price))
            line_tot = qty * price
            subtotal += line_tot

            SalesOrderItem.objects.create(
                sales_order=order,
                product=product,
                quantity_ordered=qty,
                quantity_shipped=0,
                unit_price=price,
                line_total=line_tot
            )

        order.subtotal = subtotal
        order.tax_amount = round(subtotal * 0.08, 2) # Standard 8% tax
        order.total_amount = order.subtotal + order.tax_amount
        order.save(update_fields=['subtotal', 'tax_amount', 'total_amount'])
        return order


class ShipmentItemSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='sales_order_item.product.sku', read_only=True)
    product_name = serializers.CharField(source='sales_order_item.product.name', read_only=True)

    class Meta:
        model = ShipmentItem
        fields = [
            'id',
            'sales_order_item',
            'product_sku',
            'product_name',
            'quantity_shipped'
        ]
        read_only_fields = ['id']


class ShipmentSerializer(serializers.ModelSerializer):
    items = ShipmentItemSerializer(many=True, read_only=True)
    so_number = serializers.CharField(source='sales_order.so_number', read_only=True)
    customer_name = serializers.CharField(source='sales_order.customer.company_name', read_only=True)
    dispatched_by_name = serializers.CharField(source='dispatched_by.get_full_name', read_only=True)

    class Meta:
        model = Shipment
        fields = [
            'id',
            'shipment_number',
            'sales_order',
            'so_number',
            'customer_name',
            'status',
            'carrier',
            'tracking_number',
            'shipped_at',
            'dispatched_by',
            'dispatched_by_name',
            'notes',
            'items',
            'created_at'
        ]
        read_only_fields = ['id', 'shipment_number', 'status', 'shipped_at', 'created_at']


class DispatchShipmentSerializer(serializers.Serializer):
    carrier = serializers.CharField(required=False, default='FedEx Ground')
    tracking_number = serializers.CharField(required=False, allow_blank=True, default='')
    items = serializers.ListField(
        child=serializers.DictField(),
        allow_empty=False,
        help_text="List of items with 'sales_order_item' and 'quantity_shipped'"
    )
