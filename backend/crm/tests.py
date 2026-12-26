from datetime import timedelta
from decimal import Decimal
from django.core.exceptions import ValidationError
from django.test import TestCase
from django.utils import timezone
from django.urls import reverse
from .models import Activity, Consultant, Customer, Deal, Lead, LeadSource, Organization, PipelineStage, Task
from .services import complete_task, convert_lead, ingest_lead, lead_report, pipeline_value
from .serializers import CustomerSerializer, LeadSerializer, TaskSerializer


class DjangoAdminTests(TestCase):
    def test_root_redirects_to_admin(self):
        response = self.client.get("/")
        self.assertRedirects(response, reverse("admin:index"), fetch_redirect_response=False)

    def test_admin_login_page_is_available(self):
        response = self.client.get(reverse("admin:login"))
        self.assertEqual(response.status_code, 200)


class CRMServiceTests(TestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Travel")
        self.other = Organization.objects.create(name="Other")
        self.source = LeadSource.objects.create(organization=self.org, key="manual", label="Manual Entry")
        self.new = PipelineStage.objects.create(organization=self.org, key="new", label="New")
        self.converted = PipelineStage.objects.create(organization=self.org, key="converted", label="Converted")

    def make_lead(self, **kwargs):
        return ingest_lead(organization=self.org, source=self.source, stage=self.new,
                           data={"name": "Example Traveller", "destination": "Goa"}, **kwargs)

    def test_ingestion_and_external_id_deduplication(self):
        lead, created = self.make_lead(external_id="sample-1", metadata={"campaign": "summer"})
        again, created_again = self.make_lead(external_id="sample-1")
        self.assertTrue(created)
        self.assertFalse(created_again)
        self.assertEqual(lead.pk, again.pk)
        self.assertEqual(Activity.objects.filter(lead=lead).count(), 1)
        self.assertEqual(lead.source_metadata["campaign"], "summer")

    def test_unidentified_leads_are_not_merged(self):
        self.make_lead()
        self.make_lead()
        self.assertEqual(Lead.objects.count(), 2)

    def test_conversion_is_idempotent(self):
        lead, _ = self.make_lead()
        customer, created = convert_lead(organization=self.org, lead_id=lead.pk, converted_stage=self.converted)
        same, created_again = convert_lead(organization=self.org, lead_id=lead.pk, converted_stage=self.converted)
        self.assertTrue(created)
        self.assertFalse(created_again)
        self.assertEqual(customer.pk, same.pk)
        self.assertEqual(Customer.objects.count(), 1)
        lead.refresh_from_db()
        self.assertEqual(lead.stage_id, self.converted.pk)

    def test_cross_organization_relationship_rejected(self):
        outsider = Consultant.objects.create(organization=self.other, name="Other", email="other@example.com")
        lead = Lead(organization=self.org, source=self.source, stage=self.new, name="Example", assigned_to=outsider)
        with self.assertRaises(ValidationError):
            lead.full_clean()

    def test_report_and_pipeline_are_scoped(self):
        lead, _ = self.make_lead()
        Deal.objects.create(organization=self.org, lead=lead, stage=self.new, value=Decimal("1200.00"))
        self.assertEqual(lead_report(organization=self.org)["total"], 1)
        self.assertEqual(lead_report(organization=self.other)["total"], 0)
        self.assertEqual(pipeline_value(organization=self.org), Decimal("1200.00"))
        self.assertEqual(pipeline_value(organization=self.other), 0)
        self.assertEqual(lead_report(organization=self.org, start=timezone.now() + timedelta(days=1))["total"], 0)

    def test_task_completion_and_serialization(self):
        lead, _ = self.make_lead()
        task = Task.objects.create(organization=self.org, lead=lead, title="Call", kind="Call", due_date=timezone.now())
        complete_task(task=task)
        completed = task.completed_at
        complete_task(task=task)
        self.assertEqual(task.completed_at, completed)
        self.assertEqual(TaskSerializer(task).data["title"], "Call")
        self.assertEqual(LeadSerializer(lead).data["destination"], "Goa")
        customer = Customer.objects.create(organization=self.org, name="Traveller")
        self.assertEqual(CustomerSerializer(customer).data["name"], "Traveller")



    def test_mock_channels_are_marked_and_repeatable(self):
        from .mock_providers import simulate_lead
        for channel in ("facebook", "instagram", "whatsapp"):
            lead, created = simulate_lead(organization=self.org, source=self.source,
                stage=self.new, channel=channel, sample_id="one")
            duplicate, created_again = simulate_lead(organization=self.org, source=self.source,
                stage=self.new, channel=channel, sample_id="one")
            self.assertTrue(created)
            self.assertFalse(created_again)
            self.assertEqual(lead.pk, duplicate.pk)
            self.assertTrue(lead.source_metadata["simulated"])

    def test_booking_invoice_and_payment(self):
        from datetime import date
        from .models import Quotation
        from .services import book_quotation, create_invoice, invoice_totals, record_payment
        lead, _ = self.make_lead()
        quote = Quotation.objects.create(organization=self.org, lead=lead, number="Q-1",
            base_amount=Decimal("1000"), transfers=Decimal("100"), taxes=Decimal("50"),
            discount=Decimal("25"), status="Accepted")
        booking, created = book_quotation(organization=self.org, quotation_id=quote.pk, number="B-1")
        self.assertTrue(created)
        same, created_again = book_quotation(organization=self.org, quotation_id=quote.pk, number="B-2")
        self.assertFalse(created_again)
        self.assertEqual(same.pk, booking.pk)
        self.assertEqual(booking.total_amount, Decimal("1125"))
        invoice = create_invoice(organization=self.org, number="I-1", booking=booking,
            issue_date=date(2026, 1, 1), due_date=date(2026, 1, 15), tax_rate=10)
        self.assertEqual(invoice_totals(invoice)["total"], Decimal("1237.50"))
        record_payment(organization=self.org, invoice_id=invoice.pk, amount=200,
            date=date(2026, 1, 2), method="Cash")
        self.assertEqual(invoice_totals(invoice)["balance"], Decimal("1037.50"))
        with self.assertRaises(ValueError):
            record_payment(organization=self.org, invoice_id=invoice.pk, amount=2000,
                date=date(2026, 1, 2), method="Cash")

    def test_booking_requires_accepted_quote(self):
        from .models import Quotation
        from .services import book_quotation
        lead, _ = self.make_lead()
        quote = Quotation.objects.create(organization=self.org, lead=lead, number="Q-2", base_amount=100)
        with self.assertRaises(ValueError):
            book_quotation(organization=self.org, quotation_id=quote.pk, number="B-2")


    def test_travel_serializers_construct(self):
        from .serializers import (TourPackageSerializer, ItinerarySerializer, QuotationSerializer,
            BookingSerializer, InvoiceSerializer, VoucherSerializer, SupplierSerializer,
            HotelSerializer, CampaignSerializer)
        for serializer in (TourPackageSerializer, ItinerarySerializer, QuotationSerializer,
                           BookingSerializer, InvoiceSerializer, VoucherSerializer,
                           SupplierSerializer, HotelSerializer, CampaignSerializer):
            self.assertTrue(serializer().fields)
