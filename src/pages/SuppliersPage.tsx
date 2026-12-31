import React, { useMemo, useState } from "react";
import {
  Building2,
  Clock,
  Edit,
  Eye,
  Hotel,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  Truck,
  Wallet,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import {
  HotelPreference,
  HotelProperty,
  HotelRoomRate,
  Supplier,
  SupplierCategory,
} from "@/types/crm";
import { HOTEL_PREFERENCES, POPULAR_DESTINATIONS, formatCurrency } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { StatCardsSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { EntityCombobox } from "@/components/common/EntityCombobox";
import { SupplierPayablesTab } from "@/components/suppliers/SupplierPayablesTab";
import { useToast } from "@/hooks/use-toast";

const SUPPLIER_CATEGORIES: SupplierCategory[] = ["Hotel", "Transport", "DMC", "Activity", "Airline"];

const EMPTY_RATE: HotelRoomRate = {
  roomType: "Deluxe Room",
  mealPlan: "MAP",
  b2bRate: 8500,
  rackRate: 11500,
  seasonName: "",
  validFrom: "",
  validTo: "",
};

export default function SuppliersPage() {
  const { user } = useAuth();
  const {
    hotels,
    suppliers,
    supplierPayables,
    settings,
    addHotel,
    updateHotel,
    addSupplier,
    updateSupplier,
  } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(280);
  const canViewPayables = user?.role !== "Sales Executive";

  const [search, setSearch] = useState("");
  const [destFilter, setDestFilter] = useState("all");
  const [supCategoryFilter, setSupCategoryFilter] = useState("all");
  const [detailHotel, setDetailHotel] = useState<HotelProperty | null>(null);

  // Hotel Modal state
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [editingHotel, setEditingHotel] = useState<HotelProperty | null>(null);
  const [hSupplierId, setHSupplierId] = useState<string>("");
  const [hName, setHName] = useState("");
  const [hDest, setHDest] = useState("Kashmir");
  const [hStar, setHStar] = useState<HotelPreference>("4-Star");
  const [hAddress, setHAddress] = useState("");
  const [hPhone, setHPhone] = useState("");
  const [hEmail, setHEmail] = useState("");
  const [hCheckIn, setHCheckIn] = useState("14:00");
  const [hCheckOut, setHCheckOut] = useState("11:00");
  const [hAmenities, setHAmenities] = useState("Wi-Fi, Breakfast Buffet, Airport Pickup Coordination");
  const [hCancel, setHCancel] = useState("Free cancellation up to 10 days prior.");
  const [hRates, setHRates] = useState<HotelRoomRate[]>([{ ...EMPTY_RATE }]);

  // Supplier Modal state
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [editingSup, setEditingSup] = useState<Supplier | null>(null);
  const [sName, setSName] = useState("");
  const [sCategory, setSCategory] = useState<SupplierCategory>("DMC");
  const [sDest, setSDest] = useState("Kashmir");
  const [sCity, setSCity] = useState("Srinagar");
  const [sContact, setSContact] = useState("");
  const [sPhone, setSPhone] = useState("");
  const [sEmail, setSEmail] = useState("");
  const [sGst, setSGst] = useState("");
  const [sTerms, setSTerms] = useState("50% Advance, 50% 7 Days Prior");
  const [sActive, setSActive] = useState(true);
  const [sNotes, setSNotes] = useState("");

  const supplierOptions = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        badge: s.category,
        sublabel: `${s.destination || s.city} • ${s.contactPerson} • ${s.phone}`,
      })),
    [suppliers],
  );

  const filteredHotels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      if (destFilter !== "all" && h.destination !== destFilter) return false;
      if (
        q &&
        !h.name.toLowerCase().includes(q) &&
        !h.destination.toLowerCase().includes(q) &&
        !h.address.toLowerCase().includes(q) &&
        !(h.supplierName || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [hotels, search, destFilter]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (destFilter !== "all" && s.destination !== destFilter) return false;
      if (supCategoryFilter !== "all" && s.category !== supCategoryFilter) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.code.toLowerCase().includes(q) &&
        !s.contactPerson.toLowerCase().includes(q) &&
        !s.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [suppliers, search, destFilter, supCategoryFilter]);

  const openAddHotel = () => {
    setEditingHotel(null);
    setHSupplierId("");
    setHName("");
    setHDest("Kashmir");
    setHStar("4-Star");
    setHAddress("");
    setHPhone("+91 94190 00000");
    setHEmail("reservations@hotelpartner.in");
    setHCheckIn("14:00");
    setHCheckOut("11:00");
    setHAmenities("Wi-Fi, Breakfast Buffet, Heating, Airport Pickup Coordination");
    setHCancel("Free cancellation up to 10 days prior; 100% retention inside 7 days.");
    setHRates([{ ...EMPTY_RATE, roomType: "Deluxe Valley View", b2bRate: 9500, rackRate: 12500 }]);
    setHotelModalOpen(true);
  };

  const openEditHotel = (h: HotelProperty) => {
    setEditingHotel(h);
    setHSupplierId(h.supplierId || "");
    setHName(h.name);
    setHDest(h.destination);
    setHStar(h.starCategory);
    setHAddress(h.address);
    setHPhone(h.contactPhone);
    setHEmail(h.contactEmail);
    setHCheckIn(h.checkInTime || "14:00");
    setHCheckOut(h.checkOutTime || "11:00");
    setHAmenities((h.amenities || []).join(", "));
    setHCancel(h.cancellationPolicy);
    setHRates(
      h.roomRates?.length
        ? h.roomRates.map((r) => ({ ...r }))
        : [{ ...EMPTY_RATE }],
    );
    setHotelModalOpen(true);
  };

  const updateRateRow = (idx: number, patch: Partial<HotelRoomRate>) => {
    setHRates((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleSaveHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = hName.trim();
    if (!cleanName) return;

    const duplicate = hotels.find(
      (h) =>
        h.id !== editingHotel?.id &&
        h.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        h.destination.trim().toLowerCase() === hDest.trim().toLowerCase(),
    );
    if (duplicate) {
      toast({
        title: "Duplicate hotel prevented",
        description: `${cleanName} in ${hDest} already exists in the hotel inventory.`,
        variant: "destructive",
      });
      return;
    }

    const sanitizedRates: HotelRoomRate[] = hRates
      .filter((r) => r.roomType.trim())
      .map((r) => ({
        roomType: r.roomType.trim(),
        mealPlan: r.mealPlan || "MAP",
        b2bRate: Math.max(0, Number(r.b2bRate) || 0),
        rackRate: Math.max(0, Number(r.rackRate) || 0),
        seasonName: r.seasonName?.trim() || undefined,
        validFrom: r.validFrom || undefined,
        validTo: r.validTo || undefined,
      }));

    if (sanitizedRates.length === 0) {
      toast({
        title: "Add at least one room type",
        description: "Specify a room category and B2B rate before saving.",
        variant: "destructive",
      });
      return;
    }

    const amenitiesList = hAmenities
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);

    try {
      if (editingHotel) {
        await updateHotel(editingHotel.id, {
          supplierId: hSupplierId || null,
          name: cleanName,
          destination: hDest,
          starCategory: hStar,
          address: hAddress.trim(),
          contactPhone: hPhone.trim(),
          contactEmail: hEmail.trim(),
          checkInTime: hCheckIn.trim() || "14:00",
          checkOutTime: hCheckOut.trim() || "11:00",
          amenities: amenitiesList,
          cancellationPolicy: hCancel.trim(),
          roomRates: sanitizedRates,
        });
        toast({ title: "Hotel inventory updated" });
      } else {
        await addHotel({
          supplierId: hSupplierId || null,
          name: cleanName,
          destination: hDest,
          starCategory: hStar,
          address: hAddress.trim() || `${hDest} Tourism Zone`,
          contactPhone: hPhone.trim(),
          contactEmail: hEmail.trim(),
          checkInTime: hCheckIn.trim() || "14:00",
          checkOutTime: hCheckOut.trim() || "11:00",
          cancellationPolicy: hCancel.trim(),
          amenities: amenitiesList,
          roomRates: sanitizedRates,
          active: true,
        });
        toast({ title: "Hotel property added" });
      }
      setHotelModalOpen(false);
    } catch (error) {
      toast({
        title: "Hotel could not be saved",
        description: error instanceof Error ? error.message : "Failed to save hotel.",
        variant: "destructive",
      });
    }
  };

  const openAddSupplier = () => {
    setEditingSup(null);
    setSName("");
    setSCategory("DMC");
    setSDest("Kashmir");
    setSCity("Srinagar");
    setSContact("");
    setSPhone("+91 98200 00000");
    setSEmail("ops@vendorpartner.in");
    setSGst("");
    setSTerms("50% Advance, Balance 7 Days Prior");
    setSActive(true);
    setSNotes("");
    setSupModalOpen(true);
  };

  const openEditSupplier = (s: Supplier) => {
    setEditingSup(s);
    setSName(s.name);
    setSCategory(s.category);
    setSDest(s.destination);
    setSCity(s.city);
    setSContact(s.contactPerson);
    setSPhone(s.phone);
    setSEmail(s.email);
    setSGst(s.gstNumber);
    setSTerms(s.paymentTerms);
    setSActive(s.active);
    setSNotes(s.notes);
    setSupModalOpen(true);
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sName.trim();
    if (!cleanName || !sContact.trim()) return;

    const dupName = suppliers.find(
      (s) =>
        s.id !== editingSup?.id &&
        s.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        s.destination.trim().toLowerCase() === sDest.trim().toLowerCase(),
    );
    if (dupName) {
      toast({
        title: "Duplicate supplier prevented",
        description: `${cleanName} already exists for ${sDest}.`,
        variant: "destructive",
      });
      return;
    }

    const payload = {
      name: cleanName,
      category: sCategory,
      destination: sDest,
      city: sCity.trim(),
      contactPerson: sContact.trim(),
      phone: sPhone.trim(),
      email: sEmail.trim(),
      gstNumber: sGst.trim(),
      rating: editingSup?.rating || 4.7,
      paymentTerms: sTerms.trim(),
      active: sActive,
      notes: sNotes.trim(),
    };
    try {
      if (editingSup) {
        await updateSupplier(editingSup.id, payload);
        toast({ title: "Supplier updated" });
      } else {
        await addSupplier(payload);
        toast({ title: "Supplier added to directory" });
      }
      setSupModalOpen(false);
    } catch (error) {
      toast({
        title: "Supplier could not be saved",
        description: error instanceof Error ? error.message : "Failed to save supplier.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Hotels & Suppliers</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Contracted hotels, multi-tier seasonal B2B rates, DMC/transport partners, and vendor payouts reused across quotes, ops & vouchers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={openAddSupplier} className="bg-card border-border/60">
            <Truck className="w-4 h-4 mr-2" />
            Add Supplier
          </Button>
          <Button
            onClick={openAddHotel}
            className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Hotel
          </Button>
        </div>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Contracted Hotels</CardTitle>
              <Hotel className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{hotels.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {hotels.filter((h) => h.active).length} active properties •{" "}
                {hotels.reduce((s, h) => s + h.roomRates.length, 0)} room plans
              </p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Approved Suppliers</CardTitle>
              <Building2 className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {suppliers.filter((s) => s.active).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {suppliers.length} total • DMCs, Transport, Hotels & Activities
              </p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Vendor Outstanding</CardTitle>
              <Wallet className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {formatCurrency(
                  supplierPayables.reduce((s, p) => s + p.balanceDue, 0),
                  settings.currency,
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {supplierPayables.filter((p) => p.balanceDue > 0).length} open vendor payable(s)
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-card border border-border/60 rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search hotel, supplier, booking #, contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background/60 border-border/60 h-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={destFilter} onValueChange={setDestFilter}>
            <SelectTrigger className="w-[175px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Destinations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Destinations</SelectItem>
              {POPULAR_DESTINATIONS.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={supCategoryFilter} onValueChange={setSupCategoryFilter}>
            <SelectTrigger className="w-[165px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {SUPPLIER_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="hotels" className="w-full">
        <TabsList className="bg-muted/50 p-1 rounded-xl border border-border/50 mb-4 flex-wrap h-auto">
          <TabsTrigger value="hotels" className="rounded-lg gap-1.5 data-[state=active]:bg-card">
            <Hotel className="w-3.5 h-3.5" /> Hotels & Room Rates ({filteredHotels.length})
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="rounded-lg gap-1.5 data-[state=active]:bg-card">
            <Building2 className="w-3.5 h-3.5" /> Vendors & DMCs ({filteredSuppliers.length})
          </TabsTrigger>
          {canViewPayables && (
            <TabsTrigger value="payables" className="rounded-lg gap-1.5 data-[state=active]:bg-card">
              <Wallet className="w-3.5 h-3.5" /> Supplier Payables ({supplierPayables.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="hotels">
          {filteredHotels.length === 0 ? (
            <EmptyState
              icon={Hotel}
              title="No hotels match your filter"
              description="Clear destination search or add a contracted hotel."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredHotels.map((h) => (
                <Card key={h.id} className="glass-panel border-border/60 flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <Badge variant="outline" className="text-[11px] bg-primary/10 text-primary border-primary/25">
                            {h.destination}
                          </Badge>
                          <Badge variant="outline" className="text-[11px]">
                            {h.starCategory}
                          </Badge>
                          {h.supplierName && (
                            <Badge variant="secondary" className="text-[10px]">
                              Vendor: {h.supplierName}
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-base">{h.name}</CardTitle>
                        <CardDescription className="text-xs mt-0.5">{h.address}</CardDescription>
                      </div>
                      <Switch
                        checked={h.active}
                        onCheckedChange={(checked) => {
                          void updateHotel(h.id, { active: checked });
                          toast({ title: `${h.name} ${checked ? "activated" : "paused"}` });
                        }}
                      />
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <div className="border border-border/50 rounded-lg overflow-hidden">
                      <table className="w-full text-left">
                        <thead className="bg-muted/40 text-muted-foreground text-[10px] uppercase">
                          <tr>
                            <th className="px-3 py-2">Room Type / Season</th>
                            <th className="px-3 py-2">Plan</th>
                            <th className="px-3 py-2 text-right">B2B Net</th>
                            <th className="px-3 py-2 text-right">Rack</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                          {h.roomRates.map((r, idx) => (
                            <tr key={`${r.roomType}-${idx}`}>
                              <td className="px-3 py-2 font-medium text-foreground">
                                <span>{r.roomType}</span>
                                {(r.seasonName || r.validFrom || r.validTo) && (
                                  <p className="text-[10px] text-muted-foreground font-normal">
                                    {r.seasonName || "Seasonal"}{" "}
                                    {r.validFrom || r.validTo
                                      ? `(${r.validFrom || "…"} → ${r.validTo || "…"})`
                                      : ""}
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono">{r.mealPlan}</td>
                              <td className="px-3 py-2 font-mono text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                                {formatCurrency(r.b2bRate, settings.currency)}
                              </td>
                              <td className="px-3 py-2 font-mono text-right text-muted-foreground">
                                {formatCurrency(r.rackRate, settings.currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="p-2.5 rounded-lg bg-background/50 border border-border/40 text-muted-foreground">
                      <strong className="text-foreground">Cancellation:</strong> {h.cancellationPolicy}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono text-muted-foreground">
                        {h.contactPhone} • Check-in {h.checkInTime} / Out {h.checkOutTime}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailHotel(h)} className="h-7 text-xs">
                          <Eye className="w-3 h-3 mr-1" /> Details
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEditHotel(h)} className="h-7 text-xs">
                          <Edit className="w-3 h-3 mr-1" /> Edit
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="suppliers">
          <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
            {filteredSuppliers.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={Building2}
                  title="No suppliers match your filter"
                  description="Clear search filters or add a new DMC, transport, or activity supplier."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                    <tr>
                      <th className="px-4 py-3.5 font-medium">Code & Vendor</th>
                      <th className="px-4 py-3.5 font-medium">Category</th>
                      <th className="px-4 py-3.5 font-medium">Destination</th>
                      <th className="px-4 py-3.5 font-medium">Contact Person</th>
                      <th className="px-4 py-3.5 font-medium">Payment Terms</th>
                      <th className="px-4 py-3.5 font-medium">Active</th>
                      <th className="px-4 py-3.5 font-medium">Rating</th>
                      <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {filteredSuppliers.map((s) => (
                      <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-foreground">{s.name}</p>
                          <p className="text-xs font-mono text-muted-foreground">
                            {s.code} {s.gstNumber ? `• GST ${s.gstNumber}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant="outline">{s.category}</Badge>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span className="flex items-center gap-1 font-medium">
                            <MapPin className="w-3 h-3 text-primary" /> {s.destination}
                          </span>
                          <span className="text-muted-foreground">{s.city}</span>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-medium text-foreground">{s.contactPerson}</p>
                          <p className="text-muted-foreground font-mono flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {s.phone}
                          </p>
                          <p className="text-muted-foreground flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {s.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-[220px] truncate">
                          {s.paymentTerms}
                        </td>
                        <td className="px-4 py-3.5">
                          <Switch
                            checked={s.active}
                            onCheckedChange={(checked) => {
                              void updateSupplier(s.id, { active: checked });
                              toast({ title: `${s.name} ${checked ? "activated" : "paused"}` });
                            }}
                          />
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs">
                          <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                            <Star className="w-3.5 h-3.5 fill-amber-500" /> {s.rating}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Button variant="ghost" size="sm" onClick={() => openEditSupplier(s)} className="h-8 text-xs">
                            <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>

        {canViewPayables && (
          <TabsContent value="payables">
            <SupplierPayablesTab searchQuery={search} />
          </TabsContent>
        )}
      </Tabs>

      {/* Hotel Detail View Modal */}
      <Dialog
        open={Boolean(detailHotel)}
        onOpenChange={(open) => {
          if (!open) setDetailHotel(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[660px] max-h-[90vh] overflow-y-auto">
          {detailHotel && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25">
                    {detailHotel.destination}
                  </Badge>
                  <Badge variant="outline">{detailHotel.starCategory}</Badge>
                  <Badge variant={detailHotel.active ? "default" : "secondary"}>
                    {detailHotel.active ? "Active Contract" : "Paused"}
                  </Badge>
                </div>
                <DialogTitle className="text-xl pt-1">{detailHotel.name}</DialogTitle>
                <DialogDescription>{detailHotel.address}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-background/50 border border-border/50 rounded-xl p-3.5">
                  <div className="space-y-1">
                    <p className="text-muted-foreground font-semibold uppercase text-[10px]">
                      Property Contacts
                    </p>
                    <p className="font-mono flex items-center gap-1.5 text-foreground">
                      <Phone className="w-3.5 h-3.5 text-primary" /> {detailHotel.contactPhone || "—"}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Mail className="w-3.5 h-3.5 text-primary" /> {detailHotel.contactEmail || "—"}
                    </p>
                    <p className="font-mono flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="w-3.5 h-3.5 text-primary" /> Check-in {detailHotel.checkInTime} • Check-out {detailHotel.checkOutTime}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-muted-foreground font-semibold uppercase text-[10px]">
                      Contracting Supplier
                    </p>
                    {detailHotel.supplierDetails ? (
                      <>
                        <p className="font-semibold text-foreground">
                          {detailHotel.supplierDetails.name} ({detailHotel.supplierDetails.code})
                        </p>
                        <p className="text-muted-foreground">
                          {detailHotel.supplierDetails.contactPerson} • {detailHotel.supplierDetails.phone}
                        </p>
                        <p className="text-muted-foreground">
                          Terms: {detailHotel.supplierDetails.paymentTerms || "Standard"}
                        </p>
                      </>
                    ) : (
                      <p className="text-muted-foreground italic">
                        Direct property contract (no umbrella supplier linked).
                      </p>
                    )}
                  </div>
                </div>

                {detailHotel.amenities?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {detailHotel.amenities.map((am) => (
                      <Badge key={am} variant="secondary" className="text-[11px]">
                        {am}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="border border-border/50 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-muted/40 text-muted-foreground text-[10px] uppercase">
                      <tr>
                        <th className="px-3 py-2">Room Category</th>
                        <th className="px-3 py-2">Meal Plan</th>
                        <th className="px-3 py-2">Season / Validity</th>
                        <th className="px-3 py-2 text-right">B2B Net</th>
                        <th className="px-3 py-2 text-right">Rack Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {detailHotel.roomRates.map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 font-medium text-foreground">{r.roomType}</td>
                          <td className="px-3 py-2 font-mono">{r.mealPlan}</td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {r.seasonName || "Standard"}{" "}
                            {r.validFrom || r.validTo
                              ? `(${r.validFrom || "…"} → ${r.validTo || "…"})`
                              : ""}
                          </td>
                          <td className="px-3 py-2 font-mono text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                            {formatCurrency(r.b2bRate, settings.currency)}
                          </td>
                          <td className="px-3 py-2 font-mono text-right text-muted-foreground">
                            {formatCurrency(r.rackRate, settings.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3 rounded-lg bg-muted/30 border border-border/40 text-muted-foreground">
                  <strong className="text-foreground">Cancellation Policy:</strong>{" "}
                  {detailHotel.cancellationPolicy}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDetailHotel(null)}>
                  Close
                </Button>
                <Button
                  onClick={() => {
                    const target = detailHotel;
                    setDetailHotel(null);
                    openEditHotel(target);
                  }}
                >
                  <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit Hotel
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Hotel Add/Edit Modal */}
      <Dialog open={hotelModalOpen} onOpenChange={setHotelModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingHotel ? "Edit Hotel Property" : "Add Contracted Hotel"}</DialogTitle>
            <DialogDescription>
              Link a contracting supplier and manage room types, meal plans, seasonal B2B rates, check-in timings, and policies.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveHotel} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Hotel Name *</Label>
                <Input value={hName} onChange={(e) => setHName(e.target.value)} required className="bg-background/60" />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Contracting Supplier / DMC (Optional)</Label>
                <EntityCombobox
                  value={hSupplierId}
                  onValueChange={setHSupplierId}
                  options={supplierOptions}
                  placeholder="Link supplier/DMC account..."
                  searchPlaceholder="Search supplier by name, destination, code..."
                  clearLabel="Direct Hotel Contract (No Umbrella Supplier)"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Destination</Label>
                <Select value={hDest} onValueChange={setHDest}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {POPULAR_DESTINATIONS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={hStar} onValueChange={(v) => setHStar(v as HotelPreference)}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOTEL_PREFERENCES.map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Contact Phone</Label>
                <Input value={hPhone} onChange={(e) => setHPhone(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Reservations Email</Label>
                <Input value={hEmail} onChange={(e) => setHEmail(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Check-in Time</Label>
                <Input value={hCheckIn} onChange={(e) => setHCheckIn(e.target.value)} placeholder="14:00" className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Check-out Time</Label>
                <Input value={hCheckOut} onChange={(e) => setHCheckOut(e.target.value)} placeholder="11:00" className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Address</Label>
                <Input value={hAddress} onChange={(e) => setHAddress(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Amenities (comma-separated)</Label>
                <Input value={hAmenities} onChange={(e) => setHAmenities(e.target.value)} className="bg-background/60" />
              </div>

              {/* Multi-Room & Seasonal Rates */}
              <div className="sm:col-span-2 space-y-2 border border-border/60 rounded-xl p-3 bg-background/40">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-semibold">Room Types, Meal Plans & Seasonal Rates</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Reused in Itinerary stays & Quotation B2B costing calculations.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => setHRates((prev) => [...prev, { ...EMPTY_RATE }])}
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add Room Plan
                  </Button>
                </div>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {hRates.map((rate, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg border border-border/50 bg-card items-end"
                    >
                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-[10px]">Room Type *</Label>
                        <Input
                          value={rate.roomType}
                          onChange={(e) => updateRateRow(idx, { roomType: e.target.value })}
                          className="h-8 text-xs bg-background/60"
                          required
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-[10px]">Plan</Label>
                        <Select
                          value={rate.mealPlan}
                          onValueChange={(v) => updateRateRow(idx, { mealPlan: v as HotelRoomRate["mealPlan"] })}
                        >
                          <SelectTrigger className="h-8 text-xs bg-background/60">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EPAI">EPAI</SelectItem>
                            <SelectItem value="CP">CP</SelectItem>
                            <SelectItem value="MAP">MAP</SelectItem>
                            <SelectItem value="AP">AP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-[10px]">B2B Net</Label>
                        <Input
                          type="number"
                          min={0}
                          value={rate.b2bRate}
                          onChange={(e) => updateRateRow(idx, { b2bRate: Number(e.target.value) || 0 })}
                          className="h-8 text-xs font-mono bg-background/60"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <Label className="text-[10px]">Rack Rate</Label>
                        <Input
                          type="number"
                          min={0}
                          value={rate.rackRate}
                          onChange={(e) => updateRateRow(idx, { rackRate: Number(e.target.value) || 0 })}
                          className="h-8 text-xs font-mono bg-background/60"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {hRates.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setHRates((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>

                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Season (optional)</Label>
                        <Input
                          value={rate.seasonName || ""}
                          onChange={(e) => updateRateRow(idx, { seasonName: e.target.value })}
                          placeholder="e.g., Peak Summer"
                          className="h-7 text-[11px] bg-background/60"
                        />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Valid From</Label>
                        <Input
                          type="date"
                          value={rate.validFrom || ""}
                          onChange={(e) => updateRateRow(idx, { validFrom: e.target.value })}
                          className="h-7 text-[11px] font-mono bg-background/60"
                        />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Valid To</Label>
                        <Input
                          type="date"
                          value={rate.validTo || ""}
                          onChange={(e) => updateRateRow(idx, { validTo: e.target.value })}
                          className="h-7 text-[11px] font-mono bg-background/60"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Cancellation Policy</Label>
                <Textarea value={hCancel} onChange={(e) => setHCancel(e.target.value)} className="bg-background/60 min-h-[60px] resize-none" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setHotelModalOpen(false)}>Cancel</Button>
              <Button type="submit">{editingHotel ? "Save Hotel" : "Add Hotel"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Supplier Modal */}
      <Dialog open={supModalOpen} onOpenChange={setSupModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSup ? "Edit Supplier" : "Add Travel Supplier / DMC"}</DialogTitle>
            <DialogDescription>Manage vendor contacts, GST details, active status, and settlement terms.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSupplier} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Supplier / Company Name *</Label>
                <Input value={sName} onChange={(e) => setSName(e.target.value)} required className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={sCategory} onValueChange={(v) => setSCategory(v as SupplierCategory)}>
                  <SelectTrigger className="bg-background/60"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SUPPLIER_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Destination</Label>
                <Select value={sDest} onValueChange={setSDest}>
                  <SelectTrigger className="bg-background/60"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {POPULAR_DESTINATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Contact Person *</Label>
                <Input value={sContact} onChange={(e) => setSContact(e.target.value)} required className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input value={sCity} onChange={(e) => setSCity(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={sPhone} onChange={(e) => setSPhone(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={sEmail} onChange={(e) => setSEmail(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>GST / Tax ID</Label>
                <Input value={sGst} onChange={(e) => setSGst(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Terms</Label>
                <Input value={sTerms} onChange={(e) => setSTerms(e.target.value)} className="bg-background/60" />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 bg-background/40">
                <div>
                  <Label className="text-xs">Supplier Active</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Active suppliers appear in dropdown pickers across Operations & Quotations.
                  </p>
                </div>
                <Switch checked={sActive} onCheckedChange={setSActive} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Notes</Label>
                <Textarea value={sNotes} onChange={(e) => setSNotes(e.target.value)} className="bg-background/60 min-h-[60px] resize-none" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSupModalOpen(false)}>Cancel</Button>
              <Button type="submit">{editingSup ? "Save Supplier" : "Create Supplier"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
