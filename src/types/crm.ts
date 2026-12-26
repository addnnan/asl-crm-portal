export type UserRole = "Admin" | "Sales Manager" | "Sales Executive";

export type LeadStatus =
  | "new"
  | "contacted"
  | "interested"
  | "qualified"
  | "proposal_sent"
  | "negotiation"
  | "converted"
  | "lost";

export type LeadSource =
  | "Facebook Lead Ads"
  | "WhatsApp Business"
  | "Manual Entry"
  | "Website Form";

export type LeadPriority = "high" | "medium" | "low";

export type TripType = "Family" | "Honeymoon" | "Solo" | "Group" | "Corporate";

export type HotelPreference =
  | "3-Star"
  | "4-Star"
  | "5-Star"
  | "Luxury Resort"
  | "Houseboat / Boutique";

export type ActivityType =
  | "created"
  | "status_change"
  | "assigned"
  | "note"
  | "call"
  | "email"
  | "whatsapp"
  | "meeting"
  | "task"
  | "quotation"
  | "booking"
  | "converted"
  | "lost";

export interface LeadActivity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}

export interface LeadNote {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  leadNumber: number;
  customerId?: string | null;
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  destination: string;
  departureCity: string;
  travelStartDate: string;
  travelEndDate: string;
  adults: number;
  children: number;
  tripType: TripType;
  budget: number;
  hotelPreference: HotelPreference;
  packageId?: string | null;
  source: LeadSource;
  campaignId: string | null;
  campaignName: string;
  status: LeadStatus;
  priority: LeadPriority;
  assignedToId: string | null;
  leadScore: number;
  followUpDate: string | null;
  createdAt: string;
  lastContactedAt: string | null;
  lostReason?: string;
  notes: LeadNote[];
  activities: LeadActivity[];
}

export interface TourPackage {
  id: string;
  code: string;
  title: string;
  destination: string;
  region: "Domestic" | "International";
  durationNights: number;
  durationDays: number;
  tripTypes: TripType[];
  hotelCategory: HotelPreference;
  pricePerAdult: number;
  pricePerChild: number;
  inclusions: string[];
  highlights: string[];
  active: boolean;
  bookingsCount: number;
  description: string;
}

export type QuotationStatus = "Draft" | "Sent" | "Revised" | "Accepted" | "Expired";

export interface QuotationCosting {
  hotelCost: number;
  transportCost: number;
  mealsCost: number;
  activitiesCost: number;
  otherCost: number;
  internalTotalCost: number;
  markupPercent: number;
  markupAmount: number;
  taxPercent: number;
  estimatedProfit: number;
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  leadId: string;
  customerId?: string | null;
  itineraryId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  destination: string;
  departureCity: string;
  packageId: string | null;
  packageTitle: string;
  travelStartDate: string;
  travelEndDate: string;
  adults: number;
  children: number;
  tripType: TripType;
  hotelPreference: HotelPreference;
  baseAmount: number;
  flightAndTransfers: number;
  taxesAndFees: number;
  discount: number;
  totalAmount: number;
  costing?: QuotationCosting;
  status: QuotationStatus;
  validUntil: string;
  assignedToId: string | null;
  inclusionsNote: string;
  exclusionsNote?: string;
  createdAt: string;
}

export type BookingStatus = "Confirmed" | "Vouchers Issued" | "In Progress" | "Completed" | "Cancelled";
export type PaymentStatus = "Pending" | "Partial" | "Paid" | "Refunded";
export type SupplierConfirmationStatus = "Pending" | "Requested" | "Confirmed";
export type OperationalStatus =
  | "Pre-Departure"
  | "Supplier Pending"
  | "Ready for Travel"
  | "On Trip"
  | "Completed";

