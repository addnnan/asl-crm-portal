import React, { useMemo, useState } from "react";
import {
  Archive,
  BedDouble,
  Calendar,
  Car,
  Compass,
  Edit,
  FileText,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  Wand2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { ApiError } from "@/api/client";
import { HotelPreference, Itinerary, ItineraryDay, TripType } from "@/types/crm";
import {
  DEPARTURE_CITIES,
  HOTEL_PREFERENCES,
  POPULAR_DESTINATIONS,
  TRIP_TYPES,
} from "@/utils/crmHelpers";
import { generateSimulatedAiItinerary } from "@/utils/aiItineraryGenerator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { TripTypeBadge } from "@/components/common/StatusBadge";
import { StatCardsSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EntityCombobox } from "@/components/common/EntityCombobox";
import { QuotationFormModal } from "@/components/quotations/QuotationFormModal";
import { useToast } from "@/hooks/use-toast";

export default function ItinerariesPage() {
  const {
    itineraries,
    leads,
    hotels,
    settings,
    addItinerary,
    updateItinerary,
    deleteItinerary,
    archiveItinerary,
    getLeadById,
  } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(280);

  const [search, setSearch] = useState("");
  const [selectedItinerary, setSelectedItinerary] = useState<Itinerary | null>(
    itineraries[0] || null,
  );
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingItin, setEditingItin] = useState<Itinerary | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [archivePrompt, setArchivePrompt] = useState<{
    id: string;
    title: string;
    reason: string;
  } | null>(null);
  const [quoteFromItinLeadId, setQuoteFromItinLeadId] = useState<string | null>(null);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  // Builder form states
  const [formLeadId, setFormLeadId] = useState<string>("none");
  const [formTitle, setFormTitle] = useState("");
  const [formDest, setFormDest] = useState("Kashmir");
  const [formDepCity, setFormDepCity] = useState("Mumbai");
  const [formNights, setFormNights] = useState("5");
  const [formTripType, setFormTripType] = useState<TripType>("Family");
  const [formHotel, setFormHotel] = useState<HotelPreference>("4-Star");
  const [formAdults, setFormAdults] = useState("2");
  const [formChildren, setFormChildren] = useState("0");
  const [formPrompt, setFormPrompt] = useState("");
  const [formHighlights, setFormHighlights] = useState<string[]>([]);
  const [formDays, setFormDays] = useState<ItineraryDay[]>([]);
  const [wasAiGenerated, setWasAiGenerated] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return itineraries.filter(
      (it) =>
        !q ||
        it.title.toLowerCase().includes(q) ||
        it.destination.toLowerCase().includes(q) ||
        it.itineraryNumber.toLowerCase().includes(q),
    );
  }, [itineraries, search]);

  const activeItinerary = useMemo(() => {
    if (selectedItinerary) {
      return itineraries.find((i) => i.id === selectedItinerary.id) || filtered[0] || null;
    }
    return filtered[0] || null;
  }, [itineraries, selectedItinerary, filtered]);

  const openNewAiBuilder = () => {
    setEditingItin(null);
    setFormLeadId("none");
    setFormDest("Kashmir");
    setFormDepCity("Mumbai");
    setFormNights("5");
    setFormTripType("Family");
    setFormHotel("4-Star");
    setFormAdults("2");
    setFormChildren("0");
    setFormPrompt("Include Dal Lake houseboat night, Gulmarg Gondola, and relaxed sightseeing.");
    const preview = generateSimulatedAiItinerary({
      destination: "Kashmir",
      departureCity: "Mumbai",
      nights: 5,
      tripType: "Family",
      hotelCategory: "4-Star",
    });
    setFormTitle(preview.title);
    setFormHighlights(preview.highlights);
    setFormDays(preview.days);
    setWasAiGenerated(true);
    setBuilderOpen(true);
  };

  const openEditBuilder = (it: Itinerary) => {
    setEditingItin(it);
    setFormLeadId(it.leadId || "none");
    setFormTitle(it.title);
    setFormDest(it.destination);
    setFormDepCity(it.departureCity);
    setFormNights(String(it.durationNights));
    setFormTripType(it.tripType);
    setFormHotel(it.hotelCategory);
    setFormAdults(String(it.adults));
    setFormChildren(String(it.children));
    setFormPrompt(it.aiPromptSummary);
    setFormHighlights(it.highlights);
    setFormDays(it.days);
    setWasAiGenerated(it.isAiGenerated);
    setBuilderOpen(true);
  };

  const handleLinkLead = (leadId: string) => {
    setFormLeadId(leadId);
    const l = leads.find((item) => item.id === leadId);
    if (!l) return;
    setFormDest(l.destination);
    setFormDepCity(l.departureCity);
    setFormTripType(l.tripType);
    setFormHotel(l.hotelPreference);
    setFormAdults(String(l.adults));
    setFormChildren(String(l.children));
  };

  const handleMockAiGenerate = () => {
    setIsGeneratingAi(true);
    setTimeout(() => {
      const nights = Math.max(1, Math.min(14, Number(formNights) || 5));
      const generated = generateSimulatedAiItinerary({
        destination: formDest,
        departureCity: formDepCity,
        nights,
        tripType: formTripType,
        hotelCategory: formHotel,
        focusPrompt: formPrompt,
      });
      setFormTitle(generated.title);
      setFormHighlights(generated.highlights);
      setFormDays(generated.days);
      setWasAiGenerated(true);
      setIsGeneratingAi(false);
      toast({
        title: "Simulated AI Itinerary Generated",
        description: `Crafted ${generated.days.length}-day ${formDest} schedule locally (no external AI API).`,
      });
    }, 550);
  };

  const updateDayField = (
    idx: number,
    field: keyof ItineraryDay,
    value: string | string[] | number | null,
  ) => {
    setFormDays((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d)));
  };

  const hotelOptions = useMemo(
    () =>
      hotels
        .filter((h) => h.active)
        .map((h) => {
          const minRate = h.roomRates?.length
            ? Math.min(...h.roomRates.map((r) => Number(r.b2bRate) || 0))
            : 0;
          return {
            value: h.id,
            label: h.name,
            badge: minRate > 0 ? `From ${minRate}/${settings.currency}` : h.starCategory,
            sublabel: `${h.destination} • ${h.starCategory}${h.supplierName ? ` • ${h.supplierName}` : ""}`,
          };
        }),
    [hotels, settings.currency],
  );

  const builderHotelEstimate = useMemo(
    () =>
      formDays.reduce((sum, d) => {
        const rate = Number(d.b2bRate || 0);
        const rooms = Math.max(1, Number(d.roomsCount || 1));
        return sum + rate * rooms;
      }, 0),
    [formDays],
  );

  const handleAddDay = () => {
    const nextNum = formDays.length + 1;
    setFormDays((prev) => [
      ...prev,
      {
        id: `d-${Date.now()}`,
        dayNumber: nextNum,
        title: `${formDest} Custom Day ${nextNum}`,
        destination: formDest,
        hotelName: `${formHotel} Partner Hotel`,
        roomType: "Deluxe Room",
        mealPlan: "Breakfast & Dinner (MAP)",
        transfers: "Private Cab Sightseeing",
        sightseeing: ["Local Sightseeing"],
        activities: ["Leisure Excursion"],
        notes: "",
      },
    ]);
  };

  const handleRemoveDay = (idx: number) => {
    if (formDays.length <= 1) return;
    setFormDays((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((d, i) => ({ ...d, dayNumber: i + 1 })),
    );
  };

  const handleSaveItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || formDays.length === 0) return;

    const lead = formLeadId !== "none" ? getLeadById(formLeadId) : undefined;
    const payload = {
      title: formTitle.trim(),
      leadId: lead?.id || null,
      customerId: lead?.customerId || null,
      destination: formDest,
      departureCity: formDepCity,
      durationNights: Math.max(1, formDays.length - 1),
      durationDays: formDays.length,
      tripType: formTripType,
      hotelCategory: formHotel,
      adults: Math.max(1, Number(formAdults) || 2),
      children: Math.max(0, Number(formChildren) || 0),
      highlights: formHighlights,
      days: formDays,
      aiPromptSummary: formPrompt.trim(),
      isAiGenerated: wasAiGenerated,
    };

    try {
      if (editingItin) {
        const updated = await updateItinerary(editingItin.id, payload);
        setSelectedItinerary(updated);
        toast({ title: `Updated ${editingItin.itineraryNumber} (v${updated.revision || 2})` });
      } else {
        const created = await addItinerary(payload);
        setSelectedItinerary(created);
        toast({
          title: `Saved ${created.itineraryNumber}`,
          description: "Day-wise itinerary persisted in Django database.",
        });
      }
      setBuilderOpen(false);
    } catch (error) {
      toast({
        title: "Itinerary could not be saved",
        description: error instanceof Error ? error.message : "Failed to save itinerary.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">AI Itinerary Builder</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Draft & edit day-wise travel schedules with hotels, meals, transfers & sightseeing (simulated frontend AI).
          </p>
        </div>

        <Button
          onClick={openNewAiBuilder}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Wand2 className="w-4 h-4 mr-2" />
          Generate AI Itinerary
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Saved Itineraries List */}
          <div className="lg:col-span-4 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search itinerary #, destination..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-card border-border/60 h-9"
              />
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No itineraries yet"
                description="Use Generate AI Itinerary to build a custom day-by-day tour schedule."
              />
            ) : (
              <div className="space-y-3">
                {filtered.map((it) => {
                  const isSelected = activeItinerary?.id === it.id;
                  const linkedLead = it.leadId ? getLeadById(it.leadId) : undefined;
                  return (
                    <Card
                      key={it.id}
                      onClick={() => setSelectedItinerary(it)}
                      className={`cursor-pointer transition-all border ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-md"
                          : "glass-panel border-border/60 hover:border-primary/40"
                      }`}
                    >
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-primary font-semibold">
                            {it.itineraryNumber}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {it.isAiGenerated && (
                              <Badge
                                variant="outline"
                                className="bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25 text-[10px]"
                              >
                                <Sparkles className="w-2.5 h-2.5 mr-1" /> AI Draft
                              </Badge>
                            )}
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {it.durationNights}N/{it.durationDays}D
                            </Badge>
                          </div>
                        </div>
                        <CardTitle className="text-sm font-semibold leading-snug pt-1">
                          {it.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-primary" /> {it.destination}
                        </span>
                        <span>{linkedLead ? linkedLead.name : it.hotelCategory}</span>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Day-by-Day Itinerary Detail */}
          <div className="lg:col-span-8">
            {activeItinerary ? (
              <Card className="bg-card border-border/60 shadow-xl">
                <CardHeader className="border-b border-border/50 bg-muted/20">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary/15 text-primary font-semibold">
                          {activeItinerary.itineraryNumber}
                        </span>
                        <TripTypeBadge tripType={activeItinerary.tripType} />
                        <Badge variant="outline" className="text-xs">
                          {activeItinerary.hotelCategory}
                        </Badge>
                      </div>
                      <CardTitle className="text-xl">{activeItinerary.title}</CardTitle>
                      <CardDescription className="mt-1">
                        Ex-{activeItinerary.departureCity} • {activeItinerary.adults} Adults
                        {activeItinerary.children ? ` + ${activeItinerary.children} Children` : ""} •{" "}
                        {activeItinerary.aiPromptSummary}
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs bg-background/60 border-border/60"
                        onClick={() => openEditBuilder(activeItinerary)}
                      >
                        <Edit className="w-3.5 h-3.5 mr-1.5" />
                        Edit Days
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => {
                          setQuoteFromItinLeadId(activeItinerary.leadId || leads[0]?.id || null);
                          setQuoteModalOpen(true);
                        }}
                      >
                        <FileText className="w-3.5 h-3.5 mr-1.5" />
                        Create Quote
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-amber-500"
                        onClick={() =>
                          setArchivePrompt({
                            id: activeItinerary.id,
                            title: activeItinerary.title,
                            reason:
                              "Archived itineraries are hidden from active planning lists while remaining intact for any linked quotations or bookings.",
                          })
                        }
                        title="Archive itinerary"
                      >
                        <Archive className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-red-500"
                        onClick={() => setConfirmDeleteId(activeItinerary.id)}
                        title="Delete itinerary"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-wrap gap-1.5 pb-2">
                    {activeItinerary.highlights.map((h) => (
                      <span
                        key={h}
                        className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium"
                      >
                        {h}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-4">
                    {activeItinerary.days.map((day) => (
                      <div
                        key={day.id}
                        className="p-4 rounded-xl bg-background/50 border border-border/60 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground font-mono text-xs font-bold">
                              Day {day.dayNumber}
                            </span>
                            <h4 className="font-semibold text-foreground text-sm">{day.title}</h4>
                          </div>
                          <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-primary" /> {day.destination}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1">
                          <div className="flex items-center justify-between gap-2 text-muted-foreground bg-card/60 px-3 py-2 rounded-lg border border-border/40">
                            <div className="flex items-center gap-2 min-w-0">
                              <BedDouble className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              <div className="min-w-0">
                                <p className="truncate text-foreground font-medium">{day.hotelName}</p>
                                {(day.roomType || day.b2bRate) && (
                                  <p className="text-[10px] text-muted-foreground truncate">
                                    {day.roomType}
                                    {day.b2bRate ? ` • B2B ${Number(day.b2bRate).toLocaleString()}` : ""}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground bg-card/60 px-3 py-2 rounded-lg border border-border/40">
                            <Utensils className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="truncate text-foreground">{day.mealPlan}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground bg-card/60 px-3 py-2 rounded-lg border border-border/40">
                            <Car className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="truncate text-foreground">{day.transfers}</span>
                          </div>
                        </div>

                        {(day.sightseeing.length > 0 || day.activities.length > 0) && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {day.sightseeing.map((s) => (
                              <Badge key={s} variant="outline" className="text-[11px] bg-muted/40">
                                {s}
                              </Badge>
                            ))}
                            {day.activities.map((a) => (
                              <Badge
                                key={a}
                                variant="outline"
                                className="text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                              >
                                {a}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {day.notes && (
                          <p className="text-xs text-muted-foreground italic">Note: {day.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <EmptyState
                icon={Calendar}
                title="Select an itinerary"
                description="Choose an itinerary on the left or generate a new AI travel schedule."
              />
            )}
          </div>
        </div>
      )}

      {/* AI Itinerary Builder & Editor Modal */}
      <Dialog open={builderOpen} onOpenChange={setBuilderOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[820px] max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-primary" />
              {editingItin ? `Edit ${editingItin.itineraryNumber}` : "AI Travel Itinerary Builder"}
            </DialogTitle>
            <DialogDescription>
              Simulated AI generator (local template engine — no external AI API connection). Edit any day freely.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveItinerary} className="space-y-5 mt-2">
            {/* Mock AI Control Panel */}
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Link Enquiry (Optional)</Label>
                  <Select value={formLeadId} onValueChange={handleLinkLead}>
                    <SelectTrigger className="bg-background/80 h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Standalone Itinerary</SelectItem>
                      {leads.slice(0, 25).map((l) => (
                        <SelectItem key={l.id} value={l.id}>
                          #TRV-{l.leadNumber} • {l.name} ({l.destination})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Destination</Label>
                  <Select value={formDest} onValueChange={setFormDest}>
                    <SelectTrigger className="bg-background/80 h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POPULAR_DESTINATIONS.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Departure City</Label>
                  <Select value={formDepCity} onValueChange={setFormDepCity}>
                    <SelectTrigger className="bg-background/80 h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DEPARTURE_CITIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Nights</Label>
                  <Input
                    type="number"
                    min={1}
                    max={14}
                    value={formNights}
                    onChange={(e) => setFormNights(e.target.value)}
                    className="bg-background/80 h-9 font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Trip Type</Label>
                  <Select value={formTripType} onValueChange={(v) => setFormTripType(v as TripType)}>
                    <SelectTrigger className="bg-background/80 h-9 text-xs">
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
                  <Label className="text-xs">Hotel Tier</Label>
                  <Select
                    value={formHotel}
                    onValueChange={(v) => setFormHotel(v as HotelPreference)}
                  >
                    <SelectTrigger className="bg-background/80 h-9 text-xs">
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

              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs">AI Custom Prompt / Special Requests</Label>
                  <Input
                    value={formPrompt}
                    onChange={(e) => setFormPrompt(e.target.value)}
                    placeholder="e.g., Dal Lake houseboat, Gondola snow pass, family pace..."
                    className="bg-background/80 h-9 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  onClick={handleMockAiGenerate}
                  disabled={isGeneratingAi}
                  className="bg-purple-600 hover:bg-purple-500 text-white h-9 shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  {isGeneratingAi ? "Generating..." : "AI Draft Days (Mock)"}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Itinerary Title *</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="bg-background/60"
                required
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <Label>Day-Wise Schedule ({formDays.length} Days)</Label>
                  {builderHotelEstimate > 0 && (
                    <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Estimated Stay Cost (B2B): {settings.currency} {builderHotelEstimate.toLocaleString()}
                    </p>
                  )}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleAddDay} className="h-8 text-xs">
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Day
                </Button>
              </div>

              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {formDays.map((day, idx) => (
                  <div
                    key={day.id}
                    className="p-3.5 rounded-xl bg-background/50 border border-border/60 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-primary">Day {day.dayNumber}</span>
                      {formDays.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveDay(idx)}
                          className="h-6 text-xs text-red-500 hover:text-red-400"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Input
                        value={day.title}
                        onChange={(e) => updateDayField(idx, "title", e.target.value)}
                        placeholder="Day title"
                        className="bg-card h-8 text-xs"
                      />
                      <Input
                        value={day.timings || ""}
                        onChange={(e) => updateDayField(idx, "timings", e.target.value)}
                        placeholder="Timings (e.g., 09:00 Pickup | 14:00 Check-in)"
                        className="bg-card h-8 text-xs"
                      />
                      <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-card/60 p-2 rounded-lg border border-border/40">
                        <div className="sm:col-span-5">
                          <EntityCombobox
                            value={day.hotelRefId || ""}
                            onValueChange={(v) => {
                              if (!v) {
                                updateDayField(idx, "hotelRefId", null);
                                return;
                              }
                              const matched = hotels.find((h) => h.id === v);
                              const firstRate = matched?.roomRates?.[0];
                              setFormDays((prev) =>
                                prev.map((d, i) =>
                                  i === idx
                                    ? {
                                        ...d,
                                        hotelRefId: v,
                                        hotelName: matched?.name || d.hotelName,
                                        roomType: firstRate?.roomType || d.roomType,
                                        mealPlan: firstRate?.mealPlan || d.mealPlan,
                                        b2bRate: firstRate?.b2bRate ?? d.b2bRate ?? null,
                                        roomsCount: d.roomsCount || 1,
                                      }
                                    : d,
                                ),
                              );
                            }}
                            options={hotelOptions}
                            placeholder="Pick contracted hotel (optional)..."
                            searchPlaceholder="Search hotel by name or destination..."
                            clearLabel="Manual / Custom Hotel Name"
                            className="h-8 bg-card"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          {(() => {
                            const selectedHotel = day.hotelRefId
                              ? hotels.find((h) => h.id === day.hotelRefId)
                              : undefined;
                            if (!selectedHotel || !selectedHotel.roomRates?.length) {
                              return (
                                <Input
                                  value={day.roomType || ""}
                                  onChange={(e) => updateDayField(idx, "roomType", e.target.value)}
                                  placeholder="Room type (e.g. Deluxe Room)"
                                  className="bg-card h-8 text-xs"
                                />
                              );
                            }
                            const matchedIdx = selectedHotel.roomRates.findIndex(
                              (r) =>
                                r.roomType === day.roomType &&
                                (r.mealPlan === day.mealPlan || !day.mealPlan),
                            );
                            return (
                              <Select
                                value={matchedIdx >= 0 ? String(matchedIdx) : "0"}
                                onValueChange={(rateIdxStr) => {
                                  const rateObj = selectedHotel.roomRates[Number(rateIdxStr)];
                                  if (!rateObj) return;
                                  setFormDays((prev) =>
                                    prev.map((d, i) =>
                                      i === idx
                                        ? {
                                            ...d,
                                            roomType: rateObj.roomType,
                                            mealPlan: rateObj.mealPlan,
                                            b2bRate: rateObj.b2bRate,
                                          }
                                        : d,
                                    ),
                                  );
                                }}
                              >
                                <SelectTrigger className="bg-card h-8 text-xs">
                                  <SelectValue placeholder="Choose room & plan" />
                                </SelectTrigger>
                                <SelectContent>
                                  {selectedHotel.roomRates.map((rt, rIdx) => (
                                    <SelectItem key={`${rt.roomType}-${rIdx}`} value={String(rIdx)}>
                                      {rt.roomType} ({rt.mealPlan}) — {rt.b2bRate}
                                      {rt.seasonName ? ` [${rt.seasonName}]` : ""}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            );
                          })()}
                        </div>
                        <div className="sm:col-span-3 grid grid-cols-2 gap-1.5">
                          <Input
                            type="number"
                            min={1}
                            value={day.roomsCount || 1}
                            onChange={(e) =>
                              updateDayField(idx, "roomsCount", Math.max(1, Number(e.target.value) || 1))
                            }
                            title="Rooms"
                            placeholder="Rooms"
                            className="bg-card h-8 text-xs font-mono"
                          />
                          <Input
                            type="number"
                            min={0}
                            value={day.b2bRate ?? ""}
                            onChange={(e) =>
                              updateDayField(
                                idx,
                                "b2bRate",
                                e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                              )
                            }
                            title="Nightly B2B Rate"
                            placeholder="B2B Rate"
                            className="bg-card h-8 text-xs font-mono"
                          />
                        </div>
                      </div>
                      <Input
                        value={day.hotelName}
                        onChange={(e) => updateDayField(idx, "hotelName", e.target.value)}
                        placeholder="Hotel name"
                        className="bg-card h-8 text-xs"
                      />
                      <Input
                        value={day.mealPlan}
                        onChange={(e) => updateDayField(idx, "mealPlan", e.target.value)}
                        placeholder="Meals (e.g., Breakfast & Dinner)"
                        className="bg-card h-8 text-xs"
                      />
                      <Input
                        value={day.transfers}
                        onChange={(e) => updateDayField(idx, "transfers", e.target.value)}
                        placeholder="Transfers"
                        className="bg-card h-8 text-xs"
                      />
                      <Input
                        value={day.sightseeing.join(", ")}
                        onChange={(e) =>
                          updateDayField(
                            idx,
                            "sightseeing",
                            e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          )
                        }
                        placeholder="Sightseeing (comma-separated)"
                        className="bg-card h-8 text-xs"
                      />
                      <Input
                        value={day.activities.join(", ")}
                        onChange={(e) =>
                          updateDayField(
                            idx,
                            "activities",
                            e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          )
                        }
                        placeholder="Activities (comma-separated)"
                        className="bg-card h-8 text-xs"
                      />
                    </div>
                    <Textarea
                      value={day.notes}
                      onChange={(e) => updateDayField(idx, "notes", e.target.value)}
                      placeholder="Operational / guest note..."
                      className="bg-card min-h-[44px] text-xs resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBuilderOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Itinerary</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <QuotationFormModal
        open={quoteModalOpen}
        onOpenChange={setQuoteModalOpen}
        defaultLead={quoteFromItinLeadId ? getLeadById(quoteFromItinLeadId) : undefined}
        defaultItineraryId={activeItinerary?.id}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null);
        }}
        title="Delete itinerary?"
        description="Unreferenced itineraries are permanently removed. Itineraries linked to quotations or bookings are protected."
        confirmLabel="Delete Itinerary"
        onConfirm={async () => {
          if (confirmDeleteId) {
            const target = itineraries.find((it) => it.id === confirmDeleteId);
            try {
              await deleteItinerary(confirmDeleteId);
              toast({ title: "Itinerary deleted" });
            } catch (error) {
              const message =
                error instanceof Error ? error.message : "Could not delete itinerary.";
              toast({
                title:
                  error instanceof ApiError && error.status === 409
                    ? "Deletion blocked by linked records"
                    : "Delete failed",
                description: message,
                variant: "destructive",
              });
              if (error instanceof ApiError && error.status === 409) {
                setArchivePrompt({
                  id: confirmDeleteId,
                  title: target?.title || "this itinerary",
                  reason: `${message} Would you like to archive it instead so historical quotations and bookings stay intact?`,
                });
              }
            }
          }
          setConfirmDeleteId(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(archivePrompt)}
        onOpenChange={(open) => {
          if (!open) setArchivePrompt(null);
        }}
        title={archivePrompt ? `Archive "${archivePrompt.title}"?` : "Archive itinerary?"}
        description={archivePrompt?.reason || ""}
        confirmLabel="Archive Itinerary"
        destructive={false}
        onConfirm={async () => {
          if (archivePrompt) {
            try {
              await archiveItinerary(archivePrompt.id);
              toast({ title: "Itinerary archived" });
            } catch (error) {
              toast({
                title: "Archive failed",
                description: error instanceof Error ? error.message : "Could not archive itinerary.",
                variant: "destructive",
              });
            }
          }
          setArchivePrompt(null);
        }}
      />
    </div>
  );
}
