import { useState } from "react";
import {
  BedDouble,
  Briefcase,
  Calculator,
  Car,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  History,
  MessageCircle,
  Phone,
  RotateCcw,
  UserCheck,
  Wand2,
} from "lucide-react";
import { JourneyStep, SCENARIO_OVERVIEW } from "@/data/guideData";
import { LeadStatus } from "@/types/crm";
import { formatCurrency } from "@/utils/crmHelpers";
import {
  BookingStatusBadge,
  LeadStatusBadge,
  PaymentStatusBadge,
  PriorityBadge,
  QuotationStatusBadge,
  SourceBadge,
  TripTypeBadge,
} from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function GuideStepPreview({ step }: { step: JourneyStep }) {
  return (
    <Card className="glass-panel border-border/70 overflow-hidden">
      <CardHeader className="py-3 px-4 border-b border-border/50 bg-muted/30 flex flex-row items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Example Screen: <strong className="text-foreground">{step.moduleName}</strong>
        </span>
        <LeadStatusBadge status={step.leadStatus} />
      </CardHeader>

      <CardContent className="p-4 space-y-3 text-xs">
        {step.stepNumber <= 2 && (
          <div className="p-3.5 rounded-xl bg-background/70 border border-border/60 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="font-mono text-[11px] text-primary font-semibold">
                  #{SCENARIO_OVERVIEW.leadNumber}
                </p>
                <p className="text-sm font-bold text-foreground">{SCENARIO_OVERVIEW.customerName}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <SourceBadge source={SCENARIO_OVERVIEW.source} />
                <PriorityBadge priority={SCENARIO_OVERVIEW.priority} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-border/40">
              <span className="text-muted-foreground">
                Trip: <strong className="text-foreground">{SCENARIO_OVERVIEW.destination} (5 Days)</strong>
              </span>
              <span className="text-muted-foreground">
                Travellers: <strong className="text-foreground">{SCENARIO_OVERVIEW.pax}</strong>
              </span>
              <span className="text-muted-foreground">
                Budget:{" "}
                <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(SCENARIO_OVERVIEW.budget, "INR")}
                </strong>
              </span>
              <span className="text-muted-foreground">
                From: <strong className="text-foreground">{SCENARIO_OVERVIEW.departureCity}</strong>
              </span>
            </div>
            {step.stepNumber === 2 && (
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary/10 border border-primary/25">
                <span className="flex items-center gap-1.5 font-medium text-primary">
                  <UserCheck className="w-3.5 h-3.5" /> Assigned To
                </span>
                <span className="font-semibold text-foreground">Priya Nair</span>
              </div>
            )}
          </div>
        )}

        {step.stepNumber === 3 && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5">
              <MessageCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">WhatsApp Message Sent</p>
                <p className="text-muted-foreground mt-0.5">
                  "Hi Rohan! Thanks for asking about a 5-day Kashmir trip for 2 adults. Let's finalize your hotel choices within ₹40,000."
                </p>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-background/70 border border-border/60 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-foreground font-medium">
                <Phone className="w-3.5 h-3.5 text-primary" /> Next Call Reminder
              </span>
              <Badge variant="outline" className="font-mono text-[10px]">
                Tomorrow 2:00 PM
              </Badge>
            </div>
          </div>
        )}

        {step.stepNumber === 4 && (
          <div className="p-3.5 rounded-xl bg-background/70 border border-border/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-primary flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" /> 5-Day Kashmir Plan
              </span>
              <TripTypeBadge tripType="Family" />
            </div>
            {[
              "Day 1: Srinagar Arrival & Dal Lake Houseboat",
              "Day 2: Gulmarg Snow & Gondola Ride",
              "Day 3: Pahalgam Valley Sightseeing",
              "Day 4: Srinagar Mughal Gardens Tour",
              "Day 5: Airport Drop & Departure",
            ].map((line) => (
              <div
                key={line}
                className="px-2.5 py-1.5 rounded-lg bg-muted/30 border border-border/40 text-foreground"
              >
                {line}
              </div>
            ))}
          </div>
        )}

        {(step.stepNumber === 5 || step.stepNumber === 6) && (
          <div className="p-3.5 rounded-xl bg-background/70 border border-border/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary">Quote #QT-2099</span>
              <QuotationStatusBadge status={step.stepNumber === 5 ? "Sent" : "Accepted"} />
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 space-y-1">
              <p className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5" /> Private Costing (Not Shown on Customer PDF)
              </p>
              <div className="flex justify-between font-mono text-[11px]">
                <span>Your Cost: ₹33,800</span>
                <span className="text-emerald-600 dark:text-emerald-400">Profit: ₹4,295</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-border/40">
              <span className="font-semibold text-foreground">Price Shown to Customer (incl. GST)</span>
              <span className="text-base font-bold font-mono text-primary">₹40,000</span>
            </div>
          </div>
        )}

        {(step.stepNumber === 7 || step.stepNumber === 8) && (
          <div className="p-3.5 rounded-xl bg-background/70 border border-border/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary">Booking #BK-3099</span>
              <div className="flex items-center gap-1.5">
                <PaymentStatusBadge status="Partial" />
                <BookingStatusBadge status="Confirmed" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-muted/30 border border-border/40 flex items-center gap-2">
                <BedDouble className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span>
                  Hotel: <strong>{step.stepNumber === 8 ? "Confirmed" : "Pending"}</strong>
                </span>
              </div>
              <div className="p-2 rounded-lg bg-muted/30 border border-border/40 flex items-center gap-2">
                <Car className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  Cab: <strong>{step.stepNumber === 8 ? "Confirmed" : "Pending"}</strong>
                </span>
              </div>
            </div>
            <div className="flex justify-between font-mono text-[11px] pt-1 border-t border-border/40">
              <span>Advance Paid: ₹20,000</span>
              <span className="text-amber-600 dark:text-amber-400">Balance Left: ₹20,000</span>
            </div>
          </div>
        )}

        {(step.stepNumber === 9 || step.stepNumber === 10) && (
          <div className="p-3.5 rounded-xl bg-background/70 border border-border/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5" /> Vouchers &amp; Invoice
              </span>
              <PaymentStatusBadge status={step.stepNumber === 10 ? "Paid" : "Partial"} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-muted/30 border border-border/40">
                <p className="text-muted-foreground">Travel Vouchers</p>
                <p className="font-semibold text-foreground">Hotel + Cab PDFs</p>
              </div>
              <div className="p-2 rounded-lg bg-muted/30 border border-border/40">
                <p className="text-muted-foreground">Payment Status</p>
                <p className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {step.stepNumber === 10 ? "₹40,000 Paid (₹0 Due)" : "₹20,000 Paid (₹20,000 Due)"}
                </p>
              </div>
            </div>
          </div>
        )}

        {step.stepNumber === 11 && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Trip Finished
              </span>
              <BookingStatusBadge status="Completed" />
            </div>
            <p className="text-muted-foreground">
              <strong className="text-foreground">Rohan Malhotra</strong>'s customer profile now shows his
              completed Kashmir holiday and full ₹40,000 payment history.
            </p>
          </div>
        )}

        {/* Quick Summary Details */}
        <div className="pt-2 border-t border-border/40 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {Object.entries(step.samplePayload).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-muted/25">
              <span className="text-muted-foreground">{k}:</span>
              <span className="font-medium text-foreground text-right">{v}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Simple interactive practice demo that runs in memory only
 * and never changes your saved CRM records.
 */