export interface BookingOperations {
  hotelSupplierId?: string | null;
  hotelConfirmationNo: string;
  hotelStatus: SupplierConfirmationStatus;
  roomType: string;
  mealPlan: "EPAI" | "CP" | "MAP" | "AP";
  transportVendor: string;
  vehicleInfo: string;
  driverContact: string;
  transportStatus: SupplierConfirmationStatus;
  activitiesNote: string;
  activityStatus: SupplierConfirmationStatus;
  operationalStatus: OperationalStatus;
  opsNotes: string;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  leadId: string | null;
  quotationId: string | null;
  customerId?: string | null;
  customerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  destination: string;
  departureCity: string;
  packageTitle: string;
  travelStartDate: string;
  travelEndDate: string;
  adults: number;
  children: number;
  tripType: TripType;
  hotelPreference: HotelPreference;
  hotelName: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  assignedToId: string | null;
  opsAssigneeId?: string | null;
  operations?: BookingOperations;
  specialRequests: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  phone: string;
  department: string;
  officeId?: string;
  active: boolean;
  monthlyTarget: number;
  avatarColor: string;
  joinedAt: string;
}

export type TaskPriority = "high" | "medium" | "low";
export type TaskType =
  | "Call"
  | "WhatsApp"
  | "Email"
  | "Quote Follow-up"
  | "Itinerary Review"
  | "Payment Reminder"
  | "Visa / Docs";

export interface Task {
  id: string;
  title: string;
  description: string;
  leadId: string | null;
  assignedToId: string;
  type: TaskType;
  priority: TaskPriority;
  dueDate: string;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export type CampaignStatus = "Active" | "Paused" | "Completed";

export interface Campaign {
  id: string;
  name: string;
  source: LeadSource;
  destinationFocus: string;
  status: CampaignStatus;
  budget: number;
  spent: number;
  clicks: number;
  leadsGenerated: number;
  conversions: number;
  startDate: string;
  endDate: string | null;
  objective: string;
}

export type ConversationChannel = "WhatsApp" | "Facebook Messenger";

export interface Message {
  id: string;
  sender: "lead" | "agent";
  senderName: string;
  text: string;
  timestamp: string;
  status?: "sent" | "delivered" | "read";
}

export interface Conversation {
  id: string;
  leadId: string;
  channel: ConversationChannel;
  unreadCount: number;
  lastMessageAt: string;
  messages: Message[];
}

export interface LeadStatusConfig {
  key: LeadStatus;
  label: string;
  color: string;
  enabled: boolean;
}

export interface LeadSourceConfig {
  key: LeadSource;
  label: string;
  enabled: boolean;
  autoAssign: boolean;
}

export interface IntegrationConfig {
  facebook: {
    connected: boolean;
    pageName: string;
    adAccountId: string;
    webhookStatus: "Placeholder" | "Simulated Active";
    lastSyncedAt: string | null;
  };
  whatsapp: {
    connected: boolean;
    businessName: string;
    phoneNumberId: string;
    webhookStatus: "Placeholder" | "Simulated Active";
    lastSyncedAt: string | null;
  };
}

export interface OfficeLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  managerName: string;
  active: boolean;
}

export interface DestinationConfig {
  id: string;
  name: string;
  region: "Domestic" | "International";
  popularSeason: string;
  active: boolean;
}

export interface CompanyProfileConfig {
  companyName: string;
  tagline: string;
  gstin: string;
  pan: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  bankName: string;
  bankAccount: string;
  bankIfsc: string;
}

export interface TaxAndNumberingConfig {
  defaultGstPercent: number;
  tcsPercent: number;
  quotationPrefix: string;
  invoicePrefix: string;
  voucherPrefix: string;
}

export interface DocumentTemplatesConfig {
  quotationTerms: string;
  voucherTerms: string;
  invoiceTerms: string;
}

export interface CrmSettings {
  workspaceName: string;
  currency: "INR" | "USD" | "AED" | "EUR" | "GBP";
  timezone: string;
  defaultPageSize: number;
  autoAssignNewLeads: boolean;
  notifications: {
    emailNewLead: boolean;
    inAppFollowUpReminder: boolean;
    dailyDigest: boolean;
    overdueAlerts: boolean;
  };
  leadStatuses: LeadStatusConfig[];
  leadSources: LeadSourceConfig[];
  integrations: IntegrationConfig;
  company?: CompanyProfileConfig;
  offices?: OfficeLocation[];
  destinations?: DestinationConfig[];
  taxConfig?: TaxAndNumberingConfig;
  documentTemplates?: DocumentTemplatesConfig;
}

