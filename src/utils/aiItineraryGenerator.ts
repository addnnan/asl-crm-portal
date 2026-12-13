import { HotelPreference, ItineraryDay, TripType } from "@/types/crm";

interface GenerateAiItineraryParams {
  destination: string;
  departureCity: string;
  nights: number;
  tripType: TripType;
  hotelCategory: HotelPreference;
  focusPrompt?: string;
}

const DESTINATION_TEMPLATES: Record<
  string,
  Array<Omit<ItineraryDay, "id" | "dayNumber">>
> = {
  Kashmir: [
    {
      title: "Arrival in Srinagar & Dal Lake Shikara Ride",
      destination: "Srinagar",
      hotelName: "Dal Lake Luxury Houseboat",
      roomType: "Lakefront Heritage Suite",
      mealPlan: "Dinner (MAP)",
      transfers: "Private Airport Pickup",
      sightseeing: ["Dal Lake Boulevard", "Char Chinar"],
      activities: ["Sunset Shikara Ride", "Kahwa Welcome"],
      notes: "Warm hospitality briefing at Dal Ghat.",
    },
    {
      title: "Srinagar to Gulmarg Snow Meadows & Gondola",
      destination: "Gulmarg",
      hotelName: "Gulmarg Alpine Partner Resort",
      roomType: "Himalaya View Room",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Private Cab via Tangmarg",
      sightseeing: ["Gulmarg Bowl", "Strawberry Valley"],
      activities: ["Gondola Phase 1 & 2 Cable Car", "Snow Skiing / Sledge"],
      notes: "Pre-booked Gondola slots recommended.",
    },
    {
      title: "Gulmarg to Pahalgam Valley Transfer",
      destination: "Pahalgam",
      hotelName: "Lidder Riverside Resort",
      roomType: "Valley Balcony Room",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Private SUV Transfer via Pampore",
      sightseeing: ["Avantipura Temple Ruins", "Saffron Fields"],
      activities: ["Riverside Promenade Walk"],
      notes: "Stop at Awantipora heritage site en route.",
    },
    {
      title: "Pahalgam Excursion — Betaab, Aru & Baisaran",
      destination: "Pahalgam",
      hotelName: "Lidder Riverside Resort",
      roomType: "Valley Balcony Room",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Local Sightseeing Union Cab",
      sightseeing: ["Betaab Valley", "Aru Valley", "Chandanwari"],
      activities: ["Nature Trek / Pony Ride to Mini Switzerland"],
      notes: "Local union cab arranged directly.",
    },
    {
      title: "Return to Srinagar & Mughal Gardens Heritage Tour",
      destination: "Srinagar",
      hotelName: "Vivanta Dal View / 4-Star Partner",
      roomType: "Deluxe Garden Room",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Private Cab Pahalgam → Srinagar",
      sightseeing: ["Nishat Bagh", "Shalimar Bagh", "Chashme Shahi", "Pari Mahal"],
      activities: ["Kashmiri Handicraft & Saffron Shopping"],
      notes: "Golden hour photo stop at Pari Mahal.",
    },
  ],
  Ladakh: [
    {
      title: "Leh Arrival & High-Altitude Acclimatization",
      destination: "Leh",
      hotelName: "The Grand Dragon Ladakh",
      roomType: "Premier Heated Room",
      mealPlan: "Lunch & Dinner (AP)",
      transfers: "Leh Kushok Bakula Airport Pickup",
      sightseeing: ["Leh Main Bazaar", "Shanti Stupa Sunset"],
      activities: ["Complete Rest & Hydration Day"],
      notes: "Consult oxygen level check at hotel reception.",
    },
    {
      title: "Sham Valley — Magnetic Hill, Sangam & Hall of Fame",
      destination: "Leh",
      hotelName: "The Grand Dragon Ladakh",
      roomType: "Premier Heated Room",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Private Innova Crysta",
      sightseeing: ["Hall of Fame", "Gurudwara Pathar Sahib", "Magnetic Hill", "Indus-Zanskar Sangam"],
      activities: ["Alchi Monastery Visit"],
      notes: "Smooth acclimatization sightseeing.",
    },
    {
      title: "Leh to Nubra Valley via Khardung La Pass (17,982 ft)",
      destination: "Nubra Valley",
      hotelName: "Stone Hedge Luxury Camp Hunder",
      roomType: "Swiss Luxury Cottage Tent",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Private SUV over Khardung La",
      sightseeing: ["Khardung La Top", "Diskit Monastery", "Hunder Sand Dunes"],
      activities: ["Double-Humped Bactrian Camel Safari"],
      notes: "Inner Line Permits carried in vehicle.",
    },
    {
      title: "Nubra to Pangong Tso Lake via Shyok River Route",
      destination: "Pangong Lake",
      hotelName: "Pangong Retreat Lakefront Cottages",
      roomType: "Lakeview Wooden Cottage",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Scenic Shyok River Drive",
      sightseeing: ["Shyok Valley", "Pangong Tso 3-Idiots Point"],
      activities: ["Lakeside Stargazing & Photography"],
      notes: "Carry heavy thermal layers for evening chill.",
    },
    {
      title: "Pangong Sunrise to Leh via Chang La Pass",
      destination: "Leh",
      hotelName: "The Grand Dragon Ladakh",
      roomType: "Premier Heated Room",
      mealPlan: "Breakfast & Dinner (MAP)",
      transfers: "Pangong → Chang La → Leh",
      sightseeing: ["Chang La Pass", "Thiksey Monastery", "Rancho School"],
      activities: ["Farewell Ladakhi Dinner"],
      notes: "Souvenir shopping at Leh Tibetan Market.",
    },
  ],
  Dubai: [
    {
      title: "Arrival in Dubai & Marina Dhow Cruise Dinner",
      destination: "Dubai",
      hotelName: "Address Dubai Marina / 5-Star Partner",
      roomType: "Marina View Room",
      mealPlan: "Breakfast & Cruise Dinner",
      transfers: "Private DXB Airport Transfer",
      sightseeing: ["Dubai Marina Canal"],
      activities: ["Evening Marina Dhow Cruise Dinner"],
      notes: "Meet & greet outside DXB arrivals.",
    },
    {
      title: "Half-Day Dubai City Tour & Burj Khalifa 124th Floor",
      destination: "Dubai",
      hotelName: "Address Dubai Marina",
      roomType: "Marina View Room",
      mealPlan: "Breakfast (CP)",
      transfers: "Private MPV Transfers",
      sightseeing: ["Dubai Frame", "Burj Al Arab Photo Stop", "Palm Jumeirah", "Dubai Fountain"],
      activities: ["Burj Khalifa At The Top + Dubai Mall"],
      notes: "Fountain show every 30 mins after 18:00.",
    },
    {
      title: "Premium Red Dunes Desert Safari & BBQ",
      destination: "Dubai",
      hotelName: "Address Dubai Marina",
      roomType: "Marina View Room",
      mealPlan: "Breakfast & BBQ Dinner",
      transfers: "4x4 Land Cruiser Pickup & Drop",
      sightseeing: ["Lahbab Desert Sunset"],
      activities: ["Dune Bashing", "Sandboarding", "Belly Dance & Fire Show"],
      notes: "Free morning for beach or mall leisure.",
    },
    {
      title: "Abu Dhabi Grand Mosque & Yas Island Excursion",
      destination: "Abu Dhabi",
      hotelName: "Address Dubai Marina",
      roomType: "Marina View Room",
      mealPlan: "Breakfast (CP)",
      transfers: "Full-Day Private Coach/MPV",
      sightseeing: ["Sheikh Zayed Grand Mosque", "Emirates Palace Drive", "Corniche"],
      activities: ["Ferrari World / Warner Bros Photo & Ride Access"],
      notes: "Modest dress code applies at Grand Mosque.",
    },
  ],
  Goa: [
    {
      title: "Goa Arrival & Sunset Beach Leisure",
      destination: "Goa",
      hotelName: "Alila Diwa Goa / Beach Resort",
      roomType: "Terrace Pool Room",
      mealPlan: "Breakfast (CP)",
      transfers: "GOI/GOX Private Cab Pickup",
      sightseeing: ["Majorda Beach"],
      activities: ["Welcome Drink & Sunset Beach Walk"],
      notes: "Self-drive scooter/cab options available on request.",
    },
    {
      title: "North Goa Forts & Iconic Beaches Tour",
      destination: "North Goa",
      hotelName: "Alila Diwa Goa",
      roomType: "Terrace Pool Room",
      mealPlan: "Breakfast (CP)",
      transfers: "Private Full-Day AC Cab",
      sightseeing: ["Fort Aguada", "Sinquerim", "Calangute", "Baga", "Vagator Cliff"],
      activities: ["Water Sports / Parasailing Session", "Anjuna Sunset Shack"],
      notes: "Great sunset views from Chapora Fort.",
    },
    {
      title: "Old Goa Heritage Churches & Mandovi Sunset Cruise",
      destination: "South Goa",
      hotelName: "Alila Diwa Goa",
      roomType: "Terrace Pool Room",
      mealPlan: "Breakfast (CP)",
      transfers: "Private Cab",
      sightseeing: ["Basilica of Bom Jesus", "Fontainhas Latin Quarter", "Dona Paula"],
      activities: ["Mandovi River Evening Boat Cruise"],
      notes: "Try authentic Goan seafood thali in Panaji.",
    },
  ],
};

