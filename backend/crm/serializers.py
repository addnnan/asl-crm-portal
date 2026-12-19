from rest_framework import serializers
from .models import Customer, Lead, LeadSource, PipelineStage, Task


class SourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadSource
        fields = ["id", "key", "label", "enabled"]


class StageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PipelineStage
        fields = ["id", "key", "label", "position", "enabled"]


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id", "name", "phone", "whatsapp", "email", "city", "preferences",
                  "tags", "notes", "whatsapp_consent", "whatsapp_consent_date", "created_at"]
        read_only_fields = ["id", "created_at"]


class LeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = ["id", "name", "phone", "whatsapp", "email", "destination", "departure_city",
                  "travel_start_date", "travel_end_date", "adults", "children", "trip_type",
                  "hotel_preference", "budget", "source", "stage", "customer", "assigned_to",
                  "priority", "lead_score", "follow_up_date", "lost_reason", "external_id", "created_at"]
        read_only_fields = ["id", "created_at"]


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ["id", "title", "description", "lead", "assigned_to", "kind", "priority",
                  "due_date", "completed_at", "reminder_enabled", "reminder_minutes_before", "created_at"]
        read_only_fields = ["id", "created_at"]


from .models import Booking, Campaign, Hotel, Invoice, InvoiceLine, Itinerary, ItineraryDay, Payment, Quotation, Supplier, TourPackage, Voucher


class TourPackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = TourPackage
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class ItineraryDaySerializer(serializers.ModelSerializer):
    class Meta:
        model = ItineraryDay
        exclude = ["itinerary"]
        read_only_fields = ["id", "created_at", "updated_at"]


class ItinerarySerializer(serializers.ModelSerializer):
    days = ItineraryDaySerializer(many=True, read_only=True)

    class Meta:
        model = Itinerary
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class QuotationSerializer(serializers.ModelSerializer):
    total = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Quotation
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class InvoiceLineSerializer(serializers.ModelSerializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = InvoiceLine
        exclude = ["invoice"]
        read_only_fields = ["id", "created_at", "updated_at"]


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        exclude = ["invoice"]
        read_only_fields = ["id", "created_at", "updated_at"]


class InvoiceSerializer(serializers.ModelSerializer):
    lines = InvoiceLineSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Invoice
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class VoucherSerializer(serializers.ModelSerializer):
    class Meta:
        model = Voucher
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class HotelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hotel
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]


class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        exclude = ["organization"]
        read_only_fields = ["id", "created_at", "updated_at"]

