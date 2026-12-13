import { LeadPriority, LeadSource, LeadStatus, UserRole } from "@/types/crm";

export interface JourneyStep {
  stepNumber: number;
  id: string;
  title: string;
  shortTitle: string;
  actorRole: string;
  actorName: string;
  moduleName: string;
  moduleRoute: string;
  leadStatus: LeadStatus;
  secondaryStatusLabel: string;
  summary: string;
  whatHappens: string[];
  buttonsToUse: Array<{ label: string; purpose: string }>;
  samplePayload: Record<string, string>;
}

export const SCENARIO_OVERVIEW = {
  leadNumber: "TRV-1099",
  customerCode: "ASL-C199",
  customerName: "Rohan Malhotra",
  phone: "+91 98209 55120",
  whatsapp: "+91 98209 55120",
  email: "rohan.malhotra@gmail.com",
  destination: "Kashmir",
  departureCity: "Mumbai",
  duration: "5 Days (4 Nights)",
  travelDates: "14 May 2026 → 18 May 2026",
  pax: "2 Adults",
  tripType: "Family" as const,
  hotelPreference: "4-Star" as const,
  budget: 40000,
  source: "Facebook Lead Ads" as LeadSource,
  campaign: "Kashmir Summer Escape",
  priority: "high" as LeadPriority,
};

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    stepNumber: 1,
    id: "capture",
    title: "Enquiry Arrives",
    shortTitle: "1. Lead Capture",
    actorRole: "System / Any Staff",
    actorName: "Facebook Ad (or Manual Entry)",
    moduleName: "Enquiries",
    moduleRoute: "/leads",
    leadStatus: "new",
    secondaryStatusLabel: "New Enquiry Saved",
    summary:
      "Rohan Malhotra fills out a Facebook form for a 5-day Kashmir trip for 2 adults with a ₹40,000 budget.",
    whatHappens: [
      "The request appears in Enquiries (#TRV-1099) with his name, phone, travel dates, and ₹40,000 budget.",
      "The CRM checks if Rohan is already in the Customer Database so duplicate profiles are not created.",
    ],
    buttonsToUse: [
      { label: "+ Add Enquiry", purpose: "Use this when a customer calls or walks in." },
    ],
    samplePayload: {
      Customer: "Rohan Malhotra",
      Destination: "Kashmir • 5 Days",
      Travellers: "2 Adults",
      Budget: "₹40,000",
    },
  },
  {
    stepNumber: 2,
    id: "assignment",
    title: "Assign to a Travel Executive",
    shortTitle: "2. Assignment",
    actorRole: "Admin or Sales Manager",
    actorName: "Marcus Holloway (Manager)",
    moduleName: "Enquiries / Team",
    moduleRoute: "/leads",
    leadStatus: "new",
    secondaryStatusLabel: "Assigned to Priya",
    summary:
      "A Manager assigns Rohan's enquiry to Priya Nair, who handles Kashmir trips.",
    whatHappens: [
      "Only an Admin or Sales Manager can assign enquiries to team members.",
      "Priya immediately sees the enquiry in her list and knows it is her responsibility.",
    ],
    buttonsToUse: [
      { label: "Assign Consultant", purpose: "Pick the team member who will talk to the customer." },
    ],
    samplePayload: {
      "Assigned By": "Marcus Holloway",
      "Assigned To": "Priya Nair",
      Priority: "High",
    },
  },
  {
    stepNumber: 3,
    id: "followup",
    title: "Contact & Follow Up with Customer",
    shortTitle: "3. Follow-up",
    actorRole: "Sales Executive",
    actorName: "Priya Nair",
    moduleName: "Inbox & Follow-ups",
    moduleRoute: "/leads/lead-1001",
    leadStatus: "qualified",
    secondaryStatusLabel: "Customer Qualified",
    summary:
      "Priya calls and messages Rohan on WhatsApp to confirm his dates and hotel wishes, then writes quick notes.",
    whatHappens: [
      "Sending a message or logging a call updates the status from New to Contacted.",
      "Priya schedules a follow-up reminder for the next day so she never forgets to call back.",
    ],
    buttonsToUse: [
      { label: "WhatsApp / Inbox", purpose: "Send a ready-made greeting or reply message." },
      { label: "Schedule Follow-up", purpose: "Add a reminder task with a due date." },
    ],
    samplePayload: {
      Status: "Contacted → Qualified",
      Note: "Wants 1 night Dal Lake houseboat + Gulmarg visit",
      Reminder: "Call tomorrow at 2:00 PM",
    },
  },
  {
    stepNumber: 4,
    id: "itinerary",
    title: "Create a Day-Wise Travel Plan",
    shortTitle: "4. Itinerary",
    actorRole: "Sales Executive",
    actorName: "Priya Nair",
    moduleName: "AI Itinerary Builder",
    moduleRoute: "/itineraries",
    leadStatus: "qualified",
    secondaryStatusLabel: "5-Day Plan Ready",
    summary:
      "Priya builds a 5-day Kashmir schedule showing hotels, meals, sightseeing, and cab transfers for each day.",
    whatHappens: [
      "One click generates a sample 5-day plan for Srinagar, Gulmarg, and Pahalgam (using built-in demo templates).",
      "Priya can edit any day's hotel, meal plan, or sightseeing before saving.",
    ],
    buttonsToUse: [
      { label: "Generate AI Itinerary", purpose: "Drafts a day-by-day trip plan in seconds." },
      { label: "Create Quote", purpose: "Sends this trip plan straight into a price quote." },
    ],
    samplePayload: {
      "Day 1": "Srinagar Arrival & Dal Lake Shikara",
      "Day 2–3": "Gulmarg Snow & Pahalgam Valley",
      "Day 4–5": "Mughal Gardens & Airport Drop",
    },
  },
  {
    stepNumber: 5,
    id: "quotation",
    title: "Prepare & Send Price Quotation",
    shortTitle: "5. Quotation",
    actorRole: "Sales Executive",
    actorName: "Priya Nair",
    moduleName: "Quotations",
    moduleRoute: "/quotations",
    leadStatus: "proposal_sent",
    secondaryStatusLabel: "Quote Sent (₹40,000)",
    summary:
      "Priya enters hotel, cab, meal, and tax costs to create a ₹40,000 quote and downloads a clean PDF for Rohan.",
    whatHappens: [
      "The CRM calculates internal profit privately (₹33,800 cost + ₹4,295 margin + ₹1,905 GST = ₹40,000).",
      "The customer PDF hides your internal costs and profit—it only shows the trip plan and ₹40,000 total.",
    ],
    buttonsToUse: [
      { label: "Save Quotation", purpose: "Saves the quote and moves the enquiry to Quote Sent." },
      { label: "ASL Customer PDF", purpose: "Downloads a clean price quote to share with the customer." },
    ],
    samplePayload: {
      "Quote #": "QT-2099",
      "Your Cost (Private)": "₹33,800",
      "Customer Price": "₹40,000 (incl. GST)",
    },
  },
  {
    stepNumber: 6,
    id: "approval",
    title: "Customer Approves the Quote",
    shortTitle: "6. Approval",
    actorRole: "Sales Executive / Manager",
    actorName: "Priya Nair",
    moduleName: "Quotations",
    moduleRoute: "/quotations",
    leadStatus: "negotiation",
    secondaryStatusLabel: "Quote Accepted",
    summary:
      "Rohan agrees to the ₹40,000 package and sends an advance payment of ₹20,000 to lock his dates.",
    whatHappens: [
      "If the customer wants changes, the quote can be edited and marked Revised.",
      "If the customer says no, the enquiry is marked Lost with a short reason.",
    ],
    buttonsToUse: [
      { label: "Convert to Booking", purpose: "Turns the accepted quote into a confirmed trip." },
    ],
    samplePayload: {
      "Quote Status": "Accepted",
      "Advance Agreed": "₹20,000 (50%)",
    },
  },
  {
    stepNumber: 7,
    id: "booking",
    title: "Confirm the Booking",
    shortTitle: "7. Booking",
    actorRole: "Sales Executive",
    actorName: "Priya Nair",
    moduleName: "Bookings",
    moduleRoute: "/bookings",
    leadStatus: "converted",
    secondaryStatusLabel: "Booking Confirmed",
    summary:
      "All of Rohan's details, dates, hotel, and ₹20,000 advance copy automatically into Booking #BK-3099.",
    whatHappens: [
      "You do not have to re-type phone numbers, dates, or package details.",
      "The enquiry automatically marks as Booked, and ₹20,000 shows as Balance Due.",
    ],
    buttonsToUse: [
      { label: "Confirm & Create Booking", purpose: "Creates the booking and opens the Bookings list." },
    ],
    samplePayload: {
      "Booking #": "BK-3099",
      "Paid So Far": "₹20,000",
      "Balance Left": "₹20,000",
    },
  },
  {
    stepNumber: 8,
    id: "operations",
    title: "Arrange Hotels, Cabs & Activities",
    shortTitle: "8. Operations",
    actorRole: "Admin / Coordinator",
    actorName: "Elena Vance (Coordinator)",
    moduleName: "Bookings & Suppliers",
    moduleRoute: "/bookings",
    leadStatus: "converted",
    secondaryStatusLabel: "Ready for Travel",
    summary:
      "Staff book the rooms and cab with partner hotels and drivers, then save confirmation numbers on the booking.",
    whatHappens: [
      "A team member is assigned as Coordinator to confirm the hotel room, meal plan, and airport cab.",
      "Once confirmed, the trip changes from Pre-Departure to Ready for Travel.",
    ],
    buttonsToUse: [
      { label: "Ops", purpose: "Open a booking to enter hotel confirmation # and driver details." },
    ],
    samplePayload: {
      "Hotel Status": "Confirmed (#HTL-5591)",
      "Cab Status": "Confirmed (Innova)",
      "Trip Readiness": "Ready for Travel",
    },
  },
  {
    stepNumber: 9,
    id: "voucher-invoice",
    title: "Generate Vouchers & Customer Invoice",
    shortTitle: "9. Vouchers & Bill",
    actorRole: "Sales Executive / Coordinator",
    actorName: "Priya Nair",
    moduleName: "Vouchers & Invoices",
    moduleRoute: "/vouchers",
    leadStatus: "converted",
    secondaryStatusLabel: "Vouchers & Bill Issued",
    summary:
      "Priya creates printable hotel and cab vouchers for Rohan along with his GST invoice.",
    whatHappens: [
      "Vouchers give the customer their check-in times, hotel address, and driver contact.",
      "The invoice shows the ₹40,000 total, GST tax, and the ₹20,000 advance already paid.",
    ],
    buttonsToUse: [
      { label: "Generate Vouchers", purpose: "Creates printable Hotel & Transport PDF vouchers." },
      { label: "Generate Invoice", purpose: "Creates the customer bill with GST and bank details." },
    ],
    samplePayload: {
      Vouchers: "Hotel + Cab PDFs Ready",
      "Invoice #": "INV-2026-1099",
    },
  },
  {
    stepNumber: 10,
    id: "payment",
    title: "Collect & Track Remaining Payment",
    shortTitle: "10. Payments",
    actorRole: "Sales Manager / Admin",
    actorName: "Marcus Holloway",
    moduleName: "Invoices & Billing",
    moduleRoute: "/invoices",
    leadStatus: "converted",
    secondaryStatusLabel: "Fully Paid (₹0 Due)",
    summary:
      "Before departure, Rohan pays the remaining ₹20,000 by UPI. Staff record the receipt and the balance drops to ₹0.",
    whatHappens: [
      "Unpaid or overdue bills are highlighted so the team knows who to remind.",
      "Recording a payment on the invoice automatically marks the booking as Paid too.",
    ],
    buttonsToUse: [
      { label: "Pay / Record Payment", purpose: "Save UPI, card, cash, or bank transfer receipts." },
    ],
    samplePayload: {
      "Second Payment": "₹20,000 via UPI",
      "Balance Due": "₹0 (Paid in Full)",
    },
  },
  {
    stepNumber: 11,
    id: "completion",
    title: "Complete Trip & Update Customer History",
    shortTitle: "11. Completion",
    actorRole: "Admin / Sales Executive",
    actorName: "Elena Vance",
    moduleName: "Bookings & Customers",
    moduleRoute: "/customers",
    leadStatus: "converted",
    secondaryStatusLabel: "Trip Completed",
    summary:
      "After Rohan finishes his holiday, the booking is marked Completed and his customer profile shows the full trip history.",
    whatHappens: [
      "Rohan's Customer Database page keeps a permanent record of his enquiry, quote, booking, and payments.",
      "Dashboard and Reports automatically update total revenue and conversions.",
    ],
    buttonsToUse: [
      { label: "Mark Completed", purpose: "Closes out the trip once the customer returns home." },
    ],
    samplePayload: {
      "Booking Status": "Completed",
      "Customer Total": "₹40,000 (1 Trip)",
    },
  },
];

