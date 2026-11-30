from rest_framework import serializers
from .models import Lead, Customer, Contact, Opportunity
from apps.accounts.serializers import UserSerializer

class LeadSerializer(serializers.ModelSerializer):
    assigned_to_details = UserSerializer(source='assigned_to', read_only=True)

    class Meta:
        model = Lead
        fields = [
            'id',
            'full_name',
            'company_name',
            'email',
            'phone',
            'source',
            'status',
            'estimated_value',
            'assigned_to',
            'assigned_to_details',
            'converted_at',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'converted_at', 'created_at', 'updated_at']


class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = Contact
        fields = [
            'id',
            'customer',
            'full_name',
            'email',
            'phone',
            'job_title',
            'is_primary',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class CustomerSerializer(serializers.ModelSerializer):
    contacts = ContactSerializer(many=True, read_only=True)
    account_owner_details = UserSerializer(source='account_owner', read_only=True)

    class Meta:
        model = Customer
        fields = [
            'id',
            'customer_code',
            'company_name',
            'email',
            'phone',
            'billing_address',
            'shipping_address',
            'tax_id',
            'credit_limit',
            'converted_from_lead',
            'account_owner',
            'account_owner_details',
            'is_active',
            'contacts',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'customer_code', 'created_at', 'updated_at']


class OpportunitySerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.company_name', read_only=True)
    owner_details = UserSerializer(source='owner', read_only=True)

    class Meta:
        model = Opportunity
        fields = [
            'id',
            'customer',
            'customer_name',
            'title',
            'stage',
            'expected_amount',
            'probability',
            'expected_close_date',
            'owner',
            'owner_details',
            'closed_at',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class LeadConvertSerializer(serializers.Serializer):
    """
    Serializer specifically for validating input when converting a Lead into a Customer.
    """
    billing_address = serializers.CharField(required=False, allow_blank=True, default='')
    shipping_address = serializers.CharField(required=False, allow_blank=True, default='')
    credit_limit = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0.00)
    create_opportunity = serializers.BooleanField(required=False, default=False)
    opportunity_title = serializers.CharField(required=False, allow_blank=True, default='')
    expected_amount = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, default=0.00)
    expected_close_date = serializers.DateField(required=False, allow_null=True, default=None)
