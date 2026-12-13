import {
  AuditLogEntry,
  Invoice,
  Voucher,
  WhatsAppReminder,
  WhatsAppTemplate,
} from "@/types/crm";
import { INITIAL_BOOKINGS } from "./mockBookings";

const daysAgo = (d: number) => new Date(Date.now() - d * 86400 * 1000).toISOString();
const daysFromNow = (d: number) => new Date(Date.now() + d * 86400 * 1000).toISOString().slice(0, 10);

export const INITIAL_VOUCHERS: Voucher[] = [
  {
    id: "vch-1",
    voucherNumber: "VCH-4001",
    bookingId: "bk-2",
    bookingNumber: "BK-3002",
    type: "Hotel",
    customerName: "Kabir & Rhea Bedi",
    customerPhone: "+91 98188 73012",
    destination: "Dubai",
    supplierName: "Address Dubai Marina",
    confirmationNumber: "ADM-884920",
    serviceDate: INITIAL_BOOKINGS[1].travelStartDate,
    endDate: INITIAL_BOOKINGS[1].travelEndDate,
    title: "5-Night Stay — Deluxe Marina View (Honeymoon Setup)",
    details: "2 Adults • 1 Double Marina View Room • Breakfast Included (CP)",
    inclusionsOrMealPlan: "Daily Buffet Breakfast, Welcome Honeymoon Cake, Late Check-out subject to availability",
    pickupOrCheckInInfo: "Check-in: 15:00 hrs | Check-out: 12:00 hrs",
    emergencyContact: "ASL Dubai Desk: +971 50 482 1190",
    specialInstructions: "Complimentary room decor & high-floor requested.",
    issuedBy: "Devon Brooks",
    issuedAt: daysAgo(5),
  },
  {
    id: "vch-2",
    voucherNumber: "VCH-4002",
    bookingId: "bk-2",
    bookingNumber: "BK-3002",
    type: "Transport",
    customerName: "Kabir & Rhea Bedi",
    customerPhone: "+91 98188 73012",
    destination: "Dubai",
    supplierName: "Desert Pearl Arabia Tours LLC",
    confirmationNumber: "DPA-TR-9910",
    serviceDate: INITIAL_BOOKINGS[1].travelStartDate,
    endDate: INITIAL_BOOKINGS[1].travelEndDate,
    title: "DXB Private Airport Transfers & Sightseeing Chauffeur",
    details: "Private Lexus ES300h / Luxury Sedan • English-speaking Chauffeur",
    inclusionsOrMealPlan: "Round-trip Airport Transfers + City Tour + Desert Safari 4x4 Pickup",
    pickupOrCheckInInfo: "DXB Terminal 3 Arrivals Exit Gate — Placard: ASL / Kabir Bedi",
    emergencyContact: "Rashid (+971 50 482 1190)",
    specialInstructions: "24-hour flight tracking enabled.",
    issuedBy: "Devon Brooks",
    issuedAt: daysAgo(5),
  },
  {
    id: "vch-3",
    voucherNumber: "VCH-4003",
    bookingId: "bk-3",
    bookingNumber: "BK-3003",
    type: "Hotel",
    customerName: "Zoya & Imran Mirza",
    customerPhone: "+91 98450 30129",
    destination: "Gulmarg",
    supplierName: "The Khyber Himalayan Resort & Spa",
    confirmationNumber: "KHY-31029",
    serviceDate: INITIAL_BOOKINGS[2].travelStartDate,
    endDate: INITIAL_BOOKINGS[2].travelEndDate,
    title: "4-Night Stay — Premier Himalaya View",
    details: "2 Adults • Premier Room with Balcony • Breakfast & Dinner (MAP)",
    inclusionsOrMealPlan: "Breakfast, Dinner, Heated Pool Access, Airport Transfer coordination",
    pickupOrCheckInInfo: "Check-in: 15:00 hrs | Valid Photo ID Mandatory",
    emergencyContact: "ASL Srinagar Ops: +91 194 245 1900",
    specialInstructions: "Gondola Phase 2 morning slot tickets attached separately.",
    issuedBy: "Sofia Alvarez",
    issuedAt: daysAgo(6),
  },
  {
    id: "vch-4",
    voucherNumber: "VCH-4004",
    bookingId: "bk-3",
    bookingNumber: "BK-3003",
    type: "Activity",
    customerName: "Zoya & Imran Mirza",
    customerPhone: "+91 98450 30129",
    destination: "Gulmarg",
    supplierName: "Gulmarg Gondola & Snow Sports Desk",
    confirmationNumber: "GUL-PH2-7741",
    serviceDate: INITIAL_BOOKINGS[2].travelStartDate,
    endDate: INITIAL_BOOKINGS[2].travelStartDate,
    title: "Gulmarg Gondola Phase 1 & Phase 2 Pass (Morning Slot)",
    details: "2 Adults • Boarding Window 10:00 AM – 11:00 AM",
    inclusionsOrMealPlan: "Kongdoori (Phase 1) + Apharwat Peak (Phase 2) Return Passes",
    pickupOrCheckInInfo: "Reporting Point: Gulmarg Gondola Base Boarding Gate 30 mins prior",
    emergencyContact: "Bilal Lone (+91 96228 31092)",
    specialInstructions: "Carry warm gloves & sunglasses; weather subject to wind clearance.",
    issuedBy: "Sofia Alvarez",
    issuedAt: daysAgo(6),
  },
];

