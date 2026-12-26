import uuid
from django.core.exceptions import ValidationError
from django.conf import settings
from django.db import models


class Record(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Organization(Record):
    name = models.CharField(max_length=200)

    def __str__(self):
        return self.name


class ScopedRecord(Record):
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)

    class Meta:
        abstract = True


class Consultant(ScopedRecord):
    class Role(models.TextChoices):
        ADMIN = "Admin", "Admin"
        SALES_MANAGER = "Sales Manager", "Sales Manager"
        SALES_EXECUTIVE = "Sales Executive", "Sales Executive"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="consultant_profile",
    )
    role = models.CharField(max_length=30, choices=Role.choices, default=Role.SALES_EXECUTIVE)
    name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    department = models.CharField(max_length=100, blank=True)
    active = models.BooleanField(default=True)
    monthly_target = models.DecimalField(max_digits=14, decimal_places=2, default=0)


class LeadSource(ScopedRecord):
    key = models.SlugField()
    label = models.CharField(max_length=100)
    enabled = models.BooleanField(default=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["organization", "key"], name="unique_source_key")]


class PipelineStage(ScopedRecord):
    key = models.SlugField()
    label = models.CharField(max_length=100)
    position = models.PositiveIntegerField(default=0)
    enabled = models.BooleanField(default=True)

    class Meta:
        ordering = ["position", "key"]
        constraints = [models.UniqueConstraint(fields=["organization", "key"], name="unique_stage_key")]


class Customer(ScopedRecord):
    name = models.CharField(max_length=200)
    phone = models.CharField(max_length=40, blank=True)
    whatsapp = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    city = models.CharField(max_length=120, blank=True)
    preferences = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    notes = models.TextField(blank=True)
    whatsapp_consent = models.CharField(max_length=20, default="Pending")
    whatsapp_consent_date = models.DateTimeField(null=True, blank=True)


class Lead(ScopedRecord):
    lead_number = models.PositiveIntegerField()
    name = models.CharField(max_length=200)
    phone = models.CharField(max_length=40, blank=True)
    whatsapp = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    destination = models.CharField(max_length=200, blank=True)
    departure_city = models.CharField(max_length=120, blank=True)
    travel_start_date = models.DateField(null=True, blank=True)
    travel_end_date = models.DateField(null=True, blank=True)
    adults = models.PositiveIntegerField(default=1)
    children = models.PositiveIntegerField(default=0)
    trip_type = models.CharField(max_length=40, blank=True)
    hotel_preference = models.CharField(max_length=60, blank=True)
    budget = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    source = models.ForeignKey(LeadSource, on_delete=models.PROTECT)
    stage = models.ForeignKey(PipelineStage, on_delete=models.PROTECT)
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.PROTECT, related_name="leads")
    assigned_to = models.ForeignKey(Consultant, null=True, blank=True, on_delete=models.PROTECT)
    campaign = models.ForeignKey("crm.Campaign", null=True, blank=True, on_delete=models.SET_NULL, related_name="leads")
    package = models.ForeignKey("crm.TourPackage", null=True, blank=True, on_delete=models.SET_NULL, related_name="leads")
    priority = models.CharField(max_length=20, default="medium")
    lead_score = models.PositiveSmallIntegerField(default=0)
    follow_up_date = models.DateTimeField(null=True, blank=True)
    last_contacted_at = models.DateTimeField(null=True, blank=True)
    lost_reason = models.TextField(blank=True)
    external_id = models.CharField(max_length=200, null=True, blank=True)
    source_metadata = models.JSONField(default=dict, blank=True)
    is_archived = models.BooleanField(default=False)

    class Meta:
        indexes = [models.Index(fields=["organization", "stage"]), models.Index(fields=["organization", "created_at"])]
        constraints = [
            models.UniqueConstraint(fields=["organization", "source", "external_id"], name="unique_external_lead"),
            models.UniqueConstraint(fields=["organization", "lead_number"], name="unique_lead_number_per_org"),
        ]

    def clean(self):
        super().clean()
        errors = {}
        for field in ("source", "stage", "customer", "assigned_to", "campaign", "package"):
            obj = getattr(self, field, None)
            if obj and obj.organization_id != self.organization_id:
                errors[field] = "Record must belong to the same organization."
        if self.campaign_id and self.source_id and self.campaign.source_id != self.source_id:
            errors["campaign"] = "Campaign must use the lead's source."
        if self.travel_start_date and self.travel_end_date and self.travel_end_date < self.travel_start_date:
            errors["travel_end_date"] = "End date must follow start date."
        if self.lead_score > 100:
            errors["lead_score"] = "Score must be between 0 and 100."
        if errors:
            raise ValidationError(errors)


