import { useEffect, useMemo, useState } from "react";
import { Calculator, FileText, Hotel, RefreshCw } from "lucide-react";
import { HotelPreference, Lead, Quotation, QuotationStatus, TripType } from "@/types/crm";
import { useCrm } from "@/context/CrmContext";
import {
  HOTEL_PREFERENCES,
  TRIP_TYPES,
  formatCurrency,
} from "@/utils/crmHelpers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { DatePicker } from "@/components/common/DatePickers";
import { EntityCombobox } from "@/components/common/EntityCombobox";

interface QuotationFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultLead?: Lead | null;
  defaultPackageId?: string | null;
  defaultItineraryId?: string | null;
  editingQuotation?: Quotation | null;
}

export function QuotationFormModal({
  open,
  onOpenChange,
  defaultLead,
  defaultPackageId,
  defaultItineraryId,
  editingQuotation,
}: QuotationFormModalProps) {
  const { leads, packages, itineraries, hotels, suppliers, settings, addQuotation, reviseQuotation } = useCrm();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const [selectedLeadId, setSelectedLeadId] = useState<string>("");
  const [selectedPkgId, setSelectedPkgId] = useState<string>("custom");
  const [selectedItinId, setSelectedItinId] = useState<string>("none");
  const [destination, setDestination] = useState("Kashmir");
  const [departureCity, setDepartureCity] = useState("Mumbai");
  const [travelStartDate, setTravelStartDate] = useState("");
  const [travelEndDate, setTravelEndDate] = useState("");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [tripType, setTripType] = useState<TripType>("Family");
  const [hotelPreference, setHotelPreference] = useState<HotelPreference>("4-Star");

  // Internal Costing Heads (Hidden on Customer PDF)
  const [hotelCost, setHotelCost] = useState("42000");
  const [transportCost, setTransportCost] = useState("18000");
  const [mealsCost, setMealsCost] = useState("8500");
  const [activitiesCost, setActivitiesCost] = useState("6500");
  const [otherCost, setOtherCost] = useState("2500");
  const [transportSupplierId, setTransportSupplierId] = useState("");
  const [activitySupplierId, setActivitySupplierId] = useState("");
  const [markupPercent, setMarkupPercent] = useState("15");
  const [taxPercent, setTaxPercent] = useState(
    String(settings.taxConfig?.defaultGstPercent ?? 5),
  );
  const [discount, setDiscount] = useState("2500");

  const [status, setStatus] = useState<QuotationStatus>("Sent");
  const [validUntil, setValidUntil] = useState("");
  const [inclusionsNote, setInclusionsNote] = useState("");
  const [exclusionsNote, setExclusionsNote] = useState(
    "Personal expenses, optional snow gear/gondola upgrades, travel insurance & peak season surcharges unless specified.",
  );

  const activeLead = leads.find((l) => l.id === selectedLeadId);

  const computeItineraryStayCost = (itinId: string) => {
    const itin = itineraries.find((i) => i.id === itinId);
    if (!itin || !itin.days?.length) return { total: 0, breakdown: [] as string[] };
    let total = 0;
    const stays = new Map<string, number>();
    itin.days.forEach((d) => {
      let rate = d.b2bRate !== null && d.b2bRate !== undefined ? Number(d.b2bRate) : 0;
      if (rate <= 0 && d.hotelRefId) {
        const matchedHotel = hotels.find((h) => h.id === d.hotelRefId);
        const tier =
          matchedHotel?.roomRates?.find((r) => r.roomType === d.roomType) ||
          matchedHotel?.roomRates?.[0];
        if (tier) rate = Number(tier.b2bRate || 0);
      }
      if (rate > 0) {
        const rooms = Math.max(1, Number(d.roomsCount || 1));
        total += rate * rooms;
        const label = d.hotelName || "Hotel";
        stays.set(label, (stays.get(label) || 0) + 1);
      }
    });
    const breakdown = Array.from(stays.entries()).map(([name, nights]) => `${name} (${nights}N)`);
    return { total, breakdown };
  };

  const itineraryCostSummary = useMemo(
    () => (selectedItinId !== "none" ? computeItineraryStayCost(selectedItinId) : { total: 0, breakdown: [] }),
    [selectedItinId, itineraries, hotels],
  );

  const transportSupplierOptions = useMemo(
    () =>
      suppliers
        .filter((s) => s.active && (s.category === "Transport" || s.category === "DMC" || s.category === "Airline"))
        .map((s) => ({
          value: s.id,
          label: s.name,
          badge: s.category,
          sublabel: `${s.destination || s.city} • ${s.phone}`,
        })),
    [suppliers],
  );

  const activitySupplierOptions = useMemo(
    () =>
      suppliers
        .filter((s) => s.active && (s.category === "Activity" || s.category === "DMC"))
        .map((s) => ({
          value: s.id,
          label: s.name,
          badge: s.category,
          sublabel: `${s.destination || s.city} • ${s.phone}`,
        })),
    [suppliers],
  );

  const applySuggestedCosts = (targetBudget: number) => {
    const internalBase = Math.round(targetBudget * 0.78);
    setHotelCost(String(Math.round(internalBase * 0.52)));
    setTransportCost(String(Math.round(internalBase * 0.24)));
    setMealsCost(String(Math.round(internalBase * 0.1)));
    setActivitiesCost(String(Math.round(internalBase * 0.09)));
    setOtherCost(String(Math.round(internalBase * 0.05)));
  };

  useEffect(() => {
    if (!open) return;
    if (editingQuotation) {
      setSelectedLeadId(editingQuotation.leadId);
      setDestination(editingQuotation.destination);
      setDepartureCity(editingQuotation.departureCity);
      setTravelStartDate(editingQuotation.travelStartDate);
      setTravelEndDate(editingQuotation.travelEndDate);
      setAdults(String(editingQuotation.adults));
      setChildren(String(editingQuotation.children));
      setTripType(editingQuotation.tripType);
      setHotelPreference(editingQuotation.hotelPreference);
      setSelectedPkgId(editingQuotation.packageId || "custom");
      setSelectedItinId(editingQuotation.itineraryId || "none");
      if (editingQuotation.costing) {
        setHotelCost(String(editingQuotation.costing.hotelCost || 0));
        setTransportCost(String(editingQuotation.costing.transportCost || 0));
        setMealsCost(String(editingQuotation.costing.mealsCost || 0));
        setActivitiesCost(String(editingQuotation.costing.activitiesCost || 0));
        setOtherCost(String(editingQuotation.costing.otherCost || 0));
        setTransportSupplierId(editingQuotation.costing.transportSupplierId || "");
        setActivitySupplierId(editingQuotation.costing.activitySupplierId || "");
        setMarkupPercent(String(editingQuotation.costing.markupPercent ?? 15));
        setTaxPercent(String(editingQuotation.costing.taxPercent ?? 5));
      }
      setDiscount(String(editingQuotation.discount || 0));
      setInclusionsNote(editingQuotation.inclusionsNote);
      setExclusionsNote(editingQuotation.exclusionsNote || "");
      setValidUntil(
        editingQuotation.validUntil || new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10),
      );
      setStatus("Revised");
      return;
    }

    const targetLead =
      defaultLead ||
      leads.find((l) => l.status !== "converted" && l.status !== "lost") ||
      leads[0];
    if (targetLead) {
      setSelectedLeadId(targetLead.id);
      setDestination(targetLead.destination);
      setDepartureCity(targetLead.departureCity);
      setTravelStartDate(targetLead.travelStartDate);
      setTravelEndDate(targetLead.travelEndDate);
      setAdults(String(targetLead.adults));
      setChildren(String(targetLead.children));
      setTripType(targetLead.tripType);
      setHotelPreference(targetLead.hotelPreference);
    }

    const pkgId = defaultPackageId || targetLead?.packageId || "custom";
    setSelectedPkgId(pkgId || "custom");
    const pkg = packages.find((p) => p.id === pkgId);
    if (pkg && targetLead) {
      const base =
        pkg.pricePerAdult * targetLead.adults + pkg.pricePerChild * targetLead.children;
      applySuggestedCosts(base);
      setInclusionsNote(pkg.inclusions.join(", "));
    } else if (targetLead) {
      applySuggestedCosts(targetLead.budget);
      setInclusionsNote("Private sightseeing cab, hotel stay with breakfast & dinner.");
    }

    const nextItinId = defaultItineraryId || "none";
    setSelectedItinId(nextItinId);
    if (nextItinId !== "none") {
      const stayCalc = computeItineraryStayCost(nextItinId);
      if (stayCalc.total > 0) {
        setHotelCost(String(stayCalc.total));
      }
    }
    setTransportSupplierId("");
    setActivitySupplierId("");
    setTaxPercent(String(settings.taxConfig?.defaultGstPercent ?? 5));
    setValidUntil(new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10));
    setStatus("Sent");
  }, [open, editingQuotation, defaultLead, defaultPackageId, defaultItineraryId]);

  const handleLeadSelect = (leadId: string) => {
    setSelectedLeadId(leadId);
    const l = leads.find((item) => item.id === leadId);
    if (!l) return;
    setDestination(l.destination);
    setDepartureCity(l.departureCity);
    setTravelStartDate(l.travelStartDate);
    setTravelEndDate(l.travelEndDate);
    setAdults(String(l.adults));
    setChildren(String(l.children));
    setTripType(l.tripType);
    setHotelPreference(l.hotelPreference);
    if (l.packageId) {
      setSelectedPkgId(l.packageId);
      const pkg = packages.find((p) => p.id === l.packageId);
      if (pkg) {
        applySuggestedCosts(pkg.pricePerAdult * l.adults + pkg.pricePerChild * l.children);
        setInclusionsNote(pkg.inclusions.join(", "));
      }
    } else {
      applySuggestedCosts(l.budget);
    }
  };

  const handlePkgSelect = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    const pkg = packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    setDestination(pkg.destination);
    setHotelPreference(pkg.hotelCategory);
    const a = Number(adults) || 2;
    const c = Number(children) || 0;
    applySuggestedCosts(pkg.pricePerAdult * a + pkg.pricePerChild * c);
    setInclusionsNote(pkg.inclusions.join(", "));
  };

  // Real-time Costing Calculations
  const hCost = Math.max(0, Number(hotelCost) || 0);
  const tCost = Math.max(0, Number(transportCost) || 0);
  const mCost = Math.max(0, Number(mealsCost) || 0);
  const aCost = Math.max(0, Number(activitiesCost) || 0);
  const oCost = Math.max(0, Number(otherCost) || 0);

  const internalTotalCost = hCost + tCost + mCost + aCost + oCost;
  const markupPct = Math.max(0, Number(markupPercent) || 0);
  const markupAmount = Math.round((internalTotalCost * markupPct) / 100);
  const discAmt = Math.max(0, Number(discount) || 0);

  // Customer-facing heads (Markup is blended into land package + transport rates so internal cost stays hidden)
  const customerLandBase = Math.round((hCost + mCost + aCost + oCost) * (1 + markupPct / 100));
  const customerTransport = Math.round(tCost * (1 + markupPct / 100));
  const taxableSubtotal = Math.max(0, customerLandBase + customerTransport - discAmt);
  const gstPct = Math.max(0, Number(taxPercent) || 0);
  const taxesAndFees = Math.round((taxableSubtotal * gstPct) / 100);
  const totalPreview = Math.max(0, taxableSubtotal + taxesAndFees);
  const estimatedProfit = taxableSubtotal - internalTotalCost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;

    const pkg = packages.find((p) => p.id === selectedPkgId);
    const itin = itineraries.find((i) => i.id === selectedItinId);
    const tSup = suppliers.find((s) => s.id === transportSupplierId);
    const aSup = suppliers.find((s) => s.id === activitySupplierId);
    const costingPayload = {
      hotelCost: hCost,
      transportCost: tCost,
      mealsCost: mCost,
      activitiesCost: aCost,
      otherCost: oCost,
      internalTotalCost,
      markupPercent: markupPct,
      markupAmount,
      taxPercent: gstPct,
      estimatedProfit,
      transportSupplierId: tSup?.id || null,
      transportVendorName: tSup?.name || "",
      activitySupplierId: aSup?.id || null,
      activityVendorName: aSup?.name || "",
    };

    setSubmitting(true);
    try {
      if (editingQuotation) {
        const revised = await reviseQuotation(editingQuotation.id, {
          itineraryId: itin?.id || null,
          packageId: pkg?.id || null,
          packageTitle: itin?.title || pkg?.title || `${destination} Custom Itinerary`,
          destination,
          departureCity,
          travelStartDate,
          travelEndDate,
          adults: Math.max(1, Number(adults) || 2),
          children: Math.max(0, Number(children) || 0),
          tripType,
          hotelPreference,
          baseAmount: customerLandBase,
          flightAndTransfers: customerTransport,
          taxesAndFees,
          discount: discAmt,
          costing: costingPayload,
          status: "Revised",
          validUntil,
          inclusionsNote,
          exclusionsNote,
        });
        toast({
          title: `Quotation ${revised.quoteNumber} revised (v${revised.currentVersion})`,
          description: `Snapshot saved cleanly. Total ${formatCurrency(revised.totalAmount, settings.currency)}.`,
        });
      } else {
        const created = await addQuotation({
          leadId: activeLead.id,
          customerId: activeLead.customerId || null,
          itineraryId: itin?.id || null,
          customerName: activeLead.name,
          customerPhone: activeLead.phone,
          customerEmail: activeLead.email,
          destination,
          departureCity,
          packageId: pkg?.id || null,
          packageTitle: itin?.title || pkg?.title || `${destination} Custom Itinerary`,
          travelStartDate,
          travelEndDate,
          adults: Math.max(1, Number(adults) || 2),
          children: Math.max(0, Number(children) || 0),
          tripType,
          hotelPreference,
          baseAmount: customerLandBase,
          flightAndTransfers: customerTransport,
          taxesAndFees,
          discount: discAmt,
          costing: costingPayload,
          status,
          validUntil,
          assignedToId: activeLead.assignedToId,
          inclusionsNote,
          exclusionsNote,
        });
        toast({
          title: `Quotation ${created.quoteNumber} created`,
          description: `Selling Total ${formatCurrency(created.totalAmount, settings.currency)} (Est. Margin ${formatCurrency(estimatedProfit, settings.currency)}).`,
        });
      }
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Quotation could not be saved",
        description: error instanceof Error ? error.message : "Failed to save quotation.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border/60 sm:max-w-[740px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              {editingQuotation
                ? `Revise Quotation #${editingQuotation.quoteNumber} (New Snapshot v${(editingQuotation.currentVersion || 1) + 1})`
                : "Advanced Travel Quotation & Costing"}
            </DialogTitle>
          <DialogDescription>
            Enter internal vendor costs, markup %, discount, and GST. Internal margins are strictly
            hidden from ASL customer-facing PDFs.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Customer Enquiry *</Label>
              <Select value={selectedLeadId} onValueChange={handleLeadSelect}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Select customer enquiry" />
                </SelectTrigger>
                <SelectContent>
                  {leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      #TRV-{l.leadNumber} • {l.name} ({l.destination})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Link Saved Itinerary (Optional)</Label>
              <Select
                value={selectedItinId}
                onValueChange={(nextId) => {
                  setSelectedItinId(nextId);
                  if (nextId !== "none") {
                    const calc = computeItineraryStayCost(nextId);
                    if (calc.total > 0) {
                      setHotelCost(String(calc.total));
                      toast({
                        title: "Hotel cost synced from itinerary",
                        description: `${calc.breakdown.join(" + ")} = ${formatCurrency(calc.total, settings.currency)}`,
                      });
                    }
                  }
                }}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="No itinerary linked" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Itinerary Attached</SelectItem>
                  {itineraries.map((it) => (
                    <SelectItem key={it.id} value={it.id}>
                      {it.itineraryNumber} — {it.destination} ({it.durationNights}N/{it.durationDays}D)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Tour Package Template</Label>
              <Select value={selectedPkgId} onValueChange={handlePkgSelect}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom Tailored Itinerary</SelectItem>
                  {packages.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Destination</Label>
              <Input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="bg-background/60"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Departure City</Label>
              <Input
                value={departureCity}
                onChange={(e) => setDepartureCity(e.target.value)}
                className="bg-background/60"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Travel Start</Label>
              <DatePicker
                value={travelStartDate}
                onChange={setTravelStartDate}
                placeholder="Select start date"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Travel End</Label>
              <DatePicker
                value={travelEndDate}
                onChange={setTravelEndDate}
                placeholder="Select end date"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Adults</Label>
                <Input
                  type="number"
                  min={1}
                  value={adults}
                  onChange={(e) => setAdults(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Children</Label>
                <Input
                  type="number"
                  min={0}
                  value={children}
                  onChange={(e) => setChildren(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Trip Type</Label>
                <Select value={tripType} onValueChange={(v) => setTripType(v as TripType)}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRIP_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Hotel Category</Label>
                <Select
                  value={hotelPreference}
                  onValueChange={(v) => setHotelPreference(v as HotelPreference)}
                >
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOTEL_PREFERENCES.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Internal Costing Sheet */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-primary" />
                Internal B2B Costing Sheet (Confidential — Hidden on PDF)
              </span>
              <div className="flex items-center gap-2">
                {itineraryCostSummary.total > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 text-[11px] px-2"
                    onClick={() => setHotelCost(String(itineraryCostSummary.total))}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Use B2B Stay Cost ({formatCurrency(itineraryCostSummary.total, settings.currency)})
                  </Button>
                )}
                <span className="font-mono text-xs text-muted-foreground">
                  Net Cost: {formatCurrency(internalTotalCost, settings.currency)}
                </span>
              </div>
            </div>

            {itineraryCostSummary.breakdown.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-1.5">
                <Hotel className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Contracted stays from itinerary: {itineraryCostSummary.breakdown.join(" • ")}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">Preferred Transport / DMC Supplier (Internal)</Label>
                <EntityCombobox
                  value={transportSupplierId}
                  onValueChange={setTransportSupplierId}
                  options={transportSupplierOptions}
                  placeholder="Assign transport/DMC partner (optional)..."
                  searchPlaceholder="Search transport or DMC..."
                  clearLabel="Assign later in Operations"
                  className="h-8 bg-background/80"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Preferred Activity Supplier (Internal)</Label>
                <EntityCombobox
                  value={activitySupplierId}
                  onValueChange={setActivitySupplierId}
                  options={activitySupplierOptions}
                  placeholder="Assign activity partner (optional)..."
                  searchPlaceholder="Search activity partner..."
                  clearLabel="Assign later in Operations"
                  className="h-8 bg-background/80"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">Hotel Cost</Label>
                <Input
                  type="number"
                  min={0}
                  value={hotelCost}
                  onChange={(e) => setHotelCost(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Transport / Flights</Label>
                <Input
                  type="number"
                  min={0}
                  value={transportCost}
                  onChange={(e) => setTransportCost(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Meals Cost</Label>
                <Input
                  type="number"
                  min={0}
                  value={mealsCost}
                  onChange={(e) => setMealsCost(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Activities Cost</Label>
                <Input
                  type="number"
                  min={0}
                  value={activitiesCost}
                  onChange={(e) => setActivitiesCost(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Other / Permits</Label>
                <Input
                  type="number"
                  min={0}
                  value={otherCost}
                  onChange={(e) => setOtherCost(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1">
                <Label className="text-[11px]">Agency Markup (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={markupPercent}
                  onChange={(e) => setMarkupPercent(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Customer Discount ({settings.currency})</Label>
                <Input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">GST / Tax (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={28}
                  step="0.5"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="bg-background/80 h-8 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Quote Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as QuotationStatus)}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Sent">Sent to Customer</SelectItem>
                  <SelectItem value="Revised">Revised</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Valid Until</Label>
              <DatePicker
                value={validUntil}
                onChange={setValidUntil}
                placeholder="Select valid until date"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Inclusions Summary</Label>
              <Textarea
                value={inclusionsNote}
                onChange={(e) => setInclusionsNote(e.target.value)}
                className="bg-background/60 min-h-[58px] resize-none"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Exclusions Note</Label>
              <Textarea
                value={exclusionsNote}
                onChange={(e) => setExclusionsNote(e.target.value)}
                className="bg-background/60 min-h-[50px] resize-none text-xs"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">Internal Net Cost</p>
              <p className="font-mono font-bold text-foreground text-sm">
                {formatCurrency(internalTotalCost, settings.currency)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Est. Profit Margin</p>
              <p
                className={`font-mono font-bold text-sm ${
                  estimatedProfit >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-500"
                }`}
              >
                {formatCurrency(estimatedProfit, settings.currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Customer Selling Price</p>
              <p className="text-lg font-bold font-mono text-primary">
                {formatCurrency(totalPreview, settings.currency)}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Quotation</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
