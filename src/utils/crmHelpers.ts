import {
  HotelPreference,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  TripType,
} from "@/types/crm";

export const PIPELINE_STAGES: Array<{
  key: LeadStatus;
  label: string;
  accentClass: string;
  dotClass: string;
  badgeClass: string;
}> = [
  {
    key: "new",
    label: "New Enquiry",
    accentClass: "border-t-blue-500",
    dotClass: "bg-blue-500",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25",
  },
  {
    key: "contacted",
    label: "Contacted",
    accentClass: "border-t-cyan-500",
    dotClass: "bg-cyan-500",
    badgeClass: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25",
  },
  {
    key: "interested",
    label: "Interested",
    accentClass: "border-t-indigo-500",
    dotClass: "bg-indigo-500",
    badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/25",
  },
  {
    key: "qualified",
    label: "Qualified",
    accentClass: "border-t-purple-500",
    dotClass: "bg-purple-500",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25",
  },
  {
    key: "proposal_sent",
    label: "Quote Sent",
    accentClass: "border-t-amber-500",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  },
  {
    key: "negotiation",
    label: "Negotiation",
    accentClass: "border-t-orange-500",
    dotClass: "bg-orange-500",
    badgeClass: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/25",
  },
  {
    key: "converted",
    label: "Booked",
    accentClass: "border-t-emerald-500",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  },
  {
    key: "lost",
    label: "Lost",
    accentClass: "border-t-red-500",
    dotClass: "bg-red-500",
    badgeClass: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25",
  },
];

export const LEAD_SOURCES: LeadSource[] = [
  "Facebook Lead Ads",
  "WhatsApp Business",
  "Website Form",
  "Manual Entry",
];

export const LEAD_PRIORITIES: LeadPriority[] = ["high", "medium", "low"];

export const TRIP_TYPES: TripType[] = ["Family", "Honeymoon", "Solo", "Group", "Corporate"];

export const HOTEL_PREFERENCES: HotelPreference[] = [
  "3-Star",
  "4-Star",
  "5-Star",
  "Luxury Resort",
  "Houseboat / Boutique",
];

export const POPULAR_DESTINATIONS = [
  "Kashmir",
  "Gulmarg",
  "Pahalgam",
  "Ladakh",
  "Goa",
  "Dubai",
  "Kerala",
  "Manali",
  "Andaman",
  "Bali",
  "Singapore",
  "Jaipur & Udaipur",
];

export const DEPARTURE_CITIES = [
  "New Delhi",
  "Mumbai",
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Ahmedabad",
  "Chennai",
  "Kolkata",
  "Chandigarh",
  "Jaipur",
];

export function getStageMeta(status: LeadStatus) {
  return (
    PIPELINE_STAGES.find((s) => s.key === status) || {
      key: status,
      label: status,
      accentClass: "border-t-zinc-500",
      dotClass: "bg-zinc-500",
      badgeClass: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
    }
  );
}

export function formatCurrency(amount: number, currency = "INR"): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPax(adults: number, children: number): string {
  return children > 0 ? `${adults}A + ${children}C` : `${adults}A`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isSameDay(isoDate: string, compareDate = new Date()): boolean {
  const d = new Date(isoDate);
  return (
    d.getFullYear() === compareDate.getFullYear() &&
    d.getMonth() === compareDate.getMonth() &&
    d.getDate() === compareDate.getDate()
  );
}

export function exportLeadsToCsv(
  leads: Lead[],
  getAssigneeName: (id: string | null) => string,
  filename = "clearsight-travel-enquiries.csv",
): void {
  const headers = [
    "Enquiry ID",
    "Customer Name",
    "Phone",
    "WhatsApp",
    "Email",
    "Destination",
    "Departure City",
    "Travel Start Date",
    "Travel End Date",
    "Adults",
    "Children",
    "Trip Type",
    "Hotel Preference",
    "Budget",
    "Source",
    "Campaign",
    "Status",
    "Priority",
    "Assigned Consultant",
    "Follow-up Date",
    "Created Date",
    "Last Contacted",
  ];

  const escapeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = leads.map((lead) => [
    `TRV-${lead.leadNumber}`,
    lead.name,
    lead.phone,
    lead.whatsapp,
    lead.email,
    lead.destination,
    lead.departureCity,
    lead.travelStartDate,
    lead.travelEndDate,
    lead.adults,
    lead.children,
    lead.tripType,
    lead.hotelPreference,
    lead.budget,
    lead.source,
    lead.campaignName,
    getStageMeta(lead.status).label,
    lead.priority.toUpperCase(),
    getAssigneeName(lead.assignedToId),
    lead.followUpDate || "",
    lead.createdAt.slice(0, 10),
    lead.lastContactedAt ? lead.lastContactedAt.slice(0, 10) : "Not contacted",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