export const INITIAL_INVOICES: Invoice[] = INITIAL_BOOKINGS.slice(0, 6).map((bk, i) => {
  const num = 1001 + i;
  const taxRate = 5;
  const subtotal = Math.round(bk.totalAmount / (1 + taxRate / 100));
  const taxAmount = bk.totalAmount - subtotal;
  const balanceDue = Math.max(0, bk.totalAmount - bk.paidAmount);
  const status: Invoice["status"] =
    balanceDue === 0 ? "Paid" : bk.paidAmount > 0 ? "Partial" : "Unpaid";

  return {
    id: `inv-${i + 1}`,
    invoiceNumber: `INV-2026-${num}`,
    bookingId: bk.id,
    bookingNumber: bk.bookingNumber,
    customerId: `cust-${(i % 10) + 1}`,
    customerName: bk.customerName,
    customerPhone: bk.phone,
    customerEmail: bk.email,
    billingCity: bk.departureCity,
    customerGstin: "",
    issueDate: bk.createdAt.slice(0, 10),
    dueDate: daysFromNow(7 + i),
    lineItems: [
      {
        description: `${bk.packageTitle} (${bk.destination}, ${bk.adults}A${
          bk.children ? ` + ${bk.children}C` : ""
        })`,
        qty: 1,
        rate: subtotal,
        amount: subtotal,
      },
    ],
    subtotal,
    taxRate,
    taxAmount,
    discount: 0,
    totalAmount: bk.totalAmount,
    paidAmount: bk.paidAmount,
    balanceDue,
    status,
    receipts:
      bk.paidAmount > 0
        ? [
            {
              id: `rcp-${i + 1}`,
              receiptNumber: `RCP-${400 + i + 1}`,
              amount: bk.paidAmount,
              date: bk.createdAt.slice(0, 10),
              method: i % 2 === 0 ? "Bank Transfer" : "UPI",
              reference: `TXN${784210 + i * 19}`,
              recordedBy: "Marcus Holloway",
            },
          ]
        : [],
    notes: "50% booking advance received; balance due prior to voucher release.",
    createdAt: bk.createdAt,
  };
});

