import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Eye,
  Plus,
  Printer,
  Receipt,
  Search,
  Wallet,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { openAuthenticatedPdf } from "@/api/client";
import { Invoice, InvoiceStatus, PaymentMethod } from "@/types/crm";
import { formatCurrency } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { DataPagination } from "@/components/common/DataPagination";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { DatePicker } from "@/components/common/DatePickers";
import { useToast } from "@/hooks/use-toast";

const INV_STATUS_BADGE: Record<InvoiceStatus, string> = {
  Unpaid: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25",
  Partial: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  Paid: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  Overdue: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25",
};

export default function InvoicesPage() {
  const {
    invoices,
    bookings,
    settings,
    addInvoice,
    createInvoiceFromBooking,
    recordInvoicePayment,
  } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(280);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailInv, setDetailInv] = useState<Invoice | null>(null);
  const [payInv, setPayInv] = useState<Invoice | null>(null);

  // Payment modal
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("UPI");
  const [payRef, setPayRef] = useState("");

  // New Invoice form
  const [formBookingId, setFormBookingId] = useState<string>("none");
  const [formCustomerName, setFormCustomerName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formCity, setFormCity] = useState("Mumbai");
  const [formGstin, setFormGstin] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formSubtotal, setFormSubtotal] = useState("95000");
  const [formTaxRate, setFormTaxRate] = useState(
    String(settings.taxConfig?.defaultGstPercent ?? 5),
  );
  const [formDiscount, setFormDiscount] = useState("0");
  const [formDueDate, setFormDueDate] = useState(
    new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10),
  );

  const stats = useMemo(() => {
    const totalBilled = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const outstanding = invoices.reduce((s, i) => s + i.balanceDue, 0);
    const overdueCount = invoices.filter((i) => i.status === "Overdue").length;
    return { totalBilled, totalCollected, outstanding, overdueCount };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...invoices]
      .filter((inv) => {
        if (statusFilter !== "all" && inv.status !== statusFilter) return false;
        if (
          q &&
          !inv.invoiceNumber.toLowerCase().includes(q) &&
          !inv.customerName.toLowerCase().includes(q) &&
          !inv.bookingNumber.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [invoices, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const unbilledBookings = bookings.filter(
    (b) => b.bookingStatus !== "Cancelled" && !invoices.some((i) => i.bookingId === b.id),
  );

  const handleBookingPick = (bkId: string) => {
    setFormBookingId(bkId);
    const bk = bookings.find((b) => b.id === bkId);
    if (!bk) return;
    const taxPct = Number(formTaxRate) || 5;
    const sub = Math.round(bk.totalAmount / (1 + taxPct / 100));
    setFormCustomerName(bk.customerName);
    setFormPhone(bk.phone);
    setFormEmail(bk.email);
    setFormCity(bk.departureCity);
    setFormDesc(`${bk.packageTitle} (${bk.destination})`);
    setFormSubtotal(String(sub));
  };

  const previewTax = Math.round(
    ((Number(formSubtotal) || 0) * (Number(formTaxRate) || 0)) / 100,
  );
  const previewTotal = Math.max(
    0,
    (Number(formSubtotal) || 0) + previewTax - (Number(formDiscount) || 0),
  );

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCustomerName.trim() || !formDesc.trim()) return;
    const sub = Math.max(0, Number(formSubtotal) || 0);
    const rate = Math.max(0, Number(formTaxRate) || 0);
    const disc = Math.max(0, Number(formDiscount) || 0);
    const taxAmt = Math.round((sub * rate) / 100);
    const bk = formBookingId !== "none" ? bookings.find((b) => b.id === formBookingId) : undefined;

    try {
      const created = await addInvoice({
        bookingId: bk?.id || null,
        bookingNumber: bk?.bookingNumber || "DIRECT",
        customerId: bk?.customerId || null,
        customerName: formCustomerName.trim(),
        customerPhone: formPhone.trim(),
        customerEmail: formEmail.trim(),
        billingCity: formCity.trim(),
        customerGstin: formGstin.trim(),
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: formDueDate,
        lineItems: [{ description: formDesc.trim(), qty: 1, rate: sub, amount: sub }],
        subtotal: sub,
        taxRate: rate,
        taxAmount: taxAmt,
        discount: disc,
        totalAmount: Math.max(0, sub + taxAmt - disc),
        notes: "Generated via ASL Billing Desk.",
      });

      toast({
        title: `Invoice ${created.invoiceNumber} created`,
        description: `Total ${formatCurrency(created.totalAmount, settings.currency)}.`,
      });
      setCreateOpen(false);
    } catch (error) {
      toast({
        title: "Invoice creation failed",
        description: error instanceof Error ? error.message : "Could not issue invoice.",
        variant: "destructive",
      });
    }
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInv) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) return;
    try {
      await recordInvoicePayment(payInv.id, amt, payMethod, payRef);
      toast({
        title: "Payment receipt recorded",
        description: `Recorded ${formatCurrency(amt, settings.currency)} against ${payInv.invoiceNumber}.`,
      });
      setPayInv(null);
      setPayAmount("");
      setPayRef("");
    } catch (error) {
      toast({
        title: "Payment failed",
        description: error instanceof Error ? error.message : "Could not record payment.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadInvoicePdf = async (inv: Invoice) => {
    try {
      await openAuthenticatedPdf(`/invoices/${inv.id}/pdf/`, `ASL-Invoice-${inv.invoiceNumber}.pdf`);
    } catch (error) {
      toast({
        title: "Invoice PDF failed",
        description: error instanceof Error ? error.message : "Could not download invoice PDF.",
        variant: "destructive",
      });
    }
  };

  const activeDetailInv = detailInv
    ? invoices.find((i) => i.id === detailInv.id) || detailInv
    : null;

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Invoices & Billing</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            GST-configured invoicing, advance payment receipts, due date tracking & ASL PDF billing statements.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormBookingId("none");
            setFormCustomerName("");
            setFormDesc("");
            setCreateOpen(true);
          }}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Invoice
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Billed</CardTitle>
              <Receipt className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {formatCurrency(stats.totalBilled, settings.currency)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{invoices.length} invoices issued</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Collected Payments</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatCurrency(stats.totalCollected, settings.currency)}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Outstanding Receivables</CardTitle>
              <Wallet className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {formatCurrency(stats.outstanding, settings.currency)}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-red-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Overdue Invoices</CardTitle>
              <AlertCircle className="w-4 h-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-red-600 dark:text-red-400">
                {stats.overdueCount}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {unbilledBookings.length > 0 && (
        <div className="bg-card border border-border/60 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-semibold text-foreground">
              {unbilledBookings.length} Confirmed Booking(s) Ready for Invoicing
            </p>
            <p className="text-muted-foreground">
              Booking #{unbilledBookings[0].bookingNumber} — {unbilledBookings[0].customerName} (
              {formatCurrency(unbilledBookings[0].totalAmount, settings.currency)})
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={async () => {
              try {
                const inv = await createInvoiceFromBooking(unbilledBookings[0]);
                toast({ title: `Generated ${inv.invoiceNumber}` });
              } catch (error) {
                toast({
                  title: "Invoice generation failed",
                  description: error instanceof Error ? error.message : "Could not generate invoice.",
                  variant: "destructive",
                });
              }
            }}
          >
            Generate Invoice for #{unbilledBookings[0].bookingNumber}
          </Button>
        </div>
      )}

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search invoice #, booking #, customer..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[165px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Invoice Statuses</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Partial">Partial</SelectItem>
              <SelectItem value="Unpaid">Unpaid</SelectItem>
              <SelectItem value="Overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : paginated.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Receipt}
                title="No invoices found"
                description="Generate an invoice from a booking or click New Invoice."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Invoice #</th>
                  <th className="px-4 py-3.5 font-medium">Customer & Booking</th>
                  <th className="px-4 py-3.5 font-medium">Issue / Due Date</th>
                  <th className="px-4 py-3.5 font-medium">Total (Incl. GST)</th>
                  <th className="px-4 py-3.5 font-medium">Paid</th>
                  <th className="px-4 py-3.5 font-medium">Balance Due</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((inv) => (
                  <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs text-primary font-semibold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-foreground">{inv.customerName}</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        Ref #{inv.bookingNumber} • {inv.billingCity}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      <p>Issued: {inv.issueDate}</p>
                      <p>Due: {inv.dueDate}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold">
                      {formatCurrency(inv.totalAmount, settings.currency)}
                      <span className="block text-[10px] text-muted-foreground">
                        GST {inv.taxRate}% ({formatCurrency(inv.taxAmount, settings.currency)})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(inv.paidAmount, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                      {formatCurrency(inv.balanceDue, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="outline" className={INV_STATUS_BADGE[inv.status]}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => setDetailInv(inv)}
                          title="View receipts & details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs bg-background/60 border-border/60"
                          onClick={() => void handleDownloadInvoicePdf(inv)}
                        >
                          <Printer className="w-3.5 h-3.5 mr-1" />
                          PDF
                        </Button>
                        {inv.balanceDue > 0 && (
                          <Button
                            size="sm"
                            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
                            onClick={() => {
                              setPayInv(inv);
                              setPayAmount(String(inv.balanceDue));
                            }}
                          >
                            <CreditCard className="w-3.5 h-3.5 mr-1" />
                            Pay
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
            itemLabel="invoices"
          />
        )}
      </div>

      {/* New Invoice Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Tax Invoice</DialogTitle>
            <DialogDescription>
              Link a confirmed booking or enter direct customer billing details with configurable GST.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateInvoice} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Import from Booking (Optional)</Label>
                <Select value={formBookingId} onValueChange={handleBookingPick}>
                  <SelectTrigger className="bg-background/60"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Manual Billing Entry</SelectItem>
                    {bookings.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        #{b.bookingNumber} • {b.customerName} ({formatCurrency(b.totalAmount, settings.currency)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Customer Name *</Label>
                <Input value={formCustomerName} onChange={(e) => setFormCustomerName(e.target.value)} required className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Customer GSTIN (Optional)</Label>
                <Input value={formGstin} onChange={(e) => setFormGstin(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Package / Service Description *</Label>
                <Input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} required className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Subtotal ({settings.currency})</Label>
                <Input type="number" min={0} value={formSubtotal} onChange={(e) => setFormSubtotal(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>GST Rate (%)</Label>
                <Input type="number" min={0} max={28} step="0.5" value={formTaxRate} onChange={(e) => setFormTaxRate(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Discount ({settings.currency})</Label>
                <Input type="number" min={0} value={formDiscount} onChange={(e) => setFormDiscount(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <DatePicker value={formDueDate} onChange={setFormDueDate} />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-between text-sm">
              <span>Invoice Grand Total (incl. GST {formatCurrency(previewTax, settings.currency)})</span>
              <span className="font-mono font-bold text-primary text-lg">
                {formatCurrency(previewTotal, settings.currency)}
              </span>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Issue Invoice</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Payment Receipt Modal */}
      <Dialog open={Boolean(payInv)} onOpenChange={(o) => !o && setPayInv(null)}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Record Payment — {payInv?.invoiceNumber}</DialogTitle>
            <DialogDescription>
              Customer: {payInv?.customerName} • Balance Due:{" "}
              {payInv ? formatCurrency(payInv.balanceDue, settings.currency) : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSavePayment} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Amount Received ({settings.currency})</Label>
              <Input type="number" min={1} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required className="bg-background/60 font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select value={payMethod} onValueChange={(v) => setPayMethod(v as PaymentMethod)}>
                <SelectTrigger className="bg-background/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer (NEFT/RTGS)</SelectItem>
                  <SelectItem value="Credit/Debit Card">Credit/Debit Card</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Transaction Reference / UTR</Label>
              <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="e.g., UTR40291827" className="bg-background/60 font-mono" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayInv(null)}>Cancel</Button>
              <Button type="submit">Generate Receipt</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Invoice & Receipts Detail Modal */}
      <Dialog open={Boolean(activeDetailInv)} onOpenChange={(o) => !o && setDetailInv(null)}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[560px]">
          {activeDetailInv && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle className="font-mono">{activeDetailInv.invoiceNumber}</DialogTitle>
                  <Badge variant="outline" className={INV_STATUS_BADGE[activeDetailInv.status]}>
                    {activeDetailInv.status}
                  </Badge>
                </div>
                <DialogDescription>
                  {activeDetailInv.customerName} • Ref #{activeDetailInv.bookingNumber} • Due{" "}
                  {activeDetailInv.dueDate}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-background/50 border border-border/50 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-mono">{formatCurrency(activeDetailInv.subtotal, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GST ({activeDetailInv.taxRate}%)</span>
                    <span className="font-mono">{formatCurrency(activeDetailInv.taxAmount, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm pt-1 border-t border-border/50">
                    <span>Total Amount</span>
                    <span className="font-mono">{formatCurrency(activeDetailInv.totalAmount, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Total Paid</span>
                    <span className="font-mono">{formatCurrency(activeDetailInv.paidAmount, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-amber-600 dark:text-amber-400">
                    <span>Balance Due</span>
                    <span className="font-mono">{formatCurrency(activeDetailInv.balanceDue, settings.currency)}</span>
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-foreground mb-2">
                    Payment Receipts ({activeDetailInv.receipts.length})
                  </p>
                  {activeDetailInv.receipts.length === 0 ? (
                    <p className="text-muted-foreground">No receipts recorded yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {activeDetailInv.receipts.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-background/40 border border-border/50"
                        >
                          <div>
                            <p className="font-mono font-semibold text-foreground">
                              {r.receiptNumber} • {r.method}
                            </p>
                            <p className="text-muted-foreground font-mono">
                              {r.date} • Ref: {r.reference}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(r.amount, settings.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => void handleDownloadInvoicePdf(activeDetailInv)}
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print / Download PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
