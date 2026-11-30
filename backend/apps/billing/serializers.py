from rest_framework import serializers
from .models import Invoice, Payment

class PaymentSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.CharField(source='recorded_by.get_full_name', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id',
            'payment_reference',
            'invoice',
            'amount',
            'payment_method',
            'payment_date',
            'recorded_by',
            'recorded_by_name',
            'notes'
        ]
        read_only_fields = ['id', 'payment_date']


class InvoiceSerializer(serializers.ModelSerializer):
    payments = PaymentSerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source='customer.company_name', read_only=True)
    so_number = serializers.CharField(source='sales_order.so_number', read_only=True)
    balance_due = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    is_fully_paid = serializers.BooleanField(read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id',
            'invoice_number',
            'sales_order',
            'so_number',
            'customer',
            'customer_name',
            'status',
            'issue_date',
            'due_date',
            'total_amount',
            'amount_paid',
            'balance_due',
            'is_fully_paid',
            'created_by',
            'created_by_name',
            'payments',
            'created_at'
        ]
        read_only_fields = ['id', 'invoice_number', 'status', 'amount_paid', 'created_at']


class RecordPaymentSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, required=True)
    payment_method = serializers.ChoiceField(choices=Payment.PaymentMethod.choices, default=Payment.PaymentMethod.BANK_TRANSFER)
    payment_reference = serializers.CharField(required=False, allow_blank=True, default='')
    notes = serializers.CharField(required=False, allow_blank=True, default='')