export interface RoleGuideSpec {
  id: string;
  roleTitle: string;
  badgeRole?: UserRole;
  isImplemented: boolean;
  loginEmail?: string;
  loginPassword?: string;
  tagline: string;
  overview: string;
  dailyWorkflow: string[];
  permissionsSummary: Array<{ capability: string; allowed: boolean }>;
  keyModules: Array<{ name: string; route: string; reason: string }>;
  note?: string;
}

export const ROLE_GUIDES: RoleGuideSpec[] = [
  {
    id: "admin",
    roleTitle: "Admin",
    badgeRole: "Admin",
    isImplemented: true,
    loginEmail: "admin@clearsightcrm.com",
    loginPassword: "Admin@123",
    tagline: "Full control of users, company settings, reports, and all bookings.",
    overview:
      "The agency owner or director uses the Admin account to see overall sales, manage staff logins, edit company details and taxes, and monitor every enquiry and payment.",
    dailyWorkflow: [
      "Check today's new enquiries, quotes, and bookings on the Dashboard.",
      "View total revenue, pending payments, and profit estimates in Reports.",
      "Add or deactivate staff accounts and set monthly targets in Team Management.",
      "Update company logo details, GST rates, offices, and PDF terms in Settings.",
    ],
    permissionsSummary: [
      { capability: "View all enquiries, customers, quotes & bookings", allowed: true },
      { capability: "Assign leads & delete multiple leads at once", allowed: true },
      { capability: "Add, edit, or deactivate staff accounts", allowed: true },
      { capability: "Change company details, taxes & settings", allowed: true },
      { capability: "Export sales and payment reports", allowed: true },
    ],
    keyModules: [
      { name: "Dashboard", route: "/", reason: "See agency numbers at a glance" },
      { name: "Team Management", route: "/team", reason: "Manage staff & branch offices" },
      { name: "Reports", route: "/reports", reason: "Check revenue, dues & profit" },
      { name: "Settings", route: "/settings", reason: "Set GST, offices & PDF terms" },
    ],
  },
  {
    id: "manager",
    roleTitle: "Sales Manager",
    badgeRole: "Sales Manager",
    isImplemented: true,
    loginEmail: "manager@clearsightcrm.com",
    loginPassword: "Manager@123",
    tagline: "Assigns leads, tracks the sales pipeline, and reviews team performance.",
    overview:
      "The Sales Manager makes sure incoming leads are handed out quickly, follow-ups happen on time, and quotes turn into confirmed bookings.",
    dailyWorkflow: [
      "Assign incoming Facebook and WhatsApp enquiries to Sales Executives.",
      "Check the Sales Pipeline board to see which quotes need follow-up.",
      "Review consultant targets and overdue follow-up tasks.",
      "Check campaign results and download sales reports.",
    ],
    permissionsSummary: [
      { capability: "View enquiries, quotes, bookings & pipeline", allowed: true },
      { capability: "Assign enquiries to Sales Executives", allowed: true },
      { capability: "Manage ad campaigns & export reports", allowed: true },
      { capability: "Bulk delete enquiries", allowed: false },
      { capability: "Edit staff accounts or system settings", allowed: false },
    ],
    keyModules: [
      { name: "Enquiries", route: "/leads", reason: "Assign new leads to team members" },
      { name: "Sales Pipeline", route: "/pipeline", reason: "See deals across every stage" },
      { name: "Campaigns", route: "/campaigns", reason: "Track Facebook & WhatsApp ads" },
      { name: "Reports", route: "/reports", reason: "Review team conversion rates" },
    ],
  },
  {
    id: "exec",
    roleTitle: "Sales Executive",
    badgeRole: "Sales Executive",
    isImplemented: true,
    loginEmail: "exec@clearsightcrm.com",
    loginPassword: "Exec@123",
    tagline: "Talks to travellers, builds itineraries, sends quotes, and confirms bookings.",
    overview:
      "The Sales Executive handles day-to-day customer conversations from the first call or WhatsApp message all the way to booking confirmation.",
    dailyWorkflow: [
      "Reply to customer messages in Inbox & check due reminders in Follow-ups.",
      "Call enquiries, write notes, and update their stage on the Pipeline.",
      "Create 5-day or custom holiday plans in AI Itinerary Builder.",
      "Send price quotes, convert approved quotes into bookings, and issue vouchers.",
    ],
    permissionsSummary: [
      { capability: "Create and edit enquiries, notes & follow-ups", allowed: true },
      { capability: "Send WhatsApp replies, itineraries, quotes & bookings", allowed: true },
      { capability: "Assign leads to other team members", allowed: false },
      { capability: "Edit team accounts, campaigns or settings", allowed: false },
      { capability: "Bulk delete enquiries or export billing reports", allowed: false },
    ],
    keyModules: [
      { name: "Inbox & WhatsApp", route: "/inbox", reason: "Chat with customers using templates" },
      { name: "AI Itinerary Builder", route: "/itineraries", reason: "Draft day-wise trip plans" },
      { name: "Quotations", route: "/quotations", reason: "Price trips & download customer PDFs" },
      { name: "Follow-ups", route: "/tasks", reason: "Keep track of calls to make today" },
    ],
  },
  {
    id: "ops",
    roleTitle: "Operations Staff",
    isImplemented: false,
    tagline: "Not a separate login account yet — handled inside Bookings & Vouchers.",
    overview:
      "Currently, the CRM has 3 login roles: Admin, Sales Manager, and Sales Executive. There is no separate 'Operations Staff' login role.",
    note: "How it works today: Any active staff member can be chosen as the 'Coordinator' inside a Booking to confirm hotels, drivers, and activities and generate travel vouchers.",
    dailyWorkflow: [
      "Open Confirmed Bookings and click 'Ops' to pick a Coordinator.",
      "Enter the hotel confirmation number, meal plan, cab vehicle, and driver phone.",
      "Change hotel, cab, and activity statuses to Confirmed.",
      "Create Hotel, Transport, and Activity PDF vouchers in Voucher Generator.",
    ],
    permissionsSummary: [
      { capability: "Separate 'Operations Staff' login role", allowed: false },
      { capability: "Assign a Coordinator on any booking", allowed: true },
      { capability: "Track hotel, cab & activity confirmations", allowed: true },
      { capability: "Print Hotel, Transport & Activity vouchers", allowed: true },
    ],
    keyModules: [
      { name: "Bookings & Ops", route: "/bookings", reason: "Track hotel & cab confirmations" },
      { name: "Voucher Generator", route: "/vouchers", reason: "Download customer travel vouchers" },
      { name: "Hotels & Suppliers", route: "/suppliers", reason: "Check hotel rates & contact details" },
    ],
  },
];

