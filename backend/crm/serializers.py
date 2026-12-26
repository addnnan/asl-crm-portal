from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from .models import (
    Activity,
    Campaign,
    Consultant,
    Customer,
    Lead,
    LeadSource,
    Organization,
    PipelineStage,
    Task,
    TourPackage,
)
from .services import create_lead, log_lead_activity, update_lead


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


class LeadActivitySerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    type = serializers.CharField(source="kind", read_only=True)
    actor = serializers.SerializerMethodField()
    timestamp = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Activity
        fields = ["id", "type", "title", "description", "actor", "timestamp"]

    def get_actor(self, obj):
        return obj.actor.name if obj.actor_id else "System"


class LeadNoteSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    text = serializers.CharField(source="description", read_only=True)
    author = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Activity
        fields = ["id", "text", "author", "createdAt"]

    def get_author(self, obj):
        return obj.actor.name if obj.actor_id else "System"


class SourceLabelField(serializers.SlugRelatedField):
    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail("invalid")
        matches = self.get_queryset().filter(**{self.slug_field: data})
        if matches.count() != 1:
            raise serializers.ValidationError("Select a valid source in your organization.")
        return matches.first()


class LeadApiSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    leadNumber = serializers.IntegerField(source="lead_number", read_only=True)
    initialNote = serializers.CharField(
        source="initial_note",
        write_only=True,
        required=False,
        allow_blank=True,
    )
    customerId = serializers.PrimaryKeyRelatedField(
        source="customer",
        queryset=Customer.objects.none(),
        allow_null=True,
        required=False,
    )
    source = SourceLabelField(slug_field="label", queryset=LeadSource.objects.none())
    status = serializers.SlugRelatedField(
        source="stage",
        slug_field="key",
        queryset=PipelineStage.objects.none(),
    )
    assignedToId = serializers.PrimaryKeyRelatedField(
        source="assigned_to",
        queryset=Consultant.objects.none(),
        allow_null=True,
        required=False,
    )
    campaignId = serializers.PrimaryKeyRelatedField(
        source="campaign",
        queryset=Campaign.objects.none(),
        allow_null=True,
        required=False,
    )
    campaignName = serializers.SerializerMethodField()
    packageId = serializers.PrimaryKeyRelatedField(
        source="package",
        queryset=TourPackage.objects.none(),
        allow_null=True,
        required=False,
    )
    departureCity = serializers.CharField(source="departure_city", allow_blank=True, required=False)
    travelStartDate = serializers.DateField(source="travel_start_date", allow_null=True, required=False)
    travelEndDate = serializers.DateField(source="travel_end_date", allow_null=True, required=False)
    tripType = serializers.CharField(source="trip_type", allow_blank=True, required=False)
    hotelPreference = serializers.CharField(source="hotel_preference", allow_blank=True, required=False)
    leadScore = serializers.IntegerField(source="lead_score", min_value=0, max_value=100, required=False)
    followUpDate = serializers.DateTimeField(
        source="follow_up_date",
        allow_null=True,
        required=False,
    )
    lastContactedAt = serializers.DateTimeField(source="last_contacted_at", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    lostReason = serializers.CharField(source="lost_reason", allow_blank=True, required=False)
    notes = serializers.SerializerMethodField()
    activities = serializers.SerializerMethodField()
    budget = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=True)

    class Meta:
        model = Lead
        fields = [
            "id",
            "leadNumber",
            "customerId",
            "name",
            "phone",
            "whatsapp",
            "email",
            "destination",
            "departureCity",
            "travelStartDate",
            "travelEndDate",
            "adults",
            "children",
            "tripType",
            "budget",
            "hotelPreference",
            "packageId",
            "source",
            "campaignId",
            "campaignName",
            "status",
            "priority",
            "assignedToId",
            "leadScore",
            "followUpDate",
            "createdAt",
            "lastContactedAt",
            "lostReason",
            "initialNote",
            "notes",
            "activities",
        ]

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        profile = getattr(request.user, "consultant_profile", None) if request else None
        organization = profile.organization if profile else None
        fields["source"].queryset = LeadSource.objects.filter(
            organization=organization,
            enabled=True,
        )
        fields["status"].queryset = PipelineStage.objects.filter(
            organization=organization,
            enabled=True,
        )
        fields["customerId"].queryset = Customer.objects.filter(organization=organization)
        fields["assignedToId"].queryset = Consultant.objects.filter(
            organization=organization,
            active=True,
            role=Consultant.Role.SALES_EXECUTIVE,
            user__is_active=True,
        )
        fields["campaignId"].queryset = Campaign.objects.filter(organization=organization)
        fields["packageId"].queryset = TourPackage.objects.filter(organization=organization)
        return fields

    def get_campaignName(self, obj):
        return obj.campaign.name if obj.campaign_id else ""

    def get_notes(self, obj):
        notes = obj.activities.filter(kind="note").select_related("actor").order_by("-created_at")
        return LeadNoteSerializer(notes, many=True).data

    def get_activities(self, obj):
        activities = obj.activities.select_related("actor").order_by("-created_at")
        return LeadActivitySerializer(activities, many=True).data

    def validate(self, attrs):
        attrs = super().validate(attrs)
        campaign = attrs.get("campaign")
        source = attrs.get("source", getattr(self.instance, "source", None))
        if campaign and source and campaign.source_id != source.pk:
            raise serializers.ValidationError(
                {"campaignId": "Campaign must use the selected lead source."}
            )
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        organization = request.user.consultant_profile.organization
        try:
            return create_lead(
                organization=organization,
                actor=request.user,
                data=validated_data,
            )
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                getattr(exc, "message_dict", {"detail": exc.messages})
            ) from exc
        except ValueError as exc:
            raise serializers.ValidationError({"detail": str(exc)}) from exc

    def update(self, instance, validated_data):
        request = self.context["request"]
        organization = request.user.consultant_profile.organization
        try:
            return update_lead(
                organization=organization,
                lead_id=instance.pk,
                actor=request.user,
                updates=validated_data,
            )
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                getattr(exc, "message_dict", {"detail": exc.messages})
            ) from exc
        except ValueError as exc:
            raise serializers.ValidationError({"detail": str(exc)}) from exc


class CRMUserSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    email = serializers.EmailField(read_only=True)
    role = serializers.CharField(read_only=True)
    phone = serializers.CharField(read_only=True)
    department = serializers.CharField(read_only=True)
    active = serializers.BooleanField(read_only=True)
    monthlyTarget = serializers.DecimalField(
        source="monthly_target",
        max_digits=14,
        decimal_places=2,
        read_only=True,
    )
    avatarColor = serializers.SerializerMethodField()
    joinedAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Consultant
        fields = [
            "id",
            "name",
            "email",
            "role",
            "phone",
            "department",
            "active",
            "monthlyTarget",
            "avatarColor",
            "joinedAt",
        ]

    def get_avatarColor(self, obj):
        return ""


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

