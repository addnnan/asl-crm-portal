"""CRM business operations. Callers supply organization-scoped records."""
from django.db import transaction
from django.db.models import Count, Sum
from django.utils import timezone
from .models import Activity, Customer, Lead, PipelineStage


@transaction.atomic
def ingest_lead(*, organization, source, stage, data, external_id=None, metadata=None):
    if source.organization_id != organization.id or stage.organization_id != organization.id:
        raise ValueError("Source and stage must belong to the organization.")
    if external_id:
        existing = Lead.objects.filter(organization=organization, source=source, external_id=external_id).first()
        if existing:
            return existing, False
    lead = Lead(organization=organization, source=source, stage=stage,
                external_id=external_id or None, source_metadata=metadata or {}, **data)
    lead.full_clean()
    lead.save()
    Activity.objects.create(organization=organization, lead=lead, kind="created", title="Lead created")
    return lead, True


@transaction.atomic
def convert_lead(*, organization, lead_id, converted_stage):
    lead = Lead.objects.select_for_update().get(organization=organization, pk=lead_id)
    if converted_stage.organization_id != organization.id:
        raise ValueError("Stage must belong to the organization.")
    if lead.customer_id:
        return lead.customer, False
    customer = Customer.objects.create(organization=organization, name=lead.name,
        phone=lead.phone, whatsapp=lead.whatsapp, email=lead.email, city=lead.departure_city)
    lead.customer = customer
    lead.stage = converted_stage
    lead.full_clean()
    lead.save(update_fields=["customer", "stage", "updated_at"])
    Activity.objects.create(organization=organization, lead=lead, kind="converted", title="Lead converted")
    return customer, True


@transaction.atomic
def complete_task(*, task):
    if not task.completed_at:
        task.completed_at = timezone.now()
        task.save(update_fields=["completed_at", "updated_at"])
    return task


def lead_report(*, organization, start=None, end=None):
    leads = Lead.objects.filter(organization=organization)
    if start:
        leads = leads.filter(created_at__gte=start)
    if end:
        leads = leads.filter(created_at__lt=end)
    return {
        "total": leads.count(),
        "by_stage": list(leads.values("stage__key").annotate(count=Count("id")).order_by("stage__key")),
        "by_source": list(leads.values("source__key").annotate(count=Count("id")).order_by("source__key")),
    }


def pipeline_value(*, organization):
    from .models import Deal
    return Deal.objects.filter(organization=organization).aggregate(total=Sum("value"))["total"] or 0


from decimal import Decimal, ROUND_HALF_UP
from django.db.models import Sum
from .models import Booking, Invoice, InvoiceLine, Payment, Quotation

CENT = Decimal("0.01")


def money(value):
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


@transaction.atomic
def book_quotation(*, organization, quotation_id, number):
    quote = Quotation.objects.select_for_update().select_related("lead").get(
        organization=organization, pk=quotation_id)
    if quote.status != "Accepted":
        raise ValueError("Only accepted quotations can be booked.")
    existing = Booking.objects.filter(organization=organization, quotation=quote).first()
    if existing:
        return existing, False
    if quote.lead.organization_id != organization.pk:
        raise ValueError("Quotation lead belongs to another organization.")
    booking = Booking.objects.create(organization=organization, number=number, quotation=quote,
        lead=quote.lead, customer=quote.customer, destination=quote.lead.destination,
        travel_start_date=quote.lead.travel_start_date, travel_end_date=quote.lead.travel_end_date,
        total_amount=quote.total)
    Activity.objects.create(organization=organization, lead=quote.lead, kind="booking", title="Booking created")
    return booking, True


def invoice_totals(invoice):
    subtotal = sum((line.amount for line in invoice.lines.all()), Decimal("0"))
    tax = money(subtotal * invoice.tax_rate / Decimal("100"))
    total = money(subtotal + tax - invoice.discount)
    paid = invoice.payments.aggregate(total=Sum("amount"))["total"] or Decimal("0")
    return {"subtotal": money(subtotal), "tax": tax, "total": total,
            "paid": money(paid), "balance": money(total - paid)}


@transaction.atomic
def create_invoice(*, organization, number, booking, issue_date, due_date, tax_rate=0, discount=0):
    if booking.organization_id != organization.pk:
        raise ValueError("Booking belongs to another organization.")
    if due_date < issue_date:
        raise ValueError("Due date must follow issue date.")
    invoice = Invoice.objects.create(organization=organization, number=number, booking=booking,
        customer=booking.customer, issue_date=issue_date, due_date=due_date,
        tax_rate=money(tax_rate), discount=money(discount))
    InvoiceLine.objects.create(invoice=invoice, description=booking.destination,
        quantity=1, rate=booking.total_amount)
    if invoice_totals(invoice)["total"] < 0:
        raise ValueError("Discount exceeds invoice total.")
    return invoice


@transaction.atomic
def record_payment(*, organization, invoice_id, amount, date, method, reference=""):
    invoice = Invoice.objects.select_for_update().get(organization=organization, pk=invoice_id)
    amount = money(amount)
    balance = invoice_totals(invoice)["balance"]
    if amount <= 0 or amount > balance:
        raise ValueError("Payment must be positive and cannot exceed the outstanding balance.")
    return Payment.objects.create(invoice=invoice, amount=amount, date=date, method=method, reference=reference)

