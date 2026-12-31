import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  ActivityType,
  AuditLogEntityType,
  AuditLogEntry,
  Booking,
  BookingOperations,
  BookingServiceItem,
  BookingServiceStatus,
  BookingStatus,
  Campaign,
  Conversation,
  CrmSettings,
  Customer,
  HotelPreference,
  HotelProperty,
  Invoice,
  InvoiceStatus,
  Itinerary,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PaymentMethod,
  PaymentReceipt,
  PaymentStatus,
  Quotation,
  QuotationCosting,
  QuotationStatus,
  Supplier,
  SupplierPayable,
  SupplierPaymentRecord,
  Task,
  TourPackage,
  TripType,
  User,
  UserRole,
  Voucher,
  WhatsAppConsentStatus,
  WhatsAppReminder,
  WhatsAppTemplate,
} from "@/types/crm";
import {
  INITIAL_WHATSAPP_REMINDERS,
  INITIAL_WHATSAPP_TEMPLATES,
} from "@/data/mockOperations";
import { INITIAL_CONVERSATIONS } from "@/data/mockConversations";
import { INITIAL_SETTINGS } from "@/data/mockSettings";
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from "@/utils/storage";
import { useAuth } from "./AuthContext";
import { ApiError, ApiUser, apiDelete, apiGet, apiPatch, apiPost, apiPut } from "@/api/client";

interface LeadApiRecord
  extends Omit<Lead, "budget" | "campaignId" | "travelStartDate" | "travelEndDate"> {
  budget: string | number;
  campaignId: string | null;
  travelStartDate: string | null;
  travelEndDate: string | null;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  results: T[];
}

export interface LeadApiOptions {
  sources: { id: string; key: string; label: string; enabled: boolean }[];
  stages: { id: string; key: LeadStatus; label: string; position: number; enabled: boolean }[];
  campaigns: { id: string; name: string; source: string }[];
  packages: { id: string; title: string }[];
  assignees: User[];
  opsAssignees: User[];
}

interface LeadApiOptionsResponse extends Omit<LeadApiOptions, "assignees" | "opsAssignees"> {
  assignees: ApiUser[];
  opsAssignees?: ApiUser[];
}

export interface ReportsSummaryResponse {
  totalLeads: number;
  convertedLeads: number;
  conversionRate: number;
  totalQuotes: number;
  acceptedQuotes: number;
  activeBookings: number;
  completedBookings: number;
  bookedRevenue: string;
  totalCollected: string;
  totalOutstanding: string;
  estimatedProfit: string;
  byStage: Array<{ stage__key: string; stage__label: string; count: number }>;
  bySource: Array<{ source__label: string; leads: number; converted: number }>;
  byDestination: Array<{ destination: string; enquiries: number; booked: number }>;
}

export interface NewLeadInput {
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
  status: LeadStatus;
  priority: LeadPriority;
  assignedToId: string | null;
  leadScore: number;
  followUpDate: string | null;
  initialNote?: string;
}

export interface NewTaskInput {
  title: string;
  description: string;
  leadId: string | null;
  assignedToId: string;
  type: Task["type"];
  priority: Task["priority"];
  dueDate: string;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
}

export interface NewQuotationInput {
  leadId: string;
  customerId?: string | null;
  itineraryId?: string | null;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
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
  costing?: QuotationCosting;
  status: QuotationStatus;
  validUntil: string;
  assignedToId: string | null;
  inclusionsNote: string;
  exclusionsNote?: string;
  paymentSchedule?: string;
  terms?: string;
}

export interface ConvertToBookingInput {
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
  hotelId?: string | null;
  servicesPayload?: Partial<BookingServiceItem>[];
  totalAmount: number;
  paidAmount: number;
  bookingStatus: BookingStatus;
  assignedToId: string | null;
  opsAssigneeId?: string | null;
  operations?: BookingOperations;
  specialRequests: string;
}

export interface BookingServiceMutationInput {
  bookingId: string;
  serviceType: BookingServiceItem["serviceType"];
  hotelId?: string | null;
  supplierId?: string | null;
  title?: string;
  providerName?: string;
  providerPhone?: string;
  providerEmail?: string;
  roomType?: string;
  mealPlan?: string;
  roomsOrUnits?: number;
  serviceDate?: string | null;
  endDate?: string | null;
  confirmationNumber?: string;
  status?: BookingServiceStatus;
  quotedCost?: number;
  actualCost?: number;
  dueDate?: string | null;
  notes?: string;
  createSupplier?: boolean;
}

export interface NewCustomerInput {
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  passportNumber?: string;
  preferences: string;
  tags: string[];
  whatsappConsent: WhatsAppConsentStatus;
  notes: string;
}

export interface NewTeamMemberInput {
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  phone: string;
  department: string;
  officeId?: string;
  active: boolean;
  monthlyTarget: number;
}

interface CrmContextValue {
  leads: Lead[];
  leadOptions: LeadApiOptions;
  leadLoading: boolean;
  crmLoading: boolean;
  leadError: string;
  refreshLeads: () => Promise<void>;
  refreshAll: () => Promise<void>;
  customers: Customer[];
  itineraries: Itinerary[];
  suppliers: Supplier[];
  hotels: HotelProperty[];
  packages: TourPackage[];
  quotations: Quotation[];
  bookings: Booking[];
  supplierPayables: SupplierPayable[];
  vouchers: Voucher[];
  invoices: Invoice[];
  tasks: Task[];
  campaigns: Campaign[];
  conversations: Conversation[];
  whatsappTemplates: WhatsAppTemplate[];
  whatsappReminders: WhatsAppReminder[];
  auditLogs: AuditLogEntry[];
  teamMembers: User[];
  settings: CrmSettings;

  getMemberById: (id: string | null | undefined) => User | undefined;
  getMemberName: (id: string | null | undefined) => string;
  getLeadById: (id: string | null) => Lead | undefined;
  getPackageById: (id: string | null | undefined) => TourPackage | undefined;
  getCustomerById: (id: string | null | undefined) => Customer | undefined;
  getCustomerForLead: (lead: Lead | undefined) => Customer | undefined;

  findDuplicateCustomers: (criteria: {
    phone?: string;
    email?: string;
    whatsapp?: string;
    excludeId?: string;
  }) => Customer[];
  convertLeadToCustomer: (leadId: string) => Promise<{ created: boolean; customer: Customer }>;
  addCustomer: (input: NewCustomerInput) => Promise<Customer>;
  updateCustomer: (id: string, updates: Partial<Customer>) => Promise<void>;
  updateCustomerConsent: (customerId: string, consent: WhatsAppConsentStatus) => Promise<void>;

  addItinerary: (
    input: Omit<Itinerary, "id" | "itineraryNumber" | "createdAt" | "updatedAt">,
  ) => Promise<Itinerary>;
  updateItinerary: (id: string, updates: Partial<Itinerary>) => Promise<Itinerary>;
  deleteItinerary: (id: string) => Promise<void>;
  archiveItinerary: (id: string) => Promise<void>;

  addSupplier: (input: Omit<Supplier, "id" | "code">) => Promise<Supplier>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<void>;
  addHotel: (input: Omit<HotelProperty, "id">) => Promise<HotelProperty>;
  updateHotel: (id: string, updates: Partial<HotelProperty>) => Promise<void>;

