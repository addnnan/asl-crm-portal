import { Customer } from "@/types/crm";
import { INITIAL_LEADS } from "./mockLeads";

const CONSENT_CYCLE: Customer["whatsappConsent"][] = ["Opted In", "Opted In", "Opted In", "Pending", "Opted In"];

export const INITIAL_CUSTOMERS: Customer[] = (() => {
  const seen = new Map<string, Customer>();
  let idx = 1;

  for (const lead of INITIAL_LEADS) {
    const emailKey = lead.email.toLowerCase();
    const phoneKey = lead.phone.replace(/\D/g, "").slice(-10);
    if (seen.has(emailKey) || seen.has(phoneKey)) continue;

    const consent = CONSENT_CYCLE[idx % CONSENT_CYCLE.length];
    const tags: string[] = [lead.tripType];
    if (lead.status === "converted") tags.push("Booked Traveller");
    if (lead.budget >= 150000) tags.push("High Value");
    if (idx % 7 === 0) tags.push("Repeat Client");

    const customer: Customer = {
      id: `cust-${idx}`,
      customerCode: `ASL-C${100 + idx}`,
      name: lead.name,
      phone: lead.phone,
      whatsapp: lead.whatsapp || lead.phone,
      email: lead.email,
      city: lead.departureCity,
      passportNumber:
        ["Dubai", "Bali", "Singapore"].includes(lead.destination) ? `Z${4200100 + idx}` : "",
      preferences: `${lead.hotelPreference} • ${lead.tripType} holidays`,
      tags,
      whatsappConsent: consent,
      whatsappConsentDate: consent === "Opted In" ? lead.createdAt.slice(0, 10) : null,
      notes: lead.notes[0]?.text || `Primary interest in ${lead.destination} departures.`,
      createdAt: lead.createdAt,
    };

    seen.set(emailKey, customer);
    seen.set(phoneKey, customer);
    idx += 1;
  }

  return Array.from(new Set(seen.values()));
})();
