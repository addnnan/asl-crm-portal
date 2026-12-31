import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, CreditCard, Edit, History, Wallet } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { PaymentMethod, SupplierPayable } from "@/types/crm";
import { formatCurrency } from "@/utils/crmHelpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/hooks/use-toast";

const STATUS_BADGE_MAP: Record<SupplierPayable["status"], string> = {
  Paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  Partial: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  Pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  Overdue: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
};

interface SupplierPayablesTabProps {
  searchQuery: string;
}

export function SupplierPayablesTab({ searchQuery }: SupplierPayablesTabProps) {
  const { supplierPayables, settings, recordSupplierPayment, updateSupplierPayable } = useCrm();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState("all");
  const [payingItem, setPayingItem] = useState<SupplierPayable | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("Bank Transfer");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  const [editingPayable, setEditingPayable] = useState<SupplierPayable | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editTerms, setEditTerms] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const stats = useMemo(() => {
    const totalPayable = supplierPayables.reduce((s, p) => s + p.payableAmount, 0);
    const totalPaid = supplierPayables.reduce((s, p) => s + p.paidAmount, 0);
    const totalBalance = supplierPayables.reduce((s, p) => s + p.balanceDue, 0);
    const totalQuoted = supplierPayables.reduce((s, p) => s + p.quotedAmount, 0);
    const overdueCount = supplierPayables.filter((p) => p.status === "Overdue").length;
    return {
      totalPayable,
      totalPaid,
      totalBalance,
      variance: totalPayable - totalQuoted,
      overdueCount,
    };
  }, [supplierPayables]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return supplierPayables.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (
        q &&
        !p.payableNumber.toLowerCase().includes(q) &&
        !p.vendorName.toLowerCase().includes(q) &&
        !p.bookingNumber.toLowerCase().includes(q) &&
        !p.customerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [supplierPayables, searchQuery, statusFilter]);

  const openPaymentModal = (item: SupplierPayable) => {
    setPayingItem(item);
    setPayAmount(String(item.balanceDue));
    setPayMethod("Bank Transfer");
    setPayRef(`NEFT-${item.bookingNumber}`);
    setPayNotes("");
  };

  const openEditModal = (item: SupplierPayable) => {
    setEditingPayable(item);
    setEditAmount(String(item.payableAmount));
    setEditDueDate(item.dueDate || "");
    setEditTerms(item.paymentTerms || "");
    setEditNotes(item.notes || "");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingItem) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0 || amt > payingItem.balanceDue) {
      toast({
        title: "Invalid payment amount",
        description: `Enter an amount up to ${formatCurrency(payingItem.balanceDue, settings.currency)}.`,
        variant: "destructive",
      });
      return;
    }
    setSubmittingPay(true);
    try {
      const updated = await recordSupplierPayment(
        payingItem.id,
        amt,
        payMethod,
        payRef.trim(),
        payNotes.trim(),
      );
      toast({
        title: "Supplier payment recorded",
        description: `${formatCurrency(amt, settings.currency)} paid to ${updated.vendorName}.`,
      });
      setPayingItem(null);
    } catch (error) {
      toast({
        title: "Payment failed",
        description: error instanceof Error ? error.message : "Could not record supplier payment.",
        variant: "destructive",
      });
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayable) return;
    setSavingEdit(true);
    try {
      await updateSupplierPayable(editingPayable.id, {
        payableAmount: Math.max(0, Number(editAmount) || 0),
        dueDate: editDueDate || null,
        paymentTerms: editTerms.trim(),
        notes: editNotes.trim(),
      });
      toast({ title: `Updated ${editingPayable.payableNumber}` });
      setEditingPayable(null);
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Could not update payable.",
        variant: "destructive",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-panel border-l-4 border-l-blue-500">
          <CardHeader className="pb-1.5 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Agreed Vendor Payables
            </CardTitle>
            <Wallet className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {formatCurrency(stats.totalPayable, settings.currency)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Quoted variance:{" "}
              <span
                className={
                  stats.variance <= 0
                    ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                    : "text-amber-600 dark:text-amber-400 font-semibold"
                }
              >
                {stats.variance >= 0 ? "+" : ""}
                {formatCurrency(stats.variance, settings.currency)}
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="glass-panel border-l-4 border-l-emerald-500">
          <CardHeader className="pb-1.5 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Paid to Suppliers
            </CardTitle>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {formatCurrency(stats.totalPaid, settings.currency)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Separate from customer receipts
            </p>
          </CardContent>
        </Card>

        <Card className="glass-panel border-l-4 border-l-amber-500">
          <CardHeader className="pb-1.5 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Outstanding Balance
            </CardTitle>
            <CreditCard className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {formatCurrency(stats.totalBalance, settings.currency)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Due to hotels, cabs & DMCs
            </p>
          </CardContent>
        </Card>

        <Card className="glass-panel border-l-4 border-l-red-500">
          <CardHeader className="pb-1.5 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Overdue Payables
            </CardTitle>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-red-600 dark:text-red-400">
              {stats.overdueCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Past supplier term due date
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Supplier obligations auto-sync from confirmed booking services and stay strictly separate from customer invoices.
        </p>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[170px] bg-card border-border/60 h-9 text-xs">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Partial">Partial</SelectItem>
            <SelectItem value="Overdue">Overdue</SelectItem>
            <SelectItem value="Paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Wallet}
              title="No supplier payables yet"
              description="Payables are generated automatically when bookings include contracted hotels or priced supplier services."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Payable #</th>
                  <th className="px-4 py-3.5 font-medium">Booking & Guest</th>
                  <th className="px-4 py-3.5 font-medium">Vendor / Service</th>
                  <th className="px-4 py-3.5 font-medium text-right">Quoted</th>
                  <th className="px-4 py-3.5 font-medium text-right">Actual Cost</th>
                  <th className="px-4 py-3.5 font-medium text-right">Paid</th>
                  <th className="px-4 py-3.5 font-medium text-right">Balance Due</th>
                  <th className="px-4 py-3.5 font-medium">Due Date</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs text-foreground">
                      {item.payableNumber}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-mono font-semibold text-foreground">
                        #{item.bookingNumber}
                      </p>
                      <p className="text-muted-foreground">
                        {item.customerName} • {item.destination}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-foreground">{item.vendorName}</p>
                      <span className="text-[11px] text-muted-foreground">{item.category}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground">
                      {formatCurrency(item.quotedAmount, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-foreground">
                      {formatCurrency(item.payableAmount, settings.currency)}
                      {item.varianceAmount !== 0 && (
                        <p
                          className={`text-[10px] ${
                            item.varianceAmount < 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {item.varianceAmount > 0 ? "+" : ""}
                          {formatCurrency(item.varianceAmount, settings.currency)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(item.paidAmount, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                      {formatCurrency(item.balanceDue, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      {item.dueDate || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="outline" className={`text-[11px] ${STATUS_BADGE_MAP[item.status]}`}>
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-xs"
                          onClick={() => openEditModal(item)}
                          title="Edit agreed payable / view history"
                        >
                          <Edit className="w-3.5 h-3.5 mr-1" />
                          Terms
                        </Button>
                        {item.balanceDue > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs"
                            onClick={() => openPaymentModal(item)}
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
          </div>
        )}
      </div>

      {/* Record Supplier Payment */}
      <Dialog
        open={Boolean(payingItem)}
        onOpenChange={(open) => {
          if (!open) setPayingItem(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[440px]">
          {payingItem && (
            <>
              <DialogHeader>
                <DialogTitle>Record Supplier Payment</DialogTitle>
                <DialogDescription>
                  {payingItem.payableNumber} • {payingItem.vendorName} (Balance:{" "}
                  {formatCurrency(payingItem.balanceDue, settings.currency)})
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRecordPayment} className="space-y-3.5 mt-1">
                <div className="space-y-1.5">
                  <Label>Amount ({settings.currency}) *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={payingItem.balanceDue}
                    step="0.01"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    required
                    className="bg-background/60 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Payment Method</Label>
                    <Select
                      value={payMethod}
                      onValueChange={(v) => setPayMethod(v as PaymentMethod)}
                    >
                      <SelectTrigger className="bg-background/60 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                        <SelectItem value="UPI">UPI</SelectItem>
                        <SelectItem value="Credit/Debit Card">Credit/Debit Card</SelectItem>
                        <SelectItem value="Cash">Cash</SelectItem>
                        <SelectItem value="Cheque">Cheque</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>UTR / Reference #</Label>
                    <Input
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      className="bg-background/60 font-mono text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Notes</Label>
                  <Textarea
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Advance deposit or settlement note..."
                    className="bg-background/60 min-h-[54px] text-xs resize-none"
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setPayingItem(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingPay}>
                    {submittingPay ? "Saving..." : "Record Payout"}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Terms & Payout History */}
      <Dialog
        open={Boolean(editingPayable)}
        onOpenChange={(open) => {
          if (!open) setEditingPayable(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          {editingPayable && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {editingPayable.payableNumber} • {editingPayable.vendorName}
                </DialogTitle>
                <DialogDescription>
                  Booking #{editingPayable.bookingNumber} • Quoted:{" "}
                  {formatCurrency(editingPayable.quotedAmount, settings.currency)}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSaveEdit} className="space-y-3.5 mt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Agreed Payable ({settings.currency})</Label>
                    <Input
                      type="number"
                      min={0}
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="bg-background/60 font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Payment Due Date</Label>
                    <Input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="bg-background/60 font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Supplier Payment Terms</Label>
                  <Input
                    value={editTerms}
                    onChange={(e) => setEditTerms(e.target.value)}
                    className="bg-background/60 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Internal Settlement Notes</Label>
                  <Textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="bg-background/60 min-h-[54px] text-xs resize-none"
                  />
                </div>

                {editingPayable.payments.length > 0 && (
                  <div className="border border-border/50 rounded-lg p-3 space-y-2 bg-background/40">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <History className="w-3.5 h-3.5 text-primary" />
                      Recorded Vendor Payments ({editingPayable.payments.length})
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {editingPayable.payments.map((pmt) => (
                        <div
                          key={pmt.id}
                          className="flex items-center justify-between border-b border-border/40 pb-1 last:border-0 last:pb-0"
                        >
                          <div>
                            <span className="font-mono font-semibold text-foreground">
                              {pmt.voucherRef}
                            </span>{" "}
                            <span className="text-muted-foreground">
                              • {pmt.date} • {pmt.method}
                            </span>
                            {pmt.reference && (
                              <span className="text-muted-foreground font-mono">
                                {" "}
                                ({pmt.reference})
                              </span>
                            )}
                          </div>
                          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(pmt.amount, settings.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setEditingPayable(null)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={savingEdit}>
                    {savingEdit ? "Saving..." : "Save Changes"}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