export const INITIAL_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: "tpl-1",
    name: "Enquiry Welcome & Requirement Check",
    category: "Greeting",
    body: "Hi {customerName}! Welcome to ASL Tours & Travels. Thank you for enquiring about {destination} from {departureCity}. Could you confirm your preferred travel dates so our specialist can prepare custom hotel options?",
  },
  {
    id: "tpl-2",
    name: "Quotation & Itinerary Shared",
    category: "Quotation",
    body: "Hello {customerName}, we have sent your tailored {destination} holiday quotation & day-wise itinerary via email. Let us know if you'd like any hotel upgrades or flight adjustments!",
  },
  {
    id: "tpl-3",
    name: "Follow-up Offer Check",
    category: "Follow-up",
    body: "Hi {customerName}, checking in on your {destination} trip plan. Room rates at top {hotelPreference} properties are selling fast for your dates—shall we lock in a refundable hold today?",
  },
  {
    id: "tpl-4",
    name: "Payment Balance Reminder",
    category: "Payment",
    body: "Dear {customerName}, gentle reminder from ASL Tours & Travels regarding the pending balance for your upcoming {destination} holiday so we can issue your confirmed hotel & cab vouchers.",
  },
  {
    id: "tpl-5",
    name: "Vouchers & Chauffeur Dispatch",
    category: "Dispatch",
    body: "Great news {customerName}! All hotel & transport vouchers for your {destination} departure are ready and dispatched. Our 24x7 Operations Desk is on standby for a smooth trip!",
  },
];

export const INITIAL_WHATSAPP_REMINDERS: WhatsAppReminder[] = [
  {
    id: "rem-1",
    leadId: "lead-1001",
    customerName: "Aarav Mehta",
    phone: "+91 98204 11882",
    templateName: "Quotation & Itinerary Shared",
    message: "Follow up with Aarav Mehta on Kashmir family quote & Dal Lake houseboat confirmation.",
    scheduledFor: daysFromNow(1),
    status: "Scheduled",
    createdAt: daysAgo(1),
  },
  {
    id: "rem-2",
    leadId: "lead-1002",
    customerName: "Rohan & Ananya Kapoor",
    phone: "+91 98112 44091",
    templateName: "Follow-up Offer Check",
    message: "Share Gulmarg Khyber availability & Gondola Phase 2 pass cost.",
    scheduledFor: daysFromNow(2),
    status: "Scheduled",
    createdAt: daysAgo(1),
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud-1",
    entityType: "quotation",
    entityId: "qt-1",
    entityLabel: "QT-2001 • Karan Malhotra",
    action: "Quotation Created",
    details: "Created Dubai Dazzle quotation (Total ₹2,10,000, Valid for 7 days)",
    actor: "Devon Brooks",
    actorRole: "Sales Executive",
    timestamp: daysAgo(2),
  },
  {
    id: "aud-2",
    entityType: "booking",
    entityId: "bk-2",
    entityLabel: "BK-3002 • Kabir & Rhea Bedi",
    action: "Vouchers Issued",
    details: "Issued Hotel (VCH-4001) and Transport (VCH-4002) vouchers for Address Dubai Marina.",
    actor: "Devon Brooks",
    actorRole: "Sales Executive",
    timestamp: daysAgo(5),
  },
  {
    id: "aud-3",
    entityType: "payment",
    entityId: "inv-1",
    entityLabel: "INV-2026-1001 • Rajeshwari & Pranav Joshi",
    action: "Payment Recorded",
    details: "Recorded advance receipt RCP-401 of ₹60,000 via Bank Transfer.",
    actor: "Marcus Holloway",
    actorRole: "Sales Manager",
    timestamp: daysAgo(6),
  },
  {
    id: "aud-4",
    entityType: "itinerary",
    entityId: "itin-1",
    entityLabel: "ITN-5001 • Aarav Mehta (Kashmir)",
    action: "AI Itinerary Generated",
    details: "Generated 5N/6D Kashmir family snow & Dal Lake circuit from Mumbai.",
    actor: "Priya Nair",
    actorRole: "Sales Executive",
    timestamp: daysAgo(2),
  },
];
