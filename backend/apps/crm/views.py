from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Lead, Customer, Contact, Opportunity
from .serializers import (
    LeadSerializer,
    CustomerSerializer,
    ContactSerializer,
    OpportunitySerializer,
    LeadConvertSerializer
)
from .services import LeadService

class LeadViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Leads, plus custom business workflow action 'convert'.
    """
    serializer_class = LeadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Lead.objects.select_related('assigned_to')
        # If user is a Sales Rep, show their assigned leads + unassigned leads
        if user.role == 'SALES_REP':
            return queryset.filter(Q(assigned_to=user) | Q(assigned_to__isnull=True))
        return queryset

    def perform_create(self, serializer):
        # Auto-assign to current user if not explicitly specified
        if not serializer.validated_data.get('assigned_to'):
            serializer.save(assigned_to=self.request.user)
        else:
            serializer.save()

    @action(detail=True, methods=['post'], url_path='convert')
    def convert(self, request, pk=None):
        """
        POST /api/crm/leads/{id}/convert/
        Business workflow action: converts a lead into Customer + Contact + optional Opportunity.
        """
        lead = self.get_object()
        serializer = LeadConvertSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = LeadService.convert_lead(
            lead=lead,
            validated_data=serializer.validated_data,
            current_user=request.user
        )

        return Response({
            'message': f"Lead '{lead.full_name}' successfully converted to Customer '{result['customer'].company_name}'.",
            'lead': LeadSerializer(result['lead']).data,
            'customer': CustomerSerializer(result['customer']).data,
            'primary_contact': ContactSerializer(result['primary_contact']).data,
            'opportunity': OpportunitySerializer(result['opportunity']).data if result['opportunity'] else None,
        }, status=status.HTTP_201_CREATED)


class CustomerViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Customers.
    """
    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Customer.objects.select_related('account_owner').prefetch_related('contacts').all()

    def perform_create(self, serializer):
        if not serializer.validated_data.get('account_owner'):
            serializer.save(account_owner=self.request.user)
        else:
            serializer.save()


class ContactViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Contacts.
    """
    serializer_class = ContactSerializer
    permission_classes = [IsAuthenticated]
    queryset = Contact.objects.select_related('customer').all()


class OpportunityViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Opportunities / Pipeline deals.
    """
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Opportunity.objects.select_related('customer', 'owner').all()

    def perform_create(self, serializer):
        if not serializer.validated_data.get('owner'):
            serializer.save(owner=self.request.user)
        else:
            serializer.save()
