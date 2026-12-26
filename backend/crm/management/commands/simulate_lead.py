from django.core.management.base import BaseCommand, CommandError
from crm.models import LeadSource, Organization, PipelineStage
from crm.mock_providers import SAMPLES, simulate_lead


class Command(BaseCommand):
    help = "Create a synthetic local lead for a configured organization."

    def add_arguments(self, parser):
        parser.add_argument("--organization", required=True)
        parser.add_argument("--source", required=True)
        parser.add_argument("--stage", required=True)
        parser.add_argument("--channel", choices=sorted(SAMPLES), required=True)
        parser.add_argument("--sample-id", required=True)

    def handle(self, *args, **options):
        try:
            org = Organization.objects.get(pk=options["organization"])
            source = LeadSource.objects.get(organization=org, key=options["source"], enabled=True)
            stage = PipelineStage.objects.get(organization=org, key=options["stage"], enabled=True)
        except (Organization.DoesNotExist, LeadSource.DoesNotExist, PipelineStage.DoesNotExist) as exc:
            raise CommandError("Organization, enabled source or enabled stage not found.") from exc
        lead, created = simulate_lead(organization=org, source=source, stage=stage,
            channel=options["channel"], sample_id=options["sample_id"])
        self.stdout.write(f"{'Created' if created else 'Existing'} lead {lead.pk}")