export interface ModuleGuideItem {
  name: string;
  route: string;
  category: "Overview" | "Sales & Customers" | "Trips & Billing" | "Team & Setup";
  primaryUsers: string;
  purpose: string;
  connectsTo: string;
}

export const CRM_MODULES: ModuleGuideItem[] = [
  {
    name: "Dashboard",
    route: "/",
    category: "Overview",
    primaryUsers: "Everyone",
    purpose: "Shows today's enquiries, active quotes, confirmed bookings, and team activity in one place.",
    connectsTo: "Pulls numbers from Enquiries, Quotes & Bookings",
  },
  {
    name: "Enquiries (Leads)",
    route: "/leads",
    category: "Sales & Customers",
    primaryUsers: "Admin, Manager, Executive",
    purpose: "Master list of travel enquiries with search, filters, sorting, bulk assign, and CSV download.",
    connectsTo: "Links to Customers, Pipeline, Quotes & Bookings",
  },
  {
    name: "Customer Database",
    route: "/customers",
    category: "Sales & Customers",
    primaryUsers: "Everyone",
    purpose: "Stores every traveller's profile, stops duplicate entries, and links all their past trips and bills.",
    connectsTo: "Connects Enquiries, Quotes, Bookings & Invoices",
  },
  {
    name: "Sales Pipeline",
    route: "/pipeline",
    category: "Sales & Customers",
    primaryUsers: "Admin, Manager, Executive",
    purpose: "A visual drag-and-drop board showing every enquiry from New Enquiry to Booked or Lost.",
    connectsTo: "Updates Enquiry stages instantly",
  },
  {
    name: "Inbox & WhatsApp",
    route: "/inbox",
    category: "Sales & Customers",
    primaryUsers: "Executive, Manager",
    purpose: "Simulated WhatsApp & Messenger chat with ready-made reply templates, consent status, and reminders.",
    connectsTo: "Updates customer contact history & follow-ups",
  },
  {
    name: "Follow-ups",
    route: "/tasks",
    category: "Sales & Customers",
    primaryUsers: "Everyone",
    purpose: "Simple to-do list for overdue, upcoming, and finished calls, quote follow-ups, and payment reminders.",
    connectsTo: "Shows alerts in the top notification bell",
  },
  {
    name: "Tour Packages",
    route: "/packages",
    category: "Trips & Billing",
    primaryUsers: "Admin, Executive",
    purpose: "Ready-made holiday packages (Kashmir, Gulmarg, Ladakh, Goa, Dubai) with starting prices.",
    connectsTo: "Quickly fills details in New Enquiries & Quotes",
  },
  {
    name: "AI Itinerary Builder",
    route: "/itineraries",
    category: "Trips & Billing",
    primaryUsers: "Executive, Admin",
    purpose: "Drafts day-by-day trip plans (hotels, meals, sightseeing, cabs) using built-in templates—no outside AI.",
    connectsTo: "Attaches to Enquiries & Customer Quote PDFs",
  },
  {
    name: "Quotations",
    route: "/quotations",
    category: "Trips & Billing",
    primaryUsers: "Executive, Manager, Admin",
    purpose: "Calculates hotel/cab costs, markup, and GST, and creates clean customer PDFs with your costs hidden.",
    connectsTo: "Accepted quotes convert straight into Bookings",
  },
  {
    name: "Bookings & Ops",
    route: "/bookings",
    category: "Trips & Billing",
    primaryUsers: "Everyone",
    purpose: "Manages confirmed holidays, hotel & cab confirmations, assigned coordinators, and advance payments.",
    connectsTo: "Generates Vouchers and Invoices",
  },
  {
    name: "Voucher Generator",
    route: "/vouchers",
    category: "Trips & Billing",
    primaryUsers: "Executive, Coordinator",
    purpose: "Creates printable PDF confirmation vouchers for hotels, airport cabs, and sightseeing activities.",
    connectsTo: "Reads details from Confirmed Bookings",
  },
  {
    name: "Invoices & Billing",
    route: "/invoices",
    category: "Trips & Billing",
    primaryUsers: "Admin, Manager, Executive",
    purpose: "Issues numbered GST invoices, records UPI/bank/card receipts, and tracks unpaid balances.",
    connectsTo: "Automatically updates Booking payment status",
  },
  {
    name: "Hotels & Suppliers",
    route: "/suppliers",
    category: "Trips & Billing",
    primaryUsers: "Everyone",
    purpose: "Directory of partner hotels, room rates, meal plans, cancellation rules, and cab/DMC vendors.",
    connectsTo: "Helps price quotes and confirm bookings",
  },
  {
    name: "Campaigns & Sources",
    route: "/campaigns",
    category: "Team & Setup",
    primaryUsers: "Admin, Manager",
    purpose: "Tracks Facebook and WhatsApp ad performance and lets you test sample incoming leads.",
    connectsTo: "Adds new leads into Enquiries",
  },
  {
    name: "Team Management",
    route: "/team",
    category: "Team & Setup",
    primaryUsers: "Admin, Manager",
    purpose: "Lists staff members, their roles, branch offices, targets, and lets managers assign leads.",
    connectsTo: "Used across all assignment dropdowns",
  },
  {
    name: "Reports & Analytics",
    route: "/reports",
    category: "Overview",
    primaryUsers: "Admin, Manager",
    purpose: "Charts and tables for conversions, destinations, collected payments, dues, profit & CSV/PDF exports.",
    connectsTo: "Combines Enquiries, Bookings & Invoices",
  },
  {
    name: "Audit Trail",
    route: "/audit-log",
    category: "Overview",
    primaryUsers: "Admin (Viewable by All)",
    purpose: "Automatic log showing who created or updated enquiries, quotes, bookings, vouchers, and payments.",
    connectsTo: "Records changes across all CRM pages",
  },
  {
    name: "Settings",
    route: "/settings",
    category: "Team & Setup",
    primaryUsers: "Admin (Full), Staff (Profile & Theme)",
    purpose: "Controls dark/light theme, sidebar size, company GST/bank details, branch offices, and PDF terms.",
    connectsTo: "Applies branding and tax rules everywhere",
  },
];
