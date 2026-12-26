"""CRM business operations. Callers supply organization-scoped records."""
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.db.models import Count, Max, Sum
from django.utils import timezone
from .models import (
    Activity,
    Consultant,
    Customer,
    Lead,
    LeadSource,
    Organization,
    PipelineStage,
)

DEFAULT_LEAD_SOURCES = (
    ("facebook-lead-ads", "Facebook Lead Ads"),
    ("whatsapp-business", "WhatsApp Business"),
    ("manual-entry", "Manual Entry"),
    ("website-form", "Website Form"),
)
DEFAULT_PIPELINE_STAGES = (
    ("new", "New Enquiry"),
    ("contacted", "Contacted"),
    ("interested", "Interested"),
    ("qualified", "Qualified"),
    ("proposal_sent", "Quote Sent"),
    ("negotiation", "Negotiation"),
    ("converted", "Booked"),
    ("lost", "Lost"),
)


@transaction.atomic
def ingest_lead(*, organization, source, stage, data, external_id=None, metadata=None):
    if source.organization_id != organization.id or stage.organization_id != organization.id:
        raise ValueError("Source and stage must belong to the organization.")
    if external_id:
        existing = Lead.objects.filter(organization=organization, source=source, external_id=external_id).first()
        if existing:
            return existing, False
    lead = Lead(organization=organization, source=source, stage=stage,
                lead_number=_next_lead_number(organization),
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


def _actor_profile(actor):
    if isinstance(actor, Consultant):
        return actor
    try:
        return actor.consultant_profile
    except (AttributeError, Consultant.DoesNotExist):
        return None


def _require_actor(actor, organization):
    profile = _actor_profile(actor)
    if (
        profile is None
        or not profile.active
        or not profile.user_id
        or not profile.user.is_active
        or profile.organization_id != organization.pk
    ):
        raise PermissionDenied("An active CRM user from this organization is required.")
    return profile


def _next_lead_number(organization):
    organization.__class__.objects.select_for_update().get(pk=organization.pk)
    current = Lead.objects.filter(organization=organization).aggregate(value=Max("lead_number"))["value"]
    return max(current or 1000, 1000) + 1


@transaction.atomic
def ensure_organization_defaults(*, organization):
    if not isinstance(organization, Organization):
        raise ValueError("A valid organization is required.")
    for key, label in DEFAULT_LEAD_SOURCES:
        LeadSource.objects.get_or_create(
            organization=organization,
            key=key,
            defaults={"label": label},
        )
    for position, (key, label) in enumerate(DEFAULT_PIPELINE_STAGES):
        PipelineStage.objects.get_or_create(
            organization=organization,
            key=key,
            defaults={"label": label, "position": position},
        )


def _validate_lead_assignment(*, organization, assigned_to):
    if assigned_to is None:
        return
    if (
        assigned_to.organization_id != organization.pk
        or not assigned_to.active
        or assigned_to.role != Consultant.Role.SALES_EXECUTIVE
        or not assigned_to.user_id
        or not assigned_to.user.is_active
    ):
        raise ValueError("Leads can only be assigned to an active executive in this organization.")


def _record_lead_activity(*, lead, actor, kind, title, description=""):
    return Activity.objects.create(
        organization=lead.organization,
        lead=lead,
        actor=actor,
        kind=kind,
        title=title,
        description=description,
    )


@transaction.atomic
def create_lead(*, organization, actor, data):
    actor_profile = _require_actor(actor, organization)
    values = dict(data)
    initial_note = values.pop("initial_note", "").strip()
    supplied_assignee = values.get("assigned_to")
    if actor_profile.role == Consultant.Role.SALES_EXECUTIVE:
        if supplied_assignee not in (None, actor_profile):
            raise PermissionDenied("Executives can only assign a new lead to themselves.")
        values["assigned_to"] = actor_profile
    elif actor_profile.role not in (Consultant.Role.ADMIN, Consultant.Role.SALES_MANAGER):
        raise PermissionDenied("This role cannot create leads.")

    _validate_lead_assignment(organization=organization, assigned_to=values.get("assigned_to"))
    lead = Lead(
        organization=organization,
        lead_number=_next_lead_number(organization),
        **values,
    )
    lead.full_clean()
    lead.save()
    _record_lead_activity(
        lead=lead,
        actor=actor_profile,
        kind="created",
        title="Lead created",
        description=f"Created {lead.name}.",
    )
    if initial_note:
        _record_lead_activity(
            lead=lead,
            actor=actor_profile,
            kind="note",
            title="Note added",
            description=initial_note,
        )
    if lead.assigned_to_id:
        _record_lead_activity(
            lead=lead,
            actor=actor_profile,
            kind="assigned",
            title="Lead assigned",
            description=f"Assigned to {lead.assigned_to.name}.",
        )
    return lead


@transaction.atomic
def update_lead(*, organization, lead_id, actor, updates):
    actor_profile = _require_actor(actor, organization)
    lead = Lead.objects.select_for_update().get(
        organization=organization,
        pk=lead_id,
        is_archived=False,
    )
    if actor_profile.role == Consultant.Role.SALES_EXECUTIVE and lead.assigned_to_id != actor_profile.pk:
        raise PermissionDenied("Executives can only update leads assigned to them.")
    if actor_profile.role not in (
        Consultant.Role.ADMIN,
        Consultant.Role.SALES_MANAGER,
        Consultant.Role.SALES_EXECUTIVE,
    ):
        raise PermissionDenied("This role cannot update leads.")

    changes = dict(updates)
    changes.pop("organization", None)
    changes.pop("lead_number", None)
    changes.pop("is_archived", None)
    if "assigned_to" in changes:
        if actor_profile.role == Consultant.Role.SALES_EXECUTIVE:
            raise PermissionDenied("Executives cannot reassign leads.")
        _validate_lead_assignment(organization=organization, assigned_to=changes["assigned_to"])

    changed = {
        key: value
        for key, value in changes.items()
        if getattr(lead, key) != value
    }
    if not changed:
        return lead

    previous_stage = lead.stage
    previous_assignee = lead.assigned_to
    for key, value in changed.items():
        setattr(lead, key, value)
    lead.full_clean()
    lead.save()

    if "stage" in changed:
        _record_lead_activity(
            lead=lead,
            actor=actor_profile,
            kind="status_change",
            title="Lead stage changed",
            description=f"Moved from {previous_stage.label} to {lead.stage.label}.",
        )
    if "assigned_to" in changed:
        assignee = lead.assigned_to
        _record_lead_activity(
            lead=lead,
            actor=actor_profile,
            kind="assigned",
            title="Lead reassigned" if assignee else "Lead unassigned",
            description=f"From {previous_assignee.name if previous_assignee else 'Unassigned'} "
            f"to {assignee.name if assignee else 'Unassigned'}.",
        )
    if "follow_up_date" in changed:
        _record_lead_activity(
            lead=lead,
            actor=actor_profile,
            kind="task",
            title="Follow-up scheduled" if lead.follow_up_date else "Follow-up cleared",
            description=lead.follow_up_date.isoformat() if lead.follow_up_date else "",
        )
    other_fields = set(changed) - {"stage", "assigned_to", "follow_up_date"}
    if other_fields:
        _record_lead_activity(
            lead=lead,
            actor=actor_profile,
            kind="updated",
            title="Lead details updated",
            description=", ".join(sorted(other_fields)),
        )
    return lead


@transaction.atomic
def assign_lead(*, organization, lead_id, actor, assigned_to):
    return update_lead(
        organization=organization,
        lead_id=lead_id,
        actor=actor,
        updates={"assigned_to": assigned_to},
    )


@transaction.atomic
def change_lead_stage(*, organization, lead_id, actor, stage):
    if stage.organization_id != organization.pk or not stage.enabled:
        raise ValueError("The selected stage must be enabled in this organization.")
    return update_lead(
        organization=organization,
        lead_id=lead_id,
        actor=actor,
        updates={"stage": stage},
    )


@transaction.atomic
def log_lead_activity(*, organization, lead_id, actor, kind, title, description=""):
    actor_profile = _require_actor(actor, organization)
    if kind not in {"note", "call", "email", "whatsapp", "meeting"}:
        raise ValueError("Unsupported lead activity type.")
    lead = Lead.objects.select_for_update().get(
        organization=organization,
        pk=lead_id,
        is_archived=False,
    )
    if actor_profile.role == Consultant.Role.SALES_EXECUTIVE and lead.assigned_to_id != actor_profile.pk:
        raise PermissionDenied("Executives can only add activity to leads assigned to them.")
    if kind in {"call", "email", "whatsapp", "meeting"}:
        lead.last_contacted_at = timezone.now()
        if lead.stage.key == "new":
            contacted = PipelineStage.objects.filter(
                organization=organization,
                key="contacted",
                enabled=True,
            ).first()
            if contacted:
                lead.stage = contacted
        lead.save(update_fields=["last_contacted_at", "stage", "updated_at"])
    return _record_lead_activity(
        lead=lead,
        actor=actor_profile,
        kind=kind,
        title=title,
        description=description,
    )


@transaction.atomic
def archive_lead(*, organization, lead_id, actor):
    actor_profile = _require_actor(actor, organization)
    if actor_profile.role != Consultant.Role.ADMIN:
        raise PermissionDenied("Only organization admins can archive leads.")
    lead = Lead.objects.select_for_update().get(
        organization=organization,
        pk=lead_id,
        is_archived=False,
    )
    lead.is_archived = True
    lead.save(update_fields=["is_archived", "updated_at"])
    _record_lead_activity(
        lead=lead,
        actor=actor_profile,
        kind="archived",
        title="Lead archived",
    )
    return lead


@transaction.atomic
def save_admin_lead(*, lead, actor):
    actor_profile = _require_actor(actor, lead.organization)
    if lead.pk and Lead.objects.filter(pk=lead.pk, organization=lead.organization).exists():
        update_lead(
            organization=lead.organization,
            lead_id=lead.pk,
            actor=actor_profile,
            updates={
                field.name: getattr(lead, field.name)
                for field in lead._meta.concrete_fields
                if field.name not in {"id", "organization", "lead_number", "created_at", "updated_at"}
            },
        )
        lead.refresh_from_db()
        return lead
    created = create_lead(
        organization=lead.organization,
        actor=actor_profile,
        data={
            field.name: getattr(lead, field.name)
            for field in lead._meta.concrete_fields
            if field.name not in {
                "id",
                "organization",
                "lead_number",
                "created_at",
                "updated_at",
                "is_archived",
            }
        },
    )
    for field in lead._meta.concrete_fields:
        setattr(lead, field.attname, getattr(created, field.attname))
    lead._state.adding = False
    lead._state.db = created._state.db
    return lead

