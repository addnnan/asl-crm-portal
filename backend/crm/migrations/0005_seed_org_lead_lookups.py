from django.db import migrations


DEFAULT_SOURCES = (
    ("facebook-lead-ads", "Facebook Lead Ads"),
    ("whatsapp-business", "WhatsApp Business"),
    ("manual-entry", "Manual Entry"),
    ("website-form", "Website Form"),
)
DEFAULT_STAGES = (
    ("new", "New Enquiry"),
    ("contacted", "Contacted"),
    ("interested", "Interested"),
    ("qualified", "Qualified"),
    ("proposal_sent", "Quote Sent"),
    ("negotiation", "Negotiation"),
    ("converted", "Booked"),
    ("lost", "Lost"),
)


def seed_lookups(apps, schema_editor):
    Organization = apps.get_model("crm", "Organization")
    LeadSource = apps.get_model("crm", "LeadSource")
    PipelineStage = apps.get_model("crm", "PipelineStage")
    database = schema_editor.connection.alias

    for organization in Organization.objects.using(database).all().iterator():
        for key, label in DEFAULT_SOURCES:
            LeadSource.objects.using(database).get_or_create(
                organization_id=organization.pk,
                key=key,
                defaults={"label": label},
            )
        for position, (key, label) in enumerate(DEFAULT_STAGES):
            PipelineStage.objects.using(database).get_or_create(
                organization_id=organization.pk,
                key=key,
                defaults={"label": label, "position": position},
            )


class Migration(migrations.Migration):

    dependencies = [
        ("crm", "0004_lead_workflow_fields_and_member_auth"),
    ]

    operations = [
        migrations.RunPython(seed_lookups, migrations.RunPython.noop),
    ]
