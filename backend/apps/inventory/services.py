from django.db import transaction
from rest_framework.exceptions import ValidationError
from .models import Product, ProductInventory, StockMovement

class InventoryService:
    @staticmethod
    def adjust_stock(product: Product, quantity_delta: int, notes: str, user) -> tuple[ProductInventory, StockMovement]:
        """
        Manually adjust stock for a product, updating quantity_on_hand and
        recording an immutable StockMovement entry.
        Wrapped in @transaction.atomic with row locking.
        """
        with transaction.atomic():
            # 1. Lock the inventory row using SELECT FOR UPDATE
            inventory = ProductInventory.objects.select_for_update().get(product=product)

            new_on_hand = inventory.quantity_on_hand + quantity_delta

            # Business Rule: On-hand stock cannot be negative
            if new_on_hand < 0:
                raise ValidationError({
                    'quantity_delta': f"Cannot adjust by {quantity_delta}. Current on hand is {inventory.quantity_on_hand}, which would result in negative stock ({new_on_hand})."
                })

            # Business Rule: On-hand cannot drop below committed reservations
            if new_on_hand < inventory.quantity_reserved:
                raise ValidationError({
                    'quantity_delta': f"Cannot reduce stock to {new_on_hand}. {inventory.quantity_reserved} units are already reserved for confirmed customer orders."
                })

            # 2. Update physical on-hand quantity
            inventory.quantity_on_hand = new_on_hand
            inventory.save(update_fields=['quantity_on_hand', 'updated_at'])

            # 3. Create immutable StockMovement ledger entry
            movement = StockMovement.objects.create(
                product=product,
                movement_type=StockMovement.MovementType.ADJUSTMENT,
                quantity_delta=quantity_delta,
                reference_type='MANUAL_ADJUSTMENT',
                reference_id=None,
                notes=notes,
                created_by=user
            )

            return inventory, movement