export function generateSimulatedAiItinerary(params: GenerateAiItineraryParams): {
  title: string;
  highlights: string[];
  aiPromptSummary: string;
  days: ItineraryDay[];
} {
  const { destination, departureCity, nights, tripType, hotelCategory, focusPrompt } = params;
  const totalDays = Math.max(2, nights + 1);

  const matchedKey =
    Object.keys(DESTINATION_TEMPLATES).find((k) =>
      destination.toLowerCase().includes(k.toLowerCase()),
    ) ||
    (destination.toLowerCase().includes("gulmarg") || destination.toLowerCase().includes("pahalgam")
      ? "Kashmir"
      : "");

  const baseDays = DESTINATION_TEMPLATES[matchedKey] || [];
  const days: ItineraryDay[] = [];

  for (let i = 0; i < totalDays; i++) {
    const dayNum = i + 1;
    const isLast = dayNum === totalDays;

    if (isLast) {
      days.push({
        id: `ai-d-${Date.now()}-${dayNum}`,
        dayNumber: dayNum,
        title: `Departure from ${destination} to ${departureCity}`,
        destination,
        hotelName: "Check-out",
        roomType: "-",
        mealPlan: "Breakfast",
        transfers: "Private Airport / Station Departure Drop",
        sightseeing: [],
        activities: ["Check-out & Return Journey"],
        notes: "Trip concludes with ASL Tours feedback check-in.",
      });
      continue;
    }

    const template = baseDays[i];
    if (template) {
      days.push({
        id: `ai-d-${Date.now()}-${dayNum}`,
        dayNumber: dayNum,
        ...template,
        hotelName:
          tripType === "Honeymoon" && dayNum === 1
            ? `${template.hotelName} (Honeymoon Decor)`
            : `${template.hotelName} (${hotelCategory})`,
      });
    } else {
      days.push({
        id: `ai-d-${Date.now()}-${dayNum}`,
        dayNumber: dayNum,
        title:
          dayNum === 1
            ? `Arrival in ${destination} & Leisure Check-in`
            : `${destination} Sightseeing & ${tripType} Experiences — Day ${dayNum}`,
        destination,
        hotelName: `${hotelCategory} Partner Resort — ${destination}`,
        roomType: tripType === "Honeymoon" ? "Romantic Suite" : "Deluxe Family Room",
        mealPlan: "Breakfast & Dinner (MAP)",
        transfers: dayNum === 1 ? "Private Airport Pickup" : "Private Full-Day Sightseeing Cab",
        sightseeing: [`${destination} Iconic Viewpoints`, "Local Cultural Bazaar"],
        activities:
          tripType === "Honeymoon"
            ? ["Candlelight Dinner", "Private Scenic Excursion"]
            : ["Guided Local Sightseeing", "Evening Cultural Experience"],
        notes: focusPrompt
          ? `Tailored around request: ${focusPrompt}`
          : `Relaxed pacing curated for ${tripType.toLowerCase()} travellers.`,
      });
    }
  }

  const highlights = Array.from(
    new Set(days.flatMap((d) => [...d.sightseeing, ...d.activities]).filter(Boolean)),
  ).slice(0, 6);

  return {
    title: `${destination} ${tripType} Escape from ${departureCity} (${nights}N/${totalDays}D)`,
    highlights,
    aiPromptSummary:
      focusPrompt?.trim() ||
      `AI-curated ${nights}N/${totalDays}D ${hotelCategory} ${tripType} itinerary from ${departureCity} to ${destination}.`,
    days,
  };
}
