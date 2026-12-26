import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  ActivityType,
  AuditLogEntityType,
  AuditLogEntry,
  Booking,
  BookingOperations,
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
  Task,
  TourPackage,
  TripType,
  User,
  Voucher,
  WhatsAppConsentStatus,
  WhatsAppReminder,
  WhatsAppTemplate,
} from "@/types/crm";
import { INITIAL_CUSTOMERS } from "@/data/mockCustomers";
import { INITIAL_ITINERARIES } from "@/data/mockItineraries";
import { INITIAL_HOTELS, INITIAL_SUPPLIERS } from "@/data/mockSuppliers";
import { INITIAL_PACKAGES } from "@/data/mockPackages";
import { INITIAL_QUOTATIONS } from "@/data/mockQuotations";
import { INITIAL_BOOKINGS } from "@/data/mockBookings";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_INVOICES,
  INITIAL_VOUCHERS,
  INITIAL_WHATSAPP_REMINDERS,
  INITIAL_WHATSAPP_TEMPLATES,
} from "@/data/mockOperations";
import { INITIAL_TASKS } from "@/data/mockTasks";
import { INITIAL_CAMPAIGNS } from "@/data/mockCampaigns";
import { INITIAL_CONVERSATIONS } from "@/data/mockConversations";
import { INITIAL_SETTINGS } from "@/data/mockSettings";
import { clearCrmDataStorage, loadFromStorage, saveToStorage, STORAGE_KEYS } from "@/utils/storage";
import { getStageMeta } from "@/utils/crmHelpers";
import { useAuth } from "./AuthContext";
import { ApiError, ApiUser, apiDelete, apiGet, apiPatch, apiPost } from "@/api/client";

interface LeadApiRecord extends Omit<Lead, "budget" | "campaignId" | "travelStartDate" | "travelEndDate"> {
  budget: string | number;
  campaignId: string | null;
  travelStartDate: string | null;
  travelEndDate: string | null;
}

interface LeadApiPage {
  count: number;
  next: string | null;
  results: LeadApiRecord[];
}

interface LeadApiOptions {
  sources: { id: string; key: string; label: string; enabled: boolean }[];
  stages: { id: string; key: LeadStatus; label: string; position: number; enabled: boolean }[];
  campaigns: { id: string; name: string; source: string }[];
  packages: { id: string; title: string }[];
  assignees: User[];
}

interface LeadApiOptionsResponse extends Omit<LeadApiOptions, "assignees"> {
  assignees: ApiUser[];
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
  costing?: QuotationCosting;
  status: QuotationStatus;
  validUntil: string;
  assignedToId: string | null;
  inclusionsNote: string;
  exclusionsNote?: string;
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
  totalAmount: number;
  paidAmount: number;
  bookingStatus: BookingStatus;
  assignedToId: string | null;
  opsAssigneeId?: string | null;
  operations?: BookingOperations;
  specialRequests: string;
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

interface CrmContextValue {
  leads: Lead[];
  leadOptions: LeadApiOptions;
  leadLoading: boolean;
  leadError: string;
  refreshLeads: () => Promise<void>;
  customers: Customer[];
  itineraries: Itinerary[];
  suppliers: Supplier[];
  hotels: HotelProperty[];
  packages: TourPackage[];
  quotations: Quotation[];
  bookings: Booking[];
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
  addCustomer: (input: NewCustomerInput) => Customer;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  updateCustomerConsent: (customerId: string, consent: WhatsAppConsentStatus) => void;

  addItinerary: (
    input: Omit<Itinerary, "id" | "itineraryNumber" | "createdAt" | "updatedAt">,
  ) => Itinerary;
  updateItinerary: (id: string, updates: Partial<Itinerary>) => void;
  deleteItinerary: (id: string) => void;

  addSupplier: (input: Omit<Supplier, "id" | "code">) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  addHotel: (input: Omit<HotelProperty, "id">) => HotelProperty;
  updateHotel: (id: string, updates: Partial<HotelProperty>) => void;

  addLead: (input: NewLeadInput) => Promise<Lead>;
  updateLead: (id: string, updates: Partial<Lead>, activityTitle?: string) => Promise<void>;
  deleteLeads: (ids: string[]) => Promise<void>;
  bulkUpdateLeadStatus: (ids: string[], status: LeadStatus) => Promise<void>;
  bulkAssignLeads: (ids: string[], assignedToId: string | null) => Promise<void>;
  addLeadNote: (leadId: string, text: string) => Promise<void>;
  addLeadInteraction: (
    leadId: string,
    type: Extract<ActivityType, "call" | "email" | "whatsapp" | "meeting">,
    summary: string,
  ) => Promise<void>;
  markLeadLost: (leadId: string, reason: string) => Promise<void>;

  addPackage: (input: Omit<TourPackage, "id" | "bookingsCount">) => TourPackage;
  updatePackage: (id: string, updates: Partial<TourPackage>) => void;

  addQuotation: (input: NewQuotationInput) => Quotation;
  updateQuotation: (id: string, updates: Partial<Quotation>) => void;
  deleteQuotation: (id: string) => void;

  convertToBooking: (input: ConvertToBookingInput) => Booking;
  updateBooking: (id: string, updates: Partial<Booking>) => void;
  updateBookingOperations: (
    id: string,
    ops: BookingOperations,
    opsAssigneeId?: string | null,
  ) => void;
  recordBookingPayment: (id: string, amountAdded: number) => void;

  addVoucher: (input: Omit<Voucher, "id" | "voucherNumber" | "issuedAt" | "issuedBy">) => Voucher;
  generateDefaultVouchersForBooking: (booking: Booking) => Voucher[];
  deleteVoucher: (id: string) => void;

  createInvoiceFromBooking: (booking: Booking, taxRate?: number, dueDate?: string) => Invoice;
  addInvoice: (
    input: Omit<
      Invoice,
      "id" | "invoiceNumber" | "paidAmount" | "balanceDue" | "status" | "receipts" | "createdAt"
    >,
  ) => Invoice;
  recordInvoicePayment: (
    invoiceId: string,
    amount: number,
    method: PaymentMethod,
    reference: string,
  ) => void;

  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;

  sendMessage: (conversationId: string, text: string) => void;
  markConversationRead: (conversationId: string) => void;
  startOrOpenConversation: (leadId: string, channel: Conversation["channel"]) => string;
  addWhatsAppTemplate: (input: Omit<WhatsAppTemplate, "id">) => WhatsAppTemplate;
  deleteWhatsAppTemplate: (id: string) => void;
  scheduleWhatsAppReminder: (
    input: Omit<WhatsAppReminder, "id" | "status" | "createdAt">,
  ) => WhatsAppReminder;
  updateWhatsAppReminderStatus: (id: string, status: WhatsAppReminder["status"]) => void;

  addCampaign: (input: Omit<Campaign, "id">) => Campaign;
  updateCampaign: (id: string, updates: Partial<Campaign>) => void;

  addTeamMember: (input: Omit<User, "id" | "joinedAt" | "avatarColor">) => User;
  updateTeamMember: (id: string, updates: Partial<User>) => void;

