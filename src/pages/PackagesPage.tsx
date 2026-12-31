import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Edit,
  FileText,
  Hotel,
  MapPin,
  Plus,
  Search,
  UserPlus,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { HotelPreference, TourPackage, TripType } from "@/types/crm";
import { HOTEL_PREFERENCES, TRIP_TYPES, formatCurrency } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { StatCardsSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { QuotationFormModal } from "@/components/quotations/QuotationFormModal";
import { useToast } from "@/hooks/use-toast";

export default function PackagesPage() {
  const { packages, settings, addPackage, updatePackage } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(300);

  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [tripTypeFilter, setTripTypeFilter] = useState("all");

  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<TourPackage | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formDest, setFormDest] = useState("Kashmir");
  const [formRegion, setFormRegion] = useState<"Domestic" | "International">("Domestic");
  const [formNights, setFormNights] = useState("5");
  const [formHotel, setFormHotel] = useState<HotelPreference>("4-Star");
  const [formAdultPrice, setFormAdultPrice] = useState("28500");
  const [formChildPrice, setFormChildPrice] = useState("14500");
  const [formInclusions, setFormInclusions] = useState("");
  const [formHighlights, setFormHighlights] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formTripTypes, setFormTripTypes] = useState<TripType[]>(["Family"]);

  const [enquiryPkg, setEnquiryPkg] = useState<TourPackage | null>(null);
  const [quotePkgId, setQuotePkgId] = useState<string | null>(null);

  const filteredPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (regionFilter !== "all" && pkg.region !== regionFilter) return false;
      if (
        tripTypeFilter !== "all" &&
        !pkg.tripTypes.includes(tripTypeFilter as TripType)
      ) {
        return false;
      }
      if (
        q &&
        !pkg.title.toLowerCase().includes(q) &&
        !pkg.destination.toLowerCase().includes(q) &&
        !pkg.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [packages, search, regionFilter, tripTypeFilter]);

  const activeCount = packages.filter((p) => p.active).length;
  const domesticCount = packages.filter((p) => p.region === "Domestic").length;
  const intlCount = packages.filter((p) => p.region === "International").length;
  const totalBookings = packages.reduce((s, p) => s + p.bookingsCount, 0);

  const openAddModal = () => {
    setEditingPkg(null);
    setFormTitle("");
    setFormCode(`PKG-TRV-${packages.length + 13}`);
    setFormDest("Kashmir");
    setFormRegion("Domestic");
    setFormNights("5");
    setFormHotel("4-Star");
    setFormAdultPrice("28500");
    setFormChildPrice("14500");
    setFormInclusions("Airport Transfers, Sightseeing Cab, Breakfast & Dinner");
    setFormHighlights("Local Sightseeing, Guided Excursion");
    setFormDesc("");
    setFormTripTypes(["Family"]);
    setPkgModalOpen(true);
  };

  const openEditModal = (pkg: TourPackage) => {
    setEditingPkg(pkg);
    setFormTitle(pkg.title);
    setFormCode(pkg.code);
    setFormDest(pkg.destination);
    setFormRegion(pkg.region);
    setFormNights(String(pkg.durationNights));
    setFormHotel(pkg.hotelCategory);
    setFormAdultPrice(String(pkg.pricePerAdult));
    setFormChildPrice(String(pkg.pricePerChild));
    setFormInclusions(pkg.inclusions.join(", "));
    setFormHighlights(pkg.highlights.join(", "));
    setFormDesc(pkg.description);
    setFormTripTypes(pkg.tripTypes);
    setPkgModalOpen(true);
  };

  const toggleTripTypeSelection = (t: TripType) => {
    setFormTripTypes((prev) =>
      prev.includes(t)
        ? prev.length > 1
          ? prev.filter((item) => item !== t)
          : prev
        : [...prev, t],
    );
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDest.trim() || isSaving) return;
    const nights = Math.max(1, Number(formNights) || 4);
    const payload = {
      code: formCode.trim() || `PKG-${Date.now().toString().slice(-4)}`,
      title: formTitle.trim(),
      destination: formDest.trim(),
      region: formRegion,
      durationNights: nights,
      durationDays: nights + 1,
      tripTypes: formTripTypes,
      hotelCategory: formHotel,
      pricePerAdult: Math.max(0, Number(formAdultPrice) || 0),
      pricePerChild: Math.max(0, Number(formChildPrice) || 0),
      inclusions: formInclusions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: formHighlights
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      active: editingPkg ? editingPkg.active : true,
      description: formDesc.trim() || `${nights}N/${nights + 1}D ${formDest.trim()} tour package.`,
    };

    setIsSaving(true);
    try {
      if (editingPkg) {
        await updatePackage(editingPkg.id, payload);
        toast({ title: "Tour package updated" });
      } else {
        const created = await addPackage(payload);
        toast({ title: "Tour package created", description: created.title });
      }
      setPkgModalOpen(false);
    } catch (error) {
      toast({
        title: "Package could not be saved",
        description: error instanceof Error ? error.message : "Failed to save package.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Tour Packages</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Curated itineraries for Kashmir, Gulmarg, Pahalgam, Ladakh, Goa, Dubai, and more.
          </p>
        </div>

        <Button
          onClick={openAddModal}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Tour Package
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Packages</CardTitle>
              <Compass className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{packages.length}</div>
              <p className="text-xs text-muted-foreground mt-1">{activeCount} active itineraries</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Domestic Circuits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-400">{domesticCount}</div>
              <p className="text-xs text-muted-foreground mt-1">Kashmir, Ladakh, Goa, Kerala</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">International</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-purple-400">{intlCount}</div>
              <p className="text-xs text-muted-foreground mt-1">Dubai, Bali, Singapore</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Package Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{totalBookings}</div>
              <p className="text-xs text-muted-foreground mt-1">Historical departures sold</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-card border border-border/60 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search by destination, title, or package code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background/60 border-border/60 h-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-[155px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              <SelectItem value="Domestic">Domestic</SelectItem>
              <SelectItem value="International">International</SelectItem>
            </SelectContent>
          </Select>

          <Select value={tripTypeFilter} onValueChange={setTripTypeFilter}>
            <SelectTrigger className="w-[155px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Trip Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Trip Types</SelectItem>
              {TRIP_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Packages Grid */}
      {filteredPackages.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No tour packages found"
          description="Try clearing your destination search or adding a new tour package."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredPackages.map((pkg) => (
            <Card
              key={pkg.id}
              className="glass-panel border-border/60 flex flex-col justify-between hover:border-primary/40 transition-all"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border/50">
                      {pkg.code}
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        pkg.region === "International"
                          ? "bg-purple-500/10 text-purple-300 border-purple-500/20 text-[11px]"
                          : "bg-blue-500/10 text-blue-300 border-blue-500/20 text-[11px]"
                      }
                    >
                      {pkg.region}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="bg-muted/50 text-foreground border-border/60 font-mono text-[11px]"
                    >
                      {pkg.durationNights}N / {pkg.durationDays}D
                    </Badge>
                  </div>
                  <Switch
                    checked={pkg.active}
                    onCheckedChange={(checked) => {
                      updatePackage(pkg.id, { active: checked });
                      toast({
                        title: `${pkg.destination} package ${checked ? "activated" : "paused"}`,
                      });
                    }}
                    aria-label={`Toggle ${pkg.title}`}
                  />
                </div>

                <CardTitle className="text-base font-semibold pt-2 leading-snug">
                  {pkg.title}
                </CardTitle>
                <CardDescription className="text-xs line-clamp-2 mt-1">
                  {pkg.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-xs bg-background/40 border border-border/50 rounded-lg px-3 py-2.5">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    <span className="font-medium text-foreground">{pkg.destination}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Hotel className="w-3.5 h-3.5" />
                    <span>{pkg.hotelCategory}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {pkg.inclusions.slice(0, 4).map((inc) => (
                    <span
                      key={inc}
                      className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted/40 text-muted-foreground border border-border/40"
                    >
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                      {inc}
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-border/50 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Starting per adult</p>
                    <p className="text-xl font-bold font-mono text-emerald-400">
                      {formatCurrency(pkg.pricePerAdult, settings.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => openEditModal(pkg)}
                      title="Edit package"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs bg-background/60 border-border/60"
                      onClick={() => setQuotePkgId(pkg.id)}
                    >
                      <FileText className="w-3.5 h-3.5 mr-1" />
                      Quote
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setEnquiryPkg(pkg)}
                    >
                      <UserPlus className="w-3.5 h-3.5 mr-1" />
                      Enquiry
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Package Modal */}
      <Dialog open={pkgModalOpen} onOpenChange={setPkgModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[580px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPkg ? "Edit Tour Package" : "Add Tour Package"}</DialogTitle>
            <DialogDescription>
              Configure itinerary duration, pricing per traveller, hotel tier, and inclusions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSavePackage} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Package Title *</Label>
                <Input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Kashmir Winter Snow & Gulmarg Luxury"
                  className="bg-background/60"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Package Code</Label>
                <Input
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Destination *</Label>
                <Input
                  value={formDest}
                  onChange={(e) => setFormDest(e.target.value)}
                  className="bg-background/60"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Region</Label>
                <Select
                  value={formRegion}
                  onValueChange={(v) => setFormRegion(v as "Domestic" | "International")}
                >
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Domestic">Domestic</SelectItem>
                    <SelectItem value="International">International</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Nights</Label>
                <Input
                  type="number"
                  min={1}
                  value={formNights}
                  onChange={(e) => setFormNights(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Hotel Category</Label>
                <Select
                  value={formHotel}
                  onValueChange={(v) => setFormHotel(v as HotelPreference)}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Price / Adult</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formAdultPrice}
                    onChange={(e) => setFormAdultPrice(e.target.value)}
                    className="bg-background/60 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Price / Child</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formChildPrice}
                    onChange={(e) => setFormChildPrice(e.target.value)}
                    className="bg-background/60 font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Suitable Trip Types</Label>
                <div className="flex flex-wrap gap-2">
                  {TRIP_TYPES.map((t) => {
                    const active = formTripTypes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleTripTypeSelection(t)}
                        className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                          active
                            ? "bg-primary/20 text-primary border-primary/40"
                            : "bg-background/40 text-muted-foreground border-border/50"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Inclusions (comma-separated)</Label>
                <Input
                  value={formInclusions}
                  onChange={(e) => setFormInclusions(e.target.value)}
                  className="bg-background/60"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description</Label>
                <Textarea
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="bg-background/60 min-h-[70px] resize-none"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPkgModalOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? editingPkg
                    ? "Saving..."
                    : "Creating..."
                  : editingPkg
                    ? "Save Package"
                    : "Create Package"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <LeadFormModal
        open={Boolean(enquiryPkg)}
        onOpenChange={(open) => {
          if (!open) setEnquiryPkg(null);
        }}
        defaultDestination={enquiryPkg?.destination}
        defaultPackageId={enquiryPkg?.id}
      />

      <QuotationFormModal
        open={Boolean(quotePkgId)}
        onOpenChange={(open) => {
          if (!open) setQuotePkgId(null);
        }}
        defaultPackageId={quotePkgId}
      />
    </div>
  );
}
