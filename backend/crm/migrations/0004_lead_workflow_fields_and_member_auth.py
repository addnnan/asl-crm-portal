import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def assign_lead_numbers(apps, schema_editor):
    Lead = apps.get_model("crm", "Lead")
    Organization = apps.get_model("crm", "Organization")
    database = schema_editor.connection.alias

    for organization in Organization.objects.using(database).order_by("id"):
        leads = Lead.objects.using(database).filter(organization_id=organization.pk).order_by("created_at", "id")
        for number, lead in enumerate(leads.iterator(), start=1001):
            Lead.objects.using(database).filter(pk=lead.pk).update(lead_number=number)


class Migration(migrations.Migration):

    dependencies = [
        ("crm", "0003_booking_campaign_invoice_invoiceline_itinerary_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="consultant",
            name="user",
            field=models.OneToOneField(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="consultant_profile",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="consultant",
            name="role",
            field=models.CharField(
                choices=[
                    ("Admin", "Admin"),
                    ("Sales Manager", "Sales Manager"),
                    ("Sales Executive", "Sales Executive"),
                ],
                default="Sales Executive",
                max_length=30,
            ),
        ),
        migrations.AddField(
            model_name="consultant",
            name="phone",
            field=models.CharField(blank=True, max_length=40),
        ),
        migrations.AddField(
            model_name="consultant",
            name="monthly_target",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=14),
        ),
        migrations.AddField(
            model_name="lead",
            name="lead_number",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="lead",
            name="campaign",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="leads",
                to="crm.campaign",
            ),
        ),
        migrations.AddField(
            model_name="lead",
            name="package",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="leads",
                to="crm.tourpackage",
            ),
        ),
        migrations.AddField(
            model_name="lead",
            name="last_contacted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="lead",
            name="is_archived",
            field=models.BooleanField(default=False),
        ),
        migrations.RunPython(assign_lead_numbers, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="lead",
            name="lead_number",
            field=models.PositiveIntegerField(),
        ),
        migrations.AddConstraint(
            model_name="lead",
            constraint=models.UniqueConstraint(
                fields=("organization", "lead_number"),
                name="unique_lead_number_per_org",
            ),
        ),
    ]
