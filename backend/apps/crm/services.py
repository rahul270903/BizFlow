from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import Lead, Customer, Contact, Opportunity

def generate_customer_code():
    """
    Generates a sequential human-readable customer code (e.g. CUST-0001, CUST-0002).
    """
    last_customer = Customer.objects.order_by('-id').first()
    next_id = (last_customer.id + 1) if last_customer else 1
    return f"CUST-{next_id:04d}"

class LeadService:
    @staticmethod
    def convert_lead(lead: Lead, validated_data: dict, current_user):
        """
        Atomically converts a Lead into a Customer, creates a primary Contact,
        and optionally creates an initial Opportunity deal.
        Wrapped in @transaction.atomic for ACID guarantee.
        """
        # Business Rule 1: Cannot convert an already converted lead
        if lead.status == Lead.Status.CONVERTED:
            raise ValidationError({'detail': 'This lead has already been converted into a customer.'})

        # Business Rule 2: Cannot convert a lost lead without qualifying first
        if lead.status == Lead.Status.LOST:
            raise ValidationError({'detail': 'Cannot convert a lost lead. Please reactivate or qualify it first.'})

        with transaction.atomic():
            # 1. Lock the lead row for update to prevent concurrent double-conversion
            locked_lead = Lead.objects.select_for_update().get(id=lead.id)

            if locked_lead.status == Lead.Status.CONVERTED:
                raise ValidationError({'detail': 'This lead has already been converted.'})

            # Check if customer with this email already exists
            customer_email = locked_lead.email.strip().lower()
            if Customer.objects.filter(email=customer_email).exists():
                raise ValidationError({
                    'email': f"A customer with email '{customer_email}' already exists."
                })

            # 2. Create the Customer entity
            customer = Customer.objects.create(
                customer_code=generate_customer_code(),
                company_name=locked_lead.company_name,
                email=customer_email,
                phone=locked_lead.phone,
                billing_address=validated_data.get('billing_address', ''),
                shipping_address=validated_data.get('shipping_address', ''),
                credit_limit=validated_data.get('credit_limit', 0.00),
                converted_from_lead=locked_lead,
                account_owner=locked_lead.assigned_to or current_user,
            )

            # 3. Create the primary Contact from the Lead's personal information
            contact = Contact.objects.create(
                customer=customer,
                full_name=locked_lead.full_name,
                email=customer_email,
                phone=locked_lead.phone,
                job_title='Primary Contact',
                is_primary=True,
            )

            # 4. Optionally create an Opportunity deal
            opportunity = None
            if validated_data.get('create_opportunity'):
                opp_title = validated_data.get('opportunity_title') or f"Initial Deal - {customer.company_name}"
                opp_amount = validated_data.get('expected_amount') or locked_lead.estimated_value
                opp_date = validated_data.get('expected_close_date') or (timezone.now().date() + timezone.timedelta(days=30))

                opportunity = Opportunity.objects.create(
                    customer=customer,
                    title=opp_title,
                    stage=Opportunity.Stage.PROSPECTING,
                    expected_amount=opp_amount,
                    probability=25,
                    expected_close_date=opp_date,
                    owner=locked_lead.assigned_to or current_user,
                )

            # 5. Mark Lead as CONVERTED
            locked_lead.status = Lead.Status.CONVERTED
            locked_lead.converted_at = timezone.now()
            locked_lead.save(update_fields=['status', 'converted_at', 'updated_at'])

            return {
                'lead': locked_lead,
                'customer': customer,
                'primary_contact': contact,
                'opportunity': opportunity,
            }
