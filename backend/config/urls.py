from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('apps.accounts.urls')),
    path('api/common/', include('apps.common.urls')),
    path('api/crm/', include('apps.crm.urls')),
    path('api/inventory/', include('apps.inventory.urls')),
    path('api/purchasing/', include('apps.purchasing.urls')),
    path('api/sales/', include('apps.sales.urls')),
    path('api/billing/', include('apps.billing.urls')),
]