class Activity(ScopedRecord):
    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name="activities")
    actor = models.ForeignKey(Consultant, null=True, blank=True, on_delete=models.PROTECT)
    kind = models.CharField(max_length=40)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)


class Task(ScopedRecord):
    lead = models.ForeignKey(Lead, null=True, blank=True, on_delete=models.CASCADE, related_name="tasks")
    assigned_to = models.ForeignKey(Consultant, null=True, blank=True, on_delete=models.PROTECT)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    kind = models.CharField(max_length=40)
    priority = models.CharField(max_length=20, default="medium")
    due_date = models.DateTimeField()
    completed_at = models.DateTimeField(null=True, blank=True)
    reminder_enabled = models.BooleanField(default=False)
    reminder_minutes_before = models.PositiveIntegerField(default=0)


class Deal(ScopedRecord):
    lead = models.ForeignKey(Lead, on_delete=models.PROTECT, related_name="deals")
    stage = models.ForeignKey(PipelineStage, on_delete=models.PROTECT)
    value = models.DecimalField(max_digits=14, decimal_places=2)
    expected_close_date = models.DateField(null=True, blank=True)
    assigned_to = models.ForeignKey(Consultant, null=True, blank=True, on_delete=models.PROTECT)



class TourPackage(ScopedRecord):
    code = models.CharField(max_length=40)
    title = models.CharField(max_length=200)
    destination = models.CharField(max_length=200)
    region = models.CharField(max_length=20)
    duration_nights = models.PositiveIntegerField(default=0)
    duration_days = models.PositiveIntegerField(default=1)
    trip_types = models.JSONField(default=list, blank=True)
    hotel_category = models.CharField(max_length=60, blank=True)
    price_per_adult = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    price_per_child = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    inclusions = models.JSONField(default=list, blank=True)
    highlights = models.JSONField(default=list, blank=True)
    description = models.TextField(blank=True)
    active = models.BooleanField(default=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["organization", "code"], name="unique_package_code")]


class Itinerary(ScopedRecord):
    title = models.CharField(max_length=200)
    lead = models.ForeignKey(Lead, null=True, blank=True, on_delete=models.PROTECT)
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.PROTECT)
    destination = models.CharField(max_length=200)
    departure_city = models.CharField(max_length=120, blank=True)
    trip_type = models.CharField(max_length=40, blank=True)
    hotel_category = models.CharField(max_length=60, blank=True)
    adults = models.PositiveIntegerField(default=1)
    children = models.PositiveIntegerField(default=0)
    highlights = models.JSONField(default=list, blank=True)
    prompt_summary = models.TextField(blank=True)
    generated = models.BooleanField(default=False)


