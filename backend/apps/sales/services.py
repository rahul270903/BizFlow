from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import SalesOrder, SalesOrderItem, Shipment, ShipmentItem
from apps.inventory.models import ProductInventory, StockMovement

def generate_so_number():
    last_so = SalesOrder.objects.order_by('-id').first()
    next_id = (last_so.id + 1) if last_so else 1
    return f"SO-2026-{next_id:04d}"

def generate_shp_number():
    last_shp = Shipment.objects.order_by('-id').first()
    next_id = (last_shp.id + 1) if last_shp else 1
    return f"SHP-2026-{next_id:04d}"

class SalesService:
    @staticmethod
    def confirm_sales_order(order: SalesOrder) -> SalesOrder:
        """
        Confirms a DRAFT Sales Order and atomically reserves warehouse stock.
        Prevents overselling by checking quantity_available.
        Locks inventory rows in ascending product ID order to prevent database deadlocks.
        """
        if order.status != SalesOrder.Status.DRAFT:
            raise ValidationError({'detail': f"Cannot confirm an order in '{order.status}' status. Only DRAFT orders can be confirmed."})

        if not order.items.exists():
            raise ValidationError({'detail': 'Cannot confirm an order without line items.'})

        with transaction.atomic():
            locked_order = SalesOrder.objects.select_for_update().get(id=order.id)
            items = list(locked_order.items.select_related('product').all())

            # Sort product IDs to prevent deadlock between concurrent transactions
            product_ids = sorted([item.product.id for item in items])
            inventories = {
                inv.product_id: inv
                for inv in ProductInventory.objects.filter(product_id__in=product_ids).select_for_update()
            }

            # 1. Verify availability for every line
            for item in items:
                inv = inventories.get(item.product.id)
                available = inv.quantity_available if inv else 0
                if available < item.quantity_ordered:
                    raise ValidationError({
                        'detail': f"Insufficient available stock for '{item.product.sku}'. Requested: {item.quantity_ordered}, Available: {available}."
                    })

            # 2. Reserve stock and record audit ledger
            for item in items:
                inv = inventories[item.product.id]
                inv.quantity_reserved += item.quantity_ordered
                inv.save(update_fields=['quantity_reserved', 'updated_at'])

                StockMovement.objects.create(
                    product=item.product,
                    movement_type=StockMovement.MovementType.RESERVATION,
                    quantity_delta=-item.quantity_ordered,
                    reference_type='SALES_ORDER',
                    reference_id=locked_order.id,
                    notes=f"Reserved for {locked_order.so_number} ({locked_order.customer.company_name})",
                    created_by=locked_order.created_by
                )

            locked_order.status = SalesOrder.Status.CONFIRMED
            locked_order.save(update_fields=['status', 'updated_at'])
            return locked_order

    @staticmethod
    def dispatch_shipment(order: SalesOrder, items_data: list, carrier: str, tracking_number: str, user) -> Shipment:
        """
        Dispatches goods for delivery:
        - Decrements physical on_hand AND releases quantity_reserved.
        - Logs SHIPMENT_OUT to StockMovement.
        - Updates order fulfillment progress (SHIPPED or PARTIALLY_SHIPPED).
        """
        if order.status not in (SalesOrder.Status.CONFIRMED, SalesOrder.Status.PARTIALLY_SHIPPED):
            raise ValidationError({'detail': f"Cannot dispatch shipment for order in '{order.status}' status. Order must be CONFIRMED or PARTIALLY_SHIPPED."})

        with transaction.atomic():
            locked_order = SalesOrder.objects.select_for_update().get(id=order.id)
            all_so_items = {item.id: item for item in locked_order.items.select_for_update()}

            shipment = Shipment.objects.create(
                shipment_number=generate_shp_number(),
                sales_order=locked_order,
                status=Shipment.Status.DISPATCHED,
                carrier=carrier or 'FedEx Ground',
                tracking_number=tracking_number or f"TRK-{timezone.now().strftime('%y%m%d%H%M%S')}",
                shipped_at=timezone.now(),
                dispatched_by=user
            )

            product_ids = sorted([item.product_id for item in all_so_items.values()])
            inventories = {
                inv.product_id: inv
                for inv in ProductInventory.objects.filter(product_id__in=product_ids).select_for_update()
            }

            for item_input in items_data:
                so_item_id = int(item_input['sales_order_item'])
                qty_to_ship = int(item_input['quantity_shipped'])

                if qty_to_ship <= 0:
                    continue

                so_item = all_so_items.get(so_item_id)
                if not so_item:
                    raise ValidationError({'detail': f"Order item ID {so_item_id} does not belong to {locked_order.so_number}."})

                if so_item.quantity_shipped + qty_to_ship > so_item.quantity_ordered:
                    raise ValidationError({'detail': f"Cannot over-ship {so_item.product.sku}. Ordered: {so_item.quantity_ordered}, Shipped so far: {so_item.quantity_shipped}."})

                # 1. Update SO line shipped count
                so_item.quantity_shipped += qty_to_ship
                so_item.save(update_fields=['quantity_shipped', 'updated_at'])

                # 2. Record shipment line
                ShipmentItem.objects.create(
                    shipment=shipment,
                    sales_order_item=so_item,
                    quantity_shipped=qty_to_ship
                )

                # 3. Decrement physical on_hand AND release reservation!
                inv = inventories[so_item.product_id]
                inv.quantity_on_hand -= qty_to_ship
                inv.quantity_reserved -= qty_to_ship
                inv.save(update_fields=['quantity_on_hand', 'quantity_reserved', 'updated_at'])

                # 4. Append to immutable StockMovement ledger
                StockMovement.objects.create(
                    product=so_item.product,
                    movement_type=StockMovement.MovementType.SHIPMENT_OUT,
                    quantity_delta=-qty_to_ship,
                    reference_type='SHIPMENT',
                    reference_id=shipment.id,
                    notes=f"Dispatched via {shipment.carrier} ({shipment.tracking_number}) for {locked_order.so_number}",
                    created_by=user
                )

            # Recompute SO status
            all_shipped = all(item.is_fully_shipped for item in locked_order.items.all())
            locked_order.status = SalesOrder.Status.SHIPPED if all_shipped else SalesOrder.Status.PARTIALLY_SHIPPED
            locked_order.save(update_fields=['status', 'updated_at'])

            return shipment