  updateSettings: (updates: Partial<CrmSettings>) => void;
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

function computePaymentStatus(total: number, paid: number): PaymentStatus {
  if (paid <= 0) return "Pending";
  if (paid >= total) return "Paid";
  return "Partial";
}

function computeInvoiceStatus(total: number, paid: number, dueDate: string): InvoiceStatus {
  if (paid >= total) return "Paid";
  if (dueDate && new Date(dueDate).getTime() < Date.now()) return "Overdue";
  if (paid > 0) return "Partial";
  return "Unpaid";
}

function normalizeDigits(phone: string | undefined): string {
  return (phone || "").replace(/\D/g, "").slice(-10);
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

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const { user, updateCurrentUser } = useAuth();
  const actorName = user?.name || "Elena Vance";
  const actorRole = user?.role || "Admin";

  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadOptions, setLeadOptions] = useState<LeadApiOptions>({
    sources: [],
    stages: [],
    campaigns: [],
    packages: [],
    assignees: [],
  });
  const [leadLoading, setLeadLoading] = useState(true);
  const [leadError, setLeadError] = useState("");
  const [customers, setCustomers] = useState<Customer[]>(() =>
    loadFromStorage(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS),
  );
  const [itineraries, setItineraries] = useState<Itinerary[]>(() =>
    loadFromStorage(STORAGE_KEYS.ITINERARIES, INITIAL_ITINERARIES),
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    loadFromStorage(STORAGE_KEYS.SUPPLIERS, INITIAL_SUPPLIERS),
  );
  const [hotels, setHotels] = useState<HotelProperty[]>(() =>
    loadFromStorage(STORAGE_KEYS.HOTELS, INITIAL_HOTELS),
  );
  const [packages, setPackages] = useState<TourPackage[]>(() =>
    loadFromStorage(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES),
  );
  const [quotations, setQuotations] = useState<Quotation[]>(() =>
    loadFromStorage(STORAGE_KEYS.QUOTATIONS, INITIAL_QUOTATIONS),
  );
  const [bookings, setBookings] = useState<Booking[]>(() =>
    loadFromStorage(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS),
  );
  const [vouchers, setVouchers] = useState<Voucher[]>(() =>
    loadFromStorage(STORAGE_KEYS.VOUCHERS, INITIAL_VOUCHERS),
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    loadFromStorage(STORAGE_KEYS.INVOICES, INITIAL_INVOICES),
  );
  const [tasks, setTasks] = useState<Task[]>(() =>
    loadFromStorage(STORAGE_KEYS.TASKS, INITIAL_TASKS),
  );
  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    loadFromStorage(STORAGE_KEYS.CAMPAIGNS, INITIAL_CAMPAIGNS),
  );
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadFromStorage(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS),
  );
  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>(() =>
    loadFromStorage(STORAGE_KEYS.WHATSAPP_TEMPLATES, INITIAL_WHATSAPP_TEMPLATES),
  );
  const [whatsappReminders, setWhatsappReminders] = useState<WhatsAppReminder[]>(() =>
    loadFromStorage(STORAGE_KEYS.WHATSAPP_REMINDERS, INITIAL_WHATSAPP_REMINDERS),
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS),
  );
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [settings, setSettings] = useState<CrmSettings>(() =>
    mergeSettings(loadFromStorage<Partial<CrmSettings>>(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS)),
  );

  useEffect(() => saveToStorage(STORAGE_KEYS.CUSTOMERS, customers), [customers]);
  useEffect(() => saveToStorage(STORAGE_KEYS.ITINERARIES, itineraries), [itineraries]);
  useEffect(() => saveToStorage(STORAGE_KEYS.SUPPLIERS, suppliers), [suppliers]);
  useEffect(() => saveToStorage(STORAGE_KEYS.HOTELS, hotels), [hotels]);
  useEffect(() => saveToStorage(STORAGE_KEYS.PACKAGES, packages), [packages]);
  useEffect(() => saveToStorage(STORAGE_KEYS.QUOTATIONS, quotations), [quotations]);
  useEffect(() => saveToStorage(STORAGE_KEYS.BOOKINGS, bookings), [bookings]);
  useEffect(() => saveToStorage(STORAGE_KEYS.VOUCHERS, vouchers), [vouchers]);
  useEffect(() => saveToStorage(STORAGE_KEYS.INVOICES, invoices), [invoices]);
  useEffect(() => saveToStorage(STORAGE_KEYS.TASKS, tasks), [tasks]);
  useEffect(() => saveToStorage(STORAGE_KEYS.CAMPAIGNS, campaigns), [campaigns]);
  useEffect(() => saveToStorage(STORAGE_KEYS.CONVERSATIONS, conversations), [conversations]);
  useEffect(
    () => saveToStorage(STORAGE_KEYS.WHATSAPP_TEMPLATES, whatsappTemplates),
    [whatsappTemplates],
  );
  useEffect(
    () => saveToStorage(STORAGE_KEYS.WHATSAPP_REMINDERS, whatsappReminders),
    [whatsappReminders],
  );
  useEffect(() => saveToStorage(STORAGE_KEYS.AUDIT_LOGS, auditLogs), [auditLogs]);
  useEffect(() => saveToStorage(STORAGE_KEYS.SETTINGS, settings), [settings]);

  const refreshLeads = useCallback(async () => {
    if (!user) {
      setLeads([]);
      setLeadOptions({ sources: [], stages: [], campaigns: [], packages: [], assignees: [] });
      setTeamMembers([]);
      setLeadLoading(false);
      setLeadError("");
      return;
    }

    setLeadLoading(true);
    setLeadError("");
    try {
      const [firstPage, responseOptions] = await Promise.all([
        apiGet<LeadApiPage>("/leads/?page=1"),
        apiGet<LeadApiOptionsResponse>("/leads/options/"),
      ]);
      const records = [...firstPage.results];
      let page = 2;
      while (firstPage.next && records.length < firstPage.count) {
        const nextPage = await apiGet<LeadApiPage>(`/leads/?page=${page}`);
        records.push(...nextPage.results);
        if (!nextPage.next) break;
        page += 1;
      }

      const currentUser: User = { ...user };
      const apiMembers = responseOptions.assignees.map((member) => ({
        ...member,
        monthlyTarget: Number(member.monthlyTarget),
      }));
      const options: LeadApiOptions = { ...responseOptions, assignees: apiMembers };
      const membersById = new Map(
        [currentUser, ...apiMembers].map((member) => [member.id, member]),
      );
      setLeads(records.map(mapApiLead));
      setLeadOptions(options);
      setTeamMembers(Array.from(membersById.values()));
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      throw error;
    } finally {
      setLeadLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshLeads().catch(() => undefined);
  }, [refreshLeads]);

  const logAudit = (
    entityType: AuditLogEntityType,
    entityId: string,
    entityLabel: string,
    action: string,
    details: string,
  ) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      entityType,
      entityId,
      entityLabel,
      action,
      details,
      actor: actorName,
      actorRole,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 300));
  };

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

  const addCustomer = (input: NewCustomerInput): Customer => {
    const now = new Date().toISOString();
    const maxNum = customers.reduce((m, c) => {
      const n = parseInt(c.customerCode.replace(/\D/g, ""), 10) || 100;
      return Math.max(m, n);
    }, 100);
    const customerCode = `ASL-C${maxNum + 1}`;
    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      customerCode,
      ...input,
      name: input.name.trim(),
      phone: input.phone.trim(),
      whatsapp: input.whatsapp.trim() || input.phone.trim(),
      email: input.email.trim(),
      city: input.city.trim(),
      whatsappConsentDate: input.whatsappConsent === "Opted In" ? now.slice(0, 10) : null,
      createdAt: now,
    };
    setCustomers((prev) => [newCust, ...prev]);
    logAudit(
      "customer",
      newCust.id,
      `${customerCode} • ${newCust.name}`,
      "Customer Created",
      `Added customer profile (${newCust.city || "India"}, ${newCust.phone}).`,
    );
    return newCust;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    const existing = customers.find((c) => c.id === id);
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    if (existing) {
      logAudit(
        "customer",
        id,
        `${existing.customerCode} • ${updates.name || existing.name}`,
        "Customer Updated",
        `Updated customer profile details.`,
      );
    }
  };

  const updateCustomerConsent = (customerId: string, consent: WhatsAppConsentStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    const existing = customers.find((c) => c.id === customerId);
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? {
              ...c,
              whatsappConsent: consent,
              whatsappConsentDate: consent === "Opted In" ? today : c.whatsappConsentDate,
            }
          : c,
      ),
    );
    if (existing) {
      logAudit(
        "whatsapp",
        customerId,
        `${existing.customerCode} • ${existing.name}`,
        "WhatsApp Consent Updated",
        `WhatsApp communication consent set to ${consent}.`,
      );
    }
  };

  // Itineraries
  const addItinerary = (
    input: Omit<Itinerary, "id" | "itineraryNumber" | "createdAt" | "updatedAt">,
  ): Itinerary => {
    const now = new Date().toISOString();
    const maxNum = itineraries.reduce((m, it) => {
      const n = parseInt(it.itineraryNumber.replace(/\D/g, ""), 10) || 5000;
      return Math.max(m, n);
    }, 5000);
    const itineraryNumber = `ITN-${maxNum + 1}`;
    const created: Itinerary = {
      id: `itin-${Date.now()}`,
      itineraryNumber,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    setItineraries((prev) => [created, ...prev]);
    logAudit(
      "itinerary",
      created.id,
      `${itineraryNumber} • ${created.destination}`,
      created.isAiGenerated ? "AI Itinerary Generated" : "Itinerary Created",
      `${created.title} (${created.durationNights}N/${created.durationDays}D).`,
    );
    return created;
  };

  const updateItinerary = (id: string, updates: Partial<Itinerary>) => {
    const existing = itineraries.find((it) => it.id === id);
    const now = new Date().toISOString();
    setItineraries((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...updates, updatedAt: now } : it)),
    );
    if (existing) {
      logAudit(
        "itinerary",
        id,
        `${existing.itineraryNumber} • ${existing.destination}`,
        "Itinerary Updated",
        `Updated day-wise schedule (${updates.days?.length ?? existing.days.length} days).`,
      );
    }
  };

  const deleteItinerary = (id: string) => {
    const existing = itineraries.find((it) => it.id === id);
    setItineraries((prev) => prev.filter((it) => it.id !== id));
    if (existing) {
      logAudit(
        "itinerary",
        id,
        `${existing.itineraryNumber} • ${existing.destination}`,
        "Itinerary Deleted",
        `Removed itinerary ${existing.title}.`,
      );
    }
  };

  // Suppliers & Hotels
  const addSupplier = (input: Omit<Supplier, "id" | "code">): Supplier => {
    const nextIdx = suppliers.length + 1;
    const code = `SUP-${input.destination.slice(0, 3).toUpperCase()}-${String(nextIdx).padStart(2, "0")}`;
    const created: Supplier = { id: `sup-${Date.now()}`, code, ...input };
    setSuppliers((prev) => [created, ...prev]);
    logAudit(
      "supplier",
      created.id,
      `${code} • ${created.name}`,
      "Supplier Added",
      `Added ${created.category} supplier for ${created.destination}.`,
    );
    return created;
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    const existing = suppliers.find((s) => s.id === id);
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    if (existing) {
      logAudit(
        "supplier",
        id,
        `${existing.code} • ${existing.name}`,
        "Supplier Updated",
        `Updated vendor profile / contract details.`,
      );
    }
  };

  const addHotel = (input: Omit<HotelProperty, "id">): HotelProperty => {
    const created: HotelProperty = { id: `hot-${Date.now()}`, ...input };
    setHotels((prev) => [created, ...prev]);
    logAudit(
      "supplier",
      created.id,
      `${created.name} (${created.destination})`,
      "Hotel Added",
      `Added ${created.starCategory} hotel with ${created.roomRates.length} room rate plan(s).`,
    );
    return created;
  };

  const updateHotel = (id: string, updates: Partial<HotelProperty>) => {
    const existing = hotels.find((h) => h.id === id);
    setHotels((prev) => prev.map((h) => (h.id === id ? { ...h, ...updates } : h)));
    if (existing) {
      logAudit(
        "supplier",
        id,
        `${existing.name} (${existing.destination})`,
        "Hotel Updated",
        `Updated hotel rates, room plans, or cancellation policy.`,
      );
    }
  };

  // Leads
  const addLead = (input: NewLeadInput): Lead => {
    const now = new Date().toISOString();
    const maxNum = leads.reduce((max, l) => Math.max(max, l.leadNumber), 1000);
    const nextNum = maxNum + 1;
    const campaign = campaigns.find((c) => c.id === input.campaignId);
    const campaignName = campaign?.name || "Direct Travel Desk";

    // Link or auto-create matching Customer profile
    let resolvedCustomerId = input.customerId || null;
    if (!resolvedCustomerId) {
      const dupes = findDuplicateCustomers({
        phone: input.phone,
        whatsapp: input.whatsapp,
        email: input.email,
      });
      if (dupes.length > 0) {
        resolvedCustomerId = dupes[0].id;
      } else {
        const createdCust = addCustomer({
          name: input.name,
          phone: input.phone,
          whatsapp: input.whatsapp || input.phone,
          email: input.email,
          city: input.departureCity,
          passportNumber: "",
          preferences: `${input.hotelPreference} • ${input.tripType} holidays`,
          tags: [input.tripType],
          whatsappConsent: input.source === "WhatsApp Business" ? "Opted In" : "Pending",
          notes: input.initialNote?.trim() || `Enquired for ${input.destination}.`,
        });
        resolvedCustomerId = createdCust.id;
      }
    }

    const activities: Lead["activities"] = [
      {
        id: `act-${Date.now()}-1`,
        type: "created",
        title: "Travel Enquiry Captured",
        description: `${input.destination} (${input.tripType}, ${input.adults}A${
          input.children ? ` + ${input.children}C` : ""
        }) via ${input.source}`,
        actor: actorName,
        timestamp: now,
      },
    ];

    if (input.assignedToId) {
      activities.unshift({
        id: `act-${Date.now()}-2`,
        type: "assigned",
        title: "Consultant Assigned",
        description: `Assigned to ${getMemberName(input.assignedToId)}`,
        actor: actorName,
        timestamp: now,
      });
    }

    const notes: Lead["notes"] = input.initialNote?.trim()
      ? [
          {
            id: `note-${Date.now()}`,
            text: input.initialNote.trim(),
            author: actorName,
            createdAt: now,
          },
        ]
      : [];

    const newLead: Lead = {
      id: `lead-${nextNum}`,
      leadNumber: nextNum,
      customerId: resolvedCustomerId,
      name: input.name.trim(),
      phone: input.phone.trim(),
      whatsapp: input.whatsapp.trim() || input.phone.trim(),
      email: input.email.trim(),
      destination: input.destination.trim(),
      departureCity: input.departureCity.trim(),
      travelStartDate: input.travelStartDate,
      travelEndDate: input.travelEndDate,
      adults: input.adults,
      children: input.children,
      tripType: input.tripType,
      budget: input.budget,
      hotelPreference: input.hotelPreference,
      packageId: input.packageId ?? null,
      source: input.source,
      campaignId: input.campaignId || "cmp-5",
      campaignName,
      status: input.status,
      priority: input.priority,
      assignedToId: input.assignedToId,
      leadScore: input.leadScore,
      followUpDate: input.followUpDate,
      createdAt: now,
      lastContactedAt: null,
      notes,
      activities,
    };

    setLeads((prev) => [newLead, ...prev]);

    if (campaign) {
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaign.id ? { ...c, leadsGenerated: c.leadsGenerated + 1 } : c,
        ),
      );
    }

    logAudit(
      "lead",
      newLead.id,
      `TRV-${nextNum} • ${newLead.name}`,
      "Enquiry Created",
      `New ${newLead.destination} enquiry (${newLead.tripType}) from ${newLead.source}.`,
    );

    return newLead;
  };

  const updateLead = (id: string, updates: Partial<Lead>, activityTitle?: string) => {
    const now = new Date().toISOString();
    const existing = leads.find((l) => l.id === id);
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== id) return lead;

        const newActivities = [...lead.activities];
        if (updates.status && updates.status !== lead.status) {
          newActivities.unshift({
            id: `act-${Date.now()}-st`,
            type:
              updates.status === "converted"
                ? "converted"
                : updates.status === "lost"
                  ? "lost"
                  : "status_change",
            title: "Status Updated",
            description: `Moved from ${getStageMeta(lead.status).label} to ${getStageMeta(updates.status).label}`,
            actor: actorName,
            timestamp: now,
          });
        } else if (
          updates.assignedToId !== undefined &&
          updates.assignedToId !== lead.assignedToId
        ) {
          newActivities.unshift({
            id: `act-${Date.now()}-as`,
            type: "assigned",
            title: "Consultant Reassigned",
            description: `Reassigned to ${getMemberName(updates.assignedToId)}`,
            actor: actorName,
            timestamp: now,
          });
        } else if (activityTitle) {
          newActivities.unshift({
            id: `act-${Date.now()}-ed`,
            type: "note",
            title: activityTitle,
            description: "Travel enquiry details updated.",
            actor: actorName,
            timestamp: now,
          });
        }

        const nextCampaignName =
          updates.campaignId && updates.campaignId !== lead.campaignId
            ? campaigns.find((c) => c.id === updates.campaignId)?.name || lead.campaignName
            : updates.campaignName ?? lead.campaignName;

        return {
          ...lead,
          ...updates,
          campaignName: nextCampaignName,
          activities: newActivities,
        };
      }),
    );

    if (existing) {
      if (updates.status && updates.status !== existing.status) {
        logAudit(
          "lead",
          id,
          `TRV-${existing.leadNumber} • ${existing.name}`,
          "Lead Stage Changed",
          `Stage changed from ${getStageMeta(existing.status).label} to ${getStageMeta(updates.status).label}.`,
        );
      } else if (updates.assignedToId !== undefined && updates.assignedToId !== existing.assignedToId) {
        logAudit(
          "lead",
          id,
          `TRV-${existing.leadNumber} • ${existing.name}`,
          "Lead Reassigned",
          `Assigned to ${getMemberName(updates.assignedToId)}.`,
        );
      } else if (activityTitle) {
        logAudit(
          "lead",
          id,
          `TRV-${existing.leadNumber} • ${existing.name}`,
          activityTitle,
          `Updated enquiry fields for ${existing.destination}.`,
        );
      }
    }
  };

  const deleteLeads = (ids: string[]) => {
    const idSet = new Set(ids);
    setLeads((prev) => prev.filter((l) => !idSet.has(l.id)));
    setTasks((prev) => prev.filter((t) => !t.leadId || !idSet.has(t.leadId)));
    setConversations((prev) => prev.filter((c) => !idSet.has(c.leadId)));
    setQuotations((prev) => prev.filter((q) => !idSet.has(q.leadId)));
    logAudit("lead", ids.join(","), `${ids.length} Enquiry(s)`, "Leads Deleted", `Deleted ${ids.length} enquiry record(s).`);
  };

  const bulkUpdateLeadStatus = (ids: string[], status: LeadStatus) => {
    const now = new Date().toISOString();
    const idSet = new Set(ids);
    setLeads((prev) =>
      prev.map((lead) => {
        if (!idSet.has(lead.id) || lead.status === status) return lead;
        return {
          ...lead,
          status,
          activities: [
            {
              id: `act-${Date.now()}-${lead.leadNumber}`,
              type: status === "converted" ? "converted" : status === "lost" ? "lost" : "status_change",
              title: "Bulk Status Update",
              description: `Stage changed from ${getStageMeta(lead.status).label} to ${getStageMeta(status).label}`,
              actor: actorName,
              timestamp: now,
            },
            ...lead.activities,
          ],
        };
      }),
    );
    logAudit(
      "lead",
      ids.join(","),
      `${ids.length} Enquiry(s)`,
      "Bulk Status Update",
      `Moved ${ids.length} enquiries to ${getStageMeta(status).label}.`,
    );
  };

  const bulkAssignLeads = (ids: string[], assignedToId: string | null) => {
    const now = new Date().toISOString();
    const idSet = new Set(ids);
    const targetName = getMemberName(assignedToId);
    setLeads((prev) =>
      prev.map((lead) => {
        if (!idSet.has(lead.id)) return lead;
        return {
          ...lead,
          assignedToId,
          activities: [
            {
              id: `act-${Date.now()}-${lead.leadNumber}`,
              type: "assigned",
              title: "Bulk Assignment",
              description: `Assigned to ${targetName}`,
              actor: actorName,
              timestamp: now,
            },
            ...lead.activities,
          ],
        };
      }),
    );
    logAudit(
      "lead",
      ids.join(","),
      `${ids.length} Enquiry(s)`,
      "Bulk Assignment",
      `Assigned ${ids.length} enquiries to ${targetName}.`,
    );
  };

  const addLeadNote = (leadId: string, text: string) => {
    const now = new Date().toISOString();
    const trimmed = text.trim();
    if (!trimmed) return;

    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          notes: [
            {
              id: `note-${Date.now()}`,
              text: trimmed,
              author: actorName,
              createdAt: now,
            },
            ...lead.notes,
          ],
          activities: [
            {
              id: `act-${Date.now()}-nt`,
              type: "note",
              title: "Note Added",
              description: trimmed,
              actor: actorName,
              timestamp: now,
            },
            ...lead.activities,
          ],
        };
      }),
    );
  };

  const addLeadInteraction = (
    leadId: string,
    type: Extract<ActivityType, "call" | "email" | "whatsapp" | "meeting">,
    summary: string,
  ) => {
    const now = new Date().toISOString();
    const labels: Record<typeof type, string> = {
      call: "Phone Call Logged",
      email: "Itinerary Email Sent",
      whatsapp: "WhatsApp Discussion",
      meeting: "Consultation / Video Call",
    };

    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          lastContactedAt: now,
          status: lead.status === "new" ? "contacted" : lead.status,
          activities: [
            {
              id: `act-${Date.now()}-int`,
              type,
              title: labels[type],
              description: summary.trim(),
              actor: actorName,
              timestamp: now,
            },
            ...lead.activities,
          ],
        };
      }),
    );
  };

  const markLeadLost = (leadId: string, reason: string) => {
    const now = new Date().toISOString();
    const existing = leads.find((l) => l.id === leadId);
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          status: "lost",
          lostReason: reason.trim() || "Marked as lost",
          activities: [
            {
              id: `act-${Date.now()}-lost`,
              type: "lost",
              title: "Enquiry Marked Lost",
              description: reason.trim() || "Trip closed lost.",
              actor: actorName,
              timestamp: now,
            },
            ...lead.activities,
          ],
        };
      }),
    );
    if (existing) {
      logAudit(
        "lead",
        leadId,
        `TRV-${existing.leadNumber} • ${existing.name}`,
        "Enquiry Marked Lost",
        reason.trim() || "Closed lost.",
      );
    }
  };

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

  const updateLeadFromApi = async (
    id: string,
    updates: Partial<Lead>,
  ): Promise<void> => {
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
      setLeads((previous) => previous.map((lead) => lead.id === id ? updated : lead));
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
  ): Promise<void> => {
    try {
      await Promise.all(
        ids.map((id) =>
          apiPost<LeadApiRecord>(`/leads/${id}/assign/`, { assignedToId }),
        ),
      );
      await refreshLeads();
      setLeadError("");
    } catch (error) {
      setLeadError(getApiErrorMessage(error));
      await refreshLeads().catch(() => undefined);
      throw error;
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
      setLeads((previous) => previous.map((lead) => lead.id === leadId ? updated : lead));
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

  // Tour Packages
  const addPackage = (input: Omit<TourPackage, "id" | "bookingsCount">): TourPackage => {
    const newPkg: TourPackage = {
      id: `pkg-${Date.now()}`,
      bookingsCount: 0,
      ...input,
    };
    setPackages((prev) => [newPkg, ...prev]);
    return newPkg;
  };

  const updatePackage = (id: string, updates: Partial<TourPackage>) => {
    setPackages((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  // Quotations
  const addQuotation = (input: NewQuotationInput): Quotation => {
    const now = new Date().toISOString();
    const prefix = settings.taxConfig?.quotationPrefix || "QT";
    const maxNum = quotations.reduce((m, q) => {
      const n = parseInt(q.quoteNumber.replace(/\D/g, ""), 10) || 2000;
      return Math.max(m, n);
    }, 2000);
    const quoteNumber = `${prefix}-${maxNum + 1}`;
    const totalAmount = Math.max(
      0,
      input.baseAmount + input.flightAndTransfers + input.taxesAndFees - input.discount,
    );

    const newQuote: Quotation = {
      id: `qt-${Date.now()}`,
      quoteNumber,
      ...input,
      totalAmount,
      createdAt: now,
    };

    setQuotations((prev) => [newQuote, ...prev]);

    if (input.leadId) {
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== input.leadId) return lead;
          const nextStatus =
            input.status === "Sent" &&
            ["new", "contacted", "interested", "qualified"].includes(lead.status)
              ? "proposal_sent"
              : lead.status;
          return {
            ...lead,
            status: nextStatus,
            lastContactedAt: input.status === "Sent" ? now : lead.lastContactedAt,
            activities: [
              {
                id: `act-${Date.now()}-qt`,
                type: "quotation",
                title: `Quotation ${quoteNumber} Created`,
                description: `${input.packageTitle} for ${input.destination} (Total ₹${totalAmount.toLocaleString("en-IN")})`,
                actor: actorName,
                timestamp: now,
              },
              ...lead.activities,
            ],
          };
        }),
      );
    }

    logAudit(
      "quotation",
      newQuote.id,
      `${quoteNumber} • ${newQuote.customerName}`,
      "Quotation Created",
      `${newQuote.packageTitle} (${newQuote.destination}) — Quoted ₹${totalAmount.toLocaleString("en-IN")}.`,
    );

    return newQuote;
  };

  const updateQuotation = (id: string, updates: Partial<Quotation>) => {
    const existing = quotations.find((q) => q.id === id);
    setQuotations((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const merged = { ...q, ...updates };
        if (
          updates.baseAmount !== undefined ||
          updates.flightAndTransfers !== undefined ||
          updates.taxesAndFees !== undefined ||
          updates.discount !== undefined
        ) {
          merged.totalAmount = Math.max(
            0,
            merged.baseAmount +
              merged.flightAndTransfers +
              merged.taxesAndFees -
              merged.discount,
          );
        }
        return merged;
      }),
    );
    if (existing) {
      logAudit(
        "quotation",
        id,
        `${existing.quoteNumber} • ${existing.customerName}`,
        updates.status ? `Quotation ${updates.status}` : "Quotation Updated",
        `Updated quotation details / pricing.`,
      );
    }
  };

  const deleteQuotation = (id: string) => {
    const existing = quotations.find((q) => q.id === id);
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    if (existing) {
      logAudit(
        "quotation",
        id,
        `${existing.quoteNumber} • ${existing.customerName}`,
        "Quotation Deleted",
        `Removed quotation ${existing.quoteNumber}.`,
      );
    }
  };

  // Convert Enquiry / Quotation into Booking
  const convertToBooking = (input: ConvertToBookingInput): Booking => {
    const now = new Date().toISOString();
    const maxNum = bookings.reduce((m, b) => {
      const n = parseInt(b.bookingNumber.replace(/\D/g, ""), 10) || 3000;
      return Math.max(m, n);
    }, 3000);
    const bookingNumber = `BK-${maxNum + 1}`;

    const matchedCust =
      (input.customerId ? getCustomerById(input.customerId) : undefined) ||
      findDuplicateCustomers({ phone: input.phone, email: input.email })[0];

    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      bookingNumber,
      ...input,
      customerId: matchedCust?.id || input.customerId || null,
      operations: input.operations || {
        hotelConfirmationNo: "",
        hotelStatus: "Pending",
        roomType: "Deluxe Room",
        mealPlan: "MAP",
        transportVendor: "",
        vehicleInfo: "Private AC Cab",
        driverContact: "",
        transportStatus: "Pending",
        activitiesNote: input.specialRequests || "Standard sightseeing schedule",
        activityStatus: "Pending",
        operationalStatus: "Pre-Departure",
        opsNotes: "",
      },
      paymentStatus: computePaymentStatus(input.totalAmount, input.paidAmount),
      createdAt: now,
    };

    setBookings((prev) => [newBooking, ...prev]);

    if (input.quotationId) {
      setQuotations((prev) =>
        prev.map((q) => (q.id === input.quotationId ? { ...q, status: "Accepted" } : q)),
      );
    }

    if (input.leadId) {
      const linkedLead = leads.find((l) => l.id === input.leadId);
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === input.leadId
            ? {
                ...lead,
                status: "converted",
                lastContactedAt: now,
                activities: [
                  {
                    id: `act-${Date.now()}-bk`,
                    type: "booking",
                    title: `Converted to Booking ${bookingNumber}`,
                    description: `${input.destination} • ${input.packageTitle} (₹${input.totalAmount.toLocaleString("en-IN")})`,
                    actor: actorName,
                    timestamp: now,
                  },
                  ...lead.activities,
                ],
              }
            : lead,
        ),
      );

      if (linkedLead) {
        setCampaigns((prev) =>
          prev.map((c) =>
            c.id === linkedLead.campaignId ? { ...c, conversions: c.conversions + 1 } : c,
          ),
        );
        if (linkedLead.packageId) {
          setPackages((prev) =>
            prev.map((p) =>
              p.id === linkedLead.packageId
                ? { ...p, bookingsCount: p.bookingsCount + 1 }
                : p,
            ),
          );
        }
      }
    }

    logAudit(
      "booking",
      newBooking.id,
      `${bookingNumber} • ${newBooking.customerName}`,
      "Booking Confirmed",
      `${newBooking.destination} (${newBooking.travelStartDate} → ${newBooking.travelEndDate}), Total ₹${newBooking.totalAmount.toLocaleString("en-IN")}.`,
    );

    return newBooking;
  };

  const updateBooking = (id: string, updates: Partial<Booking>) => {
    const existing = bookings.find((b) => b.id === id);
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const next = { ...b, ...updates };
        if (updates.paidAmount !== undefined || updates.totalAmount !== undefined) {
          next.paymentStatus = computePaymentStatus(next.totalAmount, next.paidAmount);
        }
        return next;
      }),
    );
    if (existing && updates.bookingStatus && updates.bookingStatus !== existing.bookingStatus) {
      logAudit(
        "booking",
        id,
        `${existing.bookingNumber} • ${existing.customerName}`,
        "Booking Status Updated",
        `Changed status from ${existing.bookingStatus} to ${updates.bookingStatus}.`,
      );
    }
  };

  const updateBookingOperations = (
    id: string,
    ops: BookingOperations,
    opsAssigneeId?: string | null,
  ) => {
    const existing = bookings.find((b) => b.id === id);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              operations: ops,
              opsAssigneeId: opsAssigneeId !== undefined ? opsAssigneeId : b.opsAssigneeId,
            }
          : b,
      ),
    );
    if (existing) {
      logAudit(
        "booking",
        id,
        `${existing.bookingNumber} • ${existing.customerName}`,
        "Booking Operations Updated",
        `Ops: ${ops.operationalStatus} | Hotel: ${ops.hotelStatus}${
          ops.hotelConfirmationNo ? ` (${ops.hotelConfirmationNo})` : ""
        } | Transport: ${ops.transportStatus}.`,
      );
    }
  };

  const recordBookingPayment = (id: string, amountAdded: number) => {
    const existing = bookings.find((b) => b.id === id);
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const paidAmount = Math.min(b.totalAmount, Math.max(0, b.paidAmount + amountAdded));
        return {
          ...b,
          paidAmount,
          paymentStatus: computePaymentStatus(b.totalAmount, paidAmount),
        };
      }),
    );
    // Sync matching invoice if exists
    const linkedInvoice = invoices.find((inv) => inv.bookingId === id);
    if (linkedInvoice && amountAdded > 0) {
      const nextPaid = Math.min(linkedInvoice.totalAmount, linkedInvoice.paidAmount + amountAdded);
      const balanceDue = Math.max(0, linkedInvoice.totalAmount - nextPaid);
      const receipt: PaymentReceipt = {
        id: `rcp-${Date.now()}`,
        receiptNumber: `RCP-${400 + linkedInvoice.receipts.length + 1}`,
        amount: amountAdded,
        date: new Date().toISOString().slice(0, 10),
        method: "Bank Transfer",
        reference: `BK-PAY-${Date.now().toString().slice(-5)}`,
        recordedBy: actorName,
      };
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === linkedInvoice.id
            ? {
                ...inv,
                paidAmount: nextPaid,
                balanceDue,
                status: computeInvoiceStatus(inv.totalAmount, nextPaid, inv.dueDate),
                receipts: [receipt, ...inv.receipts],
              }
            : inv,
        ),
      );
    }
    if (existing) {
      logAudit(
        "payment",
        id,
        `${existing.bookingNumber} • ${existing.customerName}`,
        "Booking Payment Recorded",
        `Recorded payment of ₹${amountAdded.toLocaleString("en-IN")}.`,
      );
    }
  };

  // Vouchers
  const addVoucher = (
    input: Omit<Voucher, "id" | "voucherNumber" | "issuedAt" | "issuedBy">,
  ): Voucher => {
    const now = new Date().toISOString();
    const prefix = settings.taxConfig?.voucherPrefix || "VCH";
    const maxNum = vouchers.reduce((m, v) => {
      const n = parseInt(v.voucherNumber.replace(/\D/g, ""), 10) || 4000;
      return Math.max(m, n);
    }, 4000);
    const voucherNumber = `${prefix}-${maxNum + 1}`;
    const created: Voucher = {
      id: `vch-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      voucherNumber,
      ...input,
      issuedBy: actorName,
      issuedAt: now,
    };
    setVouchers((prev) => [created, ...prev]);
    logAudit(
      "voucher",
      created.id,
      `${voucherNumber} • ${created.customerName}`,
      `${created.type} Voucher Issued`,
      `Issued for ${created.supplierName} (${created.bookingNumber}, Conf #${created.confirmationNumber || "TBD"}).`,
    );
    return created;
  };

  const generateDefaultVouchersForBooking = (booking: Booking): Voucher[] => {
    const ops = booking.operations;
    const hotelVoucher = addVoucher({
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      type: "Hotel",
      customerName: booking.customerName,
      customerPhone: booking.phone,
      destination: booking.destination,
      supplierName: booking.hotelName,
      confirmationNumber: ops?.hotelConfirmationNo || `HTL-${booking.bookingNumber.slice(-4)}`,
      serviceDate: booking.travelStartDate,
      endDate: booking.travelEndDate,
      title: `${booking.packageTitle} — Hotel Stay`,
      details: `${booking.adults} Adults${booking.children ? `, ${booking.children} Children` : ""} • ${
        ops?.roomType || booking.hotelPreference
      }`,
      inclusionsOrMealPlan: `Meal Plan: ${ops?.mealPlan || "MAP"} (Breakfast & Dinner)`,
      pickupOrCheckInInfo: "Check-in: 14:00 hrs | Check-out: 11:00 hrs",
      emergencyContact: settings.company?.phone || "+91 22 4890 7200",
      specialInstructions: booking.specialRequests || "Carry valid government photo ID.",
    });

    const transportVoucher = addVoucher({
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      type: "Transport",
      customerName: booking.customerName,
      customerPhone: booking.phone,
      destination: booking.destination,
      supplierName: ops?.transportVendor || `${booking.destination} Approved Fleet Partner`,
      confirmationNumber: `CAB-${booking.bookingNumber.slice(-4)}`,
      serviceDate: booking.travelStartDate,
      endDate: booking.travelEndDate,
      title: `${booking.destination} Airport Transfers & Sightseeing Cab`,
      details: ops?.vehicleInfo || "Private AC Innova / SUV",
      inclusionsOrMealPlan: "Airport pickup/drop, toll, parking, driver allowance included",
      pickupOrCheckInInfo: ops?.driverContact
        ? `Driver / Dispatch: ${ops.driverContact}`
        : `Meet ASL Airport Rep outside ${booking.destination} Arrivals`,
      emergencyContact: settings.company?.phone || "+91 22 4890 7200",
      specialInstructions: "Driver contact shared 12 hrs prior to arrival.",
    });

    updateBooking(booking.id, { bookingStatus: "Vouchers Issued" });
    return [hotelVoucher, transportVoucher];
  };

  const deleteVoucher = (id: string) => {
    setVouchers((prev) => prev.filter((v) => v.id !== id));
  };

  // Invoices & Payments
  const addInvoice = (
    input: Omit<
      Invoice,
      "id" | "invoiceNumber" | "paidAmount" | "balanceDue" | "status" | "receipts" | "createdAt"
    >,
  ): Invoice => {
    const now = new Date().toISOString();
    const prefix = settings.taxConfig?.invoicePrefix || "INV";
    const maxNum = invoices.reduce((m, inv) => {
      const n = parseInt(inv.invoiceNumber.split("-").pop() || "1000", 10) || 1000;
      return Math.max(m, n);
    }, 1000);
    const invoiceNumber = `${prefix}-2026-${maxNum + 1}`;

    const linkedBooking = input.bookingId ? bookings.find((b) => b.id === input.bookingId) : undefined;
    const paidAmount = linkedBooking ? Math.min(input.totalAmount, linkedBooking.paidAmount) : 0;
    const balanceDue = Math.max(0, input.totalAmount - paidAmount);
    const initialReceipts: PaymentReceipt[] =
      paidAmount > 0
        ? [
            {
              id: `rcp-${Date.now()}`,
              receiptNumber: `RCP-${400 + invoices.length + 1}`,
              amount: paidAmount,
              date: now.slice(0, 10),
              method: "Bank Transfer",
              reference: `ADV-${linkedBooking?.bookingNumber || invoiceNumber}`,
              recordedBy: actorName,
            },
          ]
        : [];

    const created: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      ...input,
      paidAmount,
      balanceDue,
      status: computeInvoiceStatus(input.totalAmount, paidAmount, input.dueDate),
      receipts: initialReceipts,
      createdAt: now,
    };

    setInvoices((prev) => [created, ...prev]);
    logAudit(
      "invoice",
      created.id,
      `${invoiceNumber} • ${created.customerName}`,
      "Invoice Generated",
      `Issued for ${created.bookingNumber || "Direct Billing"} (Total ₹${created.totalAmount.toLocaleString("en-IN")}, GST ${created.taxRate}%).`,
    );
    return created;
  };

  const createInvoiceFromBooking = (booking: Booking, taxRate?: number, dueDate?: string): Invoice => {
    const existing = invoices.find((i) => i.bookingId === booking.id);
    if (existing) return existing;
    const gst = taxRate ?? settings.taxConfig?.defaultGstPercent ?? 5;
    const subtotal = Math.round(booking.totalAmount / (1 + gst / 100));
    const taxAmount = booking.totalAmount - subtotal;
    return addInvoice({
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      customerId: booking.customerId || null,
      customerName: booking.customerName,
      customerPhone: booking.phone,
      customerEmail: booking.email,
      billingCity: booking.departureCity,
      customerGstin: "",
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: dueDate || new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10),
      lineItems: [
        {
          description: `${booking.packageTitle} (${booking.destination}, ${booking.adults}A${
            booking.children ? ` + ${booking.children}C` : ""
          })`,
          qty: 1,
          rate: subtotal,
          amount: subtotal,
        },
      ],
      subtotal,
      taxRate: gst,
      taxAmount,
      discount: 0,
      totalAmount: booking.totalAmount,
      notes: `Travel Dates: ${booking.travelStartDate} to ${booking.travelEndDate}. Hotel: ${booking.hotelName}.`,
    });
  };

  const recordInvoicePayment = (
    invoiceId: string,
    amount: number,
    method: PaymentMethod,
    reference: string,
  ) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv || amount <= 0) return;

    const receipt: PaymentReceipt = {
      id: `rcp-${Date.now()}`,
      receiptNumber: `RCP-${400 + inv.receipts.length + invoices.length + 1}`,
      amount,
      date: new Date().toISOString().slice(0, 10),
      method,
      reference: reference.trim() || `TXN${Date.now().toString().slice(-6)}`,
      recordedBy: actorName,
    };

    const nextPaid = Math.min(inv.totalAmount, inv.paidAmount + amount);
    const balanceDue = Math.max(0, inv.totalAmount - nextPaid);
    const nextStatus = computeInvoiceStatus(inv.totalAmount, nextPaid, inv.dueDate);

    setInvoices((prev) =>
      prev.map((item) =>
        item.id === invoiceId
          ? {
              ...item,
              paidAmount: nextPaid,
              balanceDue,
              status: nextStatus,
              receipts: [receipt, ...item.receipts],
            }
          : item,
      ),
    );

    if (inv.bookingId) {
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== inv.bookingId) return b;
          const bkPaid = Math.min(b.totalAmount, b.paidAmount + amount);
          return {
            ...b,
            paidAmount: bkPaid,
            paymentStatus: computePaymentStatus(b.totalAmount, bkPaid),
          };
        }),
      );
    }

    logAudit(
      "payment",
      inv.id,
      `${inv.invoiceNumber} • ${inv.customerName}`,
      "Payment Receipt Recorded",
      `Receipt ${receipt.receiptNumber}: ₹${amount.toLocaleString("en-IN")} via ${method} (Ref: ${receipt.reference}).`,
    );
  };

  // Tasks
  const addTask = (input: NewTaskInput): Task => {
    const now = new Date().toISOString();
    const newTask: Task = {
      id: `tsk-${Date.now()}`,
      ...input,
      completed: false,
      completedAt: null,
      createdAt: now,
    };
    setTasks((prev) => [newTask, ...prev]);

    if (input.leadId) {
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === input.leadId
            ? {
                ...lead,
                followUpDate: input.dueDate.slice(0, 10),
                activities: [
                  {
                    id: `act-${Date.now()}-tsk`,
                    type: "task",
                    title: "Follow-up Scheduled",
                    description: `${input.title} (Due ${input.dueDate.slice(0, 10)})`,
                    actor: actorName,
                    timestamp: now,
                  },
                  ...lead.activities,
                ],
              }
            : lead,
        ),
      );
    }

    return newTask;
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  };

  const toggleTaskComplete = (id: string) => {
    const now = new Date().toISOString();
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const nextCompleted = !task.completed;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, completed: nextCompleted, completedAt: nextCompleted ? now : null }
          : t,
      ),
    );

    if (task.leadId && nextCompleted) {
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === task.leadId
            ? {
                ...lead,
                activities: [
                  {
                    id: `act-${Date.now()}-tcomp`,
                    type: "task",
                    title: "Follow-up Completed",
                    description: task.title,
                    actor: actorName,
                    timestamp: now,
                  },
                  ...lead.activities,
                ],
              }
            : lead,
        ),
      );
    }
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // Inbox & WhatsApp
  const sendMessage = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const conv = conversations.find((c) => c.id === conversationId);

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        return {
          ...c,
          unreadCount: 0,
          lastMessageAt: now,
          messages: [
            ...c.messages,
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

    if (conv) {
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === conv.leadId
            ? {
                ...lead,
                lastContactedAt: now,
                status: lead.status === "new" ? "contacted" : lead.status,
                activities: [
                  {
                    id: `act-${Date.now()}-msg`,
                    type: conv.channel === "WhatsApp" ? "whatsapp" : "email",
                    title: `${conv.channel} Reply Sent`,
                    description: trimmed,
                    actor: actorName,
                    timestamp: now,
                  },
                  ...lead.activities,
                ],
              }
            : lead,
        ),
      );
    }
  };

  const markConversationRead = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
    );
  };

  const startOrOpenConversation = (
    leadId: string,
    channel: Conversation["channel"],
  ): string => {
    const existing = conversations.find((c) => c.leadId === leadId);
    if (existing) return existing.id;

    const now = new Date().toISOString();
    const newId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newId,
      leadId,
      channel,
      unreadCount: 0,
      lastMessageAt: now,
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    return newId;
  };

  const addWhatsAppTemplate = (input: Omit<WhatsAppTemplate, "id">): WhatsAppTemplate => {
    const created: WhatsAppTemplate = { id: `tpl-${Date.now()}`, ...input };
    setWhatsappTemplates((prev) => [created, ...prev]);
    return created;
  };

  const deleteWhatsAppTemplate = (id: string) => {
    setWhatsappTemplates((prev) => prev.filter((t) => t.id !== id));
  };

  const scheduleWhatsAppReminder = (
    input: Omit<WhatsAppReminder, "id" | "status" | "createdAt">,
  ): WhatsAppReminder => {
    const now = new Date().toISOString();
    const created: WhatsAppReminder = {
      id: `rem-${Date.now()}`,
      ...input,
      status: "Scheduled",
      createdAt: now,
    };
    setWhatsappReminders((prev) => [created, ...prev]);
    logAudit(
      "whatsapp",
      created.id,
      `${created.customerName} (${created.scheduledFor})`,
      "WhatsApp Reminder Scheduled",
      `Template "${created.templateName}" scheduled for ${created.scheduledFor}.`,
    );
    return created;
  };

  const updateWhatsAppReminderStatus = (id: string, status: WhatsAppReminder["status"]) => {
    setWhatsappReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r)),
    );
  };

  // Campaigns
  const addCampaign = (input: Omit<Campaign, "id">): Campaign => {
    const newCampaign: Campaign = {
      id: `cmp-${Date.now()}`,
      ...input,
    };
    setCampaigns((prev) => [newCampaign, ...prev]);
    return newCampaign;
  };

  const updateCampaign = (id: string, updates: Partial<Campaign>) => {
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  // Team
  const addTeamMember = (
    input: Omit<User, "id" | "joinedAt" | "avatarColor">,
  ): User => {
    const newMember: User = {
      id: `usr-${Date.now()}`,
      ...input,
      password: input.password || "Exec@123",
      avatarColor: AVATAR_PALETTE[teamMembers.length % AVATAR_PALETTE.length],
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    setTeamMembers((prev) => [...prev, newMember]);
    return newMember;
  };

  const updateTeamMember = (id: string, updates: Partial<User>) => {
    setTeamMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
    if (user && user.id === id) {
      updateCurrentUser(updates);
    }
  };

  const updateSettings = (updates: Partial<CrmSettings>) => {
    setSettings((prev) => mergeSettings({ ...prev, ...updates }));
    logAudit(
      "settings",
      "settings",
      "Workspace Configuration",
      "Settings Updated",
      `Updated ${Object.keys(updates).join(", ")} configuration.`,
    );
  };

  const resetDemoData = () => {
    clearCrmDataStorage();
    void refreshLeads().catch(() => undefined);
    setCustomers(INITIAL_CUSTOMERS);
    setItineraries(INITIAL_ITINERARIES);
    setSuppliers(INITIAL_SUPPLIERS);
    setHotels(INITIAL_HOTELS);
    setPackages(INITIAL_PACKAGES);
    setQuotations(INITIAL_QUOTATIONS);
    setBookings(INITIAL_BOOKINGS);
    setVouchers(INITIAL_VOUCHERS);
    setInvoices(INITIAL_INVOICES);
    setTasks(INITIAL_TASKS);
    setCampaigns(INITIAL_CAMPAIGNS);
    setConversations(INITIAL_CONVERSATIONS);
    setWhatsappTemplates(INITIAL_WHATSAPP_TEMPLATES);
    setWhatsappReminders(INITIAL_WHATSAPP_REMINDERS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setTeamMembers([]);
    setSettings(INITIAL_SETTINGS);
  };

  return (
    <CrmContext.Provider
      value={{
        leads,
        leadOptions,
        leadLoading,
        leadError,
        refreshLeads,
        customers,
        itineraries,
        suppliers,
        hotels,
        packages,
        quotations,
        bookings,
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
        addCustomer,
        updateCustomer,
        updateCustomerConsent,
        addItinerary,
        updateItinerary,
        deleteItinerary,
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
        updateQuotation,
        deleteQuotation,
        convertToBooking,
        updateBooking,
        updateBookingOperations,
        recordBookingPayment,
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