export type WhatsAppConsentStatus = "Opted In" | "Pending" | "Opted Out";

export interface Customer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  passportNumber?: string;
  preferences: string;
  tags: string[];
  whatsappConsent: WhatsAppConsentStatus;
  whatsappConsentDate: string | null;
  notes: string;
  createdAt: string;
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  title: string;
  destination: string;
  hotelName: string;
  roomType: string;
  mealPlan: string;
  transfers: string;
  sightseeing: string[];
  activities: string[];
  notes: string;
}

export interface Itinerary {
  id: string;
  itineraryNumber: string;
  title: string;
  leadId: string | null;
  customerId: string | null;
  destination: string;
  departureCity: string;
  durationNights: number;
  durationDays: number;
  tripType: TripType;
  hotelCategory: HotelPreference;
  adults: number;
  children: number;
  highlights: string[];
  days: ItineraryDay[];
  aiPromptSummary: string;
  isAiGenerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SupplierCategory = "Hotel" | "Transport" | "DMC" | "Activity" | "Airline";

export interface Supplier {
  id: string;
  code: string;
  name: string;
  category: SupplierCategory;
  destination: string;
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstNumber: string;
  rating: number;
  paymentTerms: string;
  active: boolean;
  notes: string;
}

export interface HotelRoomRate {
  roomType: string;
  mealPlan: "EPAI" | "CP" | "MAP" | "AP";
  b2bRate: number;
  rackRate: number;
}

export interface HotelProperty {
  id: string;
  supplierId: string | null;
  name: string;
  destination: string;
  starCategory: HotelPreference;
  address: string;
  contactPhone: string;
  contactEmail: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  amenities: string[];
  roomRates: HotelRoomRate[];
  active: boolean;
}

export type VoucherType = "Hotel" | "Transport" | "Activity";

export interface Voucher {
  id: string;
  voucherNumber: string;
  bookingId: string;
  bookingNumber: string;
  type: VoucherType;
  customerName: string;
  customerPhone: string;
  destination: string;
  supplierName: string;
  confirmationNumber: string;
  serviceDate: string;
  endDate: string;
  title: string;
  details: string;
  inclusionsOrMealPlan: string;
  pickupOrCheckInInfo: string;
  emergencyContact: string;
  specialInstructions: string;
  issuedBy: string;
  issuedAt: string;
}

export type InvoiceStatus = "Unpaid" | "Partial" | "Paid" | "Overdue";
export type PaymentMethod = "UPI" | "Bank Transfer" | "Credit/Debit Card" | "Cash" | "Cheque";

export interface InvoiceLineItem {
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

export interface PaymentReceipt {
  id: string;
  receiptNumber: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  reference: string;
  recordedBy: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  bookingId: string | null;
  bookingNumber: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  billingCity: string;
  customerGstin: string;
  issueDate: string;
  dueDate: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  receipts: PaymentReceipt[];
  notes: string;
  createdAt: string;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  category: "Follow-up" | "Quotation" | "Payment" | "Dispatch" | "Greeting";
  body: string;
}

export interface WhatsAppReminder {
  id: string;
  leadId: string;
  customerName: string;
  phone: string;
  templateName: string;
  message: string;
  scheduledFor: string;
  status: "Scheduled" | "Sent" | "Cancelled";
  createdAt: string;
}

export type AuditLogEntityType =
  | "lead"
  | "customer"
  | "itinerary"
  | "quotation"
  | "booking"
  | "voucher"
  | "invoice"
  | "payment"
  | "supplier"
  | "whatsapp"
  | "settings";

export interface AuditLogEntry {
  id: string;
  entityType: AuditLogEntityType;
  entityId: string;
  entityLabel: string;
  action: string;
  details: string;
  actor: string;
  actorRole: UserRole;
  timestamp: string;
}
