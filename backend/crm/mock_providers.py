"""Synthetic input for local CRM development. No external platform calls."""
from .services import ingest_lead

SAMPLES = {
    "facebook": {"name": "Sample Facebook Traveller", "email": "facebook@example.com", "destination": "Goa"},
    "instagram": {"name": "Sample Instagram Traveller", "email": "instagram@example.com", "destination": "Kerala"},
    "whatsapp": {"name": "Sample WhatsApp Traveller", "phone": "+15550100100", "destination": "Jaipur"},
}


def simulate_lead(*, organization, source, stage, channel, sample_id):
    if channel not in SAMPLES:
        raise ValueError("Unknown sample channel")
    if not sample_id:
        raise ValueError("A sample ID is required")
    return ingest_lead(organization=organization, source=source, stage=stage,
        data=SAMPLES[channel].copy(), external_id=f"mock:{channel}:{sample_id}",
        metadata={"simulated": True, "channel": channel, "sample_id": sample_id})

