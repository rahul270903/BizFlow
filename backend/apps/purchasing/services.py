from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import PurchaseOrder, PurchaseOrderItem, PurchaseReceipt, PurchaseReceiptItem
from apps.inventory.models import ProductInventory, StockMovement

def generate_grn_number():
    last_grn = PurchaseReceipt.objects.order_by('-id').first()
    next_id = (last_grn.id + 1) if last_grn else 1
    return f"GRN-2026-{next_id:04d}"

class PurchasingService:
    @staticmethod
    def submit_purchase_order(po: PurchaseOrder) -> PurchaseOrder:
        """
        Transitions Purchase Order from DRAFT to ORDERED.
        Locks order lines and ensures items exist.
        """
        if po.status != PurchaseOrder.Status.DRAFT:
            raise ValidationError({'detail': f"Cannot submit a PO in '{po.status}' status. Only DRAFT orders can be submitted."})

        if not po.items.exists():
            raise ValidationError({'detail': 'Cannot submit an empty Purchase Order without items.'})

        po.status = PurchaseOrder.Status.ORDERED
        po.save(update_fields=['status', 'updated_at'])
        return po

    @staticmethod
    def receive_goods(po: PurchaseOrder, items_data: list, notes: str, user) -> PurchaseReceipt:
        """
        Atomically records physical delivery of goods against an ORDERED or PARTIALLY_RECEIVED PO.
        - Verifies that delivery does not exceed quantity_pending.
        - Increments ProductInventory.quantity_on_hand.
        - Appends an immutable PURCHASE_RECEIPT row in stock_movements.
        - Updates po_item.quantity_received.
        - Recomputes PO status (RECEIVED or PARTIALLY_RECEIVED).
        Wrapped in @transaction.atomic with row-level locks.
        """
        if po.status not in (PurchaseOrder.Status.ORDERED, PurchaseOrder.Status.PARTIALLY_RECEIVED):
            raise ValidationError({
                'detail': f"Cannot receive goods for PO '{po.po_number}' with status '{po.status}'. Must be ORDERED or PARTIALLY_RECEIVED."
            })

        with transaction.atomic():
            # 1. Lock PO row
            locked_po = PurchaseOrder.objects.select_for_update().get(id=po.id)

            receipt = PurchaseReceipt.objects.create(
                receipt_number=generate_grn_number(),
                purchase_order=locked_po,
                status=PurchaseReceipt.Status.CONFIRMED,
                received_by=user,
                notes=notes,
                confirmed_at=timezone.now()
            )

            all_po_items = {item.id: item for item in locked_po.items.select_for_update()}

            for item_input in items_data:
                po_item_id = int(item_input['purchase_order_item'])
                qty_received = int(item_input['quantity_received'])

                if qty_received <= 0:
                    continue

                po_item = all_po_items.get(po_item_id)
                if not po_item:
                    raise ValidationError({'detail': f"PO Item ID {po_item_id} does not belong to PO {locked_po.po_number}."})

                # Check for over-receiving
                if po_item.quantity_received + qty_received > po_item.quantity_ordered:
                    excess = (po_item.quantity_received + qty_received) - po_item.quantity_ordered
                    raise ValidationError({
                        'detail': f"Over-receiving prevented for {po_item.product.sku}. Ordered: {po_item.quantity_ordered}, Already Received: {po_item.quantity_received}, Attempted to Receive: {qty_received} (Exceeds by {excess} units)."
                    })

                # 2. Update po_item cumulative received quantity
                po_item.quantity_received += qty_received
                po_item.save(update_fields=['quantity_received', 'updated_at'])

                # 3. Create receipt item
                PurchaseReceiptItem.objects.create(
                    purchase_receipt=receipt,
                    purchase_order_item=po_item,
                    quantity_received=qty_received
                )

                # 4. Lock & update warehouse physical stock
                inv = ProductInventory.objects.select_for_update().get(product=po_item.product)
                inv.quantity_on_hand += qty_received
                inv.save(update_fields=['quantity_on_hand', 'updated_at'])

                # 5. Append to immutable StockMovement audit ledger
                StockMovement.objects.create(
                    product=po_item.product,
                    movement_type=StockMovement.MovementType.PURCHASE_RECEIPT,
                    quantity_delta=qty_received,
                    reference_type='PURCHASE_RECEIPT',
                    reference_id=receipt.id,
                    notes=f"Inbound Goods Receipt {receipt.receipt_number} from PO {locked_po.po_number}",
                    created_by=user
                )

            # 6. Recompute PO status
            all_fulfilled = all(item.is_fully_received for item in locked_po.items.all())
            locked_po.status = PurchaseOrder.Status.RECEIVED if all_fulfilled else PurchaseOrder.Status.PARTIALLY_RECEIVED
            locked_po.save(update_fields=['status', 'updated_at'])

            return receipt
