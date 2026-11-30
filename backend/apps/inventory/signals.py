from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Product, ProductInventory

@receiver(post_save, sender=Product)
def create_product_inventory(sender, instance, created, **kwargs):
    """
    Ensures that every newly created Product automatically has a corresponding
    ProductInventory row with 0 initial stock.
    """
    if created:
        ProductInventory.objects.get_or_create(product=instance)