  addLead: (input: NewLeadInput) => Promise<Lead>;
  updateLead: (id: string, updates: Partial<Lead>, activityTitle?: string) => Promise<void>;
  deleteLeads: (ids: string[]) => Promise<void>;
  bulkUpdateLeadStatus: (ids: string[], status: LeadStatus) => Promise<void>;
  bulkAssignLeads: (ids: string[], assignedToId: string | null) => Promise<number>;
  addLeadNote: (leadId: string, text: string) => Promise<void>;
  addLeadInteraction: (
    leadId: string,
    type: Extract<ActivityType, "call" | "email" | "whatsapp" | "meeting">,
    summary: string,
  ) => Promise<void>;
  markLeadLost: (leadId: string, reason: string) => Promise<void>;

  addPackage: (input: Omit<TourPackage, "id" | "bookingsCount">) => Promise<TourPackage>;
  updatePackage: (id: string, updates: Partial<TourPackage>) => Promise<void>;

  addQuotation: (input: NewQuotationInput) => Promise<Quotation>;
  reviseQuotation: (id: string, updates: Partial<Quotation>) => Promise<Quotation>;
  updateQuotation: (id: string, updates: Partial<Quotation>) => Promise<void>;
  deleteQuotation: (id: string) => Promise<void>;
  archiveQuotation: (id: string) => Promise<void>;

  convertToBooking: (input: ConvertToBookingInput) => Promise<Booking>;
  updateBooking: (id: string, updates: Partial<Booking>) => Promise<void>;
  updateBookingOperations: (
    id: string,
    ops: BookingOperations,
    opsAssigneeId?: string | null,
    bookingStatus?: BookingStatus,
  ) => Promise<void>;
  completeBooking: (id: string) => Promise<Booking>;
  recordBookingPayment: (id: string, amountAdded: number) => Promise<void>;
  addBookingService: (input: BookingServiceMutationInput) => Promise<BookingServiceItem>;
  updateBookingService: (
    serviceId: string,
    updates: Partial<BookingServiceMutationInput>,
  ) => Promise<BookingServiceItem>;
  deleteBookingService: (serviceId: string, bookingId: string) => Promise<void>;
  recordSupplierPayment: (
    payableId: string,
    amount: number,
    method: PaymentMethod,
    reference: string,
    notes?: string,
  ) => Promise<SupplierPayable>;
  updateSupplierPayable: (
    payableId: string,
    updates: { payableAmount?: number; dueDate?: string | null; paymentTerms?: string; notes?: string },
  ) => Promise<SupplierPayable>;

  addVoucher: (
    input: Omit<Voucher, "id" | "voucherNumber" | "issuedAt" | "issuedBy">,
  ) => Promise<Voucher>;
  generateDefaultVouchersForBooking: (booking: Booking) => Promise<Voucher[]>;
  deleteVoucher: (id: string) => Promise<void>;

  createInvoiceFromBooking: (
    booking: Booking,
    taxRate?: number,
    dueDate?: string,
  ) => Promise<Invoice>;
  addInvoice: (
    input: Omit<
      Invoice,
      "id" | "invoiceNumber" | "paidAmount" | "balanceDue" | "status" | "receipts" | "createdAt"
    >,
  ) => Promise<Invoice>;
  recordInvoicePayment: (
    invoiceId: string,
    amount: number,
    method: PaymentMethod,
    reference: string,
  ) => Promise<void>;

  addTask: (input: NewTaskInput) => Promise<Task>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  toggleTaskComplete: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Simulated Messaging UI Placeholder (WhatsApp/Facebook APIs are intentionally not connected)
  sendMessage: (conversationId: string, text: string) => void;
  markConversationRead: (conversationId: string) => void;
  startOrOpenConversation: (leadId: string, channel: Conversation["channel"]) => string;
  addWhatsAppTemplate: (input: Omit<WhatsAppTemplate, "id">) => WhatsAppTemplate;
  deleteWhatsAppTemplate: (id: string) => void;
  scheduleWhatsAppReminder: (
    input: Omit<WhatsAppReminder, "id" | "status" | "createdAt">,
  ) => WhatsAppReminder;
  updateWhatsAppReminderStatus: (id: string, status: WhatsAppReminder["status"]) => void;

  addCampaign: (input: Omit<Campaign, "id">) => Promise<Campaign>;
  updateCampaign: (id: string, updates: Partial<Campaign>) => Promise<void>;

  addTeamMember: (input: NewTeamMemberInput) => Promise<User>;
  updateTeamMember: (id: string, updates: Partial<User>) => Promise<void>;

  updateSettings: (updates: Partial<CrmSettings>) => Promise<void>;
  updateMyProfile: (updates: { name: string; phone: string; department: string }) => Promise<void>;
  fetchReportsSummary: (days?: string, source?: string) => Promise<ReportsSummaryResponse>;
  logAudit: (
    entityType: AuditLogEntityType,
    entityId: string,
    entityLabel: string,
    action: string,
    details: string,
  ) => void;
  resetDemoData: () => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

const AVATAR_PALETTE = [
  "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "bg-purple-500/20 text-purple-400 border-purple-500/30",
  "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  "bg-rose-500/20 text-rose-400 border-rose-500/30",
];

function normalizeDigits(phone: string | undefined): string {
  return (phone || "").replace(/\D/g, "").slice(-10);
}

function mapApiUser(member: ApiUser, idx = 0): User {
  return {
    ...member,
    monthlyTarget: Number(member.monthlyTarget || 0),
    avatarColor: member.avatarColor || AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
  };
}

function mapApiLead(record: LeadApiRecord): Lead {
  return {
    ...record,
    budget: Number(record.budget),
    campaignId: record.campaignId,
    travelStartDate: record.travelStartDate || "",
    travelEndDate: record.travelEndDate || "",
    followUpDate: record.followUpDate?.slice(0, 10) || null,
  };
}

function mapApiPackage(raw: Record<string, unknown>): TourPackage {
  return {
    ...(raw as unknown as TourPackage),
    pricePerAdult: Number(raw.pricePerAdult || 0),
    pricePerChild: Number(raw.pricePerChild || 0),
    bookingsCount: Number(raw.bookingsCount || 0),
  };
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function mapApiSupplier(raw: Record<string, unknown>): Supplier {
  return {
    ...(raw as unknown as Supplier),
    rating: Number(raw.rating || 4.5),
  };
}

function mapApiQuotation(raw: Record<string, unknown>): Quotation {
  return {
    ...(raw as unknown as Quotation),
    baseAmount: Number(raw.baseAmount || 0),
    flightAndTransfers: Number(raw.flightAndTransfers || 0),
    taxesAndFees: Number(raw.taxesAndFees || 0),
    discount: Number(raw.discount || 0),
    totalAmount: Number(raw.totalAmount || 0),
    travelStartDate: (raw.travelStartDate as string) || "",
    travelEndDate: (raw.travelEndDate as string) || "",
    validUntil: (raw.validUntil as string) || "",
  };
}

function mapApiBookingService(raw: Record<string, unknown>): BookingServiceItem {
  return {
    ...(raw as unknown as BookingServiceItem),
    roomsOrUnits: Number(raw.roomsOrUnits || 1),
    quotedCost: Number(raw.quotedCost || 0),
    actualCost: Number(raw.actualCost || 0),
    sortOrder: Number(raw.sortOrder || 0),
  };
}

function mapApiBooking(raw: Record<string, unknown>): Booking {
  const servicesRaw = Array.isArray(raw.services) ? raw.services : [];
  return {
    ...(raw as unknown as Booking),
    totalAmount: Number(raw.totalAmount || 0),
    paidAmount: Number(raw.paidAmount || 0),
    travelStartDate: (raw.travelStartDate as string) || "",
    travelEndDate: (raw.travelEndDate as string) || "",
    services: servicesRaw.map((s) => mapApiBookingService(s as Record<string, unknown>)),
  };
}

function mapApiSupplierPayable(raw: Record<string, unknown>): SupplierPayable {
  const paymentsRaw = Array.isArray(raw.payments) ? raw.payments : [];
  return {
    ...(raw as unknown as SupplierPayable),
    quotedAmount: Number(raw.quotedAmount || 0),
    payableAmount: Number(raw.payableAmount || 0),
    paidAmount: Number(raw.paidAmount || 0),
    balanceDue: Number(raw.balanceDue || 0),
    varianceAmount: Number(raw.varianceAmount || 0),
    payments: paymentsRaw.map((p: Record<string, unknown>) => ({
      ...(p as unknown as SupplierPaymentRecord),
      amount: Number(p.amount || 0),
    })),
  };
}

function mapApiInvoice(raw: Record<string, unknown>): Invoice {
  const receiptsRaw = Array.isArray(raw.receipts) ? raw.receipts : [];
  const lineItemsRaw = Array.isArray(raw.lineItems) ? raw.lineItems : [];
  return {
    ...(raw as unknown as Invoice),
    subtotal: Number(raw.subtotal || 0),
    taxRate: Number(raw.taxRate || 0),
    taxAmount: Number(raw.taxAmount || 0),
    discount: Number(raw.discount || 0),
    totalAmount: Number(raw.totalAmount || 0),
    paidAmount: Number(raw.paidAmount || 0),
    balanceDue: Number(raw.balanceDue || 0),
    receipts: receiptsRaw.map((r: Record<string, unknown>) => ({
      ...(r as unknown as PaymentReceipt),
      amount: Number(r.amount || 0),
    })),
    lineItems: lineItemsRaw.map((li: Record<string, unknown>) => ({
      description: String(li.description || ""),
      qty: Number(li.qty || 1),
      rate: Number(li.rate || 0),
      amount: Number(li.amount || 0),
    })),
  };
}

function mapApiCampaign(raw: Record<string, unknown>): Campaign {
  return {
    ...(raw as unknown as Campaign),
    budget: Number(raw.budget || 0),
    spent: Number(raw.spent || 0),
    clicks: Number(raw.clicks || 0),
    leadsGenerated: Number(raw.leadsGenerated || 0),
    conversions: Number(raw.conversions || 0),
  };
}

function toApiDateTime(value: string | null | undefined): string | null | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return `${value}T12:00:00.000Z`;
}

function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (typeof error.data === "object" && error.data) {
      const body = error.data as Record<string, unknown>;
      const detail = body.detail;
      if (typeof detail === "string") return detail;
      const firstError = Object.values(body).flatMap((value) =>
        Array.isArray(value) ? value : [value],
      )[0];
      if (typeof firstError === "string") return firstError;
    }
    return error.message;
  }
  return error instanceof Error ? error.message : "The request could not be completed.";
}

