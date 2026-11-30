from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Product, Supplier, SupplierProduct, StockMovement
from .serializers import (
    ProductSerializer,
    SupplierSerializer,
    SupplierProductSerializer,
    StockMovementSerializer,
    StockAdjustmentSerializer
)
from .services import InventoryService
from apps.accounts.permissions import IsWarehouseManager, IsAdmin

class ProductViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for master Product catalog.
    Includes custom business action to adjust inventory counts.
    """
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    queryset = Product.objects.select_related('inventory').prefetch_related('supplier_products__supplier').all()

    @action(detail=True, methods=['post'], url_path='adjust-stock')
    def adjust_stock(self, request, pk=None):
        """
        POST /api/inventory/products/{id}/adjust-stock/
        Records a manual inventory count change and appends a StockMovement row.
        """
        product = self.get_object()
        serializer = StockAdjustmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        inventory, movement = InventoryService.adjust_stock(
            product=product,
            quantity_delta=serializer.validated_data['quantity_delta'],
            notes=serializer.validated_data['notes'],
            user=request.user
        )

        return Response({
            'message': f"Stock for '{product.sku}' successfully adjusted by {movement.quantity_delta:+d}.",
            'product_sku': product.sku,
            'quantity_on_hand': inventory.quantity_on_hand,
            'quantity_reserved': inventory.quantity_reserved,
            'quantity_available': inventory.quantity_available,
            'movement': StockMovementSerializer(movement).data
        }, status=status.HTTP_200_OK)


class SupplierViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Suppliers.
    """
    serializer_class = SupplierSerializer
    permission_classes = [IsAuthenticated]
    queryset = Supplier.objects.prefetch_related('supplied_products').all()

    def perform_create(self, serializer):
        # Auto-generate supplier_code if not supplied (e.g. SUP-0001)
        last_sup = Supplier.objects.order_by('-id').first()
        next_id = (last_sup.id + 1) if last_sup else 1
        code = f"SUP-{next_id:04d}"
        serializer.save(supplier_code=code)


class SupplierProductViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Supplier <-> Product links.
    """
    serializer_class = SupplierProductSerializer
    permission_classes = [IsAuthenticated]
    queryset = SupplierProduct.objects.select_related('supplier', 'product').all()


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only view for the immutable Stock Movement audit ledger.
    """
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated]
    queryset = StockMovement.objects.select_related('product', 'created_by').all()
