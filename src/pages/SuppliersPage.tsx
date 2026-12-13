import React, { useMemo, useState } from "react";
import {
  Building2,
  Edit,
  Hotel,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
  Truck,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { HotelPreference, HotelProperty, HotelRoomRate, Supplier, SupplierCategory } from "@/types/crm";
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
import { useToast } from "@/hooks/use-toast";

const SUPPLIER_CATEGORIES: SupplierCategory[] = ["Hotel", "Transport", "DMC", "Activity", "Airline"];

export default function SuppliersPage() {
  const { hotels, suppliers, settings, addHotel, updateHotel, addSupplier, updateSupplier } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(280);

  const [search, setSearch] = useState("");
  const [destFilter, setDestFilter] = useState("all");

  // Hotel Modal state
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [editingHotel, setEditingHotel] = useState<HotelProperty | null>(null);
  const [hName, setHName] = useState("");
  const [hDest, setHDest] = useState("Kashmir");
  const [hStar, setHStar] = useState<HotelPreference>("4-Star");
  const [hAddress, setHAddress] = useState("");
  const [hPhone, setHPhone] = useState("");
  const [hEmail, setHEmail] = useState("");
  const [hCancel, setHCancel] = useState("Free cancellation up to 10 days prior.");
  const [hRoomType, setHRoomType] = useState("Deluxe Room");
  const [hMealPlan, setHMealPlan] = useState<HotelRoomRate["mealPlan"]>("MAP");
  const [hB2bRate, setHB2bRate] = useState("8500");
  const [hRackRate, setHRackRate] = useState("11500");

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
  const [sNotes, setSNotes] = useState("");

  const filteredHotels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      if (destFilter !== "all" && h.destination !== destFilter) return false;
      if (
        q &&
        !h.name.toLowerCase().includes(q) &&
        !h.destination.toLowerCase().includes(q) &&
        !h.address.toLowerCase().includes(q)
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
  }, [suppliers, search, destFilter]);

  const openAddHotel = () => {
    setEditingHotel(null);
    setHName("");
    setHDest("Kashmir");
    setHStar("4-Star");
    setHAddress("");
    setHPhone("+91 94190 00000");
    setHEmail("reservations@hotelpartner.in");
    setHCancel("Free cancellation up to 10 days prior; 100% retention inside 7 days.");
    setHRoomType("Deluxe Valley View");
    setHMealPlan("MAP");
    setHB2bRate("9500");
    setHRackRate("12500");
    setHotelModalOpen(true);
  };

  const openEditHotel = (h: HotelProperty) => {
    setEditingHotel(h);
    setHName(h.name);
    setHDest(h.destination);
    setHStar(h.starCategory);
    setHAddress(h.address);
    setHPhone(h.contactPhone);
    setHEmail(h.contactEmail);
    setHCancel(h.cancellationPolicy);
    const firstRoom = h.roomRates[0];
    setHRoomType(firstRoom?.roomType || "Deluxe Room");
    setHMealPlan(firstRoom?.mealPlan || "MAP");
    setHB2bRate(String(firstRoom?.b2bRate || 9500));
    setHRackRate(String(firstRoom?.rackRate || 12500));
    setHotelModalOpen(true);
  };

  const handleSaveHotel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hName.trim()) return;
    const baseRate: HotelRoomRate = {
      roomType: hRoomType.trim() || "Deluxe Room",
      mealPlan: hMealPlan,
      b2bRate: Math.max(0, Number(hB2bRate) || 0),
      rackRate: Math.max(0, Number(hRackRate) || 0),
    };

    if (editingHotel) {
      const restRooms = editingHotel.roomRates.slice(1);
      updateHotel(editingHotel.id, {
        name: hName.trim(),
        destination: hDest,
        starCategory: hStar,
        address: hAddress.trim(),
        contactPhone: hPhone.trim(),
        contactEmail: hEmail.trim(),
        cancellationPolicy: hCancel.trim(),
        roomRates: [baseRate, ...restRooms],
      });
      toast({ title: "Hotel inventory updated" });
    } else {
      addHotel({
        supplierId: null,
        name: hName.trim(),
        destination: hDest,
        starCategory: hStar,
        address: hAddress.trim() || `${hDest} Tourism Zone`,
        contactPhone: hPhone.trim(),
        contactEmail: hEmail.trim(),
        checkInTime: "14:00",
        checkOutTime: "11:00",
        cancellationPolicy: hCancel.trim(),
        amenities: ["Wi-Fi", "Breakfast Buffet", "Airport Pickup Coordination"],
        roomRates: [baseRate],
        active: true,
      });
      toast({ title: "Hotel property added" });
    }
    setHotelModalOpen(false);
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
    setSNotes(s.notes);
    setSupModalOpen(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim() || !sContact.trim()) return;
    const payload = {
      name: sName.trim(),
      category: sCategory,
      destination: sDest,
      city: sCity.trim(),
      contactPerson: sContact.trim(),
      phone: sPhone.trim(),
      email: sEmail.trim(),
      gstNumber: sGst.trim(),
      rating: editingSup?.rating || 4.7,
      paymentTerms: sTerms.trim(),
      active: editingSup ? editingSup.active : true,
      notes: sNotes.trim(),
    };
    if (editingSup) {
      updateSupplier(editingSup.id, payload);
      toast({ title: "Supplier updated" });
    } else {
      addSupplier(payload);
      toast({ title: "Supplier added to directory" });
    }
    setSupModalOpen(false);
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Hotels & Suppliers</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Contracted hotel room types, meal plans, B2B/rack rates, cancellation terms & DMC/transport vendors.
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
                {hotels.filter((h) => h.active).length} active properties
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
                {suppliers.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">DMCs, Transport, Hotels & Activities</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Room Inventory Plans</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {hotels.reduce((s, h) => s + h.roomRates.length, 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">B2B & Rack meal-plan contracts</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search & Destination Filter */}
      <div className="bg-card border border-border/60 rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search hotel, supplier, contact person..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background/60 border-border/60 h-9"
          />
        </div>

        <Select value={destFilter} onValueChange={setDestFilter}>
          <SelectTrigger className="w-[180px] bg-background/60 border-border/60 h-9 text-xs">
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
      </div>

      <Tabs defaultValue="hotels" className="w-full">
        <TabsList className="bg-muted/50 p-1 rounded-xl border border-border/50 mb-4">
          <TabsTrigger value="hotels" className="rounded-lg gap-1.5 data-[state=active]:bg-card">
            <Hotel className="w-3.5 h-3.5" /> Hotels & Room Rates ({filteredHotels.length})
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="rounded-lg gap-1.5 data-[state=active]:bg-card">
            <Building2 className="w-3.5 h-3.5" /> Vendors & DMCs ({filteredSuppliers.length})
          </TabsTrigger>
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
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[11px] bg-primary/10 text-primary border-primary/25">
                            {h.destination}
                          </Badge>
                          <Badge variant="outline" className="text-[11px]">
                            {h.starCategory}
                          </Badge>
                        </div>
                        <CardTitle className="text-base">{h.name}</CardTitle>
                        <CardDescription className="text-xs mt-0.5">{h.address}</CardDescription>
                      </div>
                      <Switch
                        checked={h.active}
                        onCheckedChange={(checked) => {
                          updateHotel(h.id, { active: checked });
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
                            <th className="px-3 py-2">Room Type</th>
                            <th className="px-3 py-2">Meal Plan</th>
                            <th className="px-3 py-2 text-right">B2B Net</th>
                            <th className="px-3 py-2 text-right">Rack</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                          {h.roomRates.map((r) => (
                            <tr key={r.roomType}>
                              <td className="px-3 py-2 font-medium text-foreground">{r.roomType}</td>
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
                        {h.contactPhone} • Check-in {h.checkInTime}
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => openEditHotel(h)} className="h-7 text-xs">
                        <Edit className="w-3 h-3 mr-1" /> Edit
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="suppliers">
          <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                  <tr>
                    <th className="px-4 py-3.5 font-medium">Code & Vendor</th>
                    <th className="px-4 py-3.5 font-medium">Category</th>
                    <th className="px-4 py-3.5 font-medium">Destination</th>
                    <th className="px-4 py-3.5 font-medium">Contact Person</th>
                    <th className="px-4 py-3.5 font-medium">Payment Terms</th>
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
                      <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-[200px] truncate">
                        {s.paymentTerms}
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
          </div>
        </TabsContent>
      </Tabs>

      {/* Hotel Modal */}
      <Dialog open={hotelModalOpen} onOpenChange={setHotelModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[580px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingHotel ? "Edit Hotel Property" : "Add Contracted Hotel"}</DialogTitle>
            <DialogDescription>Store room types, meal plans, B2B/rack rates, and cancellation rules.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveHotel} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Hotel Name *</Label>
                <Input value={hName} onChange={(e) => setHName(e.target.value)} required className="bg-background/60" />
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Address</Label>
                <Input value={hAddress} onChange={(e) => setHAddress(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Primary Room Type</Label>
                <Input value={hRoomType} onChange={(e) => setHRoomType(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Meal Plan</Label>
                <Select value={hMealPlan} onValueChange={(v) => setHMealPlan(v as HotelRoomRate["mealPlan"])}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EPAI">EPAI (Room Only)</SelectItem>
                    <SelectItem value="CP">CP (Breakfast)</SelectItem>
                    <SelectItem value="MAP">MAP (Breakfast + Dinner)</SelectItem>
                    <SelectItem value="AP">AP (All Meals)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>B2B Net Rate / Night</Label>
                <Input type="number" min={0} value={hB2bRate} onChange={(e) => setHB2bRate(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Rack Rate / Night</Label>
                <Input type="number" min={0} value={hRackRate} onChange={(e) => setHRackRate(e.target.value)} className="bg-background/60 font-mono" />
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
            <DialogDescription>Manage vendor contacts, GST details, and settlement terms.</DialogDescription>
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
