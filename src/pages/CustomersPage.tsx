import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Eye,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { Customer, WhatsAppConsentStatus } from "@/types/crm";
import { formatCurrency, getInitials } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BookingStatusBadge,
  LeadStatusBadge,
  QuotationStatusBadge,
} from "@/components/common/StatusBadge";
import { DataPagination } from "@/components/common/DataPagination";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/hooks/use-toast";

const CONSENT_BADGES: Record<WhatsAppConsentStatus, string> = {
  "Opted In": "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  Pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  "Opted Out": "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25",
};

export default function CustomersPage() {
  const {
    customers,
    leads,
    quotations,
    bookings,
    invoices,
    settings,
    addCustomer,
    updateCustomer,
    updateCustomerConsent,
    findDuplicateCustomers,
  } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(280);

  const [search, setSearch] = useState("");
  const [consentFilter, setConsentFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formWhatsapp, setFormWhatsapp] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formCity, setFormCity] = useState("Mumbai");
  const [formPassport, setFormPassport] = useState("");
  const [formPreferences, setFormPreferences] = useState("4-Star • Family holidays");
  const [formTags, setFormTags] = useState("Family");
  const [formConsent, setFormConsent] = useState<WhatsAppConsentStatus>("Opted In");
  const [formNotes, setFormNotes] = useState("");

  const customerIndex = useMemo(() => {
    const map = new Map<
      string,
      {
        enquiries: typeof leads;
        quotes: typeof quotations;
        trips: typeof bookings;
        bills: typeof invoices;
        totalSpent: number;
      }
    >();

    for (const c of customers) {
      const cPhone = c.phone.replace(/\D/g, "").slice(-10);
      const cEmail = c.email.toLowerCase();

      const cLeads = leads.filter(
        (l) =>
          l.customerId === c.id ||
          l.email.toLowerCase() === cEmail ||
          (cPhone && l.phone.replace(/\D/g, "").slice(-10) === cPhone),
      );
      const leadIds = new Set(cLeads.map((l) => l.id));

      const cQuotes = quotations.filter(
        (q) =>
          q.customerId === c.id ||
          leadIds.has(q.leadId) ||
          q.customerEmail.toLowerCase() === cEmail,
      );
      const cBookings = bookings.filter(
        (b) =>
          b.customerId === c.id ||
          (b.leadId && leadIds.has(b.leadId)) ||
          b.email.toLowerCase() === cEmail,
      );
      const bookingIds = new Set(cBookings.map((b) => b.id));
      const cInvoices = invoices.filter(
        (inv) =>
          inv.customerId === c.id ||
          (inv.bookingId && bookingIds.has(inv.bookingId)) ||
          inv.customerEmail.toLowerCase() === cEmail,
      );
      const totalSpent = cBookings
        .filter((b) => b.bookingStatus !== "Cancelled")
        .reduce((s, b) => s + b.totalAmount, 0);

      map.set(c.id, {
        enquiries: cLeads,
        quotes: cQuotes,
        trips: cBookings,
        bills: cInvoices,
        totalSpent,
      });
    }
    return map;
  }, [customers, leads, quotations, bookings, invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (consentFilter !== "all" && c.whatsappConsent !== consentFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.customerCode.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q) &&
        !c.phone.toLowerCase().includes(q) &&
        !c.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [customers, search, consentFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const duplicates = useMemo(() => {
    if (!formOpen) return [];
    return findDuplicateCustomers({
      phone: formPhone,
      whatsapp: formWhatsapp,
      email: formEmail,
      excludeId: editingCustomer?.id,
    });
  }, [formOpen, formPhone, formWhatsapp, formEmail, editingCustomer?.id, findDuplicateCustomers]);

  const stats = useMemo(() => {
    const bookedTravellers = customers.filter(
      (c) => (customerIndex.get(c.id)?.trips.length || 0) > 0,
    ).length;
    const optedIn = customers.filter((c) => c.whatsappConsent === "Opted In").length;
    const totalLifetime = Array.from(customerIndex.values()).reduce(
      (s, v) => s + v.totalSpent,
      0,
    );
    return {
      total: customers.length,
      bookedTravellers,
      optedIn,
      totalLifetime,
    };
  }, [customers, customerIndex]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setFormName("");
    setFormPhone("");
    setFormWhatsapp("");
    setFormEmail("");
    setFormCity("Mumbai");
    setFormPassport("");
    setFormPreferences("4-Star • Family holidays");
    setFormTags("Family");
    setFormConsent("Opted In");
    setFormNotes("");
    setFormOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormWhatsapp(c.whatsapp);
    setFormEmail(c.email);
    setFormCity(c.city);
    setFormPassport(c.passportNumber || "");
    setFormPreferences(c.preferences);
    setFormTags(c.tags.join(", "));
    setFormConsent(c.whatsappConsent);
    setFormNotes(c.notes);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim() || !formEmail.includes("@")) {
      toast({
        title: "Validation Error",
        description: "Name, phone number, and valid email are required.",
        variant: "destructive",
      });
      return;
    }

    const tags = formTags
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, {
          name: formName.trim(),
          phone: formPhone.trim(),
          whatsapp: formWhatsapp.trim() || formPhone.trim(),
          email: formEmail.trim(),
          city: formCity.trim(),
          passportNumber: formPassport.trim(),
          preferences: formPreferences.trim(),
          tags,
          whatsappConsent: formConsent,
          notes: formNotes.trim(),
        });
        toast({ title: "Customer profile updated" });
      } else {
        const created = await addCustomer({
          name: formName.trim(),
          phone: formPhone.trim(),
          whatsapp: formWhatsapp.trim() || formPhone.trim(),
          email: formEmail.trim(),
          city: formCity.trim(),
          passportNumber: formPassport.trim(),
          preferences: formPreferences.trim(),
          tags,
          whatsappConsent: formConsent,
          notes: formNotes.trim(),
        });
        toast({
          title: `Customer ${created.customerCode} created`,
          description: `${created.name} added to ASL Customer Database.`,
        });
      }
      setFormOpen(false);
    } catch (error) {
      toast({
        title: "Customer could not be saved",
        description: error instanceof Error ? error.message : "Failed to save customer.",
        variant: "destructive",
      });
    }
  };

  const selectedLinks = selectedCustomer ? customerIndex.get(selectedCustomer.id) : undefined;

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Customer Database</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Unified traveller profiles linking enquiries, quotations, bookings, billing history & WhatsApp consent.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Customer
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Customers</CardTitle>
              <Users className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{stats.total}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Booked Travellers</CardTitle>
              <UserCheck className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {stats.bookedTravellers}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-cyan-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">WhatsApp Opted-In</CardTitle>
              <MessageCircle className="w-4 h-4 text-cyan-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{stats.optedIn}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Lifetime Booked Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {formatCurrency(stats.totalLifetime, settings.currency)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search customer code, name, phone, email, city..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>

          <Select
            value={consentFilter}
            onValueChange={(v) => {
              setConsentFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="WhatsApp Consent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Consent Statuses</SelectItem>
              <SelectItem value="Opted In">Opted In</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Opted Out">Opted Out</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : paginated.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Users}
                title="No customers match your search"
                description="Try clearing filters or create a new customer profile."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Customer</th>
                  <th className="px-4 py-3.5 font-medium">Contact</th>
                  <th className="px-4 py-3.5 font-medium">City & Preferences</th>
                  <th className="px-4 py-3.5 font-medium">Linked Records</th>
                  <th className="px-4 py-3.5 font-medium">Total Booked</th>
                  <th className="px-4 py-3.5 font-medium">WhatsApp Consent</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((c) => {
                  const links = customerIndex.get(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/25 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                            {getInitials(c.name)}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedCustomer(c)}
                              className="font-semibold text-foreground hover:text-primary text-left"
                            >
                              {c.name}
                            </button>
                            <p className="text-[11px] font-mono text-muted-foreground">
                              {c.customerCode}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-mono text-foreground">{c.phone}</p>
                        <p className="text-muted-foreground">{c.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-primary" /> {c.city}
                        </p>
                        <p className="text-muted-foreground max-w-[200px] truncate">{c.preferences}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-mono">
                        <span>{links?.enquiries.length || 0} Enquiries</span> •{" "}
                        <span>{links?.quotes.length || 0} Quotes</span> •{" "}
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {links?.trips.length || 0} Trips
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(links?.totalSpent || 0, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className={CONSENT_BADGES[c.whatsappConsent]}>
                          {c.whatsappConsent}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs bg-background/60 border-border/60"
                            onClick={() => setSelectedCustomer(c)}
                          >
                            <Eye className="w-3.5 h-3.5 mr-1.5" />
                            Profile
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => openEditModal(c)}
                          >
                            Edit
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!isLoading && filtered.length > 0 && (
          <DataPagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
            itemLabel="customers"
          />
        )}
      </div>

      {/* Add / Edit Customer Modal with Duplicate Detection */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[580px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? "Edit Customer Profile" : "Add Customer Profile"}</DialogTitle>
            <DialogDescription>
              Automatic duplicate detection scans phone, WhatsApp, and email records.
            </DialogDescription>
          </DialogHeader>

          {duplicates.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-500/15 dark:bg-amber-500/10 border border-amber-600/30 dark:border-amber-500/25 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                Potential Duplicate Customer Found ({duplicates.length})
              </div>
              {duplicates.slice(0, 2).map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 bg-background/70 rounded-lg px-2.5 py-1.5"
                >
                  <div>
                    <span className="font-semibold text-foreground">{d.name}</span>{" "}
                    <span className="font-mono text-muted-foreground">({d.customerCode})</span>
                    <p className="text-muted-foreground">
                      {d.phone} • {d.email}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setFormOpen(false);
                      setSelectedCustomer(d);
                    }}
                  >
                    Open Profile
                  </Button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4 mt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Full Name *</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., Aarav Mehta"
                  className="bg-background/60"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone *</Label>
                <Input
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="+91 98204 11882"
                  className="bg-background/60 font-mono"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp</Label>
                <Input
                  value={formWhatsapp}
                  onChange={(e) => setFormWhatsapp(e.target.value)}
                  placeholder="Same as phone if blank"
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="bg-background/60"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input
                  value={formCity}
                  onChange={(e) => setFormCity(e.target.value)}
                  className="bg-background/60"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Passport # (International)</Label>
                <Input
                  value={formPassport}
                  onChange={(e) => setFormPassport(e.target.value)}
                  placeholder="Optional"
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp Consent</Label>
                <Select
                  value={formConsent}
                  onValueChange={(v) => setFormConsent(v as WhatsAppConsentStatus)}
                >
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Opted In">Opted In</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Opted Out">Opted Out</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Travel Preferences</Label>
                <Input
                  value={formPreferences}
                  onChange={(e) => setFormPreferences(e.target.value)}
                  className="bg-background/60"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Tags (comma-separated)</Label>
                <Input
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="Family, Repeat Client, High Value"
                  className="bg-background/60"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Notes</Label>
                <Textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="bg-background/60 min-h-[70px] resize-none"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingCustomer ? "Save Profile" : "Create Customer"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dedicated Customer 360 Profile Modal */}
      <Dialog
        open={Boolean(selectedCustomer)}
        onOpenChange={(open) => {
          if (!open) setSelectedCustomer(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[780px] max-h-[90vh] overflow-y-auto">
          {selectedCustomer && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <DialogTitle className="text-xl flex items-center gap-2">
                      {selectedCustomer.name}
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border/60">
                        {selectedCustomer.customerCode}
                      </span>
                    </DialogTitle>
                    <DialogDescription className="mt-1 flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5" /> {selectedCustomer.phone}
                      </span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" /> {selectedCustomer.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {selectedCustomer.city}
                      </span>
                    </DialogDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={selectedCustomer.whatsappConsent}
                      onValueChange={(v) => {
                        const next = v as WhatsAppConsentStatus;
                        updateCustomerConsent(selectedCustomer.id, next);
                        setSelectedCustomer({ ...selectedCustomer, whatsappConsent: next });
                        toast({ title: `WhatsApp consent set to ${next}` });
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs w-[140px] bg-background/60">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Opted In">WA: Opted In</SelectItem>
                        <SelectItem value="Pending">WA: Pending</SelectItem>
                        <SelectItem value="Opted Out">WA: Opted Out</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-2">
                <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                  <p className="text-[11px] text-muted-foreground">Enquiries</p>
                  <p className="text-lg font-bold font-mono">{selectedLinks?.enquiries.length || 0}</p>
                </div>
                <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                  <p className="text-[11px] text-muted-foreground">Quotations</p>
                  <p className="text-lg font-bold font-mono">{selectedLinks?.quotes.length || 0}</p>
                </div>
                <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                  <p className="text-[11px] text-muted-foreground">Trips Booked</p>
                  <p className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    {selectedLinks?.trips.length || 0}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                  <p className="text-[11px] text-muted-foreground">Lifetime Value</p>
                  <p className="text-lg font-bold font-mono">
                    {formatCurrency(selectedLinks?.totalSpent || 0, settings.currency)}
                  </p>
                </div>
              </div>

              <Tabs defaultValue="enquiries" className="w-full">
                <TabsList className="bg-muted/50 p-1 rounded-xl border border-border/50 mb-3">
                  <TabsTrigger value="enquiries" className="text-xs rounded-lg gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Enquiries ({selectedLinks?.enquiries.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="quotations" className="text-xs rounded-lg gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Quotes ({selectedLinks?.quotes.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="bookings" className="text-xs rounded-lg gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" /> Travel History ({selectedLinks?.trips.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="invoices" className="text-xs rounded-lg gap-1.5">
                    <Receipt className="w-3.5 h-3.5" /> Invoices ({selectedLinks?.bills.length || 0})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="enquiries" className="space-y-2">
                  {!selectedLinks?.enquiries.length ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">No linked enquiries.</p>
                  ) : (
                    selectedLinks.enquiries.map((l) => (
                      <Link
                        key={l.id}
                        to={`/leads/${l.id}`}
                        className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 hover:border-primary/40 transition-colors text-xs"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            #TRV-{l.leadNumber} • {l.destination} ({l.tripType})
                          </p>
                          <p className="text-muted-foreground font-mono">
                            {l.travelStartDate} → {l.travelEndDate}
                          </p>
                        </div>
                        <LeadStatusBadge status={l.status} />
                      </Link>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="quotations" className="space-y-2">
                  {!selectedLinks?.quotes.length ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">No linked quotations.</p>
                  ) : (
                    selectedLinks.quotes.map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            #{q.quoteNumber} • {q.packageTitle}
                          </p>
                          <p className="text-muted-foreground font-mono">
                            {formatCurrency(q.totalAmount, settings.currency)} • Valid until {q.validUntil}
                          </p>
                        </div>
                        <QuotationStatusBadge status={q.status} />
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="bookings" className="space-y-2">
                  {!selectedLinks?.trips.length ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">No confirmed travel history yet.</p>
                  ) : (
                    selectedLinks.trips.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            #{b.bookingNumber} • {b.destination} — {b.hotelName}
                          </p>
                          <p className="text-muted-foreground font-mono">
                            {b.travelStartDate} → {b.travelEndDate} • Paid {formatCurrency(b.paidAmount, settings.currency)} / {formatCurrency(b.totalAmount, settings.currency)}
                          </p>
                        </div>
                        <BookingStatusBadge status={b.bookingStatus} />
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="invoices" className="space-y-2">
                  {!selectedLinks?.bills.length ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">No invoices generated yet.</p>
                  ) : (
                    selectedLinks.bills.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 text-xs"
                      >
                        <div>
                          <p className="font-semibold font-mono text-foreground">{inv.invoiceNumber}</p>
                          <p className="text-muted-foreground font-mono">
                            Total {formatCurrency(inv.totalAmount, settings.currency)} • Balance{" "}
                            {formatCurrency(inv.balanceDue, settings.currency)}
                          </p>
                        </div>
                        <Badge variant="outline">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          {inv.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