export function SandboxDemo() {
  const [stageIndex, setStageIndex] = useState(0);
  const [hotelCost, setHotelCost] = useState(18500);
  const [cabCost, setCabCost] = useState(9500);
  const [otherCost, setOtherCost] = useState(5800);
  const [markupPct, setMarkupPct] = useState(12.7);
  const [paidAmount, setPaidAmount] = useState(0);
  const [hotelConfirmed, setHotelConfirmed] = useState(false);
  const [cabConfirmed, setCabConfirmed] = useState(false);
  const [vouchersIssued, setVouchersIssued] = useState(false);
  const [sandboxLog, setSandboxLog] = useState<string[]>([
    "New enquiry received from Facebook: Rohan Malhotra (5-Day Kashmir, ₹40,000 budget).",
  ]);

  const netCost = hotelCost + cabCost + otherCost;
  const sellingBeforeTax = Math.round(netCost * (1 + markupPct / 100));
  const gst = Math.round(sellingBeforeTax * 0.05);
  const finalQuote = sellingBeforeTax + gst;
  const estMargin = sellingBeforeTax - netCost;
  const balanceDue = Math.max(0, finalQuote - paidAmount);

  const stageStatuses: Array<{
    label: string;
    leadStatus: LeadStatus;
    role: string;
  }> = [
    { label: "1. Enquiry Arrived", leadStatus: "new", role: "System" },
    { label: "2. Assigned & Contacted", leadStatus: "contacted", role: "Manager → Executive" },
    { label: "3. Plan & Quote Sent", leadStatus: "proposal_sent", role: "Sales Executive" },
    { label: "4. Booking Confirmed", leadStatus: "converted", role: "Sales Executive" },
    { label: "5. Vouchers & Payment", leadStatus: "converted", role: "Coordinator / Billing" },
    { label: "6. Trip Completed", leadStatus: "converted", role: "Admin / Executive" },
  ];

  const currentStage = stageStatuses[stageIndex];

  const addLog = (msg: string) => {
    setSandboxLog((prev) => [msg, ...prev.slice(0, 5)]);
  };

  const resetSandbox = () => {
    setStageIndex(0);
    setHotelCost(18500);
    setCabCost(9500);
    setOtherCost(5800);
    setMarkupPct(12.7);
    setPaidAmount(0);
    setHotelConfirmed(false);
    setCabConfirmed(false);
    setVouchersIssued(false);
    setSandboxLog([
      "Demo reset — New enquiry received from Facebook: Rohan Malhotra (5-Day Kashmir, ₹40,000 budget).",
    ]);
  };

  return (
    <Card className="glass-panel border-border/70">
      <CardHeader className="border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/15 text-primary border-primary/25" variant="outline">
              Practice Mode (Safe to Click)
            </Badge>
            <LeadStatusBadge status={currentStage.leadStatus} />
          </div>
          <CardTitle className="text-lg mt-1.5">
            Try Demo: Rohan Malhotra — 5-Day Kashmir Trip (₹40,000)
          </CardTitle>
          <CardDescription>
            Click the buttons below to practice the workflow. Your real CRM data will not be changed.
          </CardDescription>
        </div>

        <Button variant="outline" size="sm" onClick={resetSandbox} className="shrink-0">
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
          Reset Demo
        </Button>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {stageStatuses.map((st, idx) => (
            <button
              key={st.label}
              type="button"
              onClick={() => setStageIndex(idx)}
              className={`text-left p-2.5 rounded-xl border text-xs transition-all ${
                idx === stageIndex
                  ? "bg-primary/15 border-primary text-foreground"
                  : idx < stageIndex
                    ? "bg-emerald-500/10 border-emerald-500/30 text-foreground"
                    : "bg-background/50 border-border/50 text-muted-foreground"
              }`}
            >
              <p className="font-semibold truncate">{st.label}</p>
              <p className="text-[10px] opacity-80 truncate mt-0.5">{st.role}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <div className="p-4 rounded-xl bg-background/60 border border-border/60 space-y-4 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="font-semibold text-sm text-foreground">{currentStage.label}</h4>
                <span className="text-muted-foreground">Handled by: {currentStage.role}</span>
              </div>

              {stageIndex === 0 && (
                <div className="space-y-3">
                  <p className="text-muted-foreground">
                    Rohan Malhotra's enquiry (#TRV-1099) just arrived from Facebook. Click below to assign it to Priya Nair.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => {
                      setStageIndex(1);
                      addLog("Manager assigned the enquiry to Priya Nair. Priya contacted Rohan.");
                    }}
                  >
                    <UserCheck className="w-3.5 h-3.5 mr-1.5" />
                    Assign to Priya Nair
                  </Button>
                </div>
              )}

              {stageIndex === 1 && (
                <div className="space-y-3">
                  <p className="text-muted-foreground">
                    Priya spoke with Rohan and confirmed 2 adults flying from Mumbai. Next, build a 5-day Kashmir plan and price quote.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => {
                      setStageIndex(2);
                      addLog("Created 5-day Kashmir itinerary and drafted a ₹40,000 price quote.");
                    }}
                  >
                    <Wand2 className="w-3.5 h-3.5 mr-1.5" />
                    Create 5-Day Plan &amp; Quote
                  </Button>
                </div>
              )}

              {stageIndex === 2 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <Label className="text-[11px]">Hotel Cost</Label>
                      <Input
                        type="number"
                        value={hotelCost}
                        onChange={(e) => setHotelCost(Math.max(0, Number(e.target.value) || 0))}
                        className="h-8 font-mono text-xs bg-card mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px]">Cab Cost</Label>
                      <Input
                        type="number"
                        value={cabCost}
                        onChange={(e) => setCabCost(Math.max(0, Number(e.target.value) || 0))}
                        className="h-8 font-mono text-xs bg-card mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px]">Meals / Activities</Label>
                      <Input
                        type="number"
                        value={otherCost}
                        onChange={(e) => setOtherCost(Math.max(0, Number(e.target.value) || 0))}
                        className="h-8 font-mono text-xs bg-card mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px]">Markup %</Label>
                      <Input
                        type="number"
                        step="0.5"
                        value={markupPct}
                        onChange={(e) => setMarkupPct(Math.max(0, Number(e.target.value) || 0))}
                        className="h-8 font-mono text-xs bg-card mt-1"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/25 flex flex-wrap justify-between gap-2 font-mono">
                    <span>Cost: {formatCurrency(netCost, "INR")}</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      Profit: {formatCurrency(estMargin, "INR")}
                    </span>
                    <span className="font-bold text-primary">
                      Quote Total: {formatCurrency(finalQuote, "INR")}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white"
                    onClick={() => {
                      const adv = Math.round(finalQuote * 0.5);
                      setPaidAmount(adv);
                      setStageIndex(3);
                      addLog(
                        `Customer accepted ${formatCurrency(finalQuote, "INR")} quote and paid ${formatCurrency(adv, "INR")} advance. Booking #BK-3099 confirmed!`,
                      );
                    }}
                  >
                    <Briefcase className="w-3.5 h-3.5 mr-1.5" />
                    Accept Quote &amp; Confirm Booking
                  </Button>
                </div>
              )}

              {stageIndex === 3 && (
                <div className="space-y-3">
                  <p className="text-muted-foreground">
                    Booking #BK-3099 is confirmed! Now confirm the hotel and cab suppliers, then create travel vouchers and the bill.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={hotelConfirmed ? "secondary" : "outline"}
                      onClick={() => {
                        setHotelConfirmed(true);
                        addLog("Hotel room confirmed with partner (#HTL-5591).");
                      }}
                    >
                      {hotelConfirmed ? "✓ Hotel Confirmed" : "Confirm Hotel"}
                    </Button>
                    <Button
                      size="sm"
                      variant={cabConfirmed ? "secondary" : "outline"}
                      onClick={() => {
                        setCabConfirmed(true);
                        addLog("Innova cab confirmed for airport pickup and sightseeing.");
                      }}
                    >
                      {cabConfirmed ? "✓ Cab Confirmed" : "Confirm Cab"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setHotelConfirmed(true);
                        setCabConfirmed(true);
                        setVouchersIssued(true);
                        setStageIndex(4);
                        addLog("Created Hotel & Cab PDF Vouchers and GST Invoice.");
                      }}
                    >
                      <FileText className="w-3.5 h-3.5 mr-1.5" />
                      Issue Vouchers &amp; Invoice
                    </Button>
                  </div>
                </div>
              )}

              {stageIndex === 4 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap justify-between gap-2 p-2.5 rounded-lg bg-muted/40 font-mono">
                    <span>Paid: {formatCurrency(paidAmount, "INR")}</span>
                    <span className="text-amber-600 dark:text-amber-400">
                      Balance Due: {formatCurrency(balanceDue, "INR")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {balanceDue > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPaidAmount(finalQuote);
                          addLog(`Recorded final balance of ${formatCurrency(balanceDue, "INR")}. Balance due is now ₹0.`);
                        }}
                      >
                        <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                        Record Final Payment ({formatCurrency(balanceDue, "INR")})
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white"
                      onClick={() => {
                        setPaidAmount(finalQuote);
                        setStageIndex(5);
                        addLog("Trip completed! Booking #BK-3099 closed and customer history updated.");
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                      Mark Trip Completed
                    </Button>
                  </div>
                </div>
              )}

              {stageIndex === 5 && (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300">
                    <strong>All Done!</strong> You just walked through the complete journey from Facebook
                    Enquiry to Quote, Confirmed Booking, Vouchers, Full Payment, and Completed Trip.
                  </div>
                  <Button size="sm" variant="outline" onClick={resetSandbox}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Start Over
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-1.5">
              <p className="font-semibold text-foreground">Current Demo Summary</p>
              <div className="space-y-1 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Enquiry Status:</span>
                  <span>{currentStage.leadStatus}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quote Price:</span>
                  <span>{formatCurrency(finalQuote, "INR")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Suppliers:</span>
                  <span>{hotelConfirmed && cabConfirmed ? "Confirmed" : "Pending"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vouchers:</span>
                  <span>{vouchersIssued ? "Issued" : "Pending"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paid / Due:</span>
                  <span>
                    {formatCurrency(paidAmount, "INR")} / {formatCurrency(balanceDue, "INR")}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-muted/20 border border-border/60 space-y-2">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-primary" /> Activity Feed
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {sandboxLog.map((entry, idx) => (
                  <p
                    key={idx}
                    className="text-[11px] text-muted-foreground border-l-2 border-primary/50 pl-2 py-0.5"
                  >
                    {entry}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
