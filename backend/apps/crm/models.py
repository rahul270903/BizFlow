from django.db import models
from django.conf import settings
from apps.common.models import TimeStampedModel

class Lead(TimeStampedModel):
    """
    Unvetted prospective customer or business lead.
    Flat record capturing prospect contact info and potential deal size.
    """
    class Source(models.TextChoices):
        WEBSITE = 'WEBSITE', 'Website'
        REFERRAL = 'REFERRAL', 'Referral'
        COLD_CALL = 'COLD_CALL', 'Cold Call'
        TRADE_SHOW = 'TRADE_SHOW', 'Trade Show'
        OTHER = 'OTHER', 'Other'

    class Status(models.TextChoices):
        NEW = 'NEW', 'New'
        CONTACTED = 'CONTACTED', 'Contacted'
        QUALIFIED = 'QUALIFIED', 'Qualified'
        CONVERTED = 'CONVERTED', 'Converted'
        LOST = 'LOST', 'Lost'

    full_name = models.CharField(max_length=150)
    company_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True, default='')
    source = models.CharField(max_length=30, choices=Source.choices, default=Source.WEBSITE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    estimated_value = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_leads'
    )
    converted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'leads'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.full_name} ({self.company_name}) - {self.status}"


class Customer(TimeStampedModel):
    """
    Verified B2B account / company entity that places orders and receives invoices.
    Optionally linked to the original Lead it was converted from.
    """
    customer_code = models.CharField(max_length=30, unique=True, help_text="e.g. CUST-0001")
    company_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True, help_text="Primary billing/company email")
    phone = models.CharField(max_length=20, blank=True, default='')
    billing_address = models.TextField(blank=True, default='')
    shipping_address = models.TextField(blank=True, default='')
    tax_id = models.CharField(max_length=50, blank=True, default='')
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    converted_from_lead = models.OneToOneField(
        Lead,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='converted_customer'
    )
    account_owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='owned_customers'
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'customers'
        ordering = ['company_name']

    def __str__(self):
        return f"{self.customer_code} - {self.company_name}"


class Contact(TimeStampedModel):
    """
    Individual contact person working at a Customer company.
    Enforces 1:N relationship from Customer -> Contacts.
    """
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name='contacts'
    )
    full_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True, default='')
    job_title = models.CharField(max_length=100, blank=True, default='')
    is_primary = models.BooleanField(default=False)

    class Meta:
        db_table = 'contacts'
        ordering = ['-is_primary', 'full_name']

    def __str__(self):
        return f"{self.full_name} ({self.job_title}) @ {self.customer.company_name}"


class Opportunity(TimeStampedModel):
    """
    Sales opportunity / pipeline deal linked to a Customer.
    Tracks deal stages, probability, and forecasted revenue.
    """
    class Stage(models.TextChoices):
        PROSPECTING = 'PROSPECTING', 'Prospecting'
        PROPOSAL = 'PROPOSAL', 'Proposal'
        NEGOTIATION = 'NEGOTIATION', 'Negotiation'
        WON = 'WON', 'Closed Won'
        LOST = 'LOST', 'Closed Lost'

    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name='opportunities'
    )
    title = models.CharField(max_length=200)
    stage = models.CharField(max_length=25, choices=Stage.choices, default=Stage.PROSPECTING)
    expected_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    probability = models.PositiveSmallIntegerField(default=20, help_text="Win probability percentage (0-100)")
    expected_close_date = models.DateField()
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='owned_opportunities'
    )
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'opportunities'
        ordering = ['-expected_close_date']

    def __str__(self):
        return f"{self.title} - ${self.expected_amount} ({self.stage})"
