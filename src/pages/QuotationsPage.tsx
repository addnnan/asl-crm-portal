import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  Printer,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { Quotation } from "@/types/crm";
import { formatCurrency, formatPax } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { QuotationStatusBadge, TripTypeBadge } from "@/components/common/StatusBadge";
import { DataPagination } from "@/components/common/DataPagination";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { QuotationFormModal } from "@/components/quotations/QuotationFormModal";
import { ConvertToBookingModal } from "@/components/leads/ConvertToBookingModal";
import { useToast } from "@/hooks/use-toast";

export default function QuotationsPage() {
  const { quotations, itineraries, settings, getMemberName, updateQuotation, deleteQuotation } =
    useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(300);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [previewQuote, setPreviewQuote] = useState<Quotation | null>(null);
  const [convertQuote, setConvertQuote] = useState<Quotation | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const sent = quotations.filter((q) => ["Sent", "Revised"].includes(q.status)).length;
    const accepted = quotations.filter((q) => q.status === "Accepted").length;
    const pipelineVal = quotations
      .filter((q) => q.status !== "Expired")
      .reduce((s, q) => s + q.totalAmount, 0);
    return { total: quotations.length, sent, accepted, pipelineVal };
  }, [quotations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...quotations]
      .filter((qt) => {
        if (statusFilter !== "all" && qt.status !== statusFilter) return false;
        if (
          q &&
          !qt.quoteNumber.toLowerCase().includes(q) &&
          !qt.customerName.toLowerCase().includes(q) &&
          !qt.destination.toLowerCase().includes(q) &&
          !qt.packageTitle.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [quotations, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Travel Quotations</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Create itemized holiday quotes, track approvals, and convert accepted quotes to bookings.
          </p>
        </div>

        <Button
          onClick={() => setCreateOpen(true)}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Quotation
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Quotes</CardTitle>
              <FileText className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{stats.total}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Awaiting Approval</CardTitle>
              <Send className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-amber-400">{stats.sent}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Accepted Quotes</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-400">{stats.accepted}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Quote Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {formatCurrency(stats.pipelineVal, settings.currency)}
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
              placeholder="Search quote #, customer, destination..."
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
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="Sent">Sent</SelectItem>
              <SelectItem value="Revised">Revised</SelectItem>
              <SelectItem value="Accepted">Accepted</SelectItem>
              <SelectItem value="Expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : paginated.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={FileText}
                title="No quotations found"
                description="Create a new travel quotation from any customer enquiry or click New Quotation."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Quote #</th>
                  <th className="px-4 py-3.5 font-medium">Customer</th>
                  <th className="px-4 py-3.5 font-medium">Destination & Dates</th>
                  <th className="px-4 py-3.5 font-medium">Pax & Type</th>
                  <th className="px-4 py-3.5 font-medium">Total Quoted</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 font-medium">Valid Until</th>
                  <th className="px-4 py-3.5 font-medium">Consultant</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((qt) => (
                  <tr key={qt.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs text-primary font-semibold">
                      #{qt.quoteNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/leads/${qt.leadId}`}
                        className="font-medium text-foreground hover:text-primary"
                      >
                        {qt.customerName}
                      </Link>
                      <p className="text-xs text-muted-foreground font-mono">{qt.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-foreground">
                        {qt.destination}{" "}
                        <span className="text-xs text-muted-foreground font-normal">
                          (from {qt.departureCity})
                        </span>
                      </p>
                      <p className="text-xs font-mono text-muted-foreground">
                        {qt.travelStartDate} &rarr; {qt.travelEndDate}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs">{formatPax(qt.adults, qt.children)}</span>
                        <TripTypeBadge tripType={qt.tripType} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-emerald-400">
                      {formatCurrency(qt.totalAmount, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <QuotationStatusBadge status={qt.status} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      {qt.validUntil}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {getMemberName(qt.assignedToId)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => setPreviewQuote(qt)}
                          title="Preview quote & internal costing"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs bg-background/60 border-border/60"
                          onClick={async () => {
                            const { exportQuotationPdf } = await import("@/utils/pdfExport");
                            exportQuotationPdf({
                              quotation: qt,
                              currency: settings.currency,
                              company: settings.company,
                              terms: settings.documentTemplates?.quotationTerms,
                              itinerary: qt.itineraryId
                                ? itineraries.find((i) => i.id === qt.itineraryId)
                                : null,
                            });
                          }}
                          title="Generate ASL customer PDF (internal cost hidden)"
                        >
                          <Printer className="w-3.5 h-3.5 mr-1" />
                          PDF
                        </Button>
                        {qt.status !== "Accepted" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                            onClick={() => setConvertQuote(qt)}
                          >
                            Convert to Booking
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-400"
                          onClick={() => setConfirmDeleteId(qt.id)}
                          title="Delete quotation"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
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
            itemLabel="quotations"
          />
        )}
      </div>

      {/* Create Quotation Modal */}
      <QuotationFormModal open={createOpen} onOpenChange={setCreateOpen} />

      {/* Quote Preview Modal */}
      <Dialog
        open={Boolean(previewQuote)}
        onOpenChange={(open) => {
          if (!open) setPreviewQuote(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[520px]">
          {previewQuote && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle>Quotation #{previewQuote.quoteNumber}</DialogTitle>
                  <QuotationStatusBadge status={previewQuote.status} />
                </div>
                <DialogDescription>
                  {previewQuote.customerName} • {previewQuote.destination} from{" "}
                  {previewQuote.departureCity}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-sm py-2">
                <div className="bg-background/50 border border-border/50 rounded-xl p-3.5 space-y-1.5 text-xs">
                  <p className="font-semibold text-foreground">{previewQuote.packageTitle}</p>
                  <p className="text-muted-foreground">
                    Dates: <span className="font-mono text-foreground">{previewQuote.travelStartDate}</span> to{" "}
                    <span className="font-mono text-foreground">{previewQuote.travelEndDate}</span> •{" "}
                    {formatPax(previewQuote.adults, previewQuote.children)} • {previewQuote.hotelPreference}
                  </p>
                  <p className="text-muted-foreground pt-1">{previewQuote.inclusionsNote}</p>
                </div>

                <div className="space-y-2 text-xs border border-border/50 rounded-xl p-3.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Hotels & Package Base</span>
                    <span className="font-mono">{formatCurrency(previewQuote.baseAmount, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Flights & Transfers</span>
                    <span className="font-mono">
                      {formatCurrency(previewQuote.flightAndTransfers, settings.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxes & GST</span>
                    <span className="font-mono">{formatCurrency(previewQuote.taxesAndFees, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount</span>
                    <span className="font-mono">-{formatCurrency(previewQuote.discount, settings.currency)}</span>
                  </div>
                  <div className="pt-2 border-t border-border/50 flex justify-between text-sm font-bold">
                    <span>Grand Total (Customer Selling Price)</span>
                    <span className="font-mono text-primary">
                      {formatCurrency(previewQuote.totalAmount, settings.currency)}
                    </span>
                  </div>
                </div>

                {previewQuote.costing && (
                  <div className="space-y-1.5 text-xs border border-amber-500/30 bg-amber-500/5 rounded-xl p-3.5">
                    <p className="font-semibold text-amber-700 dark:text-amber-300">
                      Internal Costing Breakdown (Hidden from Customer PDF)
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-muted-foreground">
                      <span>Hotel: {formatCurrency(previewQuote.costing.hotelCost, settings.currency)}</span>
                      <span>Transport: {formatCurrency(previewQuote.costing.transportCost, settings.currency)}</span>
                      <span>Meals: {formatCurrency(previewQuote.costing.mealsCost, settings.currency)}</span>
                      <span>Activities: {formatCurrency(previewQuote.costing.activitiesCost, settings.currency)}</span>
                    </div>
                    <div className="pt-1 border-t border-border/40 flex justify-between font-mono font-semibold">
                      <span>Internal Cost: {formatCurrency(previewQuote.costing.internalTotalCost, settings.currency)}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Margin ({previewQuote.costing.markupPercent}%): {formatCurrency(previewQuote.costing.estimatedProfit, settings.currency)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={async () => {
                    const { exportQuotationPdf } = await import("@/utils/pdfExport");
                    exportQuotationPdf({
                      quotation: previewQuote,
                      currency: settings.currency,
                      company: settings.company,
                      terms: settings.documentTemplates?.quotationTerms,
                      itinerary: previewQuote.itineraryId
                        ? itineraries.find((i) => i.id === previewQuote.itineraryId)
                        : null,
                    });
                  }}
                >
                  <Printer className="w-4 h-4 mr-1.5" />
                  ASL Customer PDF
                </Button>
                {previewQuote.status === "Draft" && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      updateQuotation(previewQuote.id, { status: "Sent" });
                      toast({ title: `${previewQuote.quoteNumber} marked as Sent` });
                      setPreviewQuote(null);
                    }}
                  >
                    Mark as Sent
                  </Button>
                )}
                {previewQuote.status !== "Accepted" && (
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-500 text-white"
                    onClick={() => {
                      const target = previewQuote;
                      setPreviewQuote(null);
                      setConvertQuote(target);
                    }}
                  >
                    Convert to Booking
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConvertToBookingModal
        open={Boolean(convertQuote)}
        onOpenChange={(open) => {
          if (!open) setConvertQuote(null);
        }}
        quotation={convertQuote}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null);
        }}
        title="Delete quotation?"
        description="This removes the quotation record from LocalStorage."
        confirmLabel="Delete Quotation"
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteQuotation(confirmDeleteId);
            toast({ title: "Quotation deleted" });
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