class ItineraryDay(Record):
    itinerary = models.ForeignKey(Itinerary, on_delete=models.CASCADE, related_name="days")
    day_number = models.PositiveIntegerField()
    title = models.CharField(max_length=200)
    destination = models.CharField(max_length=200, blank=True)
    hotel_name = models.CharField(max_length=200, blank=True)
    room_type = models.CharField(max_length=100, blank=True)
    meal_plan = models.CharField(max_length=40, blank=True)
    transfers = models.TextField(blank=True)
    sightseeing = models.JSONField(default=list, blank=True)
    activities = models.JSONField(default=list, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["day_number"]
        constraints = [models.UniqueConstraint(fields=["itinerary", "day_number"], name="unique_itinerary_day")]


class Quotation(ScopedRecord):
    number = models.CharField(max_length=40)
    lead = models.ForeignKey(Lead, on_delete=models.PROTECT, related_name="quotations")
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.PROTECT)
    itinerary = models.ForeignKey(Itinerary, null=True, blank=True, on_delete=models.PROTECT)
    package = models.ForeignKey(TourPackage, null=True, blank=True, on_delete=models.PROTECT)
    base_amount = models.DecimalField(max_digits=14, decimal_places=2)
    transfers = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    taxes = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    costing = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, default="Draft")
    valid_until = models.DateField(null=True, blank=True)
    assigned_to = models.ForeignKey(Consultant, null=True, blank=True, on_delete=models.PROTECT)
    inclusions = models.TextField(blank=True)
    exclusions = models.TextField(blank=True)

    @property
    def total(self):
        return self.base_amount + self.transfers + self.taxes - self.discount

    class Meta:
        constraints = [models.UniqueConstraint(fields=["organization", "number"], name="unique_quote_number")]


class Booking(ScopedRecord):
    number = models.CharField(max_length=40)
    lead = models.ForeignKey(Lead, null=True, blank=True, on_delete=models.PROTECT)
    quotation = models.ForeignKey(Quotation, null=True, blank=True, on_delete=models.PROTECT)
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.PROTECT)
    destination = models.CharField(max_length=200)
    travel_start_date = models.DateField(null=True, blank=True)
    travel_end_date = models.DateField(null=True, blank=True)
    total_amount = models.DecimalField(max_digits=14, decimal_places=2)
    paid_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    status = models.CharField(max_length=30, default="Confirmed")
    operations = models.JSONField(default=dict, blank=True)
    special_requests = models.TextField(blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["organization", "number"], name="unique_booking_number")]


class Invoice(ScopedRecord):
    number = models.CharField(max_length=40)
    booking = models.ForeignKey(Booking, null=True, blank=True, on_delete=models.PROTECT)
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.PROTECT)
    issue_date = models.DateField()
    due_date = models.DateField()
    tax_rate = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    notes = models.TextField(blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["organization", "number"], name="unique_invoice_number")]


class InvoiceLine(Record):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="lines")
    description = models.CharField(max_length=200)
    quantity = models.PositiveIntegerField(default=1)
    rate = models.DecimalField(max_digits=14, decimal_places=2)

    @property
    def amount(self):
        return self.quantity * self.rate


class Payment(Record):
    invoice = models.ForeignKey(Invoice, on_delete=models.PROTECT, related_name="payments")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    date = models.DateField()
    method = models.CharField(max_length=40)
    reference = models.CharField(max_length=100, blank=True)


class Voucher(ScopedRecord):
    number = models.CharField(max_length=40)
    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name="vouchers")
    kind = models.CharField(max_length=30)
    supplier_name = models.CharField(max_length=200)
    confirmation_number = models.CharField(max_length=100, blank=True)
    service_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    details = models.TextField(blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["organization", "number"], name="unique_voucher_number")]


class Supplier(ScopedRecord):
    name = models.CharField(max_length=200)
    category = models.CharField(max_length=40)
    destination = models.CharField(max_length=200, blank=True)
    contact_person = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    payment_terms = models.TextField(blank=True)
    active = models.BooleanField(default=True)
    notes = models.TextField(blank=True)


class Hotel(ScopedRecord):
    supplier = models.ForeignKey(Supplier, null=True, blank=True, on_delete=models.PROTECT)
    name = models.CharField(max_length=200)
    destination = models.CharField(max_length=200)
    category = models.CharField(max_length=60)
    address = models.TextField(blank=True)
    amenities = models.JSONField(default=list, blank=True)
    room_rates = models.JSONField(default=list, blank=True)
    cancellation_policy = models.TextField(blank=True)
    active = models.BooleanField(default=True)


class Campaign(ScopedRecord):
    name = models.CharField(max_length=200)
    source = models.ForeignKey(LeadSource, on_delete=models.PROTECT)
    destination_focus = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=30, default="Active")
    budget = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    spent = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    clicks = models.PositiveIntegerField(default=0)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    objective = models.CharField(max_length=200, blank=True)