function mergeSettings(raw: Partial<CrmSettings> | null | undefined): CrmSettings {
  const src = raw || {};
  return {
    ...INITIAL_SETTINGS,
    ...src,
    notifications: {
      ...INITIAL_SETTINGS.notifications,
      ...(src.notifications || {}),
    },
    integrations: {
      facebook: {
        ...INITIAL_SETTINGS.integrations.facebook,
        ...(src.integrations?.facebook || {}),
      },
      whatsapp: {
        ...INITIAL_SETTINGS.integrations.whatsapp,
        ...(src.integrations?.whatsapp || {}),
      },
    },
    company: {
      ...INITIAL_SETTINGS.company!,
      ...(src.company || {}),
    },
    offices: src.offices?.length ? src.offices : INITIAL_SETTINGS.offices,
    destinations: src.destinations?.length ? src.destinations : INITIAL_SETTINGS.destinations,
    taxConfig: {
      ...INITIAL_SETTINGS.taxConfig!,
      ...(src.taxConfig || {}),
    },
    documentTemplates: {
      ...INITIAL_SETTINGS.documentTemplates!,
      ...(src.documentTemplates || {}),
    },
  };
}

async function fetchAllPages<T>(basePath: string): Promise<T[]> {
  const separator = basePath.includes("?") ? "&" : "?";
  const first = await apiGet<PaginatedResponse<T> | T[]>(`${basePath}${separator}page=1`);
  if (Array.isArray(first)) return first;
  const results = [...first.results];
  let page = 2;
  while (first.next && results.length < first.count) {
    const next = await apiGet<PaginatedResponse<T>>(`${basePath}${separator}page=${page}`);
    results.push(...next.results);
    if (!next.next) break;
    page += 1;
  }
  return results;
}

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const { user, updateCurrentUser } = useAuth();
  const actorName = user?.name || "CRM User";
  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  const packagesSyncSeq = useRef(0);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadOptions, setLeadOptions] = useState<LeadApiOptions>({
    sources: [],
    stages: [],
    campaigns: [],
    packages: [],
    assignees: [],
    opsAssignees: [],
  });
  const [leadLoading, setLeadLoading] = useState(true);
  const [crmLoading, setCrmLoading] = useState(true);
  const [leadError, setLeadError] = useState("");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [hotels, setHotels] = useState<HotelProperty[]>([]);
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [supplierPayables, setSupplierPayables] = useState<SupplierPayable[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [settings, setSettings] = useState<CrmSettings>(INITIAL_SETTINGS);

  // Simulated Messaging Placeholders (Meta / WhatsApp webhook APIs not connected)
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadFromStorage(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS),
  );
  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>(() =>
    loadFromStorage(STORAGE_KEYS.WHATSAPP_TEMPLATES, INITIAL_WHATSAPP_TEMPLATES),
  );
  const [whatsappReminders, setWhatsappReminders] = useState<WhatsAppReminder[]>(() =>
    loadFromStorage(STORAGE_KEYS.WHATSAPP_REMINDERS, INITIAL_WHATSAPP_REMINDERS),
  );

  useEffect(() => saveToStorage(STORAGE_KEYS.CONVERSATIONS, conversations), [conversations]);
  useEffect(
    () => saveToStorage(STORAGE_KEYS.WHATSAPP_TEMPLATES, whatsappTemplates),
    [whatsappTemplates],
  );
  useEffect(
    () => saveToStorage(STORAGE_KEYS.WHATSAPP_REMINDERS, whatsappReminders),
    [whatsappReminders],
  );

  const refreshAuditLogs = useCallback(async () => {
    if (!userId) return;
    try {
      const logs = await fetchAllPages<AuditLogEntry>("/audit-logs/");
      setAuditLogs(logs);
    } catch {
      // Non-blocking audit refresh
    }
  }, [userId]);

  const refreshLeads = useCallback(async () => {
    if (!userId) {
      setLeads([]);
      setLeadOptions({
        sources: [],
        stages: [],
        campaigns: [],
        packages: [],
        assignees: [],
        opsAssignees: [],
      });
      setLeadLoading(false);
      setLeadError("");
      return;
    }

    setLeadLoading(true);
    setLeadError("");
    try {
      const [leadRecords, responseOptions] = await Promise.all([
        fetchAllPages<LeadApiRecord>("/leads/"),
        apiGet<LeadApiOptionsResponse>("/leads/options/"),
      ]);
      const assignees = responseOptions.assignees.map((m, i) => mapApiUser(m, i));
      const opsAssignees = (responseOptions.opsAssignees || []).map((m, i) => mapApiUser(m, i));
      setLeads(leadRecords.map(mapApiLead));
      setLeadOptions({ ...responseOptions, assignees, opsAssignees });
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      throw error;
    } finally {
      setLeadLoading(false);
    }
  }, [userId]);

  const refreshAll = useCallback(async () => {
    if (!userId) {
      setLeads([]);
      setCustomers([]);
      setItineraries([]);
      setSuppliers([]);
      setHotels([]);
      setPackages([]);
      setQuotations([]);
      setBookings([]);
      setSupplierPayables([]);
      setVouchers([]);
      setInvoices([]);
      setTasks([]);
      setCampaigns([]);
      setAuditLogs([]);
      setTeamMembers([]);
      setSettings(INITIAL_SETTINGS);
      setLeadLoading(false);
      setCrmLoading(false);
      setLeadError("");
      return;
    }

    setCrmLoading(true);
    setLeadLoading(true);
    setLeadError("");
    const pkgSeqAtStart = ++packagesSyncSeq.current;
    try {
      const [
        leadRecords,
        responseOptions,
        custRecords,
        pkgRecords,
        itinRecords,
        supRecords,
        hotelRecords,
        quoteRecords,
        bookingRecords,
        payableRecords,
        voucherRecords,
        invoiceRecords,
        taskRecords,
        campaignRecords,
        teamRecords,
        settingsRecord,
        auditRecords,
      ] = await Promise.all([
        fetchAllPages<LeadApiRecord>("/leads/"),
        apiGet<LeadApiOptionsResponse>("/leads/options/"),
        fetchAllPages<Customer>("/customers/"),
        fetchAllPages<Record<string, unknown>>("/packages/"),
        fetchAllPages<Itinerary>("/itineraries/"),
        fetchAllPages<Record<string, unknown>>("/suppliers/"),
        fetchAllPages<HotelProperty>("/hotels/"),
        fetchAllPages<Record<string, unknown>>("/quotations/"),
        fetchAllPages<Record<string, unknown>>("/bookings/"),
        userRole !== "Sales Executive"
          ? fetchAllPages<Record<string, unknown>>("/supplier-payables/").catch(() => [])
          : Promise.resolve([]),
        fetchAllPages<Voucher>("/vouchers/"),
        fetchAllPages<Record<string, unknown>>("/invoices/"),
        fetchAllPages<Task>("/tasks/"),
        fetchAllPages<Record<string, unknown>>("/campaigns/"),
        apiGet<ApiUser[]>("/team/"),
        apiGet<Partial<CrmSettings>>("/settings/"),
        fetchAllPages<AuditLogEntry>("/audit-logs/"),
      ]);

      const assignees = responseOptions.assignees.map((m, i) => mapApiUser(m, i));
      const opsAssignees = (responseOptions.opsAssignees || []).map((m, i) => mapApiUser(m, i));
      setLeads(leadRecords.map(mapApiLead));
      setLeadOptions({ ...responseOptions, assignees, opsAssignees });
      setCustomers(custRecords);
      if (pkgSeqAtStart === packagesSyncSeq.current) {
        setPackages(dedupeById(pkgRecords.map(mapApiPackage)));
      }
      setItineraries(itinRecords);
      setSuppliers(supRecords.map(mapApiSupplier));
      setHotels(hotelRecords);
      setQuotations(quoteRecords.map(mapApiQuotation));
      setBookings(bookingRecords.map(mapApiBooking));
      setSupplierPayables(payableRecords.map(mapApiSupplierPayable));
      setVouchers(voucherRecords);
      setInvoices(invoiceRecords.map(mapApiInvoice));
      setTasks(taskRecords);
      setCampaigns(campaignRecords.map(mapApiCampaign));
      setTeamMembers(teamRecords.map((m, i) => mapApiUser(m, i)));
      setSettings(mergeSettings(settingsRecord));
      setAuditLogs(auditRecords);
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      throw error;
    } finally {
      setLeadLoading(false);
      setCrmLoading(false);
    }
  }, [userId, userRole]);

  useEffect(() => {
    void refreshAll().catch(() => undefined);
  }, [refreshAll]);

  const getMemberById = (id: string | null | undefined) =>
    id ? teamMembers.find((m) => m.id === id) : undefined;

  const getMemberName = (id: string | null | undefined) =>
    getMemberById(id)?.name || "Unassigned";

  const getLeadById = (id: string | null) =>
    id ? leads.find((l) => l.id === id) : undefined;

  const getPackageById = (id: string | null | undefined) =>
    id ? packages.find((p) => p.id === id) : undefined;

  const getCustomerById = (id: string | null | undefined) =>
    id ? customers.find((c) => c.id === id) : undefined;

  const getCustomerForLead = (lead: Lead | undefined) => {
    if (!lead) return undefined;
    if (lead.customerId) {
      const byId = customers.find((c) => c.id === lead.customerId);
      if (byId) return byId;
    }
    const leadPhone = normalizeDigits(lead.phone);
    const leadEmail = lead.email.trim().toLowerCase();
    return customers.find(
      (c) =>
        (leadEmail && c.email.trim().toLowerCase() === leadEmail) ||
        (leadPhone.length >= 7 && normalizeDigits(c.phone) === leadPhone),
    );
  };

  const findDuplicateCustomers = (criteria: {
    phone?: string;
    email?: string;
    whatsapp?: string;
    excludeId?: string;
  }): Customer[] => {
    const pDigits = normalizeDigits(criteria.phone);
    const wDigits = normalizeDigits(criteria.whatsapp);
    const emailNorm = (criteria.email || "").trim().toLowerCase();
    if (!pDigits && !wDigits && !emailNorm) return [];

    return customers.filter((c) => {
      if (criteria.excludeId && c.id === criteria.excludeId) return false;
      const cPhone = normalizeDigits(c.phone);
      const cWa = normalizeDigits(c.whatsapp);
      const cEmail = c.email.trim().toLowerCase();

      const emailMatch = Boolean(emailNorm && cEmail === emailNorm);
      const phoneMatch = Boolean(
        pDigits.length >= 7 && (cPhone === pDigits || cWa === pDigits),
      );
      const waMatch = Boolean(wDigits.length >= 7 && (cPhone === wDigits || cWa === wDigits));
      return emailMatch || phoneMatch || waMatch;
    });
  };

  const convertLeadToCustomer = async (
    leadId: string,
  ): Promise<{ created: boolean; customer: Customer }> => {
    const res = await apiPost<{ created: boolean; customer: Customer; lead: LeadApiRecord }>(
      `/leads/${leadId}/convert-customer/`,
      {},
    );
    const mappedLead = mapApiLead(res.lead);
    setLeads((prev) => prev.map((l) => (l.id === leadId ? mappedLead : l)));
    setCustomers((prev) => {
      const exists = prev.some((c) => c.id === res.customer.id);
      return exists
        ? prev.map((c) => (c.id === res.customer.id ? res.customer : c))
        : [res.customer, ...prev];
    });
    void refreshAuditLogs();
    return { created: res.created, customer: res.customer };
  };

  const addCustomer = async (input: NewCustomerInput): Promise<Customer> => {
    const created = await apiPost<Customer>("/customers/", {
      ...input,
      whatsapp: input.whatsapp.trim() || input.phone.trim(),
    });
    setCustomers((prev) => [created, ...prev]);
    void refreshAuditLogs();
    return created;
  };

  const updateCustomer = async (id: string, updates: Partial<Customer>): Promise<void> => {
    const updated = await apiPatch<Customer>(`/customers/${id}/`, updates);
    setCustomers((prev) => prev.map((c) => (c.id === id ? updated : c)));
    void refreshAuditLogs();
  };

  const updateCustomerConsent = async (
    customerId: string,
    consent: WhatsAppConsentStatus,
  ): Promise<void> => {
    const updated = await apiPost<Customer>(`/customers/${customerId}/consent/`, {
      whatsappConsent: consent,
    });
    setCustomers((prev) => prev.map((c) => (c.id === customerId ? updated : c)));
    void refreshAuditLogs();
  };

  const addItinerary = async (
    input: Omit<Itinerary, "id" | "itineraryNumber" | "createdAt" | "updatedAt">,
  ): Promise<Itinerary> => {
    const created = await apiPost<Itinerary>("/itineraries/", input);
    setItineraries((prev) => [created, ...prev]);
    void refreshAuditLogs();
    return created;
  };

  const updateItinerary = async (id: string, updates: Partial<Itinerary>): Promise<Itinerary> => {
    const updated = await apiPatch<Itinerary>(`/itineraries/${id}/`, updates);
    setItineraries((prev) => prev.map((it) => (it.id === id ? updated : it)));
    void refreshAuditLogs();
    return updated;
  };

  const deleteItinerary = async (id: string): Promise<void> => {
    await apiDelete(`/itineraries/${id}/`);
    setItineraries((prev) => prev.filter((it) => it.id !== id));
    void refreshAuditLogs();
  };

  const archiveItinerary = async (id: string): Promise<void> => {
    await apiPost(`/itineraries/${id}/archive/`, {});
    setItineraries((prev) => prev.filter((it) => it.id !== id));
    void refreshAuditLogs();
  };

  const addSupplier = async (input: Omit<Supplier, "id" | "code">): Promise<Supplier> => {
    const created = await apiPost<Record<string, unknown>>("/suppliers/", input);
    const mapped = mapApiSupplier(created);
    setSuppliers((prev) => [mapped, ...prev]);
    void refreshAuditLogs();
    return mapped;
  };

  const updateSupplier = async (id: string, updates: Partial<Supplier>): Promise<void> => {
    const updated = await apiPatch<Record<string, unknown>>(`/suppliers/${id}/`, updates);
    const mapped = mapApiSupplier(updated);
    setSuppliers((prev) => prev.map((s) => (s.id === id ? mapped : s)));
  };

  const addHotel = async (input: Omit<HotelProperty, "id">): Promise<HotelProperty> => {
    const created = await apiPost<HotelProperty>("/hotels/", input);
    setHotels((prev) => [created, ...prev]);
    void refreshAuditLogs();
    return created;
  };

  const updateHotel = async (id: string, updates: Partial<HotelProperty>): Promise<void> => {
    const updated = await apiPatch<HotelProperty>(`/hotels/${id}/`, updates);
    setHotels((prev) => prev.map((h) => (h.id === id ? updated : h)));
  };

  // Leads
  const createLeadFromApi = async (input: NewLeadInput): Promise<Lead> => {
    try {
      const record = await apiPost<LeadApiRecord>("/leads/", {
        ...input,
        campaignId: input.campaignId || null,
        packageId: input.packageId || null,
        followUpDate: toApiDateTime(input.followUpDate),
      });
      const created = mapApiLead(record);
      setLeads((previous) => [created, ...previous.filter((lead) => lead.id !== created.id)]);
      setLeadError("");
      return created;
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      throw error;
    }
  };

  const updateLeadFromApi = async (id: string, updates: Partial<Lead>): Promise<void> => {
    const payload: Record<string, unknown> = { ...updates };
    delete payload.leadNumber;
    delete payload.campaignName;
    delete payload.createdAt;
    delete payload.lastContactedAt;
    delete payload.notes;
    delete payload.activities;
    if (updates.followUpDate !== undefined) {
      payload.followUpDate = toApiDateTime(updates.followUpDate);
    }
    if (updates.campaignId === "") payload.campaignId = null;
    try {
      const record = await apiPatch<LeadApiRecord>(`/leads/${id}/`, payload);
      const updated = mapApiLead(record);
      setLeads((previous) => previous.map((lead) => (lead.id === id ? updated : lead)));
      setLeadError("");
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      throw error;
    }
  };

  const deleteLeadsFromApi = async (ids: string[]): Promise<void> => {
    try {
      await Promise.all(ids.map((id) => apiDelete(`/leads/${id}/`)));
      setLeads((previous) => previous.filter((lead) => !ids.includes(lead.id)));
      setLeadError("");
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      await refreshLeads().catch(() => undefined);
      throw error;
    }
  };

  const bulkUpdateLeadStatusFromApi = async (
    ids: string[],
    status: LeadStatus,
  ): Promise<void> => {
    try {
      await Promise.all(ids.map((id) => updateLeadFromApi(id, { status })));
    } catch (error) {
      await refreshLeads().catch(() => undefined);
      throw error;
    }
  };

  const bulkAssignLeadsFromApi = async (
    ids: string[],
    assignedToId: string | null,
  ): Promise<number> => {
    if (ids.length === 0) return 0;
    try {
      let assignedCount = ids.length;
      if (ids.length === 1) {
        const updated = await apiPost<LeadApiRecord>(`/leads/${ids[0]}/assign/`, {
          assignedToId,
        });
        const mapped = mapApiLead(updated);
        setLeads((previous) =>
          previous.map((lead) => (lead.id === mapped.id ? mapped : lead)),
        );
      } else {
        const res = await apiPost<{
          assignedCount: number;
          changedCount: number;
          leads: LeadApiRecord[];
        }>("/leads/bulk-assign/", {
          leadIds: ids,
          assignedToId,
        });
        assignedCount = res.assignedCount ?? res.leads?.length ?? ids.length;
      }
      await refreshLeads();
      void refreshAuditLogs();
      setLeadError("");
      return assignedCount;
    } catch (error) {
      const message = getApiErrorMessage(error);
      setLeadError(message);
      await refreshLeads().catch(() => undefined);
      throw error instanceof Error ? error : new Error(message);
    }
  };

  const addLeadActivityFromApi = async (
    leadId: string,
    type: "note" | "call" | "email" | "whatsapp" | "meeting",
    title: string,
    description: string,
  ): Promise<void> => {
    try {
      await apiPost(`/leads/${leadId}/activities/`, { type, title, description });
      const record = await apiGet<LeadApiRecord>(`/leads/${leadId}/`);
      const updated = mapApiLead(record);
      setLeads((previous) => previous.map((lead) => (lead.id === leadId ? updated : lead)));
      setLeadError("");
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      throw error;
    }
  };

  const addLeadNoteFromApi = async (leadId: string, text: string): Promise<void> => {
    const trimmed = text.trim();
    if (!trimmed) return;
    await addLeadActivityFromApi(leadId, "note", "Note added", trimmed);
  };

  const addLeadInteractionFromApi = async (
    leadId: string,
    type: Extract<ActivityType, "call" | "email" | "whatsapp" | "meeting">,
    summary: string,
  ): Promise<void> => {
    const titles = {
      call: "Phone Call Logged",
      email: "Email Logged",
      whatsapp: "WhatsApp Discussion",
      meeting: "Consultation / Video Call",
    };
    await addLeadActivityFromApi(leadId, type, titles[type], summary.trim());
  };

  const markLeadLostFromApi = async (leadId: string, reason: string): Promise<void> => {
    await updateLeadFromApi(leadId, {
      status: "lost",
      lostReason: reason.trim() || "Marked as lost",
    });
  };

  // Packages
  const syncPackageLeadOptions = (nextPackages: TourPackage[]) => {
    setLeadOptions((prev) => ({
      ...prev,
      packages: nextPackages
        .filter((p) => p.active)
        .map((p) => ({ id: p.id, title: p.title })),
    }));
  };

  const refreshPackages = async (): Promise<TourPackage[]> => {
    const seq = ++packagesSyncSeq.current;
    const pkgRecords = await fetchAllPages<Record<string, unknown>>("/packages/");
    const mappedList = dedupeById(pkgRecords.map(mapApiPackage));
    if (seq === packagesSyncSeq.current) {
      setPackages(mappedList);
      syncPackageLeadOptions(mappedList);
    }
    return mappedList;
  };

  const addPackage = async (
    input: Omit<TourPackage, "id" | "bookingsCount">,
  ): Promise<TourPackage> => {
    const created = await apiPost<Record<string, unknown>>("/packages/", input);
    const mapped = mapApiPackage(created);
    packagesSyncSeq.current += 1;
    setPackages((prev) => {
      const next = dedupeById([mapped, ...prev]);
      syncPackageLeadOptions(next);
      return next;
    });
    void refreshPackages().catch(() => undefined);
    return mapped;
  };

  const updatePackage = async (id: string, updates: Partial<TourPackage>): Promise<void> => {
    const updated = await apiPatch<Record<string, unknown>>(`/packages/${id}/`, updates);
    const mapped = mapApiPackage(updated);
    packagesSyncSeq.current += 1;
    setPackages((prev) => {
      const next = dedupeById(prev.map((p) => (p.id === id ? mapped : p)));
      syncPackageLeadOptions(next);
      return next;
    });
  };

  // Quotations
  const addQuotation = async (input: NewQuotationInput): Promise<Quotation> => {
    const created = await apiPost<Record<string, unknown>>("/quotations/", {
      ...input,
      customerId: input.customerId || null,
      itineraryId: input.itineraryId || null,
      packageId: input.packageId || null,
      assignedToId: input.assignedToId || null,
    });
    const mapped = mapApiQuotation(created);
    setQuotations((prev) => [mapped, ...prev]);
    void refreshLeads().catch(() => undefined);
    void refreshAuditLogs();
    return mapped;
  };

  const reviseQuotation = async (
    id: string,
    updates: Partial<Quotation>,
  ): Promise<Quotation> => {
    const updated = await apiPost<Record<string, unknown>>(`/quotations/${id}/revise/`, updates);
    const mapped = mapApiQuotation(updated);
    setQuotations((prev) => prev.map((q) => (q.id === id ? mapped : q)));
    void refreshAuditLogs();
    return mapped;
  };

  const updateQuotation = async (id: string, updates: Partial<Quotation>): Promise<void> => {
    let raw: Record<string, unknown>;
    if (updates.status && Object.keys(updates).length === 1) {
      raw = await apiPost<Record<string, unknown>>(`/quotations/${id}/status/`, {
        status: updates.status,
      });
    } else {
      raw = await apiPost<Record<string, unknown>>(`/quotations/${id}/revise/`, updates);
    }
    const mapped = mapApiQuotation(raw);
    setQuotations((prev) => prev.map((q) => (q.id === id ? mapped : q)));
    void refreshLeads().catch(() => undefined);
    void refreshAuditLogs();
  };

  const deleteQuotation = async (id: string): Promise<void> => {
    await apiDelete(`/quotations/${id}/`);
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    void refreshAuditLogs();
  };

  const archiveQuotation = async (id: string): Promise<void> => {
    await apiPost(`/quotations/${id}/archive/`, {});
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    void refreshAuditLogs();
  };

  // Bookings & Operations
  const convertToBooking = async (input: ConvertToBookingInput): Promise<Booking> => {
    const raw = await apiPost<Record<string, unknown>>("/bookings/", {
      ...input,
      leadId: input.leadId || null,
      quotationId: input.quotationId || null,
      customerId: input.customerId || null,
      assignedToId: input.assignedToId || null,
      opsAssigneeId: input.opsAssigneeId || null,
    });
    const mapped = mapApiBooking(raw);
    setBookings((prev) => {
      const exists = prev.some((b) => b.id === mapped.id);
      return exists ? prev.map((b) => (b.id === mapped.id ? mapped : b)) : [mapped, ...prev];
    });
    await refreshAll().catch(() => undefined);
    return mapped;
  };

  const updateBooking = async (id: string, updates: Partial<Booking>): Promise<void> => {
    const raw = await apiPatch<Record<string, unknown>>(`/bookings/${id}/`, updates);
    const mapped = mapApiBooking(raw);
    setBookings((prev) => prev.map((b) => (b.id === id ? mapped : b)));
  };

  const updateBookingOperations = async (
    id: string,
    ops: BookingOperations,
    opsAssigneeId?: string | null,
    bookingStatus?: BookingStatus,
  ): Promise<void> => {
    const raw = await apiPost<Record<string, unknown>>(`/bookings/${id}/operations/`, {
      operations: ops,
      opsAssigneeId,
      bookingStatus,
    });
    const mapped = mapApiBooking(raw);
    setBookings((prev) => prev.map((b) => (b.id === id ? mapped : b)));
    void refreshAuditLogs();
  };

  const completeBooking = async (id: string): Promise<Booking> => {
    const raw = await apiPost<Record<string, unknown>>(`/bookings/${id}/complete/`, {});
    const mapped = mapApiBooking(raw);
    setBookings((prev) => prev.map((b) => (b.id === id ? mapped : b)));
    await refreshAll().catch(() => undefined);
    return mapped;
  };

  const recordBookingPayment = async (id: string, amountAdded: number): Promise<void> => {
    const res = await apiPost<{
      booking: Record<string, unknown>;
      invoice: Record<string, unknown>;
    }>(`/bookings/${id}/record-payment/`, {
      amount: amountAdded,
      method: "Bank Transfer",
    });
    const mappedBooking = mapApiBooking(res.booking);
    const mappedInvoice = mapApiInvoice(res.invoice);
    setBookings((prev) => prev.map((b) => (b.id === id ? mappedBooking : b)));
    setInvoices((prev) => {
      const exists = prev.some((i) => i.id === mappedInvoice.id);
      return exists
        ? prev.map((i) => (i.id === mappedInvoice.id ? mappedInvoice : i))
        : [mappedInvoice, ...prev];
    });
    void refreshAuditLogs();
  };

  const addBookingService = async (
    input: BookingServiceMutationInput,
  ): Promise<BookingServiceItem> => {
    const raw = await apiPost<Record<string, unknown>>("/booking-services/", input);
    const mapped = mapApiBookingService(raw);
    const [refreshedBookings, refreshedPayables, refreshedSuppliers] = await Promise.all([
      fetchAllPages<Record<string, unknown>>("/bookings/"),
      user?.role !== "Sales Executive"
        ? fetchAllPages<Record<string, unknown>>("/supplier-payables/").catch(() => [])
        : Promise.resolve([]),
      input.createSupplier
        ? fetchAllPages<Record<string, unknown>>("/suppliers/").catch(() => [])
        : Promise.resolve(null),
    ]);
    setBookings(refreshedBookings.map(mapApiBooking));
    if (user?.role !== "Sales Executive") {
      setSupplierPayables(refreshedPayables.map(mapApiSupplierPayable));
    }
    if (refreshedSuppliers) {
      setSuppliers(refreshedSuppliers.map(mapApiSupplier));
    }
    void refreshAuditLogs();
    return mapped;
  };

  const updateBookingService = async (
    serviceId: string,
    updates: Partial<BookingServiceMutationInput>,
  ): Promise<BookingServiceItem> => {
    const raw = await apiPatch<Record<string, unknown>>(
      `/booking-services/${serviceId}/`,
      updates,
    );
    const mapped = mapApiBookingService(raw);
    const [refreshedBookings, refreshedPayables, refreshedSuppliers] = await Promise.all([
      fetchAllPages<Record<string, unknown>>("/bookings/"),
      user?.role !== "Sales Executive"
        ? fetchAllPages<Record<string, unknown>>("/supplier-payables/").catch(() => [])
        : Promise.resolve([]),
      updates.createSupplier
        ? fetchAllPages<Record<string, unknown>>("/suppliers/").catch(() => [])
        : Promise.resolve(null),
    ]);
    setBookings(refreshedBookings.map(mapApiBooking));
    if (user?.role !== "Sales Executive") {
      setSupplierPayables(refreshedPayables.map(mapApiSupplierPayable));
    }
    if (refreshedSuppliers) {
      setSuppliers(refreshedSuppliers.map(mapApiSupplier));
    }
    void refreshAuditLogs();
    return mapped;
  };

  const deleteBookingService = async (
    serviceId: string,
    bookingId: string,
  ): Promise<void> => {
    await apiDelete(`/booking-services/${serviceId}/`);
    const refreshed = await apiGet<Record<string, unknown>>(`/bookings/${bookingId}/`);
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? mapApiBooking(refreshed) : b)),
    );
    if (user?.role !== "Sales Executive") {
      const payables = await fetchAllPages<Record<string, unknown>>("/supplier-payables/").catch(
        () => [],
      );
      setSupplierPayables(payables.map(mapApiSupplierPayable));
    }
    void refreshAuditLogs();
  };

  const recordSupplierPayment = async (
    payableId: string,
    amount: number,
    method: PaymentMethod,
    reference: string,
    notes = "",
  ): Promise<SupplierPayable> => {
    const raw = await apiPost<Record<string, unknown>>(
      `/supplier-payables/${payableId}/payments/`,
      { amount, method, reference, notes },
    );
    const mapped = mapApiSupplierPayable(raw);
    setSupplierPayables((prev) => prev.map((p) => (p.id === payableId ? mapped : p)));
    const refreshedBookings = await fetchAllPages<Record<string, unknown>>("/bookings/");
    setBookings(refreshedBookings.map(mapApiBooking));
    void refreshAuditLogs();
    return mapped;
  };

  const updateSupplierPayable = async (
    payableId: string,
    updates: {
      payableAmount?: number;
      dueDate?: string | null;
      paymentTerms?: string;
      notes?: string;
    },
  ): Promise<SupplierPayable> => {
    const raw = await apiPatch<Record<string, unknown>>(
      `/supplier-payables/${payableId}/`,
      updates,
    );
    const mapped = mapApiSupplierPayable(raw);
    setSupplierPayables((prev) => prev.map((p) => (p.id === payableId ? mapped : p)));
    return mapped;
  };

  // Vouchers
  const addVoucher = async (
    input: Omit<Voucher, "id" | "voucherNumber" | "issuedAt" | "issuedBy">,
  ): Promise<Voucher> => {
    const created = await apiPost<Voucher>("/vouchers/", input);
    setVouchers((prev) => [created, ...prev]);
    const refreshedBookings = await fetchAllPages<Record<string, unknown>>("/bookings/");
    setBookings(refreshedBookings.map(mapApiBooking));
    void refreshAuditLogs();
    return created;
  };

  const generateDefaultVouchersForBooking = async (booking: Booking): Promise<Voucher[]> => {
    const res = await apiPost<{
      createdCount: number;
      vouchers: Voucher[];
      booking: Record<string, unknown>;
    }>(`/bookings/${booking.id}/generate-vouchers/`, {});
    const mappedBooking = mapApiBooking(res.booking);
    setBookings((prev) => prev.map((b) => (b.id === booking.id ? mappedBooking : b)));
    const allVouchers = await fetchAllPages<Voucher>("/vouchers/");
    setVouchers(allVouchers);
    void refreshAuditLogs();
    return res.vouchers;
  };

  const deleteVoucher = async (id: string): Promise<void> => {
    await apiDelete(`/vouchers/${id}/`);
    setVouchers((prev) => prev.filter((v) => v.id !== id));
  };

  // Invoices & Payments
  const createInvoiceFromBooking = async (
    booking: Booking,
    taxRate?: number,
    dueDate?: string,
  ): Promise<Invoice> => {
    const res = await apiPost<{ created: boolean; invoice: Record<string, unknown> }>(
      `/bookings/${booking.id}/create-invoice/`,
      { taxRate, dueDate },
    );
    const mapped = mapApiInvoice(res.invoice);
    setInvoices((prev) => {
      const exists = prev.some((i) => i.id === mapped.id);
      return exists ? prev.map((i) => (i.id === mapped.id ? mapped : i)) : [mapped, ...prev];
    });
    void refreshAuditLogs();
    return mapped;
  };

  const addInvoice = async (
    input: Omit<
      Invoice,
      "id" | "invoiceNumber" | "paidAmount" | "balanceDue" | "status" | "receipts" | "createdAt"
    >,
  ): Promise<Invoice> => {
    const created = await apiPost<Record<string, unknown>>("/invoices/", input);
    const mapped = mapApiInvoice(created);
    setInvoices((prev) => [mapped, ...prev]);
    void refreshAuditLogs();
    return mapped;
  };

  const recordInvoicePayment = async (
    invoiceId: string,
    amount: number,
    method: PaymentMethod,
    reference: string,
  ): Promise<void> => {
    const raw = await apiPost<Record<string, unknown>>(`/invoices/${invoiceId}/payments/`, {
      amount,
      method,
      reference,
    });
    const mapped = mapApiInvoice(raw);
    setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? mapped : inv)));
    const refreshedBookings = await fetchAllPages<Record<string, unknown>>("/bookings/");
    setBookings(refreshedBookings.map(mapApiBooking));
    void refreshAuditLogs();
  };

  // Tasks
  const addTask = async (input: NewTaskInput): Promise<Task> => {
    const created = await apiPost<Task>("/tasks/", {
      ...input,
      dueDate: toApiDateTime(input.dueDate) || input.dueDate,
    });
    setTasks((prev) => [created, ...prev]);
    return created;
  };

  const updateTask = async (id: string, updates: Partial<Task>): Promise<void> => {
    const payload = { ...updates };
    if (payload.dueDate) {
      payload.dueDate = toApiDateTime(payload.dueDate) || payload.dueDate;
    }
    const updated = await apiPatch<Task>(`/tasks/${id}/`, payload);
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const toggleTaskComplete = async (id: string): Promise<void> => {
    const updated = await apiPost<Task>(`/tasks/${id}/toggle/`, {});
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const deleteTask = async (id: string): Promise<void> => {
    await apiDelete(`/tasks/${id}/`);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // Simulated Messaging Placeholders (Meta / WhatsApp APIs not integrated yet)
  const sendMessage = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          unreadCount: 0,
          lastMessageAt: now,
          messages: [
            ...conv.messages,
            {
              id: `msg-${Date.now()}`,
              sender: "agent",
              senderName: actorName,
              text: trimmed,
              timestamp: now,
              status: "sent",
            },
          ],
        };
      }),
    );
  };

  const markConversationRead = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv,
      ),
    );
  };

  const startOrOpenConversation = (
    leadId: string,
    channel: Conversation["channel"],
  ): string => {
    const existing = conversations.find((c) => c.leadId === leadId && c.channel === channel);
    if (existing) return existing.id;
    const newId = `conv-${Date.now()}`;
    setConversations((prev) => [
      {
        id: newId,
        leadId,
        channel,
        unreadCount: 0,
        lastMessageAt: new Date().toISOString(),
        messages: [],
      },
      ...prev,
    ]);
    return newId;
  };

  const addWhatsAppTemplate = (input: Omit<WhatsAppTemplate, "id">): WhatsAppTemplate => {
    const tpl: WhatsAppTemplate = { id: `wt-${Date.now()}`, ...input };
    setWhatsappTemplates((prev) => [tpl, ...prev]);
    return tpl;
  };

  const deleteWhatsAppTemplate = (id: string) => {
    setWhatsappTemplates((prev) => prev.filter((t) => t.id !== id));
  };

  const scheduleWhatsAppReminder = (
    input: Omit<WhatsAppReminder, "id" | "status" | "createdAt">,
  ): WhatsAppReminder => {
    const rem: WhatsAppReminder = {
      id: `wr-${Date.now()}`,
      status: "Scheduled",
      createdAt: new Date().toISOString(),
      ...input,
    };
    setWhatsappReminders((prev) => [rem, ...prev]);
    return rem;
  };

  const updateWhatsAppReminderStatus = (id: string, status: WhatsAppReminder["status"]) => {
    setWhatsappReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r)),
    );
  };

  // Campaigns
  const addCampaign = async (input: Omit<Campaign, "id">): Promise<Campaign> => {
    const created = await apiPost<Record<string, unknown>>("/campaigns/", input);
    const mapped = mapApiCampaign(created);
    setCampaigns((prev) => [mapped, ...prev]);
    await refreshLeads().catch(() => undefined);
    return mapped;
  };

  const updateCampaign = async (id: string, updates: Partial<Campaign>): Promise<void> => {
    const updated = await apiPatch<Record<string, unknown>>(`/campaigns/${id}/`, updates);
    const mapped = mapApiCampaign(updated);
    setCampaigns((prev) => prev.map((c) => (c.id === id ? mapped : c)));
  };

  // Team
  const addTeamMember = async (input: NewTeamMemberInput): Promise<User> => {
    const created = await apiPost<ApiUser>("/team/", {
      ...input,
      avatarColor: AVATAR_PALETTE[teamMembers.length % AVATAR_PALETTE.length],
    });
    const mapped = mapApiUser(created, teamMembers.length);
    setTeamMembers((prev) => [...prev, mapped]);
    await refreshLeads().catch(() => undefined);
    void refreshAuditLogs();
    return mapped;
  };

  const updateTeamMember = async (id: string, updates: Partial<User>): Promise<void> => {
    const updated = await apiPatch<ApiUser>(`/team/${id}/`, updates);
    const mapped = mapApiUser(updated);
    setTeamMembers((prev) => prev.map((m) => (m.id === id ? mapped : m)));
    if (user && id === user.id) {
      updateCurrentUser(mapped);
    }
    await refreshLeads().catch(() => undefined);
    void refreshAuditLogs();
  };

  // Settings & Profile
  const updateSettings = async (updates: Partial<CrmSettings>): Promise<void> => {
    const updated = await apiPatch<Partial<CrmSettings>>("/settings/", updates);
    setSettings(mergeSettings(updated));
    void refreshAuditLogs();
  };

  const updateMyProfile = async (updates: {
    name: string;
    phone: string;
    department: string;
  }): Promise<void> => {
    const updated = await apiPatch<ApiUser>("/auth/me/", updates);
    const mapped = mapApiUser(updated);
    updateCurrentUser(mapped);
    setTeamMembers((prev) => prev.map((m) => (m.id === mapped.id ? mapped : m)));
  };

  const fetchReportsSummary = async (
    days?: string,
    source?: string,
  ): Promise<ReportsSummaryResponse> => {
    const params = new URLSearchParams();
    if (days && days !== "all") params.set("days", days);
    if (source && source !== "all") params.set("source", source);
    const query = params.toString();
    return apiGet<ReportsSummaryResponse>(`/reports/summary/${query ? `?${query}` : ""}`);
  };

  const logAudit = (
    _entityType: AuditLogEntityType,
    _entityId: string,
    _entityLabel: string,
    _action: string,
    _details: string,
  ) => {
    void refreshAuditLogs();
  };

  const resetDemoData = () => {
    void refreshAll().catch(() => undefined);
  };

  // Ensure apiPut stays referenced cleanly if needed
  void apiPut;

  return (
    <CrmContext.Provider
      value={{
        leads,
        leadOptions,
        leadLoading,
        crmLoading,
        leadError,
        refreshLeads,
        refreshAll,
        customers,
        itineraries,
        suppliers,
        hotels,
        packages,
        quotations,
        bookings,
        supplierPayables,
        vouchers,
        invoices,
        tasks,
        campaigns,
        conversations,
        whatsappTemplates,
        whatsappReminders,
        auditLogs,
        teamMembers,
        settings,
        getMemberById,
        getMemberName,
        getLeadById,
        getPackageById,
        getCustomerById,
        getCustomerForLead,
        findDuplicateCustomers,
        convertLeadToCustomer,
        addCustomer,
        updateCustomer,
        updateCustomerConsent,
        addItinerary,
        updateItinerary,
        deleteItinerary,
        archiveItinerary,
        addSupplier,
        updateSupplier,
        addHotel,
        updateHotel,
        addLead: createLeadFromApi,
        updateLead: updateLeadFromApi,
        deleteLeads: deleteLeadsFromApi,
        bulkUpdateLeadStatus: bulkUpdateLeadStatusFromApi,
        bulkAssignLeads: bulkAssignLeadsFromApi,
        addLeadNote: addLeadNoteFromApi,
        addLeadInteraction: addLeadInteractionFromApi,
        markLeadLost: markLeadLostFromApi,
        addPackage,
        updatePackage,
        addQuotation,
        reviseQuotation,
        updateQuotation,
        deleteQuotation,
        archiveQuotation,
        convertToBooking,
        updateBooking,
        updateBookingOperations,
        completeBooking,
        recordBookingPayment,
        addBookingService,
        updateBookingService,
        deleteBookingService,
        recordSupplierPayment,
        updateSupplierPayable,
        addVoucher,
        generateDefaultVouchersForBooking,
        deleteVoucher,
        createInvoiceFromBooking,
        addInvoice,
        recordInvoicePayment,
        addTask,
        updateTask,
        toggleTaskComplete,
        deleteTask,
        sendMessage,
        markConversationRead,
        startOrOpenConversation,
        addWhatsAppTemplate,
        deleteWhatsAppTemplate,
        scheduleWhatsAppReminder,
        updateWhatsAppReminderStatus,
        addCampaign,
        updateCampaign,
        addTeamMember,
        updateTeamMember,
        updateSettings,
        updateMyProfile,
        fetchReportsSummary,
        logAudit,
        resetDemoData,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error("useCrm must be used inside CrmProvider");
  return ctx;
}
