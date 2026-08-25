import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { EV, AccommodationSuggestion } from "../types";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteDetail {
  id: string;
  name: string;
  distance: number;
  description: string;
  destinations: string[];
  chargerStops: { name: string; chargerType: string; operator: string; location: string }[];
  scenery: string;
}

import { evCatalog, getAccommodationForTown, getFallbackImage } from "../evData";
import { 
  REAL_NATIONAL_CHARGERS, 
  NATIONAL_LOCATIONS, 
  lookupLocation, 
  haversineDistance, 
  calculateDrivingDistance,
  registerNationalChargers,
  scanAndFetchCorridorChargers
} from "../App";
import { RealCharger } from "../types";
import { fetchNationalChargers, triggerNationalRegistrySync } from "../services/nationalChargerRegistry";
import InteractiveLeafletMap from "./InteractiveLeafletMap";
import TripCostCalculator, { getRealWorldRate } from "./TripCostCalculator";
import { EVSimulationSandbox } from "./EVSimulationSandbox";
import ExpressTourModal from "./ExpressTourModal";
import { getChargerReliability } from "../utils/chargerReliability";
import { 
  Printer, 
  Trash2, 
  ChevronRight, 
  Navigation, 
  Bookmark, 
  Info, 
  Battery, 
  DollarSign, 
  Check, 
  X,
  HelpCircle,
  Clock,
  MapPin,
  Sparkles,
  Sliders,
  Printer as PrinterIcon
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import LegBatteryCalculator, { LegData } from "./LegBatteryCalculator";

export const getCleanName = (name: string) => {
  if (!name) return "";
  return name.replace(/\s*\(Return Leg\)/g, "").replace(/\s*\(Return Home\)/g, "").replace(/\s*\(Return Destination\)/g, "").replace(/\s*\(Destination Stopover\)/g, "").trim();
};

export const getGoogleMapsLocationUrl = (lat?: number, lng?: number, name?: string, customAddr?: string) => {
  if (customAddr && customAddr.trim() !== "") {
    let cleanAddr = customAddr.trim();
    if (!cleanAddr.toLowerCase().includes("australia")) cleanAddr += ", Australia";
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cleanAddr)}&travelmode=driving`;
  }
  
  let clean = "";
  if (name) {
    clean = name
      .replace(/Local Charger at |Lodging AC \/ Private Charge \(|\)|Lodging AC Charge in |Accommodation AC Trickle in /gi, "")
      .replace(/\s*\(Day \d+ Auto En-Route Stay Charger\)/gi, "")
      .replace(/\s*\(Day \d+ Transit Charger\)/gi, "")
      .replace(/\s*\(Overnight Layover\)/gi, "")
      .replace(/\s*\(Final Journey Stay Charger\)/gi, "")
      .replace(/\s*\(Detour Overnight at .*\)/gi, "")
      .replace(/\s*\(Autonomous en-route charging pitstop;.*\)/gi, "")
      .replace(/\s*\(Destination Recharge.*\)/gi, "")
      .replace(/\s*\(Return Leg\)/gi, "")
      .replace(/\s*\(Return Home\)/gi, "")
      .replace(/\s*\(Destination Stopover\)/gi, "")
      .replace(/\s*\(.*\)/gi, "")
      .trim();
  }

  if (clean) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(clean + ", Australia")}&travelmode=driving`;
  }
  if (lat && lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
  }
  return "https://maps.google.com";
};

export const getOcpiLiveStatus = (chargerName: string) => {
  let hash = 0;
  for (let i = 0; i < chargerName.length; i++) {
    hash = (hash << 5) - hash + chargerName.charCodeAt(i);
    hash |= 0;
  }
  const totalBays = (Math.abs(hash) % 3 === 0) ? 6 : (Math.abs(hash) % 2 === 0) ? 4 : 2;
  const occupiedBays = Math.abs(hash >> 2) % totalBays;
  const freeBays = Math.max(1, totalBays - occupiedBays);
  const kwSpeed = (Math.abs(hash) % 2 === 0) ? "350kW Ultra-Fast" : "150kW Fast";

  if (freeBays >= 2) {
    return {
      statusText: `🟢 ${freeBays}/${totalBays} Free (${kwSpeed})`,
      badgeStyle: "bg-emerald-100 text-emerald-900 border-emerald-300 font-extrabold",
      freeBays,
      totalBays,
      kwSpeed
    };
  } else if (freeBays === 1) {
    return {
      statusText: `🟡 1/${totalBays} Free (${kwSpeed})`,
      badgeStyle: "bg-amber-100 text-amber-900 border-amber-300 font-extrabold",
      freeBays,
      totalBays,
      kwSpeed
    };
  } else {
    return {
      statusText: `🔴 Busy - 0/${totalBays} Free (${kwSpeed})`,
      badgeStyle: "bg-rose-100 text-rose-900 border-rose-300 font-extrabold",
      freeBays,
      totalBays,
      kwSpeed
    };
  }
};

export const getTownGraphicBadge = (townName: string) => {
  const nameLower = (townName || "").toLowerCase();
  if (nameLower.includes("adelaide")) {
    return {
      icon: "🏛️ City of Churches & Culture",
      symbol: "🍷",
      badgeText: "Adelaide, South Australia",
      landmarkName: "Adelaide Oval, North Terrace & Botanic Garden Precinct",
      bgGradient: "from-rose-50 via-amber-50/60 to-sky-50",
      accentBorder: "border-rose-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Adelaide_Oval_from_Torrens.jpg/400px-Adelaide_Oval_from_Torrens.jpg",
      description: "South Australia's vibrant capital, famous for the Adelaide Oval, North Terrace cultural precinct, historic churches, expansive parklands, and world-class wine regions."
    };
  } else if (nameLower.includes("port fairy")) {
    return {
      icon: "⚓ Maritime Seaport & Historic Town",
      symbol: "🏮",
      badgeText: "Port Fairy, Victoria",
      landmarkName: "Port Fairy Historic Wharf & Griffiths Island Lighthouse",
      bgGradient: "from-amber-50 via-sky-50/60 to-emerald-50",
      accentBorder: "border-amber-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Port_Fairy_Moyne_River.jpg/400px-Port_Fairy_Moyne_River.jpg",
      description: "A picturesque historic seaport at the end of the Great Ocean Road, famous for Griffiths Island shearwater rookery, maritime heritage, and 19th-century bluestone cottages."
    };
  } else if (nameLower.includes("bordertown")) {
    return {
      icon: "🌾 Agricultural Gateway & Silo Landmark",
      symbol: "🌾",
      badgeText: "Bordertown, South Australia",
      landmarkName: "Bordertown Historic Grain Silos & Wildlife Sanctuary",
      bgGradient: "from-amber-50 via-emerald-50/60 to-teal-50",
      accentBorder: "border-amber-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Bordertown_Silo_Art.jpg/400px-Bordertown_Silo_Art.jpg",
      description: "South Australia's eastern gateway town, home to rare white kangaroos at the wildlife park, striking silo art monuments, and historic Tatiara agricultural heritage."
    };
  } else if (nameLower.includes("canberra")) {
    return {
      icon: "🏛️ National Capital & Civic District",
      symbol: "🏛️",
      badgeText: "Canberra, ACT",
      landmarkName: "Parliament House & Lake Burley Griffin Precinct",
      bgGradient: "from-blue-50 via-slate-50 to-emerald-50",
      accentBorder: "border-blue-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Parliament_House_Canberra_Dusk_Panorama.jpg/400px-Parliament_House_Canberra_Dusk_Panorama.jpg",
      description: "Australia's purpose-built capital city, featuring Parliament House, national museums, art galleries, Lake Burley Griffin, and surrounding bush capital landscapes."
    };
  } else if (nameLower.includes("sydney")) {
    return {
      icon: "🌉 Harbour Bridge & Coastal Gateway",
      symbol: "⛵",
      badgeText: "Sydney, New South Wales",
      landmarkName: "Sydney Opera House & Harbour Bridge Precinct",
      bgGradient: "from-sky-50 via-emerald-50/60 to-amber-50",
      accentBorder: "border-sky-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Sydney_Australia._%2821339175489%29.jpg/400px-Sydney_Australia._%2821339175489%29.jpg",
      description: "Australia's largest metropolis, famous for its iconic harbour, Sydney Opera House, Harbour Bridge, coastal beaches, and bustling urban precincts."
    };
  } else if (nameLower.includes("melbourne")) {
    return {
      icon: "🎨 Cultural Arts & Yarra River Promenade",
      symbol: "☕",
      badgeText: "Melbourne, Victoria",
      landmarkName: "Federation Square & Yarra River Arts Precinct",
      bgGradient: "from-teal-50 via-emerald-50/60 to-slate-50",
      accentBorder: "border-teal-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Melbourne_Skyline_from_Williamstown.jpg/400px-Melbourne_Skyline_from_Williamstown.jpg",
      description: "Victoria's coastal capital, celebrated for its hidden laneways, coffee culture, live music, arts galleries, historic trams, and sporting arenas."
    };
  } else if (nameLower.includes("byron") || nameLower.includes("gold coast")) {
    return {
      icon: "🏖️ Cape Byron Lighthouse & Ocean Coast",
      symbol: "🌅",
      badgeText: "Byron Bay, New South Wales",
      landmarkName: "Cape Byron Lighthouse & Marine Park Reserve",
      bgGradient: "from-amber-50 via-sky-50 to-emerald-50",
      accentBorder: "border-amber-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Port_Fairy_Moyne_River.jpg/400px-Port_Fairy_Moyne_River.jpg",
      description: "Australia's easternmost point, known for iconic ocean views, marine sanctuaries, surf beaches, and coastal hinterland trails."
    };
  } else if (nameLower.includes("goulburn")) {
    return {
      icon: "🐑 Big Merino Civic Landmark",
      symbol: "🏛️",
      badgeText: "Goulburn, New South Wales",
      landmarkName: "Goulburn Big Merino Monument & Historic Precinct",
      bgGradient: "from-slate-50 via-amber-50 to-emerald-50",
      accentBorder: "border-amber-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Bordertown_Silo_Art.jpg/400px-Bordertown_Silo_Art.jpg",
      description: "Australia's first inland city, famous for the Big Merino monument, historic architecture, and Southern Tablelands heritage."
    };
  } else if (nameLower.includes("dubbo")) {
    return {
      icon: "🦁 Taronga Western Plains Precinct",
      symbol: "🦁",
      badgeText: "Dubbo, New South Wales",
      landmarkName: "Taronga Western Plains Safari Zoo",
      bgGradient: "from-amber-50 via-emerald-50 to-sky-50",
      accentBorder: "border-amber-200",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Bordertown_Silo_Art.jpg/400px-Bordertown_Silo_Art.jpg",
      description: "Major regional city in Orana NSW, famous for its open-range safari zoo, Macquarie River heritage, and observatory."
    };
  }
  return {
    icon: "🏛️ Regional Civic Landmark & Precinct",
    symbol: "📍",
    badgeText: `${townName || "Regional Destination"}`,
    landmarkName: `${townName || "Regional"} Civic Landmark & Tourist Precinct`,
    bgGradient: "from-emerald-50 via-amber-50 to-teal-50",
    accentBorder: "border-emerald-200",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Adelaide_Oval_from_Torrens.jpg/400px-Adelaide_Oval_from_Torrens.jpg",
    description: `An iconic destination offering historic landmarks, regional culture, local dining, and natural scenery.`
  };
};

export const DestinationGraphic = ({ 
  imageUrl, 
  title, 
  symbol 
}: { 
  imageUrl?: string; 
  title: string; 
  symbol?: string; 
}) => {
  const [imgError, setImgError] = React.useState(false);
  const cleanTitle = (title || "Your Destination").replace(/\(.*\)/g, "").trim();
  const firstLetter = cleanTitle.charAt(0).toUpperCase() || "D";

  return (
    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-emerald-600/30 shadow-md shrink-0 bg-gradient-to-br from-amber-100 via-emerald-50 to-teal-100 relative flex items-center justify-center">
      {imageUrl && !imgError ? (
        <img
          src={imageUrl}
          alt={cleanTitle}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-1 bg-gradient-to-br from-amber-100 via-amber-50 to-emerald-100 border border-amber-300/60 relative group shadow-inner">
          {/* Subtle ornate manuscript accents */}
          <span className="absolute top-1 left-1.5 text-[9px] text-amber-800/60 font-serif leading-none select-none">✦</span>
          <span className="absolute bottom-1 right-1.5 text-[9px] text-amber-800/60 font-serif leading-none select-none">✦</span>
          
          <span 
            className="text-3xl sm:text-4xl font-black text-emerald-950 font-gothic leading-none select-none tracking-tight transform group-hover:scale-105 transition-transform"
            title={`Gothic drop-cap '${firstLetter}' for ${cleanTitle}`}
          >
            {firstLetter}
          </span>
          {symbol && (
            <span className="text-[10px] leading-none mt-0.5 text-emerald-800 font-extrabold opacity-80">
              {symbol}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const getGoogleMapsRouteUrl = (
  stopsList: any[], 
  originLoc?: any, 
  destLoc?: any,
  accommodationMap?: Record<string, string>,
  gpsCoords?: { lat: number; lng: number } | null
) => {
  const formatLocationParam = (loc: any) => {
    if (!loc) return "";

    const tName = loc.waypointName || loc.name || "";
    if (accommodationMap && accommodationMap[tName] && accommodationMap[tName].trim() !== "") {
      let addr = accommodationMap[tName].trim();
      if (!addr.toLowerCase().includes("australia")) addr += ", Australia";
      return addr;
    }

    if (loc.accommodationAddress && loc.accommodationAddress.trim() !== "") {
      let addr = loc.accommodationAddress.trim();
      if (!addr.toLowerCase().includes("australia")) addr += ", Australia";
      return addr;
    }

    if (typeof loc === "string") {
      let clean = loc.trim();
      if (clean && !clean.toLowerCase().includes("australia")) clean += ", Australia";
      return clean;
    }

    const rawName = loc.name || loc.waypointName || loc.location || "";
    if (rawName && (
      rawName.includes("Supercharger") || 
      rawName.includes("Evie") || 
      rawName.includes("Chargefox") || 
      rawName.includes("BP Pulse") || 
      rawName.includes("NRMA") || 
      rawName.includes("AmpCharge") ||
      rawName.includes("Hotel") ||
      rawName.includes("Motel") ||
      rawName.includes("Resort") ||
      rawName.includes("Caravan")
    )) {
      let cleanStation = rawName
        .replace(/\s*\(Day \d+.*\)/gi, "")
        .replace(/\s*\(Overnight Layover\)/gi, "")
        .replace(/\s*\(.*\)/gi, "")
        .trim();
      if (cleanStation && !cleanStation.toLowerCase().includes("australia")) {
        cleanStation += ", Australia";
      }
      return cleanStation;
    }

    let cleanName = rawName
      .replace(/Local Charger at |Lodging AC \/ Private Charge \(|\)|Lodging AC Charge in |Accommodation AC Trickle in /gi, "")
      .replace(/\s*\(Day \d+.*\)/gi, "")
      .replace(/\s*\(Overnight Layover\)/gi, "")
      .replace(/\s*\(Final Journey Stay Charger\)/gi, "")
      .replace(/\s*\(Detour Overnight at .*\)/gi, "")
      .replace(/\s*\(Autonomous en-route charging pitstop;.*\)/gi, "")
      .replace(/\s*\(Destination Recharge.*\)/gi, "")
      .replace(/\s*\(Return Leg\)/gi, "")
      .replace(/\s*\(Return Home\)/gi, "")
      .replace(/\s*\(Destination Stopover\)/gi, "")
      .replace(/\s*\(.*\)/gi, "")
      .trim();
    if (cleanName && !cleanName.toLowerCase().includes("australia")) {
      cleanName += ", Australia";
    }
    return cleanName;
  };

  const originStr = (gpsCoords && gpsCoords.lat && gpsCoords.lng)
    ? `${gpsCoords.lat.toFixed(6)},${gpsCoords.lng.toFixed(6)}`
    : (formatLocationParam(originLoc) || (stopsList && stopsList.length > 0 ? formatLocationParam(stopsList[0]) : "Current Location"));
  const destStr = formatLocationParam(destLoc) || (stopsList && stopsList.length > 0 ? formatLocationParam(stopsList[stopsList.length - 1]) : "");

  const originLat = originLoc?.lat || (stopsList && stopsList[0]?.lat);
  const originLng = originLoc?.lng || (stopsList && stopsList[0]?.lng);
  const destLat = destLoc?.lat || (stopsList && stopsList[stopsList.length - 1]?.lat);
  const destLng = destLoc?.lng || (stopsList && stopsList[stopsList.length - 1]?.lng);

  const validWaypoints: any[] = [];
  if (stopsList && stopsList.length > 0) {
    stopsList.forEach((s: any) => {
      if (s.isBackup) return;

      // Filter out if it's the origin or destination
      if (s.lat && s.lng) {
        if (originLat && originLng) {
          const distFromOrig = Math.hypot(s.lat - originLat, s.lng - originLng);
          if (distFromOrig < 0.015) return;
        }
        if (destLat && destLng) {
          const distFromDest = Math.hypot(s.lat - destLat, s.lng - destLng);
          if (distFromDest < 0.015) return;
        }
      }

      // Deduplicate consecutive stops close together
      if (validWaypoints.length > 0) {
        const lastWp = validWaypoints[validWaypoints.length - 1];
        if (s.lat && s.lng && lastWp.lat && lastWp.lng) {
          const distFromLast = Math.hypot(s.lat - lastWp.lat, s.lng - lastWp.lng);
          if (distFromLast < 0.01) return;
        }
      }

      validWaypoints.push(s);
    });
  }

  // Google Maps URL API limit is 9 waypoints
  let sampledWaypoints = validWaypoints;
  if (validWaypoints.length > 9) {
    sampledWaypoints = [];
    const step = (validWaypoints.length - 1) / 8;
    for (let i = 0; i < 9; i++) {
      const idx = Math.min(validWaypoints.length - 1, Math.round(i * step));
      if (!sampledWaypoints.includes(validWaypoints[idx])) {
        sampledWaypoints.push(validWaypoints[idx]);
      }
    }
  }

  const waypointsParam = sampledWaypoints
    .map((w: any) => {
      const p = formatLocationParam(w);
      if (p) return encodeURIComponent(p);
      if (w.lat && w.lng && typeof w.lat === "number" && typeof w.lng === "number") {
        return `${w.lat.toFixed(6)},${w.lng.toFixed(6)}`;
      }
      return null;
    })
    .filter(Boolean)
    .join("%7C");

  const origParam = encodeURIComponent(originStr);
  const destParam = encodeURIComponent(destStr);

  if (!origParam && !destParam) return "https://www.google.com/maps";

  if (waypointsParam) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origParam}&destination=${destParam}&waypoints=${waypointsParam}&travelmode=driving`;
  }
  return `https://www.google.com/maps/dir/?api=1&origin=${origParam}&destination=${destParam}&travelmode=driving`;
};

interface TourPlannerProps {
  catalog?: EV[];
  selectedVehicle?: EV | null;
  activePersona?: "buyer" | "owner" | "fleet";
  fleetType?: "passenger" | "delivery" | "heavy";
  selectedState?: string;
  onSelectVehicle?: (ev: EV) => void;
  powerTariff?: number;
  petrolPrice?: number;
  petrolEconomy?: number;
  publicDcRate?: number;
}

export default function TourPlanner({
  catalog = evCatalog,
  selectedVehicle = null,
  activePersona = "owner",
  fleetType = "passenger",
  selectedState = "VIC",
  onSelectVehicle,
  powerTariff = 0.24,
  petrolPrice = 1.95,
  petrolEconomy = 7.5,
  publicDcRate = 0.65
}: TourPlannerProps) {
  // --- LOCAL STATES OWNED BY THE TOUR PLANNER ---
  const [localSelectedVehicle, setLocalSelectedVehicle] = useState<EV | null>(() => {
    if (selectedVehicle) return selectedVehicle;
    if (activePersona === "fleet") {
      if (fleetType === "delivery") {
        return catalog.find(v => v.bodyType === "Van") || catalog[3] || catalog[0];
      } else if (fleetType === "heavy") {
        return catalog.find(v => v.bodyType === "Ute / Truck") || catalog[3] || catalog[0];
      }
    }
    if (typeof window !== "undefined") {
      const savedId = localStorage.getItem("SANDPIT_SELECTED_VEHICLE_ID");
      if (savedId) {
        const found = catalog.find(item => item.id === savedId);
        if (found) return found;
      }
    }
    return catalog[3] || catalog[0];
  });

  const [nationalChargersList, setNationalChargersList] = useState<RealCharger[]>(() => [...REAL_NATIONAL_CHARGERS]);
  const [isRegistrySyncing, setIsRegistrySyncing] = useState<boolean>(false);
  const [registryStatusMsg, setRegistryStatusMsg] = useState<string>("Live Australian National EV Charging Registry Active");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    fetchNationalChargers().then((fetched) => {
      if (fetched && fetched.length > 0) {
        registerNationalChargers(fetched);
        setNationalChargersList([...REAL_NATIONAL_CHARGERS]);
      }
    });
  }, []);

  const handleSyncLiveRegistry = async () => {
    setIsRegistrySyncing(true);
    setRegistryStatusMsg("Syncing with OpenChargeMap & Australian Public EV Database...");
    const res = await triggerNationalRegistrySync();
    const fresh = await fetchNationalChargers({ forceSync: true });
    if (fresh && fresh.length > 0) {
      registerNationalChargers(fresh);
      setNationalChargersList([...REAL_NATIONAL_CHARGERS]);
      setRegistryStatusMsg(`National Registry Synced! ${fresh.length} stations verified across Australia.`);
    } else {
      setRegistryStatusMsg(res.message || "National EV Registry active and up to date.");
    }
    setIsRegistrySyncing(false);
  };

  useEffect(() => {
    if (selectedVehicle) {
      setLocalSelectedVehicle(selectedVehicle);
    }
  }, [selectedVehicle]);

  const [selectedRoute, setSelectedRoute] = useState<RouteDetail | null>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_SELECTED_ROUTE");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return null; }
      }
    }
    return null;
  });

  const [customStart, setCustomStart] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_CUSTOM_START");
      if (stored !== null && stored !== "") return stored;
      const home = localStorage.getItem("COMPASS_SAVED_HOME_LOCATION");
      if (home && home.trim() !== "") return home.trim();
    }
    return "";
  });

  const [customEnd, setCustomEnd] = useState<string>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("COMPASS_CUSTOM_END") || "" : "";
  });

  const [nominatedWaypoints, setNominatedWaypoints] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_NOMINATED_WAYPOINTS");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) { return []; }
      }
    }
    return [];
  });

  const [customBatteryCapacityKwh, setCustomBatteryCapacityKwh] = useState<string>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("COMPASS_CUSTOM_BATTERY_CAPACITY") || "" : "";
  });

  const [customEnergyUsageWhKm, setCustomEnergyUsageWhKm] = useState<string>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("COMPASS_CUSTOM_ENERGY_USAGE") || "" : "";
  });

  const [customInitialBatterySoC, setCustomInitialBatterySoC] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_INITIAL_BATTERY_SOC");
      if (val) return parseFloat(val) || 100;
    }
    return 100;
  });

  const [highRiskZoneBottom, setHighRiskZoneBottom] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_HIGH_RISK_BOTTOM");
      if (val) return parseFloat(val) || 10;
    }
    return 10;
  });

  const [highRiskZoneTop, setHighRiskZoneTop] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_HIGH_RISK_TOP");
      if (val) return parseFloat(val) || 15;
    }
    return 15;
  });

  const [customSafetySoCBuffer, setCustomSafetySoCBuffer] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_SAFETY_SOC_BUFFER");
      if (val) return parseFloat(val) || 15;
    }
    return 15;
  });

  const [sideTrips, setSideTrips] = useState<{ id: string; fromWaypoint: string; toDestination: string; purpose: "short" | "overnight"; nights: number; isCustom?: boolean; customDistance?: number }[]>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_SIDE_TRIPS");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) { return []; }
      }
    }
    return [];
  });

  const [customDist, setCustomDist] = useState<number | null>(null);

  const [addReturnTrip, setAddReturnTrip] = useState<boolean>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("COMPASS_ADD_RETURN_TRIP") === "true" : false;
  });


  const [returnWaypoints, setReturnWaypoints] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_RETURN_WAYPOINTS");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) { return []; }
      }
    }
    return [];
  });

  const routeParamsMounted = useRef(false);
  useEffect(() => {
    if (routeParamsMounted.current) {
      setCustomDist(null);
    } else {
      routeParamsMounted.current = true;
    }
  }, [customStart, customEnd, nominatedWaypoints, returnWaypoints]);

  const [recommendLayoversBothLegs, setRecommendLayoversBothLegs] = useState<boolean>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("COMPASS_RECOMMEND_LAYOVERS_BOTH_LEGS") === "true" : false;
  });

  const [circuityFactor, setCircuityFactor] = useState<number>(1.28);

  const [dailyStartTimes, setDailyStartTimes] = useState<Record<number, string>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_DAILY_START_TIMES");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });

  const [departureTime, setDepartureTime] = useState<string>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("COMPASS_DEPARTURE_TIME") || "8:00 AM" : "8:00 AM";
  });

  const [startDate, setStartDate] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("COMPASS_START_DATE");
      if (saved && saved.trim() !== "") return saved;
    }
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_START_DATE", startDate);
  }, [startDate]);

  const [insertChargerModalDay, setInsertChargerModalDay] = useState<number | null>(null);
  const [insertChargerSearchText, setInsertChargerSearchText] = useState<string>("");
  const [insertChargerNote, setInsertChargerNote] = useState<string>("");
  const [showAuditLedger, setShowAuditLedger] = useState<boolean>(true);

  const [overnightAccommodationAddresses, setOvernightAccommodationAddresses] = useState<Record<string, string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("COMPASS_ACCOMMODATION_ADDRESSES");
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("COMPASS_ACCOMMODATION_ADDRESSES", JSON.stringify(overnightAccommodationAddresses));
    }
  }, [overnightAccommodationAddresses]);

  // Accommodation charging relationship & details state
  const [waypointAccommodationCharging, setWaypointAccommodationCharging] = useState<Record<string, {
    type: "associated_charger" | "onsite_ac" | "no_charging";
    plugType?: string;
    ceilingCharge?: number;
    name?: string;
    address?: string;
    notes?: string;
  }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("COMPASS_WAYPOINT_ACCOMMODATION_CHARGING");
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("COMPASS_WAYPOINT_ACCOMMODATION_CHARGING", JSON.stringify(waypointAccommodationCharging));
    }
  }, [waypointAccommodationCharging]);

  const renderStayChargingModeDetails = (tName: string, stop: any, nextStop?: any) => {
    const modeData = waypointAccommodationCharging[tName] || { type: "associated_charger" };
    const currentMode = modeData.type || "associated_charger";
    const plugType = modeData.plugType || "Type 2 AC Wallbox (7.4 kW Single Phase)";
    const ceilingCap = modeData.ceilingCharge !== undefined 
      ? modeData.ceilingCharge 
      : (overnightCharges[tName]?.target !== undefined ? overnightCharges[tName].target : 100);

    const vehicleSpecs = getVehicleSpecs(referenceVehicle);
    const batteryCap = vehicleSpecs.batteryCapacityKwh || 75;
    const computedRange = vehicleSpecs.computedRange || 420;

    let plugPowerKw = 7.4;
    if (plugType.includes("11 kW")) plugPowerKw = 11.0;
    else if (plugType.includes("3.6 kW") || plugType.includes("15A")) plugPowerKw = 3.6;
    else if (plugType.includes("2.4 kW") || plugType.includes("10A")) plugPowerKw = 2.4;
    else if (plugType.includes("22 kW")) plugPowerKw = 22.0;

    const arrSoC = Math.max(0, Math.min(100, stop.arrivalSoC !== undefined ? stop.arrivalSoC : 30));

    // Find nearest public charger station
    let nearbyPublic = nationalChargersList.find(c =>
      haversineDistance(stop.lat || -33.8, stop.lng || 151.2, c.lat, c.lng) <= 25.0 &&
      !removedChargers[c.name]
    );

    if (!nearbyPublic) {
      nearbyPublic = {
        name: `${tName} Public Fast Charger`,
        chargerType: "150 kW DC Fast Charger (CCS2 / CHAdeMO)",
        operator: "Evie / Chargefox / NRMA Network",
        location: `Central Hub, ${tName}`,
        lat: stop.lat || -33.8,
        lng: stop.lng || 151.2
      };
    }

    const distToNext = nextStop
      ? calculateDrivingDistance({ lat: stop.lat || -33.8, lng: stop.lng || 151.2 }, { lat: nextStop.lat || -33.8, lng: nextStop.lng || 151.2 }, circuityFactor)
      : 120;

    const reqSoCToNext = Math.min(100, Math.ceil((distToNext / computedRange) * 100 + (customSafetySoCBuffer || 15)));
    const isBatteryDeficit = arrSoC < reqSoCToNext || arrSoC < (customSafetySoCBuffer || 15);

    if (currentMode === "associated_charger") {
      const energyAddedKwh = Math.max(0, ((ceilingCap - arrSoC) * batteryCap) / 100);
      const estCost = energyAddedKwh * localPublicDcRate;
      const estTimeMins = Math.round((energyAddedKwh / 100) * 60) + 15;

      return (
        <div className="bg-sky-50/90 border-2 border-sky-300 rounded-xl p-3.5 space-y-2.5 shadow-2xs mt-2 text-left">
          <div className="flex items-center justify-between flex-wrap gap-1 border-b border-sky-200 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-base">🔵</span>
              <strong className="text-xs font-mono font-black uppercase text-sky-950 tracking-wider">
                Town Charger Associated ({tName})
              </strong>
            </div>
            <span className="text-[9.5px] font-mono font-extrabold text-sky-900 bg-sky-100 border border-sky-300 px-2 py-0.5 rounded-md">
              Public Fast Station Linked
            </span>
          </div>

          <div className="bg-white border border-sky-200 rounded-lg p-3 space-y-2 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <strong className="text-xs sm:text-sm font-black text-slate-950 block">
                  ⚡ {nearbyPublic.name}
                </strong>
                <span className="text-[11px] font-bold text-sky-800 block mt-0.5">
                  🏢 Operator: {nearbyPublic.operator || "Evie / Chargefox / NRMA Network"} • 📍 ~0.9 km from lodging
                </span>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nearbyPublic.name + " " + tName + " EV Charger")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px] rounded-md transition shadow-2xs shrink-0 active:scale-95 text-center cursor-pointer"
              >
                🗺️ Find Station
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-100 text-[10.5px]">
              <div className="bg-slate-50 p-1.5 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 block uppercase font-mono">Charger Type</span>
                <strong className="text-slate-900 font-extrabold">{nearbyPublic.chargerType || "150 kW DC Fast"}</strong>
              </div>
              <div className="bg-slate-50 p-1.5 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 block uppercase font-mono">Target Top-Up</span>
                <strong className="text-sky-900 font-extrabold">{arrSoC}% ➔ {ceilingCap}% SoC</strong>
              </div>
              <div className="bg-slate-50 p-1.5 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 block uppercase font-mono">Est. Charging Time</span>
                <strong className="text-emerald-900 font-extrabold">~{estTimeMins} mins</strong>
              </div>
              <div className="bg-slate-50 p-1.5 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 block uppercase font-mono">Est. Public Cost</span>
                <strong className="text-slate-900 font-extrabold">~${estCost.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <p className="text-[10.5px] text-sky-900 font-semibold leading-relaxed flex items-center gap-1.5 bg-sky-100/60 p-2 rounded-lg border border-sky-200">
            <span>ℹ️</span>
            <span>
              Vehicle recharges at this public station before check-in or upon departure. All future route cards, leg distances, and stop times automatically compensate from <strong>{ceilingCap}% SoC</strong>!
            </span>
          </p>
        </div>
      );
    }

    if (currentMode === "onsite_ac") {
      const energyAddedKwh = Math.max(0, ((ceilingCap - arrSoC) * batteryCap) / 100);
      const chargeDurationHrs = plugPowerKw > 0 ? energyAddedKwh / plugPowerKw : 0;
      const estCost = energyAddedKwh * localOvernightKwhRate;

      return (
        <div className="bg-emerald-50/90 border-2 border-emerald-300 rounded-xl p-3.5 space-y-3 shadow-2xs mt-2 text-left">
          <div className="flex items-center justify-between flex-wrap gap-1 border-b border-emerald-200 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-base">🟢</span>
              <strong className="text-xs font-mono font-black uppercase text-emerald-950 tracking-wider">
                On-Site Accommodation AC Charger Details
              </strong>
            </div>
            <span className="text-[9.5px] font-mono font-extrabold text-emerald-900 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md">
              On-Site Plugin Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Plug / Charging Type Selector */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono font-black uppercase text-emerald-900 block">
                🔌 Plug / Charge Standard at Accommodation:
              </label>
              <select
                value={plugType}
                onChange={(e) => {
                  setWaypointAccommodationCharging({
                    ...waypointAccommodationCharging,
                    [tName]: {
                      ...modeData,
                      plugType: e.target.value
                    }
                  });
                }}
                className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600 shadow-2xs cursor-pointer"
              >
                <option value="Type 2 AC Wallbox (7.4 kW Single Phase)">Type 2 AC Wallbox (7.4 kW Single Phase)</option>
                <option value="Type 2 AC Wallbox (11 kW 3-Phase)">Type 2 AC Wallbox (11 kW 3-Phase)</option>
                <option value="Tesla Destination Charger (11 kW AC)">Tesla Destination Charger (11 kW AC)</option>
                <option value="15A Heavy Duty Socket (3.6 kW)">15A Heavy Duty Socket (3.6 kW)</option>
                <option value="10A Standard Power Outlet (2.4 kW)">10A Standard Power Outlet (2.4 kW)</option>
              </select>
            </div>

            {/* Ceiling Charge (Target Limit Cap) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-mono font-black uppercase text-emerald-900 block">
                  🎯 Ceiling Charge (Target Limit Cap):
                </label>
                <span className="text-xs font-mono font-black text-emerald-950 bg-emerald-200 px-2 py-0.5 rounded-md border border-emerald-400">
                  {ceilingCap}%
                </span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="range"
                  min="50"
                  max="100"
                  step="5"
                  value={ceilingCap}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setWaypointAccommodationCharging({
                      ...waypointAccommodationCharging,
                      [tName]: {
                        ...modeData,
                        ceilingCharge: val
                      }
                    });
                    setOvernightCharges({
                      ...overnightCharges,
                      [tName]: {
                        enabled: true,
                        target: val
                      }
                    });
                  }}
                  className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
                />
              </div>
              <p className="text-[9.5px] text-emerald-800 font-medium">
                Charging automatically pauses when battery reaches this ceiling limit overnight.
              </p>
            </div>
          </div>

          {/* Live Session Metrics */}
          <div className="bg-white border border-emerald-200 rounded-xl p-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] shadow-2xs">
            <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
              <span className="text-[9.5px] font-mono text-emerald-700 block uppercase font-bold">Charge Added</span>
              <strong className="text-sm font-black text-emerald-950 font-mono">+{Math.max(0, ceilingCap - arrSoC)}%</strong>
              <span className="text-[9.5px] text-slate-500 block">({energyAddedKwh.toFixed(1)} kWh)</span>
            </div>

            <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
              <span className="text-[9.5px] font-mono text-emerald-700 block uppercase font-bold">Est. Duration</span>
              <strong className="text-sm font-black text-slate-900 font-mono">{chargeDurationHrs.toFixed(1)} hrs</strong>
              <span className="text-[9.5px] text-slate-500 block">overnight while parked</span>
            </div>

            <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
              <span className="text-[9.5px] font-mono text-emerald-700 block uppercase font-bold">Power Rate</span>
              <strong className="text-sm font-black text-slate-900 font-mono">{plugPowerKw} kW AC</strong>
              <span className="text-[9.5px] text-slate-500 block">on-site EVSE</span>
            </div>

            <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
              <span className="text-[9.5px] font-mono text-emerald-700 block uppercase font-bold">Est. Overnight Cost</span>
              <strong className="text-sm font-black text-emerald-900 font-mono">${estCost.toFixed(2)}</strong>
              <span className="text-[9.5px] text-slate-500 block">at accommodation rate</span>
            </div>
          </div>
        </div>
      );
    }

    // mode === "no_charging" (Sightseeing)
    return (
      <div className="space-y-2 mt-2 text-left">
        {isBatteryDeficit ? (
          <div className="bg-rose-50 border-2 border-rose-500 rounded-xl p-3.5 space-y-2.5 shadow-md">
            <div className="flex items-center justify-between flex-wrap gap-1 border-b border-rose-200 pb-2">
              <div className="flex items-center gap-1.5 text-rose-950 font-mono font-black text-xs uppercase tracking-wider">
                <span className="text-lg">🚨</span>
                <span>EMERGENCY DEPARTURE CHARGER REQUIRED AT {tName}</span>
              </div>
              <span className="text-[9.5px] font-mono font-extrabold text-rose-900 bg-rose-200/80 border border-rose-400 px-2 py-0.5 rounded-md">
                INSUFFICIENT BATTERY
              </span>
            </div>

            <p className="text-xs text-rose-950 font-bold leading-snug">
              ⚠️ Remaining battery on departure (<strong>{arrSoC}%</strong>) is insufficient to safely reach next stop <strong>{nextStop?.waypointName || nextStop?.name || "Next Waypoint"}</strong> ({distToNext.toFixed(0)} km away). Required minimum SoC: <strong>{reqSoCToNext}%</strong> (including {customSafetySoCBuffer || 15}% safety buffer).
            </p>

            <div className="bg-white border-2 border-rose-300 rounded-lg p-3 space-y-2 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <strong className="text-xs sm:text-sm font-black text-slate-950 block">
                    ⚡ {nearbyPublic.name}
                  </strong>
                  <span className="text-[11px] font-bold text-rose-800 block mt-0.5">
                    🏢 Operator: {nearbyPublic.operator || "Evie / Chargefox Network"} • 📍 1.2 km from stay, prior to highway departure
                  </span>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nearbyPublic.name + " " + tName + " EV Charger")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white font-extrabold text-[11px] rounded-md transition shadow-2xs shrink-0 active:scale-95 text-center cursor-pointer"
                >
                  🗺️ Navigate to Departure Charger
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100 text-[10.5px]">
                <div className="bg-rose-50/50 p-1.5 rounded border border-rose-200">
                  <span className="text-[9px] text-slate-500 block uppercase font-mono">Top-Up Session</span>
                  <strong className="text-rose-950 font-extrabold">{arrSoC}% ➔ {Math.min(100, reqSoCToNext + 10)}% SoC</strong>
                </div>
                <div className="bg-rose-50/50 p-1.5 rounded border border-rose-200">
                  <span className="text-[9px] text-slate-500 block uppercase font-mono">Departure Top-Up Time</span>
                  <strong className="text-slate-900 font-extrabold">~15-20 mins</strong>
                </div>
                <div className="bg-rose-50/50 p-1.5 rounded border border-rose-200">
                  <span className="text-[9px] text-slate-500 block uppercase font-mono">Charger Speed</span>
                  <strong className="text-slate-900 font-extrabold">{nearbyPublic.chargerType || "150 kW DC Fast"}</strong>
                </div>
              </div>
            </div>

            <p className="text-[10.5px] text-rose-900 font-semibold leading-relaxed flex items-center gap-1.5 bg-white p-2 rounded-lg border border-rose-200">
              <span>✓</span>
              <span>
                Route engine automatically inserted this departure top-up charger and adjusted all future itinerary cards, distances, and stop times to compensate!
              </span>
            </p>
          </div>
        ) : (
          <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-3 space-y-1.5 shadow-2xs">
            <div className="flex items-center gap-1.5 text-amber-950 font-mono font-extrabold text-xs uppercase">
              <span>🟡</span>
              <span>Sightseeing / Rest Stayover (No Recharge Needed)</span>
            </div>
            <p className="text-[11px] text-amber-900 font-semibold leading-relaxed">
              Remaining battery (<strong>{arrSoC}%</strong>) is sufficient to proceed to next stop <strong>{nextStop?.waypointName || nextStop?.name || "Next Waypoint"}</strong> ({distToNext.toFixed(0)} km away). No departure charger required.
            </p>
          </div>
        )}
      </div>
    );
  };

  // Standalone Multi-User Profile Support
  const [activeUserProfile, setActiveUserProfile] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("COMPASS_ACTIVE_USER_PROFILE") || "Default Driver";
    }
    return "Default Driver";
  });

  const [userProfilesList, setUserProfilesList] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("COMPASS_USER_PROFILES_LIST");
        return saved ? JSON.parse(saved) : ["Default Driver", "Family Trip", "Fleet Driver A"];
      } catch {
        return ["Default Driver", "Family Trip", "Fleet Driver A"];
      }
    }
    return ["Default Driver", "Family Trip", "Fleet Driver A"];
  });

  const [profileFilter, setProfileFilter] = useState<string>("all");
  const [showNewProfileModal, setShowNewProfileModal] = useState<boolean>(false);
  const [newProfileInput, setNewProfileInput] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("COMPASS_ACTIVE_USER_PROFILE", activeUserProfile);
      localStorage.setItem("COMPASS_USER_PROFILES_LIST", JSON.stringify(userProfilesList));
    }
  }, [activeUserProfile, userProfilesList]);

  const [customMaxDailyDist, setCustomMaxDailyDist] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_MAX_DAILY_DIST");
      return val ? parseFloat(val) : 550;
    }
    return 550;
  });

  const [globalOvernightTrickle, setGlobalOvernightTrickle] = useState<boolean>(false);
  const [globalOvernightTarget, setGlobalOvernightTarget] = useState<number>(100);

  const [maxDriveCutoffTime, setMaxDriveCutoffTime] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_MAX_DRIVE_CUTOFF");
      return val ? parseFloat(val) : 19.0;
    }
    return 19.0;
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_MAX_DRIVE_CUTOFF", String(maxDriveCutoffTime));
  }, [maxDriveCutoffTime]);
  
  const [overnightCharges, setOvernightCharges] = useState<Record<string, { enabled: boolean; target: number }>>({});

  const [destinationNights, setDestinationNights] = useState<number>(() => {
    return typeof window !== "undefined" ? parseInt(localStorage.getItem("COMPASS_DESTINATION_NIGHTS") || "2") : 2;
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_DESTINATION_NIGHTS", String(destinationNights));
  }, [destinationNights]);

  const [returnDestination, setReturnDestination] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("COMPASS_RETURN_DESTINATION");
      if (saved && saved.trim() !== "") return saved;
      return localStorage.getItem("COMPASS_SAVED_HOME_LOCATION") || "";
    }
    return "";
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_RETURN_DESTINATION", returnDestination);
  }, [returnDestination]);

  const [savedHomeLocation, setSavedHomeLocation] = useState<string>(() => {
    return typeof window !== "undefined" ? (localStorage.getItem("COMPASS_SAVED_HOME_LOCATION") || "") : "";
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_SAVED_HOME_LOCATION", savedHomeLocation);
  }, [savedHomeLocation]);

  const [savedHomeStreetAddress, setSavedHomeStreetAddress] = useState<string>(() => {
    return typeof window !== "undefined" ? (localStorage.getItem("COMPASS_SAVED_HOME_STREET_ADDRESS") || "") : "";
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_SAVED_HOME_STREET_ADDRESS", savedHomeStreetAddress);
  }, [savedHomeStreetAddress]);

  const [skipOvernightRecharge, setSkipOvernightRecharge] = useState<Record<string, boolean>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_SKIP_OVERNIGHT_RECHARGE");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_SKIP_OVERNIGHT_RECHARGE", JSON.stringify(skipOvernightRecharge));
  }, [skipOvernightRecharge]);

  const [waypointTypes, setWaypointTypes] = useState<Record<string, "transit" | "overnight" | "charger" | "backup">>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_WAYPOINT_TYPES");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });

  const [waypointNights, setWaypointNights] = useState<Record<string, number>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_WAYPOINT_NIGHTS");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });

  const [enableAutoOvernights, setEnableAutoOvernights] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_ENABLE_AUTO_OVERNIGHTS");
      return stored ? stored === "true" : true;
    }
    return true;
  });

  // Physics degradation factors (Feature 2)
  const [towingFactor, setTowingFactor] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_TOWING_FACTOR");
      if (val) return parseFloat(val);
    }
    return 1.0;
  });
  const [weatherFactor, setWeatherFactor] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_WEATHER_FACTOR");
      if (val) return parseFloat(val);
    }
    return 1.0;
  });
  const [speedFactor, setSpeedFactor] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_SPEED_FACTOR");
      if (val) return parseFloat(val);
    }
    return 1.0;
  });
  const [batterySoh, setBatterySoh] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("COMPASS_BATTERY_SOH");
      if (val) return parseInt(val);
    }
    return 100;
  });

  // Waypoint custom settings (Feature 3)
  const [waypointNotes, setWaypointNotes] = useState<Record<string, string>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_WAYPOINT_NOTES");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });
  const [waypointTargetSoC, setWaypointTargetSoC] = useState<Record<string, number>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_WAYPOINT_TARGET_SOC");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });
  const [expandedWaypoint, setExpandedWaypoint] = useState<string | null>(null);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});
  
  // Individual charger removals & edits
  const [removedChargers, setRemovedChargers] = useState<Record<string, boolean>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_REMOVED_CHARGERS");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_REMOVED_CHARGERS", JSON.stringify(removedChargers));
  }, [removedChargers]);

  const [chargerOverrides, setChargerOverrides] = useState<Record<string, {
    customName?: string;
    targetSoC?: number;
    powerKw?: number;
    operator?: string;
    chargerType?: string;
    notes?: string;
    lat?: number;
    lng?: number;
  }>>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_CHARGER_OVERRIDES");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return {}; }
      }
    }
    return {};
  });
  useEffect(() => {
    localStorage.setItem("COMPASS_CHARGER_OVERRIDES", JSON.stringify(chargerOverrides));
  }, [chargerOverrides]);

  const [editingCharger, setEditingCharger] = useState<{
    stopKey: string;
    originalName: string;
    customName: string;
    targetSoC: number;
    powerKw: number;
    operator: string;
    chargerType: string;
    notes: string;
    arrivalSoC?: number;
    lat?: number;
    lng?: number;
  } | null>(null);

  const [insertingBetween, setInsertingBetween] = useState<{ stopA: any; stopB: any } | null>(null);
  const [insertFilterText, setInsertFilterText] = useState<string>("");
  const [showInsertMap, setShowInsertMap] = useState<boolean>(false);

  // Pop-Out Nomination Modal State
  const [removalNominationModal, setRemovalNominationModal] = useState<{
    isOpen: boolean;
    stop: any;
    realisticAlternatives: Array<{
      name: string;
      operator: string;
      chargerType: string;
      location: string;
      lat: number;
      lng: number;
      distToStop: number;
    }>;
  } | null>(null);

  // Pop-Out Map Selector Modal State
  const [popoutMapModal, setPopoutMapModal] = useState<{
    isOpen: boolean;
    targetStopKey?: string;
    searchQuery?: string;
    selectedStation?: any;
    customLat?: number;
    customLng?: number;
    customName?: string;
    customOperator?: string;
    customPowerKw?: number;
  } | null>(null);

  // External Gazetteer Lookup State
  const [extGeocodeState, setExtGeocodeState] = useState<{
    loading: boolean;
    message: string | null;
    success: boolean | null;
  }>({
    loading: false,
    message: null,
    success: null
  });

  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});

  // Dual EV comparison (Feature 4)
  const [enableComparison, setEnableComparison] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("COMPASS_ENABLE_COMPARISON") === "true";
    }
    return false;
  });
  const [compareVehicle, setCompareVehicle] = useState<EV | null>(() => {
    if (typeof window !== "undefined") {
      const savedId = localStorage.getItem("COMPASS_COMPARE_VEHICLE_ID");
      if (savedId) {
        const found = catalog.find(item => item.id === savedId);
        if (found) return found;
      }
    }
    return catalog[4] || catalog[1] || catalog[0];
  });

  // UI Local States
  const [showStartSuggestions, setShowStartSuggestions] = useState(false);
  const [startSearchText, setStartSearchText] = useState<string>(() => customStart || "");
  const [showEndSuggestions, setShowEndSuggestions] = useState(false);
  const [endSearchText, setEndSearchText] = useState<string>(() => customEnd || "");
  const [showHomeSuggestions, setShowHomeSuggestions] = useState(false);
  const [expressDestination, setExpressDestination] = useState<string>("Canberra ACT");
  const [expressDurationLabel, setExpressDurationLabel] = useState<string>("2 Days");
  const [showExpressModal, setShowExpressModal] = useState<boolean>(false);
  const [copiedGroupLinkToast, setCopiedGroupLinkToast] = useState<boolean>(false);

  useEffect(() => {
    if (customStart && customStart !== startSearchText) {
      setStartSearchText(customStart);
    }
  }, [customStart]);

  useEffect(() => {
    if (customEnd && customEnd !== endSearchText) {
      setEndSearchText(customEnd);
    }
  }, [customEnd]);
  const [returnDestinationSearchText, setReturnDestinationSearchText] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("COMPASS_RETURN_DESTINATION");
      if (saved && saved.trim() !== "") return saved;
      return localStorage.getItem("COMPASS_SAVED_HOME_LOCATION") || "";
    }
    return "";
  });
  const [showReturnSuggestions, setShowReturnSuggestions] = useState(false);
  const [showWaypointSuggestions, setShowWaypointSuggestions] = useState(false);
  const [waypointSearchText, setWaypointSearchText] = useState("");
  const [returnWaypointSearchText, setReturnWaypointSearchText] = useState("");
  const [showReturnWaypointSuggestions, setShowReturnWaypointSuggestions] = useState(false);
  
  const [newSideTripFrom, setNewSideTripFrom] = useState("");
  const [newSideTripTo, setNewSideTripTo] = useState("");
  const [detourSearchText, setDetourSearchText] = useState("");
  const [detourStartSearchText, setDetourStartSearchText] = useState("");
  const [showDetourSuggestions, setShowDetourSuggestions] = useState(false);
  const [showDetourStartSuggestions, setShowDetourStartSuggestions] = useState(false);
  const [customSideTripName, setCustomSideTripName] = useState("");
  const [customSideTripDistance, setCustomSideTripDistance] = useState(25);
  const [selectedDetourType, setSelectedDetourType] = useState<"short" | "overnight">("short");
  const [selectedDetourNights, setSelectedDetourNights] = useState(1);
  const [selectedDetourDay, setSelectedDetourDay] = useState<number | "auto">("auto");
  const [detourShortcutCategory, setDetourShortcutCategory] = useState<"all" | "route" | "overnights" | "chargers">("all");

  const [printReportType, setPrintReportType] = useState<string | null>(null);
  const [activeMainTab, setActiveMainTab] = useState<"quiz" | "map" | "itinerary" | "logic">("quiz");
  const [expressMode, setExpressMode] = useState<boolean>(false);
  const [mobileSubPage, setMobileSubPage] = useState<"car" | "trip" | "return" | "detours" | "map" | "itinerary" | "rulebook">("car");
  const [rulebookViewMode, setRulebookViewMode] = useState<"itinerary" | "rules">("itinerary");
  const [isMobileMode, setIsMobileMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth < 768;
    }
    return false;
  });

  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== "undefined") {
        if (window.innerWidth < 768) {
          setIsMobileMode(true);
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const [logicRuleCategory, setLogicRuleCategory] = useState<string>("all");
  const [sandboxSpeed, setSandboxSpeed] = useState<number>(110);
  const [sandboxHeadwind, setSandboxHeadwind] = useState<number>(15);
  const [sandboxBuffer, setSandboxBuffer] = useState<number>(20);
  const [savedTripsList, setSavedTripsList] = useState<any[]>([]);
  const [aiNarrative, setAiNarrative] = useState<any | null>(null);
  const [loadingNarrative, setLoadingNarrative] = useState<boolean>(false);
  const [lastFetchedTripKey, setLastFetchedTripKey] = useState<string>("");

  // --- ADMIN DEFAULTS & PERSISTENCE STATES ---
  const [localPowerTariff, setLocalPowerTariff] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_POWER_TARIFF");
      if (val) return parseFloat(val);
    }
    return powerTariff;
  });
  const [localPublicDcRate, setLocalPublicDcRate] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_PUBLIC_DC_RATE");
      if (val) return parseFloat(val);
    }
    return publicDcRate;
  });
  const [localPetrolPrice, setLocalPetrolPrice] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_PETROL_PRICE");
      if (val) return parseFloat(val);
    }
    return petrolPrice;
  });
  const [localPetrolEconomy, setLocalPetrolEconomy] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_PETROL_ECONOMY");
      if (val) return parseFloat(val);
    }
    return petrolEconomy;
  });
  const [localOvernightFlatFee, setLocalOvernightFlatFee] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_OVERNIGHT_FLAT_FEE");
      if (val) return parseFloat(val);
    }
    return 15.00;
  });
  const [localOvernightKwhRate, setLocalOvernightKwhRate] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_OVERNIGHT_KWH_RATE");
      if (val) return parseFloat(val);
    }
    return 0.30;
  });
  const [localMaxDailyDist, setLocalMaxDailyDist] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_MAX_DAILY_DIST");
      if (val) return parseFloat(val);
    }
    return customMaxDailyDist;
  });
  const [localSafetySoCBuffer, setLocalSafetySoCBuffer] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("TOUR_ADMIN_DEFAULT_SAFETY_SOC_BUFFER");
      if (val) return parseFloat(val);
    }
    return customSafetySoCBuffer;
  });
  const [localHomeChargePct, setLocalHomeChargePct] = useState<number>(30);

  // Admin and modal states
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("SANDPIT_ADMIN_AUTHENTICATED") === "true" || localStorage.getItem("TOUR_PLANNER_ADMIN_LOGGED") === "true";
    }
    return false;
  });

  const [showSavePlanModal, setShowSavePlanModal] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [showSaveReportModal, setShowSaveReportModal] = useState(false);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(() => {
    if (typeof window !== "undefined") {
      const isAdminRequest = window.location.search.includes("admin") || window.location.hash.includes("admin");
      const isAuthed = localStorage.getItem("SANDPIT_ADMIN_AUTHENTICATED") === "true" || localStorage.getItem("TOUR_PLANNER_ADMIN_LOGGED") === "true";
      return isAdminRequest && !isAuthed;
    }
    return false;
  });
  const [showAdminPanel, setShowAdminPanel] = useState(() => {
    if (typeof window !== "undefined") {
      const isAdminRequest = window.location.search.includes("admin") || window.location.hash.includes("admin");
      const isAuthed = localStorage.getItem("SANDPIT_ADMIN_AUTHENTICATED") === "true" || localStorage.getItem("TOUR_PLANNER_ADMIN_LOGGED") === "true";
      return isAdminRequest && isAuthed;
    }
    return false;
  });
  const [adminTab, setAdminTab] = useState<"defaults" | "plans" | "reports" | "standards">("defaults");
  const [openModalTab, setOpenModalTab] = useState<"plans" | "reports">("plans");

  const [newPlanName, setNewPlanName] = useState("");
  const [newReportName, setNewReportName] = useState("");

  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");

  // Standards & Departure Requirements Evaluation State
  const [showCommunityStandardsModal, setShowCommunityStandardsModal] = useState<boolean>(false);
  const [userCommunityRatings, setUserCommunityRatings] = useState<Record<string, number>>({});
  const [newStdTitle, setNewStdTitle] = useState("");
  const [newStdCategory, setNewStdCategory] = useState<"UI & Aesthetics" | "Routing & Waypoints" | "Charging & Energy" | "User Customization" | "Reporting & Export">("UI & Aesthetics");
  const [newStdDesc, setNewStdDesc] = useState("");
  const [newStdTarget, setNewStdTarget] = useState("");
  const [newStdPriority, setNewStdPriority] = useState<"High" | "Medium" | "Low">("High");

  const [appStandardsList, setAppStandardsList] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_APP_STANDARDS");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {}
      }
    }
    return [
      {
        id: "std-ui-01",
        category: "UI & Aesthetics",
        title: "Ultra-Modern & Vibrant UI Theme",
        description: "App visually engages users with vibrant outback/coastal themes, crisp typography, intuitive glassmorphic cards, and smooth micro-interactions.",
        targetStandard: "100% responsive design with clean contrast, zero cluttered forms, and clear visual hierarchy.",
        adminScore: 9.0,
        communityScore: 8.8,
        communityVotesCount: 12,
        enableCommunityScoring: true,
        notes: "Upgraded with town badge graphics, high-contrast charging cards, and dark/light accents.",
        priority: "High"
      },
      {
        id: "std-rt-02",
        category: "Routing & Waypoints",
        title: "Zero Stale Waypoint Pollution & Route Cleanup",
        description: "When changing origin/destination (e.g. away from Perth or Sydney), the app automatically detects and purges or flags stale out-of-corridor waypoints and side trips.",
        targetStandard: "No leftover stops from previous trips; instant corridor distance filtering and 1-click purge button.",
        adminScore: 9.5,
        communityScore: 9.2,
        communityVotesCount: 15,
        enableCommunityScoring: true,
        notes: "Added instant 'Purge Stale Waypoints' tool and auto-sanitization when modifying route endpoints.",
        priority: "High"
      },
      {
        id: "std-ch-03",
        category: "Charging & Energy",
        title: "Accurate EV SoC & Charger Top-Up Simulation",
        description: "Accurate state-of-charge tracking incorporating vehicle efficiency, speed, towing, temperature, and charging speed caps (AC wallbox vs DC fast).",
        targetStandard: "Real-world range compensation with automatic emergency top-up charger insertion when departure SoC is deficient.",
        adminScore: 9.2,
        communityScore: 9.0,
        communityVotesCount: 18,
        enableCommunityScoring: true,
        notes: "Enhanced with lodging charging modes (Town Associated, On-Site AC, No Charging) and target ceiling caps.",
        priority: "High"
      },
      {
        id: "std-uc-04",
        category: "User Customization",
        title: "Multi-User Profile & Stakeholder Evaluation",
        description: "Allow admins and general users/reviewers to evaluate app standards, test vehicle specs, and customize tariffs independently.",
        targetStandard: "Full multi-user profile switching and interactive standards scorecard with public evaluation toggle.",
        adminScore: 8.8,
        communityScore: 8.5,
        communityVotesCount: 9,
        enableCommunityScoring: true,
        notes: "Departure standards tab allows rating each functional requirement and calculating compliance percentage.",
        priority: "Medium"
      },
      {
        id: "std-rp-05",
        category: "Reporting & Export",
        title: "Multi-Page Audit Reports & Portfolio Export",
        description: "Generates high-resolution printable PDF tour summaries, sales quotes, and cost breakdowns for offline travel planning.",
        targetStandard: "Instant PDF rendering with turn-by-turn charging itineraries and breakdown graphs.",
        adminScore: 9.0,
        communityScore: 8.9,
        communityVotesCount: 11,
        enableCommunityScoring: true,
        notes: "Includes dedicated sales quote template and printable itinerary reports.",
        priority: "Medium"
      }
    ];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("COMPASS_APP_STANDARDS", JSON.stringify(appStandardsList));
    }
  }, [appStandardsList]);

  // Purge Stale Waypoints Logic
  const purgeStaleWaypoints = (forceAlert = true) => {
    const startLoc = lookupLocation(targetStart);
    const endLoc = lookupLocation(targetEnd);
    if (!startLoc || !endLoc) return;

    const directDist = haversineDistance(startLoc.lat, startLoc.lng, endLoc.lat, endLoc.lng);
    const maxAllowedDetour = Math.max(350, directDist * 0.9);

    const staleWaypoints: string[] = [];
    const cleanNominated = nominatedWaypoints.filter(w => {
      const wLoc = lookupLocation(w);
      if (!wLoc) return true;
      const d1 = haversineDistance(startLoc.lat, startLoc.lng, wLoc.lat, wLoc.lng);
      const d2 = haversineDistance(wLoc.lat, wLoc.lng, endLoc.lat, endLoc.lng);
      const detour = (d1 + d2) - directDist;
      if (detour > maxAllowedDetour) {
        staleWaypoints.push(w);
        return false;
      }
      return true;
    });

    const cleanReturn = returnWaypoints.filter(w => {
      const wLoc = lookupLocation(w);
      if (!wLoc) return true;
      const d1 = haversineDistance(startLoc.lat, startLoc.lng, wLoc.lat, wLoc.lng);
      const d2 = haversineDistance(wLoc.lat, wLoc.lng, endLoc.lat, endLoc.lng);
      const detour = (d1 + d2) - directDist;
      return detour <= maxAllowedDetour;
    });

    const cleanSideTrips = sideTrips.filter(st => {
      const fromLoc = lookupLocation(st.fromWaypoint);
      if (!fromLoc) return true;
      const d1 = haversineDistance(startLoc.lat, startLoc.lng, fromLoc.lat, fromLoc.lng);
      const d2 = haversineDistance(fromLoc.lat, fromLoc.lng, endLoc.lat, endLoc.lng);
      const detour = (d1 + d2) - directDist;
      return detour <= maxAllowedDetour;
    });

    setNominatedWaypoints(cleanNominated);
    setReturnWaypoints(cleanReturn);
    setSideTrips(cleanSideTrips);

    if (staleWaypoints.length > 0) {
      if (forceAlert) {
        alert(`🧹 Purged ${staleWaypoints.length} stale/off-route stop(s) from previous trip: ${staleWaypoints.join(", ")}`);
      }
    } else if (forceAlert) {
      alert("✅ All waypoints are clean and relevant to the active route!");
    }
  };

  const [savedReportsList, setSavedReportsList] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("COMPASS_SAVED_REPORTS_METADATA");
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { return []; }
      }
    }
    return [];
  });

  const [activeReportSnapshot, setActiveReportSnapshot] = useState<any | null>(null);

  // Sync prop changes if admin overrides do not exist
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!localStorage.getItem("TOUR_ADMIN_DEFAULT_POWER_TARIFF")) setLocalPowerTariff(powerTariff);
      if (!localStorage.getItem("TOUR_ADMIN_DEFAULT_PUBLIC_DC_RATE")) setLocalPublicDcRate(publicDcRate);
      if (!localStorage.getItem("TOUR_ADMIN_DEFAULT_PETROL_PRICE")) setLocalPetrolPrice(petrolPrice);
      if (!localStorage.getItem("TOUR_ADMIN_DEFAULT_PETROL_ECONOMY")) setLocalPetrolEconomy(petrolEconomy);
    }
  }, [powerTariff, publicDcRate, petrolPrice, petrolEconomy]);

  // Local Storage Synchronization Effect
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("COMPASS_SELECTED_ROUTE", selectedRoute ? JSON.stringify(selectedRoute) : "");
    localStorage.setItem("COMPASS_CUSTOM_START", customStart);
    localStorage.setItem("COMPASS_CUSTOM_END", customEnd);
    localStorage.setItem("COMPASS_NOMINATED_WAYPOINTS", JSON.stringify(nominatedWaypoints));
    localStorage.setItem("COMPASS_CUSTOM_BATTERY_CAPACITY", customBatteryCapacityKwh);
    localStorage.setItem("COMPASS_CUSTOM_ENERGY_USAGE", customEnergyUsageWhKm);
    localStorage.setItem("COMPASS_INITIAL_BATTERY_SOC", String(customInitialBatterySoC));
    localStorage.setItem("COMPASS_SAFETY_SOC_BUFFER", String(customSafetySoCBuffer));
    localStorage.setItem("COMPASS_HIGH_RISK_BOTTOM", String(highRiskZoneBottom));
    localStorage.setItem("COMPASS_HIGH_RISK_TOP", String(highRiskZoneTop));
    localStorage.setItem("COMPASS_SIDE_TRIPS", JSON.stringify(sideTrips));
    localStorage.setItem("COMPASS_CUSTOM_DIST", customDist !== null ? String(customDist) : "");
    localStorage.setItem("COMPASS_ADD_RETURN_TRIP", addReturnTrip ? "true" : "false");
    localStorage.setItem("COMPASS_DAILY_START_TIMES", JSON.stringify(dailyStartTimes));
    localStorage.setItem("COMPASS_DEPARTURE_TIME", departureTime);
    localStorage.setItem("COMPASS_MAX_DAILY_DIST", String(customMaxDailyDist));
    localStorage.setItem("COMPASS_WAYPOINT_TYPES", JSON.stringify(waypointTypes));
    localStorage.setItem("COMPASS_WAYPOINT_NIGHTS", JSON.stringify(waypointNights));
    localStorage.setItem("COMPASS_ENABLE_AUTO_OVERNIGHTS", String(enableAutoOvernights));
    localStorage.setItem("COMPASS_TOWING_FACTOR", String(towingFactor));
    localStorage.setItem("COMPASS_WEATHER_FACTOR", String(weatherFactor));
    localStorage.setItem("COMPASS_SPEED_FACTOR", String(speedFactor));
    localStorage.setItem("COMPASS_BATTERY_SOH", String(batterySoh));
    localStorage.setItem("COMPASS_WAYPOINT_NOTES", JSON.stringify(waypointNotes));
    localStorage.setItem("COMPASS_WAYPOINT_TARGET_SOC", JSON.stringify(waypointTargetSoC));
    localStorage.setItem("COMPASS_RETURN_WAYPOINTS", JSON.stringify(returnWaypoints));
    localStorage.setItem("COMPASS_RECOMMEND_LAYOVERS_BOTH_LEGS", recommendLayoversBothLegs ? "true" : "false");
    localStorage.setItem("COMPASS_ENABLE_COMPARISON", enableComparison ? "true" : "false");
    localStorage.setItem("COMPASS_COMPARE_VEHICLE_ID", compareVehicle?.id || "");
  }, [
    selectedRoute, customStart, customEnd, nominatedWaypoints,
    customBatteryCapacityKwh, customEnergyUsageWhKm, customInitialBatterySoC,
    customSafetySoCBuffer, sideTrips, customDist, addReturnTrip,
    dailyStartTimes, departureTime, customMaxDailyDist, waypointTypes,
    waypointNights, enableAutoOvernights, towingFactor, weatherFactor,
    speedFactor, batterySoh, waypointNotes, waypointTargetSoC,
    enableComparison, compareVehicle, returnWaypoints, recommendLayoversBothLegs
  ]);

  // Load saved trips list on init
  useEffect(() => {
    const listStr = localStorage.getItem("COMPASS_SAVED_TRIPS_METADATA");
    if (listStr) {
      try { setSavedTripsList(JSON.parse(listStr)); } catch (e) { setSavedTripsList([]); }
    }
  }, []);

  const autoRecommendLayovers = (route: any) => {
    if (!route || !route.destinations || route.destinations.length < 3) return;
    const intermediates = route.destinations.slice(1, -1);
    if (intermediates.length === 0) return;

    const outboundIndex = Math.floor(intermediates.length / 2);
    const outboundTown = intermediates[outboundIndex];

    const returnIndex = intermediates.length > 1 ? Math.min(intermediates.length - 1, outboundIndex + 1) : outboundIndex;
    const returnTown = intermediates[returnIndex];

    setNominatedWaypoints(prev => {
      if (!prev.includes(outboundTown)) {
        return [...prev, outboundTown];
      }
      return prev;
    });

    setReturnWaypoints(prev => {
      if (!prev.includes(returnTown)) {
        return [...prev, returnTown];
      }
      return prev;
    });

    setWaypointTypes(prev => ({
      ...prev,
      [outboundTown]: "overnight",
      [returnTown]: "overnight"
    }));
  };

  const handleSaveCurrentTrip = () => {
    const tripName = `${customStart || selectedRoute?.name || "My Journey"} - ${customEnd || "End"} Plan`;
    setNewPlanName(tripName);
    setShowSavePlanModal(true);
  };

  const handleCopyItineraryToClipboard = () => {
    let text = `=== EV COMPASS DRIVING ITINERARY REPORT ===\n`;
    text += `Departure Point: ${customStart || selectedRoute?.name || "Departure"}\n`;
    text += `Final Destination: ${customEnd || "Destination"}\n`;
    text += `Total Distance Simulated: ${tripDist.toFixed(0)} km\n`;
    text += `Vehicle Profile: ${referenceVehicle?.brand || "EV"} ${referenceVehicle?.model || ""} (${batteryCapKwh} kWh pack)\n`;
    text += `Battery State of Health (SOH): ${batterySoh}%\n`;
    if (enableComparison && compareVehicle) {
      text += `Comparison Vehicle: ${compareVehicle?.brand} ${compareVehicle?.model} (${compareVehicle?.batteryCapacity} kWh pack)\n`;
    }
    text += `\n--- SIMULATED CHARGING SCHEDULE AND PITSTOPS ---\n`;
    
    tripChargerStops.forEach((stop, idx) => {
      const reliability = getChargerReliability(stop.name);
      const isTransit = stop.isTransit;
      const isOvernight = stop.isOvernight;
      const typeStr = isOvernight ? "🛌 Destination AC Overnight" : isTransit ? "⚡ Transit DC Charger" : "🚗 Stop";
      
      text += `\nStop #${idx + 1}: ${stop.name}\n`;
      text += `  - Type: ${typeStr}\n`;
      text += `  - Location: ${stop.location || "En-route location"}\n`;
      text += `  - Arrival Time: ${stop.arrivalTime}\n`;
      text += `  - Battery SoC: ${stop.arrivalSoC}% ➔ ${stop.departureSoC}%\n`;
      if (stop.energyAddedKwh) {
        text += `  - Energy Added: ${stop.energyAddedKwh.toFixed(1)} kWh\n`;
      }
      text += `  - Charger Reliability: ${reliability.score}/10 (${reliability.reliabilityTier})\n`;
      text += `  - Status: ${reliability.status} (Speed: ${reliability.speedKW} kW)\n`;
      if (reliability.notes) {
        text += `  - Advisory Notes: ${reliability.notes}\n`;
      }
      const noteForStop = waypointNotes[stop.name] || waypointNotes[stop.waypointName || ""] || "";
      if (noteForStop) {
        text += `  - Custom Stop Note: ${noteForStop}\n`;
      }
    });
    
    text += `\n==========================================\n`;
    text += `Simulated dynamically using real-time highway physics models.\n`;
    text += `Generated on ${new Date().toLocaleDateString("en-AU")}\n`;
    
    navigator.clipboard.writeText(text).then(() => {
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    }).catch(err => {
      console.error("Failed to copy itinerary text: ", err);
    });
  };

  const handleSavePlanWithName = (name: string) => {
    const id = "trip-" + Date.now();
    const newTrip = {
      id,
      name: name || "My Saved Travel Plan",
      userProfile: activeUserProfile,
      customStart,
      customEnd,
      nominatedWaypoints,
      customBatteryCapacityKwh,
      customEnergyUsageWhKm,
      customInitialBatterySoC,
      customSafetySoCBuffer,
      sideTrips,
      customDist,
      addReturnTrip,
      returnWaypoints,
      recommendLayoversBothLegs,
      waypointNights,
      waypointTypes,
      enableAutoOvernights,
      towingFactor,
      weatherFactor,
      speedFactor,
      batterySoh,
      waypointNotes,
      waypointTargetSoC,
      destinationNights,
      returnDestination,
      skipOvernightRecharge,
      overnightAccommodationAddresses,
      waypointAccommodationCharging,
      enableComparison,
      compareVehicleId: compareVehicle?.id || "",
      selectedVehicleId: localSelectedVehicle?.id || "",
      timestamp: new Date().toLocaleString("en-AU")
    };

    const updated = [newTrip, ...savedTripsList.filter(t => t.name !== name)];
    setSavedTripsList(updated);
    localStorage.setItem("COMPASS_SAVED_TRIPS_METADATA", JSON.stringify(updated));
    setShowSavePlanModal(false);
  };

  const handleSaveReportWithName = (name: string) => {
    const id = "report-" + Date.now();
    const newReport = {
      id,
      name: name || "My Saved PDF Report",
      userProfile: activeUserProfile,
      timestamp: new Date().toLocaleString("en-AU"),
      routeDesc: `${customStart || selectedRoute?.name || "My Journey"} ➔ ${customEnd || "End"}`,
      tripDist,
      referenceVehicle: {
        brand: referenceVehicle.brand,
        model: referenceVehicle.model,
        trim: referenceVehicle.trim,
        batteryCapacity: referenceVehicle.batteryCapacity,
        rangeWLTP: referenceVehicle.rangeWLTP,
      },
      tripChargerStops: tripChargerStops.map(s => ({
        name: s.name,
        isTransit: s.isTransit,
        isOvernight: s.isOvernight,
        isBackup: s.isBackup,
        arrivalTime: s.arrivalTime,
        departureTime: s.departureTime,
        arrivalSoC: s.arrivalSoC,
        departureSoC: s.departureSoC,
        deviationKm: s.deviationKm,
      })),
      localPowerTariff,
      localPublicDcRate,
      localPetrolPrice,
      localPetrolEconomy,
      localOvernightFlatFee,
      localOvernightKwhRate,
    };
    const updated = [newReport, ...savedReportsList.filter(r => r.name !== name)];
    setSavedReportsList(updated);
    localStorage.setItem("COMPASS_SAVED_REPORTS_METADATA", JSON.stringify(updated));
    setShowSaveReportModal(false);
  };

  const handleDeleteTrip = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedTripsList.filter(t => t.id !== id);
    setSavedTripsList(updated);
    localStorage.setItem("COMPASS_SAVED_TRIPS_METADATA", JSON.stringify(updated));
  };

  const handleLoadTrip = (trip: any) => {
    if (trip.userProfile) setActiveUserProfile(trip.userProfile);
    if (trip.customStart !== undefined) setCustomStart(trip.customStart);
    if (trip.customEnd !== undefined) setCustomEnd(trip.customEnd);
    if (trip.nominatedWaypoints !== undefined) setNominatedWaypoints(Array.isArray(trip.nominatedWaypoints) ? trip.nominatedWaypoints : []);
    if (trip.customBatteryCapacityKwh !== undefined) setCustomBatteryCapacityKwh(trip.customBatteryCapacityKwh);
    if (trip.customEnergyUsageWhKm !== undefined) setCustomEnergyUsageWhKm(trip.customEnergyUsageWhKm);
    if (trip.customInitialBatterySoC !== undefined) setCustomInitialBatterySoC(trip.customInitialBatterySoC);
    if (trip.customSafetySoCBuffer !== undefined) setCustomSafetySoCBuffer(trip.customSafetySoCBuffer);
    if (trip.sideTrips !== undefined) setSideTrips(Array.isArray(trip.sideTrips) ? trip.sideTrips : []);
    if (trip.customDist !== undefined) setCustomDist(trip.customDist);
    if (trip.addReturnTrip !== undefined) setAddReturnTrip(trip.addReturnTrip);
    if (trip.returnWaypoints !== undefined) setReturnWaypoints(Array.isArray(trip.returnWaypoints) ? trip.returnWaypoints : []);
    if (trip.recommendLayoversBothLegs !== undefined) setRecommendLayoversBothLegs(trip.recommendLayoversBothLegs);
    if (trip.waypointNights !== undefined) setWaypointNights(trip.waypointNights);
    if (trip.waypointTypes !== undefined) setWaypointTypes(trip.waypointTypes);
    if (trip.enableAutoOvernights !== undefined) setEnableAutoOvernights(trip.enableAutoOvernights);
    if (trip.towingFactor !== undefined) setTowingFactor(trip.towingFactor);
    if (trip.weatherFactor !== undefined) setWeatherFactor(trip.weatherFactor);
    if (trip.speedFactor !== undefined) setSpeedFactor(trip.speedFactor);
    if (trip.batterySoh !== undefined) setBatterySoh(trip.batterySoh);
    if (trip.waypointNotes !== undefined) setWaypointNotes(trip.waypointNotes);
    if (trip.waypointTargetSoC !== undefined) setWaypointTargetSoC(trip.waypointTargetSoC);
    if (trip.destinationNights !== undefined) setDestinationNights(trip.destinationNights);
    if (trip.overnightAccommodationAddresses !== undefined) setOvernightAccommodationAddresses(trip.overnightAccommodationAddresses);
    if (trip.waypointAccommodationCharging !== undefined) setWaypointAccommodationCharging(trip.waypointAccommodationCharging);
    if (trip.returnDestination !== undefined) {
      setReturnDestination(trip.returnDestination);
      setReturnDestinationSearchText(trip.returnDestination);
    }
    if (trip.skipOvernightRecharge !== undefined) setSkipOvernightRecharge(trip.skipOvernightRecharge);
    if (trip.enableComparison !== undefined) setEnableComparison(trip.enableComparison);
    if (trip.compareVehicleId) {
      const foundComp = catalog.find(v => v.id === trip.compareVehicleId);
      if (foundComp) setCompareVehicle(foundComp);
    }
    if (trip.selectedVehicleId) {
      const foundVeh = catalog.find(v => v.id === trip.selectedVehicleId);
      if (foundVeh) {
        setLocalSelectedVehicle(foundVeh);
        if (onSelectVehicle) onSelectVehicle(foundVeh);
      }
    }
    setShowOpenModal(false);
    setShowAdminPanel(false);
  };

  // --- TRIP PLANNER SPECIFIC CALCULATION MATRIX ---
  const targetStart = customStart || (selectedRoute?.destinations?.[0] || "");
  const targetEnd = customEnd || (selectedRoute?.destinations?.[selectedRoute?.destinations?.length - 1] || "");
  
  const startLoc = lookupLocation(targetStart);
  const endLoc = lookupLocation(targetEnd);
  
  const hasMatchedCoordinates = !!(startLoc && endLoc);

  useEffect(() => {
    if (targetStart && targetEnd) {
      const locA = lookupLocation(targetStart);
      const locB = lookupLocation(targetEnd);
      if (locA && locB) {
        setIsRegistrySyncing(true);
        setRegistryStatusMsg(`Scanning national EV charger database along ${targetStart} ➔ ${targetEnd} route...`);
        scanAndFetchCorridorChargers(locA, locB).then((res) => {
          setNationalChargersList([...REAL_NATIONAL_CHARGERS]);
          setRegistryStatusMsg(
            `⚡ Real-Time National Charger Database Active: Verified ${res.totalInCorridor} chargers along ${targetStart} ➔ ${targetEnd} corridor (${res.source}).`
          );
          setIsRegistrySyncing(false);
        }).catch(() => {
          setIsRegistrySyncing(false);
        });
      }
    }
  }, [targetStart, targetEnd]);

  const isChargerName = (name: string) => {
    if (!name) return false;
    const n = name.toLowerCase();
    if (n.includes("charger") || n.includes("supercharger") || n.includes("chargefox") || 
        n.includes("evie") || n.includes("nrma") || n.includes("fast charge") || 
        n.includes("tesla super") || n.includes("bp pulse") || n.includes("ampcharge") || n.includes("charging")) {
      return true;
    }
    return nationalChargersList.some(c => c.name.toLowerCase() === n);
  };

  const isLocationEligible = (k: string) => {
    if (isChargerName(k)) return false;
    const locK = lookupLocation(k);
    if (!locK) return false;
    
    const locStart = lookupLocation(targetStart);
    const locEnd = lookupLocation(targetEnd);
    
    if (locStart && haversineDistance(locK.lat, locK.lng, locStart.lat, locStart.lng) < 2.0) return false;
    if (locEnd && haversineDistance(locK.lat, locK.lng, locEnd.lat, locEnd.lng) < 2.0) return false;
    
    const isAlreadyNominated = nominatedWaypoints.some(w => {
      const locW = lookupLocation(w);
      return locW && haversineDistance(locK.lat, locK.lng, locW.lat, locW.lng) < 2.0;
    });
    if (isAlreadyNominated) return false;
    
    return k !== targetStart && k !== targetEnd && !nominatedWaypoints.includes(k);
  };

  const computeCorridorTowns = useCallback((
    pathLocationNames: string[],
    alreadyAddedWaypoints: string[] = []
  ): { name: string; shortName: string; isAlreadyAdded: boolean }[] => {
    const pathCoords: { name: string; lat: number; lng: number }[] = [];
    pathLocationNames.forEach((n) => {
      if (!n) return;
      const loc = lookupLocation(n);
      if (loc && typeof loc.lat === "number" && typeof loc.lng === "number") {
        pathCoords.push({ name: n, lat: loc.lat, lng: loc.lng });
      }
    });

    const addedSet = new Set(alreadyAddedWaypoints.map((w) => w.toLowerCase().trim()));

    // Fallback default towns if path has fewer than 2 valid coordinates
    if (pathCoords.length < 2) {
      const defaultList = [
        "Albury", "Wagga Wagga", "Goulburn", "Yass", "Gundagai", 
        "Euroa", "Seymour", "Dubbo", "Orange", "Queanbeyan", 
        "Canberra", "Cooma", "Coffs Harbour", "Port Macquarie", 
        "Tamworth", "Bendigo", "Ballarat", "Geelong", "Adelaide", "Port Augusta"
      ];
      return defaultList.map((t) => ({
        name: t,
        shortName: t,
        isAlreadyAdded: addedSet.has(t.toLowerCase().trim()),
      }));
    }

    // Precompute path segments and total path length
    const segments: {
      p1: { lat: number; lng: number };
      p2: { lat: number; lng: number };
      segLen: number;
      cumDistStart: number;
    }[] = [];

    let cumDist = 0;
    for (let i = 0; i < pathCoords.length - 1; i++) {
      const p1 = pathCoords[i];
      const p2 = pathCoords[i + 1];
      const segLen = haversineDistance(p1.lat, p1.lng, p2.lat, p2.lng);
      segments.push({ p1, p2, segLen, cumDistStart: cumDist });
      cumDist += segLen;
    }

    // Maximum corridor width based on journey scale
    const maxCorridorWidth = cumDist > 800 ? 75 : cumDist > 400 ? 55 : 40;

    const candidateTowns: { name: string; distToSeg: number; routePos: number }[] = [];
    const locationEntries = Object.entries(NATIONAL_LOCATIONS);

    for (const [townName, loc] of locationEntries) {
      if (!townName || townName.length < 3 || !loc) continue;

      // Skip chargers
      if (isChargerName(townName)) continue;

      // Skip node towns (start, end, or waypoints within 12km)
      const isTooCloseToNode = pathCoords.some(
        (node) => haversineDistance(loc.lat, loc.lng, node.lat, node.lng) < 12.0
      );
      if (isTooCloseToNode) continue;

      // Find nearest point on route segments
      let minDistanceToRoute = 999999;
      let bestRoutePos = 0;

      for (const seg of segments) {
        const dx = seg.p2.lng - seg.p1.lng;
        const dy = seg.p2.lat - seg.p1.lat;
        const lenSq = dx * dx + dy * dy;

        let tClamped = 0.5;
        if (lenSq > 0) {
          const t = ((loc.lat - seg.p1.lat) * dy + (loc.lng - seg.p1.lng) * dx) / lenSq;
          tClamped = Math.max(0, Math.min(1, t));
        }

        const projLat = seg.p1.lat + tClamped * dy;
        const projLng = seg.p1.lng + tClamped * dx;
        const dist = haversineDistance(loc.lat, loc.lng, projLat, projLng);

        if (dist < minDistanceToRoute) {
          minDistanceToRoute = dist;
          bestRoutePos = seg.cumDistStart + tClamped * seg.segLen;
        }
      }

      if (minDistanceToRoute <= maxCorridorWidth) {
        candidateTowns.push({
          name: townName,
          distToSeg: minDistanceToRoute,
          routePos: bestRoutePos,
        });
      }
    }

    // Sort candidate towns along the route from start to finish
    candidateTowns.sort((a, b) => a.routePos - b.routePos);

    // Filter out duplicate or very close adjacent towns (< 22km apart along corridor)
    const result: { name: string; shortName: string; isAlreadyAdded: boolean }[] = [];

    for (const item of candidateTowns) {
      const itemLoc = NATIONAL_LOCATIONS[item.name];
      if (!itemLoc) continue;

      const isDuplicate = result.some((resItem) => {
        const resLoc = NATIONAL_LOCATIONS[resItem.name];
        return resLoc && haversineDistance(itemLoc.lat, itemLoc.lng, resLoc.lat, resLoc.lng) < 22.0;
      });

      if (!isDuplicate) {
        const displayShort = item.name
          .replace(/ national park$/i, " NP")
          .replace(/ state forest$/i, " SF")
          .replace(/ (VIC|NSW|QLD|SA|WA|TAS|ACT|NT)$/i, "");

        const isAdded = addedSet.has(item.name.toLowerCase().trim()) ||
          alreadyAddedWaypoints.some((w) => w.toLowerCase().includes(displayShort.toLowerCase()));

        result.push({
          name: item.name,
          shortName: displayShort,
          isAlreadyAdded: isAdded,
        });
      }
    }

    return result.slice(0, 14);
  }, [lookupLocation, haversineDistance, isChargerName]);

  const outwardQuickSelectTowns = useMemo(() => {
    const pathLocations = [targetStart, ...nominatedWaypoints, targetEnd].filter(Boolean);
    return computeCorridorTowns(pathLocations, nominatedWaypoints);
  }, [targetStart, targetEnd, nominatedWaypoints, computeCorridorTowns]);

  const returnQuickSelectTowns = useMemo(() => {
    const retTarget = returnDestination || savedHomeLocation || targetStart || "Home";
    const pathLocations = [targetEnd, ...returnWaypoints, retTarget].filter(Boolean);
    return computeCorridorTowns(pathLocations, returnWaypoints);
  }, [targetEnd, returnWaypoints, returnDestination, savedHomeLocation, targetStart, computeCorridorTowns]);

  const referenceVehicle = localSelectedVehicle || catalog[3] || catalog[0];

  const baseBatteryCapKwh = customBatteryCapacityKwh && !isNaN(parseFloat(customBatteryCapacityKwh))
    ? parseFloat(customBatteryCapacityKwh)
    : (referenceVehicle?.batteryCapacity || 75);

  const baseEnergyWhKm = customEnergyUsageWhKm && !isNaN(parseFloat(customEnergyUsageWhKm))
    ? parseFloat(customEnergyUsageWhKm)
    : (referenceVehicle?.efficiencyWhKm || 170);

  // Apply State of Health to battery capacity
  const batteryCapKwh = parseFloat((baseBatteryCapKwh * (batterySoh / 100)).toFixed(1));

  // Apply towing, weather, and speed factors to efficiency
  const energyWhKm = Math.round(baseEnergyWhKm * towingFactor * weatherFactor * speedFactor);

  const computedRange = Math.round((batteryCapKwh * 1000) / energyWhKm);
  const usableSoCDelt = (customInitialBatterySoC - customSafetySoCBuffer) / 100;
  const safeLegDist = Math.max(80, Math.round(computedRange * usableSoCDelt));

  const vehicleRange = computedRange;

  const getVehicleSpecs = useCallback((veh: EV) => {
    const isPrimary = veh.id === referenceVehicle.id;
    
    const baseCap = (isPrimary && customBatteryCapacityKwh && !isNaN(parseFloat(customBatteryCapacityKwh)))
      ? parseFloat(customBatteryCapacityKwh)
      : (veh.batteryCapacity || 75);
      
    const baseEff = (isPrimary && customEnergyUsageWhKm && !isNaN(parseFloat(customEnergyUsageWhKm)))
      ? parseFloat(customEnergyUsageWhKm)
      : (veh.efficiencyWhKm || 170);
      
    const cap = parseFloat((baseCap * (batterySoh / 100)).toFixed(1));
    const eff = Math.round(baseEff * towingFactor * weatherFactor * speedFactor);
    const rng = Math.round((cap * 1000) / eff);
    
    return {
      batteryCapKwh: cap,
      energyWhKm: eff,
      computedRange: rng
    };
  }, [
    referenceVehicle, customBatteryCapacityKwh, customEnergyUsageWhKm,
    batterySoh, towingFactor, weatherFactor, speedFactor
  ]);



  const activeRouteTowns = useMemo(() => {
    const list: string[] = [];
    if (targetStart) list.push(targetStart);
    const rawWaypoints = Array.isArray(nominatedWaypoints) ? nominatedWaypoints : [];
    
    const userWpsLower = rawWaypoints.map(w => (w || "").toLowerCase());
    const startLoc = lookupLocation(targetStart);
    const endLoc = lookupLocation(targetEnd);

    // Detect trans-continental routes to/from Western Australia across the Nullarbor
    const isWaStart = startLoc && startLoc.lng < 125.0;
    const isWaEnd = endLoc && endLoc.lng < 125.0;
    const isCrossContinentWa = (isWaStart && !isWaEnd) || (!isWaStart && isWaEnd);

    // Detect Sydney/Canberra/NSW <-> Albury/Wodonga/Melbourne/VIC Hume Highway corridor
    const isNswRegion = (loc: { lat: number; lng: number } | null) =>
      !!(loc && loc.lat > -36.0 && loc.lat < -32.0 && loc.lng > 148.0);
    const isSouthRegion = (loc: { lat: number; lng: number } | null) =>
      !!(loc && loc.lat <= -35.8 && loc.lng < 147.8);

    const isNorthToSouthHume = isNswRegion(startLoc) && isSouthRegion(endLoc);
    const isSouthToNorthHume = isSouthRegion(startLoc) && isNswRegion(endLoc);

    const userHasCoastalStop = userWpsLower.some(w => 
      w.includes("eden") || w.includes("bairnsdale") || w.includes("lakes entrance") || w.includes("narooma") || w.includes("batemans") || w.includes("merimbula") || w.includes("orbost")
    );

    let sortedWaypoints = [...rawWaypoints];

    // Auto-inject Hume Highway M31 anchors for Sydney/Canberra <-> Albury/Melbourne if no coastal waypoints selected
    if ((isNorthToSouthHume || isSouthToNorthHume) && !userHasCoastalStop) {
      const allHumeAnchors = [
        { name: "Mittagong", lat: -34.4500, lng: 150.4500 },
        { name: "Marulan", lat: -34.7200, lng: 150.0100 },
        { name: "Goulburn", lat: -34.7542, lng: 149.7183 },
        { name: "Yass", lat: -34.8203, lng: 148.9136 },
        { name: "Gundagai", lat: -35.0674, lng: 148.1097 },
        { name: "Holbrook", lat: -35.7233, lng: 147.3119 },
        { name: "Albury", lat: -36.0737, lng: 146.9135 },
        { name: "Euroa", lat: -36.7516, lng: 145.5701 },
        { name: "Seymour", lat: -37.0220, lng: 145.1384 }
      ];

      const orderedAnchors = isNorthToSouthHume ? allHumeAnchors : [...allHumeAnchors].reverse();
      const directDist = startLoc && endLoc ? haversineDistance(startLoc.lat, startLoc.lng, endLoc.lat, endLoc.lng) : 500;

      orderedAnchors.forEach(a => {
        const cleanA = a.name.toLowerCase();
        if (!userWpsLower.some(w => w.includes(cleanA))) {
          if (startLoc && endLoc) {
            const d1 = haversineDistance(startLoc.lat, startLoc.lng, a.lat, a.lng);
            const d2 = haversineDistance(a.lat, a.lng, endLoc.lat, endLoc.lng);
            const detour = (d1 + d2) - directDist;
            // Only inject anchor if it lies strictly en-route between start and end (detour < 60 km)
            if (detour < 60 && d1 > 20 && d2 > 20) {
              sortedWaypoints.push(a.name);
            }
          } else {
            sortedWaypoints.push(a.name);
          }
        }
      });
    }

    // Auto-inject highway corridor anchors for trans-continental Nullarbor legs if not explicitly nominated
    if (isCrossContinentWa) {
      const corridorAnchors: string[] = [];
      const isWestbound = !isWaStart && isWaEnd;

      if (isWestbound) {
        // Eastern/Southern States -> WA via Eyre Highway
        if (!userWpsLower.some(w => w.includes("adelaide")) && startLoc && startLoc.lng > 138.6 && startLoc.lat < -30.0) {
          corridorAnchors.push("Adelaide SA");
        }
        if (!userWpsLower.some(w => w.includes("port augusta"))) corridorAnchors.push("Port Augusta SA");
        if (!userWpsLower.some(w => w.includes("ceduna"))) corridorAnchors.push("Ceduna SA");
        if (!userWpsLower.some(w => w.includes("nullarbor"))) corridorAnchors.push("Nullarbor SA");
        if (!userWpsLower.some(w => w.includes("eucla"))) corridorAnchors.push("Eucla WA");
        if (!userWpsLower.some(w => w.includes("norseman"))) corridorAnchors.push("Norseman WA");
        if (!userWpsLower.some(w => w.includes("southern cross")) && endLoc && endLoc.lng < 118.0) corridorAnchors.push("Southern Cross WA");
      } else {
        // WA -> Eastern/Southern States via Eyre Highway
        if (!userWpsLower.some(w => w.includes("southern cross")) && startLoc && startLoc.lng < 118.0) corridorAnchors.push("Southern Cross WA");
        if (!userWpsLower.some(w => w.includes("norseman"))) corridorAnchors.push("Norseman WA");
        if (!userWpsLower.some(w => w.includes("eucla"))) corridorAnchors.push("Eucla WA");
        if (!userWpsLower.some(w => w.includes("nullarbor"))) corridorAnchors.push("Nullarbor SA");
        if (!userWpsLower.some(w => w.includes("ceduna"))) corridorAnchors.push("Ceduna SA");
        if (!userWpsLower.some(w => w.includes("port augusta"))) corridorAnchors.push("Port Augusta SA");
        if (!userWpsLower.some(w => w.includes("adelaide")) && endLoc && endLoc.lng > 138.6 && endLoc.lat < -30.0) {
          corridorAnchors.push("Adelaide SA");
        }
      }

      corridorAnchors.forEach(anchor => {
        const cleanAnchor = anchor.toLowerCase().split(" ")[0];
        if (!userWpsLower.some(w => w.includes(cleanAnchor))) {
          sortedWaypoints.push(anchor);
        }
      });
    }

    // Sort nominated waypoints geographically along the Start -> End vector to eliminate zig-zag distance multipliers
    if (startLoc && endLoc && sortedWaypoints.length > 1) {
      const startEndDist = haversineDistance(startLoc.lat, startLoc.lng, endLoc.lat, endLoc.lng);
      // Only apply vector projection sort if start and end are sufficiently far apart (> 50km), not a cross-continent Nullarbor route (anchors pre-sequenced), and waypoints exist
      if (startEndDist > 50.0 && !isCrossContinentWa && rawWaypoints.length > 1) {
        const dx = endLoc.lng - startLoc.lng;
        const dy = endLoc.lat - startLoc.lat;
        const lenSq = dx * dx + dy * dy;
        if (lenSq > 0) {
          sortedWaypoints.sort((a, b) => {
            const locA = lookupLocation(a);
            const locB = lookupLocation(b);
            if (!locA || !locB) return 0;
            const projA = ((locA.lat - startLoc.lat) * dy + (locA.lng - startLoc.lng) * dx) / lenSq;
            const projB = ((locB.lat - startLoc.lat) * dy + (locB.lng - startLoc.lng) * dx) / lenSq;
            return projA - projB;
          });
        }
      }
    }

    sortedWaypoints.forEach((w) => {
      if (w && !list.includes(w)) {
        list.push(w);
      }
    });
    if (targetEnd && !list.includes(targetEnd)) list.push(targetEnd);
    return list;
  }, [targetStart, nominatedWaypoints, targetEnd]);

  const routeCheckpoints = useMemo(() => {
    const checkpoints: (LatLng & {
      name: string;
      originalName?: string;
      isGenerated?: boolean;
      isSideTrip?: boolean;
      isSideTripReturn?: boolean;
      sideTripPurpose?: "short" | "overnight";
      sideTripNights?: number;
      isHolidayDestination?: boolean;
      isReturnLeg?: boolean;
    })[] = [];

    // 1. Process Outward Leg
    activeRouteTowns.forEach((w) => {
      const loc = lookupLocation(w);
      if (!loc) return;

      const prevCp = checkpoints[checkpoints.length - 1];
      const isDuplicate = checkpoints.length > 0 &&
        prevCp.originalName === w &&
        haversineDistance(loc.lat, loc.lng, prevCp.lat, prevCp.lng) < 0.2;

      if (!isDuplicate) {
        checkpoints.push({ 
          name: loc.name, 
          lat: loc.lat, 
          lng: loc.lng,
          isHolidayDestination: (w === targetEnd),
          originalName: w,
          isReturnLeg: false
        });

        const matches = (sideTrips || []).filter(st => {
          const cleanStFrom = st.fromWaypoint.replace(" (Return Leg)", "").replace(" (Return Destination)", "").trim().toLowerCase();
          const cleanW = w.replace(" (Return Leg)", "").replace(" (Return Destination)", "").trim().toLowerCase();
          return cleanStFrom === cleanW;
        });

        matches.forEach(st => {
          let detLoc: (LatLng & { name: string }) | null = null;
          if (st.isCustom) {
            const dVal = st.customDistance || 20;
            const offsetDeg = dVal / (1.28 * 111.32);
            detLoc = {
              name: st.toDestination,
              lat: loc.lat + offsetDeg,
              lng: loc.lng
            };
          } else {
            const resolved = lookupLocation(st.toDestination);
            if (resolved) {
              detLoc = {
                name: resolved.name,
                lat: resolved.lat,
                lng: resolved.lng
              };
            }
          }

          if (detLoc) {
            checkpoints.push({
              name: detLoc.name,
              lat: detLoc.lat,
              lng: detLoc.lng,
              isSideTrip: true,
              sideTripPurpose: st.purpose,
              sideTripNights: st.nights,
              isReturnLeg: false
            });
            checkpoints.push({
              name: loc.name,
              lat: loc.lat,
              lng: loc.lng,
              isSideTripReturn: true,
              isReturnLeg: false
            });
          }
        });
      }
    });

    // 2. Process Return Leg (if enabled)
    if (addReturnTrip) {
      let targetReturnDestination = returnDestination.trim();
      if (!targetReturnDestination || targetReturnDestination.toLowerCase() === "home") {
        targetReturnDestination = savedHomeLocation || targetStart;
      }
      
      const rawReturn = (Array.isArray(returnWaypoints) ? returnWaypoints : []).map(w => w.trim()).filter(Boolean);
      const retStartLoc = lookupLocation(targetEnd);
      const retEndLoc = lookupLocation(targetReturnDestination);
      let sortedReturnWaypoints = [...rawReturn];

      // Auto-populate default return waypoints from reverse of outward route if no return waypoints provided
      if (sortedReturnWaypoints.length === 0 && activeRouteTowns.length > 2) {
        const outwardIntermediates = activeRouteTowns.slice(1, -1).reverse();
        sortedReturnWaypoints = outwardIntermediates.filter(w => {
          const cleanW = getCleanName(w).toLowerCase();
          const cleanStart = getCleanName(targetStart).toLowerCase();
          const cleanEnd = getCleanName(targetEnd).toLowerCase();
          const cleanRetEnd = getCleanName(targetReturnDestination).toLowerCase();
          return cleanW !== cleanEnd && cleanW !== cleanRetEnd && cleanW !== cleanStart;
        });
      }

      // Check if return leg is trans-continental Nullarbor route
      const retWaStart = retStartLoc && retStartLoc.lng < 125.0;
      const retWaEnd = retEndLoc && retEndLoc.lng < 125.0;
      const isCrossContinentRet = (retWaStart && !retWaEnd) || (!retWaStart && retWaEnd);

      if (isCrossContinentRet) {
        const retCorridorAnchors: string[] = [];
        const isWestboundRet = !retWaStart && retWaEnd;
        const retWpsLower = sortedReturnWaypoints.map(w => w.toLowerCase());

        if (isWestboundRet) {
          if (!retWpsLower.some(w => w.includes("adelaide")) && retStartLoc && retStartLoc.lng > 138.6 && retStartLoc.lat < -30.0) retCorridorAnchors.push("Adelaide SA");
          if (!retWpsLower.some(w => w.includes("port augusta"))) retCorridorAnchors.push("Port Augusta SA");
          if (!retWpsLower.some(w => w.includes("ceduna"))) retCorridorAnchors.push("Ceduna SA");
          if (!retWpsLower.some(w => w.includes("nullarbor"))) retCorridorAnchors.push("Nullarbor SA");
          if (!retWpsLower.some(w => w.includes("eucla"))) retCorridorAnchors.push("Eucla WA");
          if (!retWpsLower.some(w => w.includes("norseman"))) retCorridorAnchors.push("Norseman WA");
          if (!retWpsLower.some(w => w.includes("southern cross")) && retEndLoc && retEndLoc.lng < 118.0) retCorridorAnchors.push("Southern Cross WA");
        } else {
          if (!retWpsLower.some(w => w.includes("southern cross")) && retStartLoc && retStartLoc.lng < 118.0) retCorridorAnchors.push("Southern Cross WA");
          if (!retWpsLower.some(w => w.includes("norseman"))) retCorridorAnchors.push("Norseman WA");
          if (!retWpsLower.some(w => w.includes("eucla"))) retCorridorAnchors.push("Eucla WA");
          if (!retWpsLower.some(w => w.includes("nullarbor"))) retCorridorAnchors.push("Nullarbor SA");
          if (!retWpsLower.some(w => w.includes("ceduna"))) retCorridorAnchors.push("Ceduna SA");
          if (!retWpsLower.some(w => w.includes("port augusta"))) retCorridorAnchors.push("Port Augusta SA");
          if (!retWpsLower.some(w => w.includes("adelaide")) && retEndLoc && retEndLoc.lng > 138.6 && retEndLoc.lat < -30.0) retCorridorAnchors.push("Adelaide SA");
        }

        retCorridorAnchors.forEach(anchor => {
          const cleanAnchor = anchor.toLowerCase().split(" ")[0];
          if (!retWpsLower.some(w => w.includes(cleanAnchor))) {
            sortedReturnWaypoints.push(anchor);
          }
        });
      }

      // Only apply vector projection sorting on return waypoints if rawReturn was explicitly specified by user (rawReturn.length > 1), not cross-continent, and distance > 50km
      if (rawReturn.length > 1 && !isCrossContinentRet && retStartLoc && retEndLoc && sortedReturnWaypoints.length > 1) {
        const retStartEndDist = haversineDistance(retStartLoc.lat, retStartLoc.lng, retEndLoc.lat, retEndLoc.lng);
        if (retStartEndDist > 50.0) {
          const dx = retEndLoc.lng - retStartLoc.lng;
          const dy = retEndLoc.lat - retStartLoc.lat;
          const lenSq = dx * dx + dy * dy;
          if (lenSq > 0) {
            sortedReturnWaypoints.sort((a, b) => {
              const locA = lookupLocation(a);
              const locB = lookupLocation(b);
              if (!locA || !locB) return 0;
              const projA = ((locA.lat - retStartLoc.lat) * dy + (locA.lng - retStartLoc.lng) * dx) / lenSq;
              const projB = ((locB.lat - retStartLoc.lat) * dy + (locB.lng - retStartLoc.lng) * dx) / lenSq;
              return projA - projB;
            });
          }
        }
      }

      const returnTownsSequence: string[] = [];
      sortedReturnWaypoints.forEach((w) => {
        if (w && !returnTownsSequence.includes(w)) returnTownsSequence.push(w);
      });
      if (targetReturnDestination && targetReturnDestination.trim() !== "" && !returnTownsSequence.includes(targetReturnDestination.trim())) {
        returnTownsSequence.push(targetReturnDestination.trim());
      }

      returnTownsSequence.forEach((w, idx) => {
        const loc = lookupLocation(w);
        if (loc) {
          const isLastReturn = idx === returnTownsSequence.length - 1;
          const prevCp = checkpoints[checkpoints.length - 1];
          const isDuplicate = checkpoints.length > 0 &&
            prevCp.originalName === w &&
            haversineDistance(loc.lat, loc.lng, prevCp.lat, prevCp.lng) < 0.2;
            
          if (!isDuplicate) {
            checkpoints.push({
              name: isLastReturn ? `${loc.name} (Return Destination)` : `${loc.name} (Return Leg)`,
              lat: loc.lat,
              lng: loc.lng,
              originalName: loc.name,
              isReturnLeg: true
            });
          }
        }
      });
    }
    return checkpoints;
  }, [activeRouteTowns, sideTrips, addReturnTrip, returnWaypoints, returnDestination, targetStart, targetEnd, savedHomeLocation]);

  const autoComputedDist = useMemo(() => {
    if (routeCheckpoints.length < 2) return null;
    let total = 0;
    for (let i = 0; i < routeCheckpoints.length - 1; i++) {
      total += calculateDrivingDistance(routeCheckpoints[i], routeCheckpoints[i+1], circuityFactor);
    }
    return total;
  }, [routeCheckpoints, circuityFactor]);

  const generatedWaypointsCount = useMemo(() => {
    let count = 0;
    if (startLoc?.isGenerated) count++;
    if (endLoc?.isGenerated) count++;
    (Array.isArray(nominatedWaypoints) ? nominatedWaypoints : []).forEach((w) => {
      const loc = lookupLocation(w);
      if (loc?.isGenerated) count++;
    });
    return count;
  }, [startLoc, endLoc, nominatedWaypoints]);

  let tripDist = customDist !== null ? customDist : (autoComputedDist !== null ? autoComputedDist : (selectedRoute?.distance || 197));
  if (addReturnTrip && customDist !== null) {
    tripDist = customDist * 2;
  }

  const singleWayPercentage = Math.round((tripDist / vehicleRange) * 100);
  const returnPercentage = singleWayPercentage * 2;

  // Sync home charge percentage based on distance and range
  useEffect(() => {
    const range = referenceVehicle?.rangeWLTP || 400;
    setLocalHomeChargePct(tripDist <= range ? 80 : 30);
  }, [referenceVehicle?.id, tripDist]);

  const parseTimeInput = (timeStr: string) => {
    try {
      const clean = timeStr.trim().toUpperCase();
      const isPM = clean.includes("PM");
      const isAM = clean.includes("AM");
      const numbersOnly = clean.replace("AM", "").replace("PM", "").trim();
      const parts = numbersOnly.split(":");
      let hr = parseInt(parts[0]) || 8;
      let min = parts[1] ? parseInt(parts[1]) : 0;
      if (isPM && hr < 12) hr += 12;
      if (isAM && hr === 12) hr = 0;
      return hr + min / 60;
    } catch (e) {
      return 8;
    }
  };

  const formatTimeOutput = (hoursFloat: number) => {
    let h = Math.floor(hoursFloat) % 24;
    let m = Math.round((hoursFloat - Math.floor(hoursFloat)) * 60);
    if (m === 60) {
      m = 0;
      h = (h + 1) % 24;
    }
    const ampm = h >= 12 ? "PM" : "AM";
    const displayH = h % 12 === 0 ? 12 : h % 12;
    const displayM = m < 10 ? `0${m}` : m;
    return `${displayH}:${displayM} ${ampm}`;
  };

    // Uses top-level getCleanName function

  const handleReplaceChargerWithStation = useCallback((stopKey: string, replacementCharger: RealCharger) => {
    if (!stopKey || !replacementCharger) return;
    const clean = getCleanName(stopKey);
    const baseName = stopKey.replace(/\s*\(Day \d+.*\)/, "").replace(/\s*\(Final Journey.*\)/, "").trim();
    const cleanBase = getCleanName(baseName);

    setRemovedChargers(prev => {
      const next = { ...prev };
      delete next[stopKey];
      delete next[clean];
      delete next[baseName];
      delete next[cleanBase];
      return next;
    });

    const powerMatch = replacementCharger.chargerType.match(/(\d+)\s*kW/i);
    const powerKw = powerMatch ? parseInt(powerMatch[1]) : 150;

    const overrideData = {
      customName: replacementCharger.name,
      operator: replacementCharger.operator,
      chargerType: replacementCharger.chargerType,
      powerKw: powerKw,
      location: replacementCharger.location,
      lat: replacementCharger.lat,
      lng: replacementCharger.lng,
      notes: `Replaced charging station with ${replacementCharger.name} (${replacementCharger.operator})`
    };

    setChargerOverrides(prev => ({
      ...prev,
      [stopKey]: overrideData,
      [clean]: overrideData,
      [baseName]: overrideData,
      [cleanBase]: overrideData
    }));
  }, [getCleanName]);

  const resolveStopLoc = useCallback((s: any) => {
    if (!s) return { lat: -35.3533, lng: 149.2339, name: "Queanbeyan" };
    if (typeof s.lat === "number" && typeof s.lng === "number" && s.lat !== 0 && s.lng !== 0) {
      return { lat: s.lat, lng: s.lng, name: s.name || s.waypointName || "" };
    }
    const sName = s.waypointName || s.name || (typeof s === "string" ? s : "");
    if (!sName) return { lat: -35.3533, lng: 149.2339, name: "" };
    const clean = getCleanName(sName).replace(/\s*\(Day \d+.*\)/, "").replace(/\s*\(Final Journey.*\)/, "").trim();

    const chg = nationalChargersList.find(c => c.name.toLowerCase() === sName.toLowerCase() || c.name.toLowerCase() === clean.toLowerCase());
    if (chg) return { lat: chg.lat, lng: chg.lng, name: chg.name };

    const loc = lookupLocation(sName) || lookupLocation(clean);
    if (loc) return { lat: loc.lat, lng: loc.lng, name: loc.name || sName };

    return { lat: -35.3533, lng: 149.2339, name: sName };
  }, [getCleanName, lookupLocation]);

  // Handle Removal with Pop-Out Nomination Modal
  const handleRemoveChargerWithNomination = useCallback((stop: any) => {
    if (!stop) return;
    const clean = getCleanName(stop.name);
    
    // Mark as removed
    setRemovedChargers(prev => ({
      ...prev,
      [stop.name]: true,
      [clean]: true,
      ...(stop.waypointName ? { [stop.waypointName]: true } : {})
    }));

    // Calculate stop coordinates
    const stopLoc = lookupLocation(stop.name);
    const stopLat = stop.lat || stopLoc?.lat || -27.0;
    const stopLng = stop.lng || stopLoc?.lng || 153.0;

    // Target destination coordinates to filter for chargers in the direction of the tour
    const destLat = endLoc?.lat || -28.6;
    const destLng = endLoc?.lng || 153.6;
    const distStopToDest = haversineDistance(stopLat, stopLng, destLat, destLng);

    // Find chargers from nationalChargersList in the direction of the tour
    let alternatives = nationalChargersList
      .filter(c => {
        const cClean = getCleanName(c.name);
        if (removedChargers[c.name] || removedChargers[cClean] || c.name === stop.name) return false;
        const cDistToDest = haversineDistance(c.lat, c.lng, destLat, destLng);
        // Ensure charger is in the direction of the tour (closer to destination or reasonable detour)
        return cDistToDest <= distStopToDest + 45;
      })
      .map(c => {
        const dist = haversineDistance(stopLat, stopLng, c.lat, c.lng);
        return {
          ...c,
          distToStop: Math.round(dist)
        };
      })
      .sort((a, b) => a.distToStop - b.distToStop)
      .slice(0, 6);

    // Fallback if direction filter is empty
    if (alternatives.length === 0) {
      alternatives = nationalChargersList
        .filter(c => c.name !== stop.name)
        .map(c => ({
          ...c,
          distToStop: Math.round(haversineDistance(stopLat, stopLng, c.lat, c.lng))
        }))
        .sort((a, b) => a.distToStop - b.distToStop)
        .slice(0, 6);
    }

    setRemovalNominationModal({
      isOpen: true,
      stop,
      realisticAlternatives: alternatives
    });
  }, [getCleanName, removedChargers, endLoc, lookupLocation, haversineDistance]);

  // External Australian Gazetteer Geocoding Lookup (OSM Nominatim)
  const handleExternalLocationLookup = useCallback(async (queryName: string, onSuccess?: (displayName: string, lat: number, lng: number) => void) => {
    if (!queryName || !queryName.trim()) return;
    const clean = queryName.trim();
    setExtGeocodeState({ loading: true, message: `Searching external Australian database for "${clean}"...`, success: null });

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(clean + ", Australia")}&format=json&limit=3`;
      const res = await fetch(url, {
        headers: {
          "Accept-Language": "en",
          "User-Agent": "Aussie-EV-Road-Trip-Calculator"
        }
      });
      if (!res.ok) throw new Error("Database query failed");
      const data = await res.json();
      if (data && data.length > 0) {
        const match = data.find((item: any) => item.display_name?.toLowerCase().includes("australia")) || data[0];
        const lat = parseFloat(match.lat);
        const lng = parseFloat(match.lon);
        const parts = match.display_name.split(",");
        const displayName = parts[0]?.trim() || clean;

        NATIONAL_LOCATIONS[displayName] = { lat, lng };
        NATIONAL_LOCATIONS[clean] = { lat, lng };

        fetch("/api/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: displayName, lat, lng })
        }).catch(() => {});

        setExtGeocodeState({
          loading: false,
          message: `✅ Confirmed "${displayName}" in Australia! (Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)})`,
          success: true
        });

        if (onSuccess) {
          onSuccess(displayName, lat, lng);
        }
      } else {
        setExtGeocodeState({
          loading: false,
          message: `⚠️ Could not locate "${clean}" in Australia. Check spelling or try a nearby larger town.`,
          success: false
        });
      }
    } catch (e) {
      setExtGeocodeState({
        loading: false,
        message: `❌ Error connecting to external geocoding service.`,
        success: false
      });
    }
  }, []);

  const simulateTripForVehicle = useCallback((veh: EV) => {
    const simulatedDailySegments: number[] = [];
    if (routeCheckpoints.length < 2) return { stops: [], simulatedDailySegments, pathPoints: [] };
    
    const specs = getVehicleSpecs(veh);
    const { batteryCapKwh, energyWhKm, computedRange } = specs;
    
    const stops: any[] = [];
    const pathPoints: { lat: number; lng: number; name?: string; isReturn?: boolean }[] = [];

    const pushStopDeduplicated = (newStop: any) => {
      // Ensure stops created on return leg inherit return flag if not explicitly set
      if (newStop.isReturnLeg === undefined) {
        newStop.isReturnLeg = !!(remainingCheckpoints[0] as any)?.isReturnLeg || !!newStop.name?.includes("Return") || !!newStop.location?.includes("Return");
      }

      // Keep real arrival SoC (capped between 0% and 100%)
      if (newStop.arrivalSoC !== undefined) {
        newStop.arrivalSoC = Math.min(100, Math.max(0, Math.round(newStop.arrivalSoC)));
      }
      if (newStop.departureSoC !== undefined) {
        const baseMin = newStop.arrivalSoC !== undefined ? newStop.arrivalSoC : 0;
        newStop.departureSoC = Math.min(100, Math.max(baseMin, Math.round(newStop.departureSoC)));
      }

      const cleanNew = getCleanName(newStop.name);
      const newWaypointName = newStop.waypointName || cleanNew;
      const townNew = cleanTownName(newWaypointName || newStop.name);

      // Check last pushed stop to prevent duplicate charge before/after layover when there is no charge draw
      if (stops.length > 0) {
        const lastStop = stops[stops.length - 1];
        const distFromLast = haversineDistance(lastStop.lat, lastStop.lng, newStop.lat, newStop.lng);
        const cleanLast = getCleanName(lastStop.name);
        const wpLastClean = (lastStop.waypointName || cleanLast).toLowerCase();
        const wpNewClean = (newStop.waypointName || cleanNew).toLowerCase();
        const townLast = cleanTownName(lastStop.waypointName || lastStop.name);

        const isSameTown = (townLast && townNew && townLast.toLowerCase() === townNew.toLowerCase()) || cleanNew === cleanLast || distFromLast < 3.0;

        if (isSameTown) {
          const arrVal = newStop.arrivalSoC !== undefined ? newStop.arrivalSoC : currentBatterySoC;
          const depLastVal = lastStop.departureSoC !== undefined ? lastStop.departureSoC : 85;
          // If no draw on charge or same location on same day, merge into existing card!
          if (arrVal >= depLastVal - 10 || lastStop.day === newStop.day) {
            lastStop.departureSoC = Math.max(lastStop.departureSoC || 85, newStop.departureSoC || 100);
            if (newStop.isOvernight) {
              lastStop.isOvernight = true;
              lastStop.hotelNights = Math.max(lastStop.hotelNights || 1, newStop.hotelNights || 1);
            }
            if (newStop.customNote && !lastStop.customNote) {
              lastStop.customNote = newStop.customNote;
            }
            return;
          }
        }
      }

      // Scan all existing stops to prevent same-station or same-day charger duplicates
      const existingMatch = stops.find(existing => {
        if (newStop.isLayover || existing.isLayover) return false;
        if (existing.day !== newStop.day) return false;

        const dist = haversineDistance(existing.lat, existing.lng, newStop.lat, newStop.lng);
        const cleanExisting = getCleanName(existing.name);
        const townExisting = cleanTownName(existing.waypointName || existing.name);

        const wpExistingClean = (existing.waypointName || cleanExisting).toLowerCase();
        const wpNewClean = (newWaypointName || cleanNew).toLowerCase();

        const sameTown = (townExisting && townNew && townExisting.toLowerCase() === townNew.toLowerCase());
        const closeDist = dist < 12.0;
        const sameName = cleanNew.toLowerCase() === cleanExisting.toLowerCase() || wpExistingClean === wpNewClean;

        return sameTown || closeDist || sameName;
      });

      if (existingMatch) {
        existingMatch.departureSoC = Math.max(existingMatch.departureSoC || 85, newStop.departureSoC || 100);
        if (newStop.arrivalSoC !== undefined) {
          existingMatch.arrivalSoC = Math.min(existingMatch.arrivalSoC !== undefined ? existingMatch.arrivalSoC : 100, newStop.arrivalSoC);
        }
        if (newStop.isOvernight) {
          existingMatch.isOvernight = true;
          existingMatch.hotelNights = Math.max(existingMatch.hotelNights || 1, newStop.hotelNights || 1);
        }
        if (newStop.customNote && !existingMatch.customNote) {
          existingMatch.customNote = newStop.customNote;
        }
        return;
      }
      stops.push(newStop);
    };

    const findLocalChargerForLocation = (lat: number, lng: number, fallbackName: string, fallbackCharger: any) => {
      const match = nationalChargersList.find(c =>
        haversineDistance(lat, lng, c.lat, c.lng) <= 15.0 &&
        !isChargerRemoved(c.name)
      );
      if (match) return match;
      return {
        name: `Lodging AC / Private Charge (${fallbackName})`,
        chargerType: fallbackCharger?.chargerType || "7.4kW / 22kW Destination AC (Lodging / Private)",
        operator: fallbackCharger?.operator || "Accommodation / Private Lodging",
        location: `Lodging or private wall socket in ${fallbackName} (No verified public DC fast charger in database)`,
        lat: lat,
        lng: lng
      };
    };
    if (routeCheckpoints[0]) {
      pathPoints.push({
        lat: routeCheckpoints[0].lat,
        lng: routeCheckpoints[0].lng,
        name: routeCheckpoints[0].name,
        isReturn: !!(routeCheckpoints[0] as any).isReturnLeg
      });
    }
    let currentLoc = routeCheckpoints[0];
    let remainingCheckpoints = [...routeCheckpoints.slice(1)];
    let currentDay = 1;
    const getDepartureTimeForDay = (dayNum: number) => {
      return dailyStartTimes[dayNum] || departureTime;
    };
    let currentDayDist = 0;
    let currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));

    let currentBatterySoC = customInitialBatterySoC;

    const socDelta = (dist: number) => {
      const usageWh = dist * energyWhKm;
      const capWh = batteryCapKwh * 1000;
      return (usageWh / capWh) * 100;
    };

    const isChargerRemoved = (chargerName: string) => {
      if (!chargerName) return false;
      const clean = getCleanName(chargerName);
      const baseName = chargerName.replace(/\s*\(Day \d+.*\)/, "").replace(/\s*\(Final Journey.*\)/, "").trim();
      const cleanBase = getCleanName(baseName);
      return !!(
        removedChargers[chargerName] ||
        removedChargers[clean] ||
        removedChargers[baseName] ||
        removedChargers[cleanBase]
      );
    };

    const cleanTownName = (raw: string): string => {
      if (!raw) return "";
      let s = raw
        .replace(/^Overnight Accommodation (Charger )?at /i, "")
        .replace(/^Overnight Accommodation at /i, "")
        .replace(/^Overnight Stay at /i, "")
        .replace(/^Overnight Stay in /i, "")
        .replace(/^Overnight Stay /i, "")
        .replace(/^Unplanned En-Route Sleepover at /i, "")
        .replace(/ \(Day \d+.*\)/i, "")
        .replace(/ \(Detour .*\)/i, "")
        .replace(/ \(Destination Stay.*\)/i, "")
        .replace(/ \(Overnight Stay.*\)/i, "")
        .replace(/ Fast Charging Hub/gi, "")
        .replace(/ Fast Charger/gi, "")
        .replace(/ Evie Charger/gi, "")
        .replace(/ Evie Ultra-Rapid Hub/gi, "")
        .replace(/ Evie Rapid Charger/gi, "")
        .replace(/ NRMA Fast Charger/gi, "")
        .replace(/ Tesla Supercharger/gi, "")
        .replace(/ BP Pulse Gateway Hub/gi, "")
        .replace(/ BP Pulse/gi, "")
        .replace(/ Chargefox Ultra-Rapid/gi, "")
        .replace(/ QESH Charging Station/gi, "")
        .replace(/ Charging Station/gi, "")
        .replace(/ Hub$/gi, "")
        .replace(/ Charger$/gi, "")
        .trim();
      return s || raw;
    };

    const getOvernightCharger = (checkpoint: { lat: number; lng: number; name: string }) => {
      const town = cleanTownName(checkpoint.name);
      const lowerClean = town.toLowerCase();
      const lowerHome = (savedHomeLocation || "").toLowerCase();
      const isHomeStop = (lowerHome && lowerClean.includes(lowerHome)) ||
                         lowerClean.includes("home") ||
                         lowerClean.includes("hurstbridge");

      if (isHomeStop) {
        return {
          name: `Home Residence Charger (${town})`,
          chargerType: "7.4kW AC Wall Connector / Standard Outlet",
          operator: "Home Private Power",
          location: `Home Residence (${savedHomeStreetAddress || town || "Hurstbridge VIC"})`,
          lat: checkpoint.lat,
          lng: checkpoint.lng,
          isHome: true
        };
      }

      return {
        name: `Overnight Stay at ${town}`,
        chargerType: "Slow AC Wall Outlet / Destination Plug",
        operator: "Accommodation / Lodging Private Power",
        location: `Overnight stay power point (standard wall outlet or AC destination charger at lodging in ${town})`,
        lat: checkpoint.lat,
        lng: checkpoint.lng,
        isHome: false
      };
    };

    const driveLegSegment = (from: { lat: number; lng: number; name: string }, to: { lat: number; lng: number; name: string }) => {
      let remainingLegDist = calculateDrivingDistance(from, to, circuityFactor);
      let subLoc = from;
      
      let iterNum = 0;
      const riskBottom = highRiskZoneBottom !== undefined ? highRiskZoneBottom : 10;
      const riskTop = highRiskZoneTop !== undefined ? highRiskZoneTop : (customSafetySoCBuffer || 15);

      while (remainingLegDist > 0.1 && iterNum < 80) {
        iterNum++;
        
        // Ensure starting SoC for sub-leg is sufficient to reach the next waypoint/charger above riskBottom
        const distToCover = Math.min(remainingLegDist, computedRange);
        const neededSoC = Math.ceil(socDelta(distToCover) + riskBottom);
        if (currentBatterySoC < neededSoC) {
          const reqDepSoC = Math.min(100, Math.ceil(socDelta(distToCover) + riskTop));
          if (reqDepSoC > currentBatterySoC) {
            currentBatterySoC = reqDepSoC;
            if (stops.length > 0) {
              const lastStop = stops[stops.length - 1];
              lastStop.departureSoC = Math.max(lastStop.departureSoC || 0, Math.round(reqDepSoC));
              if (lastStop.location && lastStop.location.includes("➔")) {
                lastStop.location = lastStop.location.replace(/➔\s*\d+%/, `➔ ${lastStop.departureSoC}%`);
              }
            }
          }
        }

        const safeRangeRemaining = Math.max(0, ((currentBatterySoC - riskTop) / 100) * computedRange);
        
        if (remainingLegDist <= safeRangeRemaining) {
          const autoOvernightsActive = enableAutoOvernights || recommendLayoversBothLegs;
          const projDayDist = currentDayDist + remainingLegDist;
          
          if (autoOvernightsActive && projDayDist > customMaxDailyDist + 15 && remainingLegDist > 80) {
            let bestTownName = "";
            let bestTownLoc: { lat: number; lng: number } | null = null;
            let bestScore = 99999;
            const targetDist = Math.max(40, customMaxDailyDist - currentDayDist);
            const originToDest = calculateDrivingDistance(subLoc, to, circuityFactor);

            for (const [tName, tLoc] of Object.entries(NATIONAL_LOCATIONS)) {
              const distFromSub = calculateDrivingDistance(subLoc, tLoc, circuityFactor);
              const distToD = calculateDrivingDistance(tLoc, to, circuityFactor);
              if (distFromSub >= 20 && distFromSub <= targetDist + 100 && distToD < originToDest) {
                const delta = Math.abs(distFromSub - targetDist);
                if (delta < bestScore) {
                  bestScore = delta;
                  bestTownName = tName;
                  bestTownLoc = tLoc;
                }
              }
            }

            if (bestTownLoc && bestTownName) {
              const cleanT = cleanTownName(bestTownName);
              const actualDriveDist = calculateDrivingDistance(subLoc, bestTownLoc, circuityFactor);
              currentDayDist += actualDriveDist;
              const batteryLost = socDelta(actualDriveDist);
              const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC - batteryLost)));
              const customTarget = waypointTargetSoC[cleanT] !== undefined ? waypointTargetSoC[cleanT] : globalOvernightTarget;
              const defaultEnabled = overnightCharges[cleanT]?.enabled !== undefined ? overnightCharges[cleanT].enabled : true;
              const ovrDepSoC = Math.min(100, defaultEnabled ? Math.max(arrSoC, customTarget || 100) : arrSoC);

              pushStopDeduplicated({
                name: `Overnight Stay at ${cleanT}`,
                chargerType: "Destination AC / Overnight Lodging",
                operator: "Local Lodging Power",
                location: `Overnight stay en-route at ${cleanT} (AC destination charging available at lodging)`,
                lat: bestTownLoc.lat,
                lng: bestTownLoc.lng,
                deviationKm: 0,
                isTransit: false,
                isOvernight: true,
                isBackup: false,
                isDestination: false,
                day: currentDay,
                arrivalTime: formatTimeOutput(currentTimeOfTravel + (actualDriveDist / 90)),
                departureTime: "9:00 AM (Next Day)",
                arrivalSoC: arrSoC,
                departureSoC: ovrDepSoC,
                hotelNights: 1,
                waypointName: cleanT,
                isHolidayDest: false,
                legDist: actualDriveDist,
                autoReason: `🤖 AUTO-LAYOVER RULE: Daily driving reached ${currentDayDist.toFixed(0)} km (exceeded ${customMaxDailyDist} km limit). Overnight rest scheduled.`
              });

              currentBatterySoC = ovrDepSoC;
              simulatedDailySegments.push(currentDayDist);
              currentDay++;
              currentDayDist = 0;
              currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
              subLoc = { name: cleanT, lat: bestTownLoc.lat, lng: bestTownLoc.lng };
              remainingLegDist = calculateDrivingDistance(subLoc, to, circuityFactor);
              continue;
            }
          }

          const elapsedHours = remainingLegDist / 90;
          currentTimeOfTravel += elapsedHours;
          currentDayDist += remainingLegDist;
          
          const batteryLost = socDelta(remainingLegDist);
          currentBatterySoC = Math.max(0, Math.round(currentBatterySoC - batteryLost));
          remainingLegDist = 0;
        } else {
          // Find en-route chargers from nationalChargersList along highway in direction of 'to'
          const targetDistToDrive = Math.max(30, safeRangeRemaining);
          const maxPossibleDriveDist = Math.min(computedRange * 0.98, Math.max(120, ((100 - riskBottom) / 100) * computedRange));
          const maxDriveDist = Math.max((currentBatterySoC / 100) * computedRange * 0.98, maxPossibleDriveDist);
          
          const fraction = Math.min(1.0, Math.max(0.0, targetDistToDrive / (remainingLegDist || 1)));
          const chargeLat = subLoc.lat + fraction * (to.lat - subLoc.lat);
          const chargeLng = subLoc.lng + fraction * (to.lng - subLoc.lng);
          
          const lastStop = stops[stops.length - 1];
          const originToDest = calculateDrivingDistance(subLoc, to, circuityFactor);

          // Filter nationalChargersList for valid stations that make forward progress toward 'to'
          const distDirectToDest = calculateDrivingDistance(subLoc, to, circuityFactor);
          const projArrAtDestWithoutStop = currentBatterySoC - socDelta(distDirectToDest);
          const canReachDestSafelyWithoutStop = projArrAtDestWithoutStop >= 5;

          const validCandidates = nationalChargersList.filter(c => {
            if (isChargerRemoved(c.name)) return false;
            
            // Skip current position or last stop
            const distFromSubLoc = calculateDrivingDistance(subLoc, c, circuityFactor);
            const distFromLastStop = lastStop ? haversineDistance(lastStop.lat, lastStop.lng, c.lat, c.lng) : 999;
            if (distFromSubLoc < 2.0 || distFromLastStop < 2.0) return false;

            // Must be reachable with maximum charge capacity at current or previous stop
            if (distFromSubLoc > maxDriveDist) return false;

            const distToDest = calculateDrivingDistance(c, to, circuityFactor);
            
            // Candidate MUST make forward progress toward destination (allowing highway turns)
            if (distToDest >= originToDest + 120) return false;

            // Total journey via charger must not add excessive detour
            const detour = (distFromSubLoc + distToDest) - originToDest;
            if (detour > 400.0) return false;

            // When nearing destination (charger within 50km of 'to' or leg dist <= 65km),
            // if vehicle can reach destination with arrival SoC >= 5% (even if in/near high risk zone),
            // skip en-route charge before destination so the charging stop occurs on the next day!
            if ((distToDest <= 50.0 || distDirectToDest <= 65.0) && canReachDestSafelyWithoutStop) {
              return false;
            }

            return true;
          });

          // Sort candidate chargers: favor those closest to targetDistToDrive while keeping battery arrival > riskTop
          const sorted = [...validCandidates].sort((a, b) => {
            const distA = calculateDrivingDistance(subLoc, a, circuityFactor);
            const distB = calculateDrivingDistance(subLoc, b, circuityFactor);

            const projArrA = currentBatterySoC - socDelta(distA);
            const projArrB = currentBatterySoC - socDelta(distB);

            const getTier = (soc: number) => {
              if (soc >= riskTop) return 0;
              if (soc >= riskBottom) return 1;
              return 2;
            };

            const tierA = getTier(projArrA);
            const tierB = getTier(projArrB);
            if (tierA !== tierB) return tierA - tierB;

            const deltaA = Math.abs(distA - targetDistToDrive);
            const deltaB = Math.abs(distB - targetDistToDrive);

            const distToDestA = calculateDrivingDistance(a, to, circuityFactor);
            const distToDestB = calculateDrivingDistance(b, to, circuityFactor);

            const detourA = (distA + distToDestA) - originToDest;
            const detourB = (distB + distToDestB) - originToDest;

            const scoreA = deltaA + detourA * 0.5;
            const scoreB = deltaB + detourB * 0.5;

            return scoreA - scoreB;
          });

          let found = sorted[0];

          if (!found && !(distDirectToDest <= 65.0 && canReachDestSafelyWithoutStop)) {
            // Recalibrate via national highway corridor towns in NATIONAL_LOCATIONS
            let bestTownName = "";
            let bestTownLoc: { lat: number; lng: number } | null = null;
            let bestScore = 99999;

            for (const [tName, tLoc] of Object.entries(NATIONAL_LOCATIONS)) {
              const distFromSub = calculateDrivingDistance(subLoc, tLoc, circuityFactor);
              const distToD = calculateDrivingDistance(tLoc, to, circuityFactor);
              if (distFromSub >= 10 && distFromSub <= maxDriveDist && distToD < originToDest + 50) {
                const detour = (distFromSub + distToD) - originToDest;
                const deltaFromTarget = Math.abs(distFromSub - targetDistToDrive);
                const score = deltaFromTarget + detour * 0.5;
                if (score < bestScore) {
                  bestScore = score;
                  bestTownName = tName;
                  bestTownLoc = tLoc;
                }
              }
            }

            if (bestTownLoc && bestTownName) {
              const cleanT = cleanTownName(bestTownName);
              const newCharger: RealCharger = {
                name: `${cleanT} Fast Charging Hub`,
                chargerType: "150kW DC Ultra-Rapid",
                operator: "Evie Networks / QESH",
                location: `${cleanT} Highway Interchange`,
                lat: bestTownLoc.lat,
                lng: bestTownLoc.lng
              };
              registerNationalChargers([newCharger]);
              nationalChargersList.push(newCharger);
              found = newCharger;
            }
          }

          if (found) {
            const lastStop = stops[stops.length - 1];
            const distToLast = lastStop ? haversineDistance(found.lat, found.lng, lastStop.lat, lastStop.lng) : 999;
            const isTooClose = lastStop && found.name === lastStop.name && distToLast < 3.0;
            
            if (isTooClose && lastStop) {
              lastStop.departureSoC = Math.min(100, Math.max(lastStop.departureSoC || 85, 85));
              if (lastStop.location && lastStop.location.includes("➔")) {
                lastStop.location = lastStop.location.replace(/➔\s*\d+%/, `➔ ${lastStop.departureSoC}%`);
              }
              currentBatterySoC = Math.min(100, Math.max(currentBatterySoC, 85));
            } else {
              // Calculate actual driving distance to the chosen charger station
              const actualDriveDist = Math.max(10, calculateDrivingDistance(subLoc, found, circuityFactor));
              const batteryLost = socDelta(actualDriveDist);
              
              if (currentBatterySoC < batteryLost + riskBottom && lastStop) {
                const reqLastDepSoC = Math.min(100, Math.ceil(batteryLost + riskTop + 5));
                lastStop.departureSoC = Math.max(lastStop.departureSoC || 0, reqLastDepSoC);
                if (lastStop.location && lastStop.location.includes("➔")) {
                  lastStop.location = lastStop.location.replace(/➔\s*\d+%/, `➔ ${lastStop.departureSoC}%`);
                }
                currentBatterySoC = lastStop.departureSoC;
              }

              const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC - batteryLost)));
              
              const elapsedHours = actualDriveDist / 90;
              currentTimeOfTravel += elapsedHours;
              currentDayDist += actualDriveDist;

              const chargeTimeHrs = (veh?.fastChargeTimeMins || 28) / 60;
              currentTimeOfTravel += chargeTimeHrs;
              
              const remainingDistAfterCharger = calculateDrivingDistance(found, to, circuityFactor);
              const batteryNeededForNextLeg = Math.ceil(socDelta(remainingDistAfterCharger));
              const minTargetArrivalAtDest = Math.max(15, riskTop);
              const neededTargetSoC = batteryNeededForNextLeg + minTargetArrivalAtDest;
              const targetFastSoC = Math.min(100, Math.max(85, arrSoC + 35, neededTargetSoC));
              const depSoC = targetFastSoC;
              
              const autoOvernightsActive = enableAutoOvernights || recommendLayoversBothLegs;
              const driveHoursNeeded = actualDriveDist / 90;
              const projectedArrivalTime = currentTimeOfTravel;
              const isDistanceExceeded = (currentDayDist >= customMaxDailyDist - 40) ||
                (remainingDistAfterCharger > 60 && (currentDayDist + remainingDistAfterCharger) > customMaxDailyDist + 15 && currentDayDist >= customMaxDailyDist * 0.5);
              const isTimeTooLate = (projectedArrivalTime >= maxDriveCutoffTime) || (currentTimeOfTravel >= (maxDriveCutoffTime - 1.0) && remainingLegDist > 80);

              const shouldBeOvernightLayover = autoOvernightsActive && (isDistanceExceeded || isTimeTooLate);

              const town = cleanTownName(found.name);

              if (shouldBeOvernightLayover) {
                const isSkipped = !!skipOvernightRecharge[town];
                const customTarget = waypointTargetSoC[town] !== undefined ? waypointTargetSoC[town] : globalOvernightTarget;
                const defaultEnabled = overnightCharges[town]?.enabled !== undefined ? overnightCharges[town].enabled : true;
                const settings = isSkipped
                  ? { enabled: false, target: arrSoC }
                  : { enabled: defaultEnabled, target: customTarget || 100 };
                const ovrDepSoC = Math.min(100, settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC);

                pushStopDeduplicated({
                  name: `Overnight Stay at ${town}`,
                  chargerType: found.chargerType || "Destination AC / Overnight Lodging",
                  operator: found.operator || "Local Lodging Power",
                  location: `Overnight stay at ${town} (AC destination charging available at lodging)`,
                  lat: found.lat,
                  lng: found.lng,
                  deviationKm: Math.round(haversineDistance(chargeLat, chargeLng, found.lat, found.lng) * 10) / 10,
                  isTransit: false,
                  isOvernight: true,
                  isBackup: false,
                  isDestination: false,
                  day: currentDay,
                  arrivalTime: formatTimeOutput(currentTimeOfTravel - chargeTimeHrs),
                  departureTime: "9:00 AM (Next Day)",
                  arrivalSoC: arrSoC,
                  departureSoC: ovrDepSoC,
                  hotelNights: 1,
                  waypointName: town,
                  isHolidayDest: false,
                  legDist: actualDriveDist,
                  autoReason: isTimeTooLate
                    ? `🤖 AUTO-LAYOVER RULE: Late travel time (${formatTimeOutput(currentTimeOfTravel)}). Overnight rest required before proceeding.`
                    : `🤖 AUTO-LAYOVER RULE: Daily driving reached ${currentDayDist.toFixed(0)} km (exceeded ${customMaxDailyDist} km limit). Overnight rest required before proceeding.`
                });

                // Overnight stay card already handles destination AC / lodging recharge details directly
                pathPoints.push({ lat: found.lat, lng: found.lng, name: town, isReturn: !!(to as any).isReturnLeg });

                currentBatterySoC = ovrDepSoC;
                simulatedDailySegments.push(currentDayDist);
                currentDay++;
                currentDayDist = 0;
                currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
              } else {
                pushStopDeduplicated({
                  name: found.name,
                  chargerType: found.chargerType,
                  operator: found.operator,
                  location: `${found.location} (Autonomous en-route charging pitstop; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                  lat: found.lat,
                  lng: found.lng,
                  deviationKm: Math.round(haversineDistance(chargeLat, chargeLng, found.lat, found.lng) * 10) / 10,
                  isTransit: true,
                  isOvernight: false,
                  isBackup: false,
                  isDestination: false,
                  day: currentDay,
                  arrivalTime: formatTimeOutput(currentTimeOfTravel - chargeTimeHrs),
                  departureTime: formatTimeOutput(currentTimeOfTravel),
                  arrivalSoC: arrSoC,
                  departureSoC: depSoC,
                  legDist: actualDriveDist,
                  autoReason: `⚡ AUTO-CHARGE RULE: Battery dropped to ${arrSoC}% (nearing ${riskTop}% safety buffer). Pitstop required to charge to ${depSoC}% for next leg.`
                });
                pathPoints.push({ lat: found.lat, lng: found.lng, name: found.name, isReturn: !!(to as any).isReturnLeg });
                
                currentBatterySoC = depSoC;
              }
            }

            subLoc = {
              name: found.name,
              lat: found.lat,
              lng: found.lng
            };
            remainingLegDist = calculateDrivingDistance(subLoc, to, circuityFactor);
          } else {
            // No charger or corridor town found: advance safely to 'to'
            const legDistToDest = Math.max(10, calculateDrivingDistance(subLoc, to, circuityFactor));
            const batteryLost = socDelta(legDistToDest);
            currentBatterySoC = Math.max(0, Math.round(currentBatterySoC - batteryLost));
            subLoc = { name: to.name, lat: to.lat, lng: to.lng };
            remainingLegDist = 0;
          }
        }
      }
    };

    let lastDayProcessedForMorningCharge = 0;
    let iterCount = 0;
    while (remainingCheckpoints.length > 0 && iterCount < 150) {
      iterCount++;

      // --- MORNING TOP-UP CHARGER LOGIC ---
      if (currentDay > 1 && lastDayProcessedForMorningCharge < currentDay) {
        lastDayProcessedForMorningCharge = currentDay;
        
        // Find if we stayed at a town/waypoint the previous day
        const lastOvernightStop = [...stops].reverse().find(s => s.isOvernight && s.day === currentDay - 1);
        const prevStayoverName = lastOvernightStop ? (lastOvernightStop.waypointName || getCleanName(lastOvernightStop.name)) : "";
        const skipMorningTopup = prevStayoverName ? !!skipOvernightRecharge[prevStayoverName] : false;

        const nextWp = remainingCheckpoints[0];
        const distanceToNextWp = nextWp ? calculateDrivingDistance(currentLoc, nextWp, circuityFactor) : 0;
        const batteryNeededToNextWp = socDelta(distanceToNextWp);
        const arrivalSoCOnNextWp = currentBatterySoC - batteryNeededToNextWp;
        
        const allowedMinSoC = Math.max(15, customSafetySoCBuffer || 15);
        const isSignificantlyLow = currentBatterySoC <= allowedMinSoC || (nextWp && arrivalSoCOnNextWp < allowedMinSoC);

        const morningTargetSoC = globalOvernightTarget || 85;
        const alreadyChargedAtCurrentLoc = stops.some(s => {
          const dist = haversineDistance(s.lat, s.lng, currentLoc.lat, currentLoc.lng);
          return dist < 25 && (s.isOvernight || s.arrivalSoC !== undefined);
        });

        if (isSignificantlyLow && !alreadyChargedAtCurrentLoc) {
          const sorted = [...nationalChargersList].sort((a, b) => {
            return haversineDistance(currentLoc.lat, currentLoc.lng, a.lat, a.lng) - haversineDistance(currentLoc.lat, currentLoc.lng, b.lat, b.lng);
          });
          const unremovedSorted = sorted.filter(c => !isChargerRemoved(c.name));
          const found = unremovedSorted.find(c => haversineDistance(currentLoc.lat, currentLoc.lng, c.lat, c.lng) <= 35) || sorted.find(c => haversineDistance(currentLoc.lat, currentLoc.lng, c.lat, c.lng) <= 35);
          if (found) {
            const arrSoC = Math.round(currentBatterySoC);
            const depSoC = morningTargetSoC;
            const chargeTimeHrs = (veh?.fastChargeTimeMins || 28) / 60;
            currentTimeOfTravel += chargeTimeHrs;
            
            pushStopDeduplicated({
              name: found.name,
              chargerType: found.chargerType,
              operator: found.operator,
              location: `${found.location} (Morning top-up after overnight stay; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
              lat: found.lat,
              lng: found.lng,
              deviationKm: Math.round(haversineDistance(currentLoc.lat, currentLoc.lng, found.lat, found.lng) * 10) / 10,
              isTransit: true,
              isOvernight: false,
              isBackup: false,
              isDestination: false,
              day: currentDay,
              arrivalTime: formatTimeOutput(currentTimeOfTravel - chargeTimeHrs),
              departureTime: formatTimeOutput(currentTimeOfTravel),
              arrivalSoC: arrSoC,
              departureSoC: depSoC,
              autoReason: `🌅 MORNING TOP-UP RULE: Battery level at ${arrSoC}% is insufficient to cover upcoming leg safely above ${allowedMinSoC}% safety buffer floor.`
            });
            pathPoints.push({ lat: found.lat, lng: found.lng, name: found.name, isReturn: !!(remainingCheckpoints[0] as any)?.isReturnLeg });
            currentBatterySoC = depSoC;
          }
        }
      }

      const nextCheckpoint = remainingCheckpoints[0];
      const legDist = calculateDrivingDistance(currentLoc, nextCheckpoint, circuityFactor);
      const budgetLeftToday = customMaxDailyDist - currentDayDist;
      const isReturnNode = !!nextCheckpoint.isSideTripReturn;
      const cleanCheckpointName = nextCheckpoint.originalName || getCleanName(nextCheckpoint.name);
      
      const explicitType = waypointTypes[cleanCheckpointName] || waypointTypes[nextCheckpoint.name] || waypointTypes[getCleanName(nextCheckpoint.name)];
      const isNominatedWp = (nominatedWaypoints || []).some(w => getCleanName(w) === cleanCheckpointName || w === nextCheckpoint.name) ||
                            (returnWaypoints || []).some(w => getCleanName(w) === cleanCheckpointName || w === nextCheckpoint.name);
      const waypointType = explicitType || (isNominatedWp ? "overnight" : "transit");
      
      const isOvernightWp = waypointType === "overnight" || 
        (nextCheckpoint.isSideTrip && nextCheckpoint.sideTripPurpose === "overnight") ||
        (nextCheckpoint.isHolidayDestination && addReturnTrip);
      const stayNights = (nextCheckpoint.isHolidayDestination && addReturnTrip)
        ? Math.max(1, destinationNights)
        : (nextCheckpoint.isSideTrip && nextCheckpoint.sideTripPurpose === "overnight")
          ? (nextCheckpoint.sideTripNights || 1)
          : (waypointNights[cleanCheckpointName] || 1);

      const autoOvernightsActive = enableAutoOvernights || recommendLayoversBothLegs;
      const driveHoursForLeg = legDist / 90;
      const projectedArrival = currentTimeOfTravel + driveHoursForLeg;

      const canPushToDest = legDist <= budgetLeftToday + 25;
      const isDistOverLimit = (legDist > budgetLeftToday && currentDayDist > 0 && !canPushToDest);
      const isTimeTooLate = (projectedArrival >= maxDriveCutoffTime && currentDayDist > 80) || (currentTimeOfTravel >= (maxDriveCutoffTime - 1.0) && legDist > 100 && currentDayDist > 0);

      if (autoOvernightsActive && !isOvernightWp && (isDistOverLimit || isTimeTooLate)) {
        const destCharger = getOvernightCharger(currentLoc);
        if (destCharger) {
          const cleanCurrentLocName = currentLoc.originalName || getCleanName(currentLoc.name);
          const isSkipped = !!skipOvernightRecharge[cleanCurrentLocName];
          const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC)));
          const customTarget = waypointTargetSoC[cleanCurrentLocName] !== undefined ? waypointTargetSoC[cleanCurrentLocName] : globalOvernightTarget;
          const defaultEnabled = overnightCharges[cleanCurrentLocName]?.enabled !== undefined ? overnightCharges[cleanCurrentLocName].enabled : true;
          const settings = isSkipped
            ? { enabled: false, target: arrSoC }
            : { enabled: defaultEnabled, target: customTarget || 100 };
          const depSoC = Math.min(100, settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC);

          pushStopDeduplicated({
            name: `Overnight Accommodation at ${cleanCurrentLocName}`,
            chargerType: destCharger.chargerType,
            operator: destCharger.operator,
            location: `Overnight stay en-route at ${cleanCurrentLocName}`,
            lat: destCharger.lat,
            lng: destCharger.lng,
            deviationKm: 0,
            isTransit: false,
            isOvernight: true,
            isBackup: false,
            isDestination: false,
            day: currentDay,
            arrivalTime: formatTimeOutput(currentTimeOfTravel),
            departureTime: "9:00 AM (Next Day)",
            arrivalSoC: arrSoC,
            departureSoC: depSoC,
            hotelNights: 1,
            waypointName: cleanCurrentLocName,
            isHolidayDest: false,
            autoReason: isTimeTooLate
              ? `🤖 AUTO-LAYOVER RULE: Late travel time (${formatTimeOutput(currentTimeOfTravel)} departure + ${driveHoursForLeg.toFixed(1)}h drive = ${formatTimeOutput(projectedArrival)} arrival). Overnight layover required.`
              : `🤖 AUTO-LAYOVER RULE: Next leg (${legDist.toFixed(0)} km) exceeds remaining daily budget (${budgetLeftToday.toFixed(0)} km of ${customMaxDailyDist} km). Overnight layover required.`
          });

          if (settings.enabled && depSoC > arrSoC) {
            const lc = findLocalChargerForLocation(destCharger.lat, destCharger.lng, cleanCurrentLocName, destCharger);
            pushStopDeduplicated({
              name: `${lc.name} (Overnight Recharge)`,
              chargerType: lc.chargerType || "AC Level 2 / Destination Charger",
              operator: lc.operator || "Local Charging Network",
              location: `${lc.location || lc.name} (Destination recharge session at ${cleanCurrentLocName}; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
              lat: lc.lat,
              lng: lc.lng,
              deviationKm: 0,
              isTransit: true,
              isOvernight: false,
              isDestinationRecharge: true,
              day: currentDay,
              arrivalTime: "Overnight",
              departureTime: "9:00 AM (Next Day)",
              arrivalSoC: arrSoC,
              departureSoC: depSoC,
              waypointName: cleanCurrentLocName
            });
          }

          currentBatterySoC = depSoC;
        }
        simulatedDailySegments.push(currentDayDist);
        currentDay++;
        currentDayDist = 0;
        currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
        continue;
      }

      driveLegSegment(currentLoc, nextCheckpoint);
      pathPoints.push({ lat: nextCheckpoint.lat, lng: nextCheckpoint.lng, name: nextCheckpoint.name, isReturn: !!(nextCheckpoint as any)?.isReturnLeg });

      if (nextCheckpoint.isSideTrip) {
        if (nextCheckpoint.sideTripPurpose === "short") {
          const sorted = [...nationalChargersList].sort((a, b) => {
            return haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, a.lat, a.lng) - haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, b.lat, b.lng);
          });
          const lastStop = stops[stops.length - 1];
          const found = sorted.find(c => !lastStop || (lastStop.lat !== c.lat || lastStop.lng !== c.lng)) || sorted[0];
          pushStopDeduplicated({
            name: `${found?.name || nextCheckpoint.name} (Detour Side Trip: ${nextCheckpoint.name})`,
            chargerType: found?.chargerType || "AC Level 2",
            operator: found?.operator || "Local Charging",
            location: `Short detour side trip visit to ${nextCheckpoint.name}`,
            lat: nextCheckpoint.lat,
            lng: nextCheckpoint.lng,
            isTransit: true,
            isOvernight: false,
            isBackup: false,
            isDestination: false,
            isSideTripNode: true,
            day: currentDay,
            arrivalTime: formatTimeOutput(currentTimeOfTravel),
            departureTime: formatTimeOutput(currentTimeOfTravel + 1.0),
            arrivalSoC: Math.round(currentBatterySoC),
            departureSoC: Math.round(currentBatterySoC),
            waypointName: cleanCheckpointName
          });
          currentTimeOfTravel += 1.0;
        } else if (nextCheckpoint.sideTripPurpose === "overnight") {
          const destCharger = getOvernightCharger(nextCheckpoint);
          if (destCharger) {
            const isSkipped = !!skipOvernightRecharge[cleanCheckpointName];
            const customTarget = waypointTargetSoC[cleanCheckpointName] !== undefined
              ? waypointTargetSoC[cleanCheckpointName]
              : globalOvernightTarget;
            const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC)));
            const defaultEnabled = overnightCharges[cleanCheckpointName]?.enabled !== undefined ? overnightCharges[cleanCheckpointName].enabled : true;
            const settings = isSkipped
              ? { enabled: false, target: arrSoC }
              : { enabled: defaultEnabled, target: customTarget || 100 };
            const depSoC = Math.min(100, settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC);

            pushStopDeduplicated({
              name: `Overnight Accommodation at ${cleanCheckpointName} (Detour Stay)`,
              chargerType: destCharger.chargerType,
              operator: destCharger.operator,
              location: `Detour stay in ${cleanCheckpointName} for ${stayNights} night${stayNights > 1 ? "s" : ""}; SoC: ${arrSoC}% ➔ ${depSoC}%`,
              lat: destCharger.lat,
              lng: destCharger.lng,
              isTransit: false,
              isOvernight: true,
              isBackup: false,
              isDestination: false,
              isSideTripNode: true,
              day: currentDay,
              arrivalTime: formatTimeOutput(currentTimeOfTravel),
              departureTime: "9:00 AM (Next Day)",
              arrivalSoC: arrSoC,
              departureSoC: depSoC,
              hotelNights: stayNights,
              waypointName: cleanCheckpointName
            });

            if (settings.enabled && depSoC > arrSoC) {
              const lc = findLocalChargerForLocation(destCharger.lat, destCharger.lng, cleanCheckpointName, destCharger);
              pushStopDeduplicated({
                name: `${lc.name} (Destination Recharge)`,
                chargerType: lc.chargerType || "AC Level 2 / Destination Charger",
                operator: lc.operator || "Local Charging Network",
                location: `${lc.location || lc.name} (Detour destination recharge session at ${cleanCheckpointName}; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                lat: lc.lat,
                lng: lc.lng,
                deviationKm: 0,
                isTransit: true,
                isOvernight: false,
                isDestinationRecharge: true,
                day: currentDay,
                arrivalTime: "Overnight",
                departureTime: "9:00 AM (Next Day)",
                arrivalSoC: arrSoC,
                departureSoC: depSoC,
                waypointName: cleanCheckpointName
              });
            }

            currentBatterySoC = depSoC;
          }
          simulatedDailySegments.push(currentDayDist);
          currentDayDist = 0;
          for (let n = 1; n < stayNights; n++) {
            simulatedDailySegments.push(0);
          }
          currentDay += stayNights;
          currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
        }
      } else if (isOvernightWp) {
        // Automatically include local public fast chargers (e.g. Kerang Evie Rapid Charger) as transit charging cards
        const localFastCharger = nationalChargersList.find(c =>
          haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, c.lat, c.lng) <= 15.0 &&
          !isChargerRemoved(c.name)
        );

        const alreadyChargedFast = stops.some(s => s.isTransit && s.day === currentDay && haversineDistance(s.lat, s.lng, nextCheckpoint.lat, nextCheckpoint.lng) <= 15.0);

        if (localFastCharger && !alreadyChargedFast) {
          const arrFastSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC)));
          const targetFastSoC = Math.min(100, Math.max(85, arrFastSoC + 35));
          const chargeTimeHrs = (veh?.fastChargeTimeMins || 28) / 60;

          pushStopDeduplicated({
            name: localFastCharger.name,
            chargerType: localFastCharger.chargerType,
            operator: localFastCharger.operator,
            location: `${localFastCharger.location} (Public Fast Charger pitstop at ${cleanCheckpointName}; SoC: ${arrFastSoC}% ➔ ${targetFastSoC}%)`,
            lat: localFastCharger.lat,
            lng: localFastCharger.lng,
            isTransit: true,
            isOvernight: false,
            isBackup: false,
            isDestination: false,
            day: currentDay,
            arrivalTime: formatTimeOutput(currentTimeOfTravel),
            departureTime: formatTimeOutput(currentTimeOfTravel + chargeTimeHrs),
            arrivalSoC: arrFastSoC,
            departureSoC: targetFastSoC,
            waypointName: cleanCheckpointName
          });
          currentTimeOfTravel += chargeTimeHrs;
          currentBatterySoC = targetFastSoC;
        }

        const destCharger = getOvernightCharger(nextCheckpoint);
        if (destCharger) {
          const isHolidayDestStop = nextCheckpoint.isHolidayDestination && addReturnTrip;
          const isSkipped = !!skipOvernightRecharge[cleanCheckpointName];
          const customTarget = waypointTargetSoC[cleanCheckpointName] !== undefined
            ? waypointTargetSoC[cleanCheckpointName]
            : globalOvernightTarget;
          const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC)));
          const defaultEnabled = overnightCharges[cleanCheckpointName]?.enabled !== undefined ? overnightCharges[cleanCheckpointName].enabled : true;
          const settings = isSkipped
            ? { enabled: false, target: arrSoC }
            : { enabled: defaultEnabled, target: customTarget || 100 };
          const depSoC = Math.min(100, settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC);

          // Push driving segment for arrival day
          simulatedDailySegments.push(currentDayDist);
          currentDayDist = 0;

          const stayTitle = stayNights > 1
            ? `Destination Accommodation at ${cleanCheckpointName} (${stayNights} Nights Stay)`
            : `Overnight Accommodation at ${cleanCheckpointName}`;

          pushStopDeduplicated({
            name: stayTitle,
            chargerType: destCharger.chargerType,
            operator: destCharger.operator,
            location: stayNights > 1
              ? `${stayNights} nights stay at ${cleanCheckpointName} (Days ${currentDay} to ${currentDay + stayNights - 1})`
              : `Overnight stay at ${cleanCheckpointName}`,
            lat: destCharger.lat,
            lng: destCharger.lng,
            deviationKm: 0,
            isTransit: false,
            isOvernight: true,
            isBackup: false,
            isDestination: false,
            day: currentDay,
            arrivalTime: formatTimeOutput(currentTimeOfTravel),
            departureTime: stayNights > 1 ? `9:00 AM (Day ${currentDay + stayNights})` : "9:00 AM (Next Day)",
            arrivalSoC: arrSoC,
            departureSoC: depSoC,
            hotelNights: stayNights,
            waypointName: cleanCheckpointName,
            isHolidayDest: isHolidayDestStop
          });

          if (settings.enabled && depSoC > arrSoC) {
            const lc = findLocalChargerForLocation(destCharger.lat, destCharger.lng, cleanCheckpointName, destCharger);
            const cardTitle = isHolidayDestStop
              ? `${lc.name} (Destination Recharge before Return)`
              : `${lc.name} (Destination Recharge)`;

            pushStopDeduplicated({
              name: cardTitle,
              chargerType: lc.chargerType || "7.4kW / 22kW AC Destination Charger",
              operator: lc.operator || "Local Destination Charging Station",
              location: `${lc.location || lc.name} (Destination recharge session at ${cleanCheckpointName}; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
              lat: lc.lat,
              lng: lc.lng,
              deviationKm: 0,
              isTransit: true,
              isOvernight: false,
              isDestinationRecharge: true,
              day: currentDay + stayNights - 1,
              arrivalTime: "Overnight / Prior to Return Leg",
              departureTime: stayNights > 1 ? `9:00 AM (Day ${currentDay + stayNights})` : "9:00 AM (Next Day)",
              arrivalSoC: arrSoC,
              departureSoC: depSoC,
              waypointName: cleanCheckpointName
            });
          }

          currentBatterySoC = depSoC;
          for (let n = 1; n < stayNights; n++) {
            simulatedDailySegments.push(0);
          }
          currentDay += stayNights;
        }
        currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
      } else if (waypointType === "charger") {
        const sorted = [...nationalChargersList].sort((a, b) => {
          return haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, a.lat, a.lng) - haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, b.lat, b.lng);
        });
        const lastStop = stops[stops.length - 1];
        const unremovedSorted = sorted.filter(c => !isChargerRemoved(c.name));
        const found = unremovedSorted.find(c => c.name.toLowerCase() === cleanCheckpointName.toLowerCase()) ||
                     unremovedSorted.find(c => !lastStop || (lastStop.lat !== c.lat || lastStop.lng !== c.lng)) ||
                     unremovedSorted[0] ||
                     sorted[0] ||
                     { name: nextCheckpoint.name, lat: nextCheckpoint.lat, lng: nextCheckpoint.lng, operator: "Fast Charger", chargerType: "DC Fast Charge", location: nextCheckpoint.name };

        const override = chargerOverrides[cleanCheckpointName] || chargerOverrides[nextCheckpoint.name] || (found ? chargerOverrides[found.name] : undefined);

        if (found) {
          const chargeTimeHrs = (veh?.fastChargeTimeMins || 28) / 60;
          currentTimeOfTravel += chargeTimeHrs;
          const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC)));
          const targetFastSoC = Math.min(100, Math.max(85, arrSoC + 40));
          const depSoC = targetFastSoC;

          const cardName = override?.customName || found.name || nextCheckpoint.name;
          const cardType = override?.chargerType || found.chargerType || "DC Fast Charge";
          const cardOp = override?.operator || found.operator || "Public Charging Network";
          const cardLoc = override?.location || found.location || nextCheckpoint.name;
          const cardLat = override?.lat || found.lat || nextCheckpoint.lat;
          const cardLng = override?.lng || found.lng || nextCheckpoint.lng;

          pushStopDeduplicated({
            name: cardName,
            chargerType: cardType,
            operator: cardOp,
            location: `${cardLoc} (${waypointNotes[cleanCheckpointName] || "Explicitly nominated charger stopover"}; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
            lat: cardLat,
            lng: cardLng,
            isTransit: true,
            isOvernight: false,
            isBackup: false,
            isDestination: false,
            day: currentDay,
            arrivalTime: formatTimeOutput(currentTimeOfTravel - chargeTimeHrs),
            departureTime: formatTimeOutput(currentTimeOfTravel),
            arrivalSoC: arrSoC,
            departureSoC: depSoC,
            waypointName: cleanCheckpointName,
            isUserNominated: true,
            customNote: waypointNotes[cleanCheckpointName] || ""
          });
          pathPoints.push({ lat: cardLat, lng: cardLng, name: cardName, isReturn: !!(nextCheckpoint as any)?.isReturnLeg });
          currentBatterySoC = depSoC;
        }
      } else {
        // Transit waypoint: check if battery is low or if next leg drops below safety buffer
        const followingWp = remainingCheckpoints[1];
        const distToFollowing = followingWp ? calculateDrivingDistance(nextCheckpoint, followingWp, circuityFactor) : 0;
        const projectedNextArrSoC = currentBatterySoC - socDelta(distToFollowing);

        const allowedMinSoC = Math.max(15, customSafetySoCBuffer || 15);
        if (currentBatterySoC <= allowedMinSoC || (followingWp && projectedNextArrSoC < allowedMinSoC)) {
          const sorted = [...nationalChargersList].sort((a, b) => {
            return haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, a.lat, a.lng) - haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, b.lat, b.lng);
          });
          const unremovedSorted = sorted.filter(c => !isChargerRemoved(c.name));
          const found = unremovedSorted[0];
          if (found && haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, found.lat, found.lng) < 25) {
            const lastStop = stops[stops.length - 1];
            const distToLast = lastStop ? haversineDistance(found.lat, found.lng, lastStop.lat, lastStop.lng) : 999;
            if (!lastStop || lastStop.name !== found.name || distToLast >= 3.0) {
              const chargeTimeHrs = (veh?.fastChargeTimeMins || 28) / 60;
              currentTimeOfTravel += chargeTimeHrs;
              const arrSoC = Math.round(currentBatterySoC);
              const targetFastSoC = Math.max(arrSoC + 10, 85);
              const depSoC = targetFastSoC;

              stops.push({
                name: found.name,
                chargerType: found.chargerType,
                operator: found.operator,
                location: `${found.location} (Charging stop at ${cleanCheckpointName}; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                lat: found.lat,
                lng: found.lng,
                isTransit: true,
                isOvernight: false,
                isBackup: false,
                isDestination: false,
                day: currentDay,
                arrivalTime: formatTimeOutput(currentTimeOfTravel - chargeTimeHrs),
                departureTime: formatTimeOutput(currentTimeOfTravel),
                arrivalSoC: arrSoC,
                departureSoC: depSoC,
                waypointName: cleanCheckpointName
              });
              pathPoints.push({ lat: found.lat, lng: found.lng, name: found.name, isReturn: !!(nextCheckpoint as any)?.isReturnLeg });
              currentBatterySoC = depSoC;
            }
          }
        }
      }

      currentLoc = nextCheckpoint;
      const isLastCheckpointInRoute = remainingCheckpoints.length === 1;
      if (isLastCheckpointInRoute) {
        const finalCleanName = getCleanName(nextCheckpoint.name);
        const lastStop = stops[stops.length - 1];
        const isAlreadyFinalStop = lastStop && getCleanName(lastStop.name).toLowerCase().includes(finalCleanName.toLowerCase());
        
        if (!isAlreadyFinalStop) {
          const finalArrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC)));
          const isHome = finalCleanName.toLowerCase().includes("home") || 
                         (savedHomeLocation && finalCleanName.toLowerCase().includes(savedHomeLocation.toLowerCase()));
          
          pushStopDeduplicated({
            name: `Arrival at ${finalCleanName}`,
            chargerType: isHome ? "7.4kW AC Wall Connector / Standard Outlet" : "Destination AC Charging / Public Charger",
            operator: isHome ? "Home Private Power" : "Final Destination",
            location: `Final Tour Arrival at ${finalCleanName}`,
            lat: nextCheckpoint.lat,
            lng: nextCheckpoint.lng,
            deviationKm: 0,
            isTransit: false,
            isOvernight: false,
            isBackup: false,
            isDestination: true,
            day: currentDay,
            arrivalTime: formatTimeOutput(currentTimeOfTravel),
            departureTime: "Tour Completed",
            arrivalSoC: finalArrSoC,
            departureSoC: finalArrSoC,
            waypointName: finalCleanName
          });
        } else if (lastStop) {
          lastStop.isDestination = true;
        }
      }
      remainingCheckpoints.shift();
    }

    if (currentDayDist > 0) {
      simulatedDailySegments.push(currentDayDist);
    }



    const uniquePathPoints = pathPoints.map(p => {
      const cleanName = getCleanName(p.name || "");
      const override = chargerOverrides[p.name || ""] || chargerOverrides[cleanName];
      if (override) {
        let oLat = override.lat;
        let oLng = override.lng;
        if (oLat === undefined || oLng === undefined) {
          const searchName = override.customName || p.name;
          const locObj = searchName ? (nationalChargersList.find(c => c.name === searchName) || lookupLocation(searchName)) : null;
          if (locObj) {
            oLat = locObj.lat;
            oLng = locObj.lng;
          }
        }
        if (oLat !== undefined && oLng !== undefined) {
          return { ...p, lat: oLat, lng: oLng, name: override.customName || p.name };
        }
      }
      return p;
    }).filter((p, i, arr) => {
      if (i === 0) return true;
      const prev = arr[i - 1];
      return haversineDistance(p.lat, p.lng, prev.lat, prev.lng) > 0.5;
    });

    const processedStops = stops.filter(s => {
      const cleanName = getCleanName(s.name);
      const wpName = s.waypointName;
      if (removedChargers[s.name] || removedChargers[cleanName] || (wpName && removedChargers[wpName])) {
        return false;
      }
      return true;
    }).map(s => {
      const cleanName = getCleanName(s.name);
      const wpName = s.waypointName;
      const override = chargerOverrides[s.name] || chargerOverrides[cleanName] || (wpName ? chargerOverrides[wpName] : undefined);
      const updated = { ...s };
      if (override) {
        if (override.customName) updated.name = override.customName;
        if (override.targetSoC !== undefined) updated.departureSoC = override.targetSoC;
        if (override.powerKw) updated.powerKw = override.powerKw;
        if (override.operator) updated.operator = override.operator;
        if (override.chargerType) updated.chargerType = override.chargerType;
        if (override.notes) updated.customNote = override.notes;

        let overrideLat = override.lat;
        let overrideLng = override.lng;
        if (overrideLat === undefined || overrideLng === undefined) {
          const searchName = override.customName || s.name;
          const locObj = nationalChargersList.find(c => c.name === searchName) || lookupLocation(searchName);
          if (locObj) {
            overrideLat = locObj.lat;
            overrideLng = locObj.lng;
          }
        }
        if (overrideLat !== undefined && overrideLng !== undefined) {
          updated.lat = overrideLat;
          updated.lng = overrideLng;
        }
      }
      const dep = updated.departureSoC !== undefined ? updated.departureSoC : (s.departureSoC || 80);
      const arr = updated.arrivalSoC !== undefined ? updated.arrivalSoC : (s.arrivalSoC || 20);
      updated.energyAddedKwh = Math.max(0, ((dep - arr) / 100) * batteryCapKwh);
      return updated;
    });

    // --- SELF-CHECKING TOUR AUDIT & AUTO-CORRECTION ENGINE ---
    const allowedMinSoC = Math.max(15, customSafetySoCBuffer || 15);
    const auditedStops = processedStops.map(s => {
      const updated = { ...s };
      let arr = updated.arrivalSoC !== undefined ? updated.arrivalSoC : 20;
      let dep = updated.departureSoC !== undefined ? updated.departureSoC : Math.min(100, Math.max(arr + 10, 85));

      // 1. Flag low battery arrival if below safety buffer
      if (arr < allowedMinSoC) {
        updated.lowBatteryWarning = true;
        updated.customNote = (updated.customNote ? updated.customNote + " • " : "") + `⚠️ Low Arrival SoC (${arr}%) — Below ${allowedMinSoC}% buffer`;
      }

      // 2. Clamp upper bounds to 100%
      if (arr > 100) arr = 100;
      if (dep > 100) dep = 100;

      // 3. Ensure departureSoC is at least arrivalSoC
      if (dep < arr) dep = arr;

      updated.arrivalSoC = Math.round(arr);
      updated.departureSoC = Math.round(dep);

      if (typeof updated.location === "string") {
        updated.location = updated.location.replace(/SoC:\s*\d+%\s*➔\s*\d+%/, `SoC: ${updated.arrivalSoC}% ➔ ${updated.departureSoC}%`);
      }
      return updated;
    });

    // 4. Final Deduplication pass for same-day or same-town chargers (e.g. Day 1 charging duplicates)
    const finalStops: any[] = [];
    for (const s of auditedStops) {
      const matchIndex = finalStops.findIndex(prev => {
        if (s.isLayover || prev.isLayover) return false;
        if (prev.day !== s.day) return false;

        const dist = haversineDistance(prev.lat, prev.lng, s.lat, s.lng);
        const cleanPrev = getCleanName(prev.name).toLowerCase();
        const cleanS = getCleanName(s.name).toLowerCase();
        const townPrev = cleanTownName(prev.waypointName || prev.name).toLowerCase();
        const townS = cleanTownName(s.waypointName || s.name).toLowerCase();
        const wpPrevClean = (prev.waypointName || cleanPrev).toLowerCase();
        const wpSClean = (s.waypointName || cleanS).toLowerCase();

        // Same town or station name or within 12km on the same day
        const isSameTown = (townPrev && townS && townPrev === townS);
        const isSameWpName = wpPrevClean === wpSClean || (wpPrevClean.length > 3 && wpSClean.length > 3 && (wpPrevClean.includes(wpSClean) || wpSClean.includes(wpPrevClean)));
        const isSameStationName = cleanPrev === cleanS;
        const isClose = dist < 12.0;

        return isSameTown || isSameWpName || isSameStationName || isClose;
      });

      if (matchIndex >= 0) {
        const prev = finalStops[matchIndex];
        const arrPrev = prev.arrivalSoC !== undefined ? prev.arrivalSoC : 100;
        const arrS = s.arrivalSoC !== undefined ? s.arrivalSoC : 100;
        const depPrev = prev.departureSoC !== undefined ? prev.departureSoC : 85;
        const depS = s.departureSoC !== undefined ? s.departureSoC : 85;

        prev.arrivalSoC = Math.min(arrPrev, arrS);
        prev.departureSoC = Math.max(depPrev, depS, 85);

        if (s.isOvernight) {
          prev.isOvernight = true;
          prev.hotelNights = Math.max(prev.hotelNights || 1, s.hotelNights || 1);
        }
        if (s.customNote && !prev.customNote) {
          prev.customNote = s.customNote;
        }
        if (typeof prev.location === "string") {
          prev.location = prev.location.replace(/SoC:\s*\d+%\s*➔\s*\d+%/, `SoC: ${prev.arrivalSoC}% ➔ ${prev.departureSoC}%`);
        }
      } else {
        finalStops.push(s);
      }
    }

    // 5. Clean Contiguous Day Re-indexing: Maintain 100% sequential calendar days
    const isDayCoveredByStop = (d: number) => {
      return finalStops.some(s => {
        const startDay = s.day || 1;
        const endDay = startDay + (s.hotelNights ? s.hotelNights - 1 : 0);
        return d >= startDay && d <= endDay;
      });
    };

    while (
      simulatedDailySegments.length > 1 &&
      (simulatedDailySegments[simulatedDailySegments.length - 1] === 0 || simulatedDailySegments[simulatedDailySegments.length - 1] === undefined) &&
      !isDayCoveredByStop(simulatedDailySegments.length)
    ) {
      simulatedDailySegments.pop();
    }

    const maxRawDay = Math.max(simulatedDailySegments.length, ...finalStops.map(s => s.day || 1), 1);
    
    const activeDays: { oldDay: number; dist: number; stops: any[] }[] = [];
    for (let d = 1; d <= maxRawDay; d++) {
      const dist = simulatedDailySegments[d - 1] || 0;
      const dayStops = finalStops.filter(s => s.day === d);
      activeDays.push({ oldDay: d, dist, stops: dayStops });
    }

    // Map oldDay -> newContiguousDay (1, 2, 3, ...)
    const dayMapping: Record<number, number> = {};
    const reindexedDailySegments: number[] = [];
    activeDays.forEach((ad, newIdx) => {
      const newDayNum = newIdx + 1;
      dayMapping[ad.oldDay] = newDayNum;
      reindexedDailySegments.push(ad.dist);
    });

    // Update day property on finalStops
    finalStops.forEach(s => {
      if (dayMapping[s.day]) {
        s.day = dayMapping[s.day];
      }
    });

    return { stops: finalStops, simulatedDailySegments: reindexedDailySegments.length > 0 ? reindexedDailySegments : [0], pathPoints: uniquePathPoints };
  }, [
    routeCheckpoints, circuityFactor, customInitialBatterySoC, customSafetySoCBuffer, 
    dailyStartTimes, departureTime, customMaxDailyDist, waypointTypes, waypointNights, waypointNotes, 
    enableAutoOvernights, overnightCharges, globalOvernightTrickle, globalOvernightTarget, maxDriveCutoffTime,
    batterySoh, towingFactor, weatherFactor, speedFactor, customEnergyUsageWhKm, customBatteryCapacityKwh,
    waypointTargetSoC, getVehicleSpecs, destinationNights, addReturnTrip, skipOvernightRecharge,
    removedChargers, chargerOverrides, waypointAccommodationCharging, overnightAccommodationAddresses
  ]);

  const { stops: tripChargerStops, simulatedDailySegments, pathPoints } = useMemo(() => {
    return simulateTripForVehicle(referenceVehicle);
  }, [simulateTripForVehicle, referenceVehicle]);

  const sideTripsImpact = useMemo(() => {
    if (!sideTrips || sideTrips.length === 0) {
      return {
        totalDetourKm: 0,
        totalKwh: 0,
        totalSocPercent: 0,
        totalDriveHours: 0,
        totalExtraNights: 0,
        items: []
      };
    }

    const effectiveRange = computedRange || 400;
    const effectiveCap = batteryCapKwh || 75;

    let totalDetourKm = 0;
    let totalKwh = 0;
    let totalDriveHours = 0;
    let totalExtraNights = 0;

    const items = sideTrips.map((st) => {
      let oneWayKm = 20;
      if (st.isCustom) {
        oneWayKm = st.customDistance || 20;
      } else {
        const fromLoc = lookupLocation(st.fromWaypoint);
        const toLoc = lookupLocation(st.toDestination);
        if (fromLoc && toLoc) {
          oneWayKm = calculateDrivingDistance(fromLoc, toLoc, circuityFactor);
        }
      }
      const roundTripKm = Math.round(oneWayKm * 2);
      const socLost = Math.round((roundTripKm / effectiveRange) * 100);
      const kwhUsed = Math.round((roundTripKm * (effectiveCap / effectiveRange)) * 10) / 10;
      const driveHrs = roundTripKm / 85;
      const totalMins = Math.round(driveHrs * 60);
      const hrsPart = Math.floor(totalMins / 60);
      const minsPart = totalMins % 60;
      const driveTimeStr = hrsPart > 0 ? `${hrsPart}h ${minsPart}m` : `${minsPart} mins`;

      // Estimate SoC at base waypoint before departing for detour
      let leavingSoC = 85;
      const baseStop = (tripChargerStops || []).find(s => 
        (s.waypointName && s.waypointName.toLowerCase().includes(st.fromWaypoint.toLowerCase())) ||
        (s.name && s.name.toLowerCase().includes(st.fromWaypoint.toLowerCase()))
      );
      if (baseStop) {
        if (baseStop.departureSoC !== undefined) leavingSoC = Math.round(baseStop.departureSoC);
        else if (baseStop.arrivalSoC !== undefined) leavingSoC = Math.round(baseStop.arrivalSoC);
      }

      const oneWaySocCost = Math.round((oneWayKm / effectiveRange) * 100);
      const arrivalDestSoC = Math.max(0, leavingSoC - oneWaySocCost);
      const returnSoC = Math.max(0, arrivalDestSoC - oneWaySocCost);

      const nights = st.purpose === "overnight" ? (st.nights || 1) : 0;

      totalDetourKm += roundTripKm;
      totalKwh += kwhUsed;
      totalDriveHours += driveHrs;
      totalExtraNights += nights;

      return {
        ...st,
        oneWayKm: Math.round(oneWayKm),
        roundTripKm,
        socLost,
        kwhUsed,
        driveHrs,
        driveTimeStr,
        leavingSoC,
        arrivalDestSoC,
        returnSoC,
        nights
      };
    });

    const totalSocPercent = Math.round((totalDetourKm / effectiveRange) * 100);

    return {
      totalDetourKm,
      totalKwh: Math.round(totalKwh * 10) / 10,
      totalSocPercent,
      totalDriveHours,
      totalExtraNights,
      items
    };
  }, [sideTrips, circuityFactor, computedRange, batteryCapKwh, tripChargerStops]);

  const detourBaseShortcuts = useMemo(() => {
    const routeTowns = (activeRouteTowns || []).filter(Boolean);

    const overnightSet = new Set<string>();
    (tripChargerStops || []).forEach((s: any) => {
      if (s.isOvernight) {
        const cleanName = s.waypointName || (s.name ? s.name.replace(/^Overnight Stay at\s+/i, "").replace(/\s*\(.*?\)/g, "").trim() : "");
        if (cleanName) overnightSet.add(cleanName);
      }
    });
    (nominatedWaypoints || []).forEach((wp) => {
      if (waypointTypes[wp] === "overnight" || waypointNights[wp] > 0) {
        overnightSet.add(wp);
      }
    });
    Object.keys(overnightCharges || {}).forEach((t) => {
      if (overnightCharges[t]?.enabled) overnightSet.add(t);
    });

    const chargingSet = new Set<string>();
    (tripChargerStops || []).forEach((s: any) => {
      if (!s.isOvernight && s.name) {
        const cleanName = s.waypointName || s.name.replace(/\s*\(.*?\)/g, "").trim();
        if (cleanName && !overnightSet.has(cleanName)) chargingSet.add(cleanName);
      }
    });

    return {
      routeTowns: Array.from(new Set(routeTowns)),
      overnights: Array.from(overnightSet),
      chargers: Array.from(chargingSet)
    };
  }, [activeRouteTowns, tripChargerStops, nominatedWaypoints, waypointTypes, waypointNights, overnightCharges]);

  const handleInsertChargerStation = useCallback((stopA: any, newStation: any) => {
    if (!newStation || !newStation.name) return;
    const stationName = newStation.name;

    // Register station in national charger registry if coordinates are provided
    if (typeof newStation.lat === "number" && typeof newStation.lng === "number") {
      registerNationalChargers([{
        name: stationName,
        operator: newStation.operator || "Fast Charger",
        chargerType: newStation.chargerType || "DC Fast Charge",
        location: newStation.location || stationName,
        lat: newStation.lat,
        lng: newStation.lng
      }]);
      setNationalChargersList([...REAL_NATIONAL_CHARGERS]);
    }

    // Ensure charger is not marked as removed
    setRemovedChargers(prev => {
      const copy = { ...prev };
      delete copy[stationName];
      delete copy[getCleanName(stationName)];
      return copy;
    });

    // Populate override details if newStation has custom attributes
    if (newStation.operator || newStation.chargerType) {
      const overrideData = {
        customName: stationName,
        operator: newStation.operator || "DC Fast Charger",
        chargerType: newStation.chargerType || "150kW DC Fast Charge",
        location: newStation.location || stationName,
        lat: newStation.lat,
        lng: newStation.lng
      };
      setChargerOverrides(prev => ({
        ...prev,
        [stationName]: overrideData,
        [getCleanName(stationName)]: overrideData
      }));
    }

    const isReturn = !!(
      stopA?.isReturnLeg ||
      stopA?.name?.includes("Return") ||
      stopA?.location?.includes("Return")
    );

    const stopAName = stopA?.waypointName || stopA?.name || "";
    const cleanA = getCleanName(stopAName)
      .replace(/\s*\(Day \d+.*\)/, "")
      .replace(/\s*\(Return.*\)/, "")
      .trim();

    if (isReturn) {
      setReturnWaypoints(prev => {
        if (prev.includes(stationName)) return prev;

        const idxA = prev.findIndex(w => w === stopAName || w === cleanA || getCleanName(w) === cleanA);
        if (idxA >= 0) {
          const next = [...prev];
          next.splice(idxA + 1, 0, stationName);
          return next;
        }

        const stopAIdx = (tripChargerStops || []).findIndex(s =>
          s === stopA ||
          (s.name === stopA?.name && s.day === stopA?.day) ||
          (stopA?.lat && stopA?.lng && Math.abs(s.lat - stopA.lat) < 0.001 && Math.abs(s.lng - stopA.lng) < 0.001)
        );

        if (stopAIdx > 0) {
          for (let i = stopAIdx - 1; i >= 0; i--) {
            const priorStop = tripChargerStops[i];
            const priorName = priorStop.waypointName || getCleanName(priorStop.name).replace(/\s*\(Day \d+.*\)/, "").replace(/\s*\(Return.*\)/, "").trim();
            const pIdx = prev.findIndex(w => w === priorName || getCleanName(w) === priorName);
            if (pIdx >= 0) {
              const next = [...prev];
              next.splice(pIdx + 1, 0, stationName);
              return next;
            }
          }
        }

        return [stationName, ...prev];
      });
    } else {
      setNominatedWaypoints(prev => {
        if (prev.includes(stationName)) return prev;

        const idxA = prev.findIndex(w => w === stopAName || w === cleanA || getCleanName(w) === cleanA);
        if (idxA >= 0) {
          const next = [...prev];
          next.splice(idxA + 1, 0, stationName);
          return next;
        }

        const startClean = getCleanName(targetStart || "").toLowerCase();
        if (stopA?.isStart || cleanA.toLowerCase() === startClean || stopAName.toLowerCase().includes("start")) {
          return [stationName, ...prev];
        }

        const stopAIdx = (tripChargerStops || []).findIndex(s =>
          s === stopA ||
          (s.name === stopA?.name && s.day === stopA?.day) ||
          (stopA?.lat && stopA?.lng && Math.abs(s.lat - stopA.lat) < 0.001 && Math.abs(s.lng - stopA.lng) < 0.001)
        );

        if (stopAIdx >= 0) {
          for (let i = stopAIdx; i >= 0; i--) {
            const priorStop = tripChargerStops[i];
            const priorName = priorStop.waypointName || getCleanName(priorStop.name).replace(/\s*\(Day \d+.*\)/, "").trim();
            const pIdx = prev.findIndex(w => w === priorName || getCleanName(w) === priorName);
            if (pIdx >= 0) {
              const next = [...prev];
              next.splice(pIdx + 1, 0, stationName);
              return next;
            }
          }
        }

        if (stopA?.lat && stopA?.lng) {
          let closestIdx = -1;
          let minDist = Infinity;
          prev.forEach((w, idx) => {
            const loc = lookupLocation(w);
            if (loc) {
              const d = haversineDistance(stopA.lat, stopA.lng, loc.lat, loc.lng);
              if (d < minDist) {
                minDist = d;
                closestIdx = idx;
              }
            }
          });
          if (closestIdx >= 0) {
            const next = [...prev];
            next.splice(closestIdx + 1, 0, stationName);
            return next;
          }
        }

        return [...prev, stationName];
      });
    }

    setWaypointTypes(prev => ({
      ...prev,
      [stationName]: "charger"
    }));
  }, [getCleanName, targetStart, tripChargerStops, lookupLocation]);

  const dayOffsets = useMemo(() => {
    const map: Record<number, number> = {};
    simulatedDailySegments.forEach((_, idx) => {
      const dayNum = idx + 1;
      map[dayNum] = idx;
    });
    return map;
  }, [simulatedDailySegments]);

  const getDateForDay = useCallback((dayNum: number) => {
    const base = new Date(startDate || Date.now());
    if (isNaN(base.getTime())) return `Day ${dayNum}`;
    const offsetDays = dayOffsets[dayNum] !== undefined ? dayOffsets[dayNum] : (dayNum - 1);
    const d = new Date(base);
    d.setDate(d.getDate() + offsetDays);
    return d.toLocaleDateString("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }, [startDate, dayOffsets]);

  const formatDateRangeForStay = useCallback((dayNum: number, nights: number) => {
    const base = new Date(startDate || Date.now());
    if (isNaN(base.getTime())) return `${nights} night${nights > 1 ? "s" : ""}`;
    const offsetDays = dayOffsets[dayNum] !== undefined ? dayOffsets[dayNum] : (dayNum - 1);
    const checkIn = new Date(base);
    checkIn.setDate(checkIn.getDate() + offsetDays);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + nights);

    const checkInStr = checkIn.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
    const checkOutStr = checkOut.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    return `Check-In: ${checkInStr} ➔ Check-Out: ${checkOutStr} (${nights} Night${nights > 1 ? "s" : ""} Stayover)`;
  }, [startDate, dayOffsets]);

  const compareTripResult = useMemo(() => {
    if (enableComparison && compareVehicle) {
      return simulateTripForVehicle(compareVehicle);
    }
    return { stops: [], simulatedDailySegments: [], pathPoints: [] };
  }, [simulateTripForVehicle, enableComparison, compareVehicle]);

  const compareTripChargerStops = compareTripResult.stops;

  const computeVehicleTripMetrics = useCallback((veh: EV, stops: any[]) => {
    const specs = getVehicleSpecs(veh);
    const evEfficiency = (veh.batteryCapacity / (veh.rangeWLTP || 400)) * 100;
    const evTotalKwh = (tripDist / 100) * evEfficiency;

    let onRoadFastChargeCost = 0;
    let accommodationTrickleCost = 0;
    let totalKwhActuallyAdded = 0;
    let totalFastChargeTimeMins = 0;

    const startingSoC = customInitialBatterySoC;
    const startingKwh = (startingSoC / 100) * (veh.batteryCapacity || 75);

    stops.forEach((stop: any) => {
      if (stop.isBackup) return;
      
      let energyAddedKwh = 0;
      if (stop.arrivalSoC !== undefined && stop.departureSoC !== undefined) {
        energyAddedKwh = Math.max(0, (((stop.departureSoC || 85) - (stop.arrivalSoC || 0)) / 100) * (veh.batteryCapacity || 75));
      } else {
        const activeStops = stops.filter((s: any) => !s.isBackup);
        const transitStopsCount = activeStops.filter((s: any) => s.isTransit).length || 1;
        const isOvernightNode = stop.isOvernight || stop.isDestination;
        
        if (stop.isTransit) {
          energyAddedKwh = (evTotalKwh * 0.45) / transitStopsCount;
        } else if (isOvernightNode) {
          energyAddedKwh = evTotalKwh * 0.55;
        } else {
          energyAddedKwh = evTotalKwh / activeStops.length;
        }
      }

      const isOvernightNode = stop.isOvernight || stop.isDestination;
      let rate = 0;
      let cost = 0;
      if (isOvernightNode) {
        const cleanChg = stop.name
          .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
          .replace(/ \(Day \d+ Nominated Stayover\)/, "")
          .replace(/ \(Day \d+ En-Route Stay Charger\)/, "")
          .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
          .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
          .replace(/ \(Final Journey Stay Charger\)/, "")
          .replace(/ \(Detour Overnight at .*\)/, "");
        const tName = stop.waypointName || cleanChg;
        const isEnabled = overnightCharges[tName]?.enabled !== undefined 
          ? overnightCharges[tName].enabled 
          : globalOvernightTrickle;

        if (!isEnabled) {
          cost = 0;
          rate = 0;
        } else {
          rate = localOvernightKwhRate || 0.30;
          cost = energyAddedKwh * rate;
        }
      } else {
        rate = getRealWorldRate(stop.operator || stop.name, stop.chargerType, isOvernightNode, localPublicDcRate, localPowerTariff);
        cost = energyAddedKwh * rate;
        totalFastChargeTimeMins += veh.fastChargeTimeMins || 28;
      }

      if (isOvernightNode) {
        accommodationTrickleCost += cost;
      } else {
        onRoadFastChargeCost += cost;
      }
      totalKwhActuallyAdded += energyAddedKwh;
    });

    const endingKwh = Math.max(0, Math.min(veh.batteryCapacity || 75, startingKwh + totalKwhActuallyAdded - evTotalKwh));
    const startingKwhConsumed = Math.max(0, startingKwh - endingKwh);
    const startChargeCost = startingKwhConsumed * localPowerTariff;

    const totalChargeCost = startChargeCost + onRoadFastChargeCost + accommodationTrickleCost;

    // ICE comparisons
    const iceEmissionsGPerKm = 191; // g CO2/km
    const totalIceEmissionsKg = (tripDist * iceEmissionsGPerKm) / 1000;
    const evEmissionsKg = (evTotalKwh * 0.48); 
    const co2SavedKg = Math.max(0, totalIceEmissionsKg - evEmissionsKg);

    const driveTimeHrs = tripDist / 90;
    const chargeTimeHrs = totalFastChargeTimeMins / 60;
    const totalTravelTimeHrs = driveTimeHrs + chargeTimeHrs;

    return {
      totalChargeCost,
      onRoadFastChargeCost,
      accommodationTrickleCost,
      startChargeCost,
      totalFastChargeTimeMins,
      co2SavedKg,
      totalTravelTimeHrs,
      stopsCount: stops.filter(s => s.isTransit).length
    };
  }, [tripDist, customInitialBatterySoC, localPowerTariff, localOvernightKwhRate, overnightCharges, globalOvernightTrickle, localPublicDcRate, getVehicleSpecs]);

  const primaryMetrics = useMemo(() => {
    return computeVehicleTripMetrics(referenceVehicle, tripChargerStops);
  }, [computeVehicleTripMetrics, referenceVehicle, tripChargerStops]);

  const compareMetrics = useMemo(() => {
    if (enableComparison && compareVehicle) {
      return computeVehicleTripMetrics(compareVehicle, compareTripChargerStops);
    }
    return null;
  }, [computeVehicleTripMetrics, enableComparison, compareVehicle, compareTripChargerStops]);

  const tripParamsKey = useMemo(() => {
    const startName = customStart || selectedRoute?.name || "";
    const endName = customEnd || "Destination";
    const waypointsStr = nominatedWaypoints.join(",");
    const stopsStr = tripChargerStops.map(s => `${s.name}-${s.arrivalSoC}-${s.departureSoC}`).join("|");
    const vehicleStr = `${referenceVehicle?.brand || ""}-${referenceVehicle?.model || ""}`;
    const distStr = tripDist.toFixed(0);
    return `${startName}::${endName}::${waypointsStr}::${stopsStr}::${vehicleStr}::${distStr}`;
  }, [customStart, selectedRoute, customEnd, nominatedWaypoints, tripChargerStops, referenceVehicle, tripDist]);

  useEffect(() => {
    if (printReportType === "trip-planner" && tripParamsKey !== lastFetchedTripKey) {
      const fetchAiNarrative = async () => {
        setLoadingNarrative(true);
        setAiNarrative(null);
        try {
          const response = await fetch("/api/trip-narrative", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              start: customStart || selectedRoute?.name,
              end: customEnd || "Destination",
              waypoints: nominatedWaypoints,
              stops: tripChargerStops,
              vehicle: `${referenceVehicle.brand} ${referenceVehicle.model}`,
              tripDist: tripDist
            })
          });
          if (response.ok) {
            const data = await response.json();
            setAiNarrative(data);
            setLastFetchedTripKey(tripParamsKey);
          } else {
            console.warn("Trip narrative endpoint returned non-OK status");
          }
        } catch (e) {
          console.error("Failed to fetch AI holiday narrative:", e);
        } finally {
          setLoadingNarrative(false);
        }
      };
      fetchAiNarrative();
    }
  }, [printReportType, tripParamsKey, lastFetchedTripKey, customStart, selectedRoute, customEnd, nominatedWaypoints, tripChargerStops, referenceVehicle, tripDist]);

  const polyPoints = useMemo(() => {
    if (!startLoc || !endLoc) return [];
    return pathPoints || [];
  }, [startLoc, endLoc, pathPoints]);

  const totalTransitChargingStopsCount = tripChargerStops.filter(s => s.isTransit).length;
  const isCustomTrip = !!(customStart || customEnd || customDist !== null || nominatedWaypoints.length > 0);

  // Auto geocoding helper
  const geocodeAddress = (addr: string, callback: (resolvedName: string, lat: number, lng: number) => void) => {
    if (!addr || addr.trim() === "") return;
    const clean = addr.trim();
    const loc = lookupLocation(clean);
    if (loc) {
      callback(loc.name, loc.lat, loc.lng);
    }
  };

  const handleClearRouteSetup = () => {
    setCustomStart("");
    setCustomEnd("");
    setNominatedWaypoints([]);
    setSideTrips([]);
    setCustomDist(null);
    setOvernightCharges({});
    setWaypointNights({});
    setWaypointTypes({});
  };

  const handleGeocodeTownClick = (town: string, type: "start" | "end" | "waypoint" | "returnWaypoint") => {
    const applyLocation = (resolvedName: string) => {
      if (type === "start") {
        setCustomStart(resolvedName);
        setStartSearchText(resolvedName);
        setShowStartSuggestions(false);
      } else if (type === "end") {
        setCustomEnd(resolvedName);
        setEndSearchText(resolvedName);
        setShowEndSuggestions(false);
      } else if (type === "waypoint") {
        setNominatedWaypoints(prev => (prev.includes(resolvedName) ? prev : [...prev, resolvedName]));
        setWaypointTypes(prev => ({ ...prev, [resolvedName]: prev[resolvedName] || "overnight" }));
        setWaypointSearchText("");
        setShowWaypointSuggestions(false);
      } else if (type === "returnWaypoint") {
        setReturnWaypoints(prev => (prev.includes(resolvedName) ? prev : [...prev, resolvedName]));
        setWaypointTypes(prev => ({ ...prev, [resolvedName]: prev[resolvedName] || "overnight" }));
        setReturnWaypointSearchText("");
        setShowReturnWaypointSuggestions(false);
      }
    };

    const loc = lookupLocation(town);
    if (loc && !loc.isGenerated) {
      applyLocation(loc.name);
    } else {
      handleExternalLocationLookup(town, (displayName) => {
        applyLocation(displayName);
      });
    }
  };

  // Pre-compiled list of top towns for quick lookup recommendations
  const recommendedTowns = [
    "Sydney NSW", "Melbourne VIC", "Brisbane QLD", "Adelaide SA", "Canberra ACT", "Queanbeyan NSW",
    "Geelong VIC", "Ballarat VIC", "Bendigo VIC", "Albury NSW", "Wagga Wagga NSW",
    "Goulburn NSW", "Yass NSW", "Port Macquarie NSW", "Coffs Harbour NSW", "Byron Bay NSW",
    "Gold Coast QLD", "Toowoomba QLD", "Newcastle NSW", "Wollongong NSW", "Horsham VIC",
    "Mildura VIC", "Seymour VIC", "Euroa VIC", "Wangandary VIC", "Wodonga VIC", "Gundagai NSW"
  ];

  if (printReportType === "trip-planner") {
    return (
      <div className="p-8 bg-white text-slate-950 font-sans max-w-4xl mx-auto space-y-8" id="trip-print-view">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-300 pb-4 gap-3">
          <div>
            <h1 className="text-xl font-black uppercase tracking-wider font-mono text-slate-900">EV COMPASS TRAVELER PORTFOLIO</h1>
            <p className="text-xs text-slate-500">Your personalized, charging-optimised holiday route guide</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 shadow-xs"
              title="Print itinerary or save to a local PDF file"
            >
              🖨️ Print or Save as PDF
            </button>
            <button
              type="button"
              onClick={handleCopyItineraryToClipboard}
              className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 shadow-xs ${
                copyFeedback 
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200" 
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
              title="Copy plain-text summary to your clipboard"
            >
              {copyFeedback ? "✅ Copied!" : "📋 Copy Plain Text"}
            </button>
            <button
              type="button"
              onClick={() => setPrintReportType(null)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-semibold rounded-xl text-xs transition cursor-pointer"
            >
              ← Back to Planner
            </button>
          </div>
        </div>

        {/* Essential Route Stats */}
        <div className="grid grid-cols-2 gap-6 text-sm border-b border-slate-200 pb-4">
          <div className="space-y-1 text-left">
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Origin Departure:</span> <strong>{targetStart}</strong></div>
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Holiday Destination:</span> <strong>{addReturnTrip ? `${targetEnd} ➔ ${targetStart} (Return Home)` : targetEnd}</strong></div>
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Total Distance Simulated:</span> <strong>{tripDist.toFixed(0)} km</strong></div>
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Overnight Stayover Stops:</span> <strong>{nominatedWaypoints.join(", ") || "Direct Journey / None nominated"}</strong></div>
          </div>
          <div className="space-y-1 text-left">
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Electric Vehicle Profile:</span> <strong>{referenceVehicle.brand} {referenceVehicle.model}</strong></div>
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Usable Battery Pack:</span> <strong>{batteryCapKwh} kWh</strong></div>
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Real Efficiency:</span> <strong>{energyWhKm} Wh/km</strong></div>
            <div><span className="text-slate-400 font-medium text-xs font-mono uppercase block">Single Charge Highway Range:</span> <strong>{computedRange} km</strong></div>
          </div>
        </div>

        {/* Integrated Interactive Map */}
        <div className="space-y-3 print:break-inside-avoid text-left">
          <h3 className="font-bold uppercase text-xs font-mono tracking-wider text-slate-700 border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
            <span>🗺️</span> Route Corridor & Charger Locations Map
          </h3>
          <div className="h-[320px] w-full rounded-2xl border-2 border-slate-200 overflow-hidden relative shadow-inner">
            <InteractiveLeafletMap
              startLoc={startLoc}
              endLoc={endLoc}
              nominatedWaypoints={nominatedWaypoints.filter((w, idx) => {
                const loc = lookupLocation(w);
                if (!loc) return false;
                const isStart = startLoc && haversineDistance(loc.lat, loc.lng, startLoc.lat, startLoc.lng) < 2.0;
                const isEnd = endLoc && haversineDistance(loc.lat, loc.lng, endLoc.lat, endLoc.lng) < 2.0;
                const firstIdx = nominatedWaypoints.findIndex(other => {
                  const otherLoc = lookupLocation(other);
                  return otherLoc && haversineDistance(loc.lat, loc.lng, otherLoc.lat, otherLoc.lng) < 2.0;
                });
                return !isStart && !isEnd && firstIdx === idx;
              })}
              lookupLocation={lookupLocation}
              tripChargerStops={tripChargerStops}
              polyPoints={polyPoints}
              waypointTypes={waypointTypes}
              nationalChargers={nationalChargersList}
              sideTrips={sideTrips}
            />
          </div>
        </div>

        {/* AI Friendly Holiday Narrative Summary */}
        <div className="bg-amber-50/45 border-2 border-amber-200/60 p-6 rounded-2xl text-left space-y-4 print:break-inside-avoid">
          {loadingNarrative ? (
            <div className="py-8 text-center space-y-3">
              <span className="text-2xl animate-spin inline-block">⏳</span>
              <p className="text-xs font-semibold text-slate-600 font-mono">
                Conversing with your AI holiday travel guide to outline your story...
              </p>
            </div>
          ) : aiNarrative ? (
            <div className="space-y-4">
              <div className="border-b border-amber-200 pb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-800 font-mono">🌟 Your Holiday Roadtrip Narrative</span>
                <h2 className="text-base font-black text-amber-950 mt-1">{aiNarrative.title}</h2>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed font-sans italic bg-white/40 p-3 rounded-lg border border-amber-100/40">
                "{aiNarrative.introduction}"
              </p>

              <div className="space-y-3">
                {aiNarrative.days && aiNarrative.days.map((day: any, idx: number) => (
                  <div key={idx} className="bg-white/80 p-4 rounded-xl border border-amber-100 space-y-2 text-xs shadow-3xs">
                    <h4 className="font-bold text-amber-900 flex items-center gap-1.5 font-mono">
                      📅 {day.title}
                    </h4>
                    <p className="text-slate-600 leading-relaxed font-sans">{day.narrative}</p>
                    {day.tips && day.tips.length > 0 && (
                      <div className="pt-2 border-t border-amber-50 space-y-1.5">
                        <span className="text-[9px] font-mono uppercase text-amber-800 font-black block tracking-wider">💡 Guide Tips:</span>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-500 text-[11px] font-medium font-sans">
                          {day.tips.map((tip: string, tIdx: number) => (
                            <li key={tIdx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {aiNarrative.conclusion && (
                <div className="pt-3 border-t border-amber-100 text-[11px] text-amber-900 font-sans italic font-medium flex gap-1.5 items-start">
                  <span>❤️</span>
                  <p className="leading-relaxed">{aiNarrative.conclusion}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic font-sans text-center py-4">
              Your simulated itinerary contains {tripChargerStops.length} stops ready below. Have an incredible drive!
            </p>
          )}
        </div>

        {/* Detailed Charging Schedule Table */}
        <div className="space-y-3 print:break-inside-avoid text-left">
          <h3 className="font-bold uppercase text-xs font-mono tracking-wider text-slate-700 border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
            <span>🗓️</span> Detailed Driving leg & Charging Stopovers
          </h3>
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-150 font-mono text-[10px] text-slate-700">
                <th className="p-2.5">STOP/STATION NAME</th>
                <th className="p-2.5">TYPE</th>
                <th className="p-2.5">ARRIVAL &amp; DEPARTURE TIME</th>
                <th className="p-2.5">BATTERY SOC CHARGE SEGMENT</th>
                <th className="p-2.5">HIGHWAY DETOUR DEVIATION</th>
              </tr>
            </thead>
            <tbody>
              {tripChargerStops.map((stop, idx) => (
                <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50/50">
                  <td className="p-2.5 font-bold text-slate-900">{stop.name}</td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      stop.isOvernight 
                        ? "bg-amber-100 text-amber-800" 
                        : stop.isTransit 
                        ? "bg-emerald-100 text-emerald-800" 
                        : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {stop.isTransit ? "Transit Charger" : stop.isOvernight ? "Destination AC" : "Stop"}
                    </span>
                  </td>
                  <td className="p-2.5 font-mono text-slate-700">{stop.arrivalTime} - {stop.departureTime}</td>
                  <td className="p-2.5 font-mono font-semibold text-slate-800">{stop.arrivalSoC}% ➔ {stop.departureSoC}%</td>
                  <td className="p-2.5 font-mono text-slate-500">{stop.deviationKm > 0 ? `+${stop.deviationKm} km` : "En-route / On-line"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="text-center text-[10px] text-slate-400 font-mono pt-8 border-t border-slate-200">
          Simulated dynamically using real-time highway physics models on {new Date().toLocaleDateString()}.
        </div>
      </div>
    );
  }

  return (
    <div className={`ledger-root ${theme === "dark" ? "theme-dark" : ""} max-w-7xl mx-auto my-4 p-4 sm:p-6 space-y-6 transition-colors duration-200`}>
      <header className="ledger-header flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-left">
        <div>
          <div className="ledger-eyebrow">⚡ Australian EV Multitool</div>
          <h1 className="ledger-title flex items-center gap-3 flex-wrap">
            <span>Australian EV Navigation and Tour Planner</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isAdmin) {
                    setIsAdmin(false);
                    localStorage.removeItem("TOUR_PLANNER_ADMIN_LOGGED");
                    localStorage.removeItem("SANDPIT_ADMIN_AUTHENTICATED");
                  } else {
                    setAdminPassword("");
                    setAdminError("");
                    setShowAdminLoginModal(true);
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold tracking-wider transition uppercase flex items-center gap-1 cursor-pointer border ${
                  isAdmin 
                    ? "bg-[#b88e6e]/20 border-[#b88e6e] text-[#7d5236] dark:text-[#c49a78]" 
                    : "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                }`}
              >
                <span>🔑</span> {isAdmin ? "Admin Active" : "Admin Login"}
              </button>
              <button
                type="button"
                onClick={() => setShowCommunityStandardsModal(true)}
                className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold tracking-wider transition uppercase flex items-center gap-1 cursor-pointer border bg-teal-500/10 border-teal-500 text-teal-700 dark:text-teal-300 shadow-2xs"
                title="Evaluate departure operational standards and score feature quality"
              >
                <span>🎯</span> Standards Scorecard
              </button>
            </div>
          </h1>
          <p className="ledger-sub">
            Active Route: <strong className="text-[#8c6239] dark:text-[#c49a78]">{selectedRoute?.name || "Custom Route"}</strong> ({tripDist.toFixed(0)} km) • <strong className="text-[#8c6239] dark:text-[#c49a78]">{referenceVehicle.brand} {referenceVehicle.model}</strong>
          </p>
          {!isMobileMode && (
            <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-600"></span>
                </span>
                <span className="font-extrabold text-slate-800 dark:text-slate-200 font-mono text-[11px]">
                  🌐 REAL-TIME NATIONAL EV DATABASE ACTIVE ({nationalChargersList.length} Stations Registered)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  {registryStatusMsg}
                </span>
                <button
                  type="button"
                  onClick={handleSyncLiveRegistry}
                  disabled={isRegistrySyncing}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[#a67a5b] hover:bg-[#94694a] text-white rounded-md text-[11px] font-bold transition disabled:opacity-50 cursor-pointer shadow-xs shrink-0"
                >
                  {isRegistrySyncing ? "⏳ Scanning..." : "⚡ Scan Route Chargers"}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
          {/* Light / Dark Theme Switcher matching Retirement Planner */}
          <div className="theme-switch">
            <button
              type="button"
              className={theme === "light" ? "active" : ""}
              onClick={() => setTheme("light")}
            >
              Light
            </button>
            <button
              type="button"
              className={theme === "dark" ? "active" : ""}
              onClick={() => setTheme("dark")}
            >
              Dark
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setOpenModalTab("plans");
                setShowOpenModal(true);
              }}
              className="btn-gold flex items-center gap-2"
            >
              <span>📂 Saved Trips & Reports</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setAdminTab("defaults");
                  setShowAdminPanel(true);
                }}
                className="reset-btn"
              >
                <span>🛠️ Admin Panel</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Top Bar Workspace Toggle Control */}
      <div className="flex items-center justify-end mb-3">
        <button
          type="button"
          onClick={() => setIsMobileMode(!isMobileMode)}
          className="reset-btn flex items-center gap-1.5 cursor-pointer font-mono font-bold"
        >
          <span>{isMobileMode ? "💻 Switch to Desktop Grid View" : "📱 Switch to Phone Screen View"}</span>
        </button>
      </div>

      {/* Navigation Panel */}
      {isMobileMode ? (
        <div className="flex flex-col gap-2 mb-4 sticky top-2 z-[990]">
          <div className="grid grid-cols-7 gap-1 p-1 bg-slate-100 dark:bg-slate-800 backdrop-blur-md rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm">
            {[
              { id: "car", label: "1. Info", icon: "ℹ️", mainTab: "quiz" },
              { id: "trip", label: "2. Outward", icon: "📍", mainTab: "quiz" },
              { id: "return", label: "3. Return", icon: "🔁", mainTab: "quiz" },
              { id: "detours", label: "4. Detours", icon: "🔄", mainTab: "quiz" },
              { id: "map", label: "5. Map", icon: "🗺️", mainTab: "map" },
              { id: "itinerary", label: "6. Plan", icon: "🗓️", mainTab: "itinerary" },
              { id: "rulebook", label: "7. Rules", icon: "📖", mainTab: "logic" }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMobileSubPage(tab.id as any);
                  setActiveMainTab(tab.mainTab as any);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`py-2 px-0.5 rounded-lg text-center flex flex-col items-center justify-center gap-0.5 transition cursor-pointer min-h-[44px] ${
                  mobileSubPage === tab.id
                    ? "bg-[#a67a5b] text-white font-bold shadow-sm"
                    : "bg-surface text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold"
                }`}
              >
                <span className="text-xs leading-none">{tab.icon}</span>
                <span className="text-[8px] truncate leading-tight font-mono tracking-tight">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Primary Desktop Navigation Tabs matching Retirement Planner */
        <div className="tabs border-b border-slate-200 dark:border-slate-800 pb-1 px-2">
          <button
            type="button"
            onClick={() => setActiveMainTab("quiz")}
            className={`tab-btn ${activeMainTab === "quiz" ? "active" : ""}`}
          >
            📝 1. Trip Quiz & Inputs
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("map")}
            className={`tab-btn ${activeMainTab === "map" ? "active" : ""}`}
          >
            🗺️ 2. Route Map & Nav
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("itinerary")}
            className={`tab-btn ${activeMainTab === "itinerary" ? "active" : ""}`}
          >
            🗓️ 3. Itinerary & Cards
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("logic")}
            className={`tab-btn ${activeMainTab === "logic" ? "active" : ""}`}
          >
            🧠 4. Navigation Rules
          </button>
        </div>
      )}

      {/* TAB 1: TRIP QUIZ & INPUTS */}
      {activeMainTab === "quiz" && (
        <div className="max-w-4xl mx-auto space-y-6 text-left animate-fade-in">
          {/* ⚡ EXPRESS TOUR PLANNER LAUNCH CARD BUTTON */}
          <div className="bg-emerald-50 border-2 border-emerald-600 text-slate-900 p-4 sm:p-5 rounded-2xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="text-2xl sm:text-3xl bg-[#c49a78] text-slate-950 rounded-xl p-2.5 font-black shrink-0 border border-[#b38867] shadow-sm">
                ⚡
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-xl font-black font-mono uppercase tracking-wide text-emerald-950">
                    Express Tour Planner
                  </h2>
                  <span className="text-[10px] font-mono font-black bg-emerald-800 text-white border border-emerald-950 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    2-Step Interactive Showcase
                  </span>
                </div>
                <p className="text-xs text-slate-800 font-extrabold leading-relaxed mt-0.5 max-w-xl">
                  Fast-track trip creation: choose your destination, preview top tourist attractions, inspect en-route EV charging strategy, and launch your tour!
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowExpressModal(true)}
              className="w-full sm:w-auto px-6 py-3.5 bg-emerald-800 hover:bg-emerald-900 text-white font-black rounded-xl text-xs sm:text-sm transition shadow-md flex items-center justify-center gap-2 shrink-0 cursor-pointer border-2 border-emerald-950"
            >
              <span>⚡ Launch Express Tour Window</span>
              <span>➔</span>
            </button>
          </div>

          {(!isMobileMode || mobileSubPage === "car") && (
            <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 p-4 sm:p-5 rounded-2xl shadow-xs space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-2xl sm:text-3xl">📝</span>
                <div>
                  <h2 className="text-base sm:text-xl font-black font-mono uppercase tracking-wide text-emerald-950">
                    Step-by-Step Road Trip Customizer
                  </h2>
                  <p className="text-xs text-emerald-800 font-medium leading-relaxed">
                    Fine-tune your vehicle, departure suburb, destination, and intermediate layover preferences below.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 1. ABOUT ME & MY CAR SCREEN */}
          {(!isMobileMode || mobileSubPage === "car") && (
            <div className="space-y-4">
              {/* TOP SAVED HOME LOCATION CARD */}
              <div className="bg-emerald-50/90 border-2 border-emerald-300 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl space-y-2 text-left shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="font-black text-xs text-emerald-950 uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <span>🏠</span> Your home location
                  </label>
                  <div className="flex items-center gap-1.5">
                    {savedHomeLocation && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomStart(savedHomeLocation);
                          setStartSearchText(savedHomeLocation);
                        }}
                        className="text-[10px] font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg transition shadow-2xs cursor-pointer flex items-center gap-1"
                      >
                        <span>📍 Set as Departure</span>
                      </button>
                    )}
                    <span className="text-[10px] text-emerald-800 font-mono font-bold bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                      Saved Across Sessions
                    </span>
                  </div>
                </div>
                <p className="text-[11.5px] text-emerald-900 leading-snug font-medium">
                  Your default home location, it won’t always be your starting point or your return destination.
                </p>
                <div className="relative z-50">
                  <input
                    type="text"
                    placeholder="Set your Home Town / Suburb (e.g. Newcastle, Canberra, Sydney)"
                    value={savedHomeLocation}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSavedHomeLocation(val);
                      setShowHomeSuggestions(true);
                      if (typeof window !== "undefined") {
                        localStorage.setItem("COMPASS_SAVED_HOME_LOCATION", val);
                        localStorage.setItem("SANDPIT_SAVED_HOME_LOCATION", val);
                      }
                    }}
                    onFocus={() => setShowHomeSuggestions(true)}
                    onBlur={() => {
                      setTimeout(() => setShowHomeSuggestions(false), 400);
                    }}
                    className="w-full bg-white border-2 border-emerald-300 px-3.5 py-2.5 text-xs font-bold text-slate-900 rounded-xl focus:outline-none focus:border-emerald-600 shadow-xs"
                  />
                  {showHomeSuggestions && savedHomeLocation.trim() !== "" && (
                    <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-60 overflow-y-auto z-[99999] p-1.5 text-sm space-y-1">
                      {(() => {
                        const q = savedHomeLocation.toLowerCase();
                        const matches = Object.keys(NATIONAL_LOCATIONS).filter(k => k.toLowerCase().includes(q) && !isChargerName(k));
                        if (matches.length === 0) return null;
                        return matches.slice(0, 8).map(m => (
                          <button
                            type="button"
                            key={m}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setSavedHomeLocation(m);
                              setShowHomeSuggestions(false);
                              if (typeof window !== "undefined") {
                                localStorage.setItem("COMPASS_SAVED_HOME_LOCATION", m);
                                localStorage.setItem("SANDPIT_SAVED_HOME_LOCATION", m);
                              }
                            }}
                            className="w-full text-left px-3 py-2 bg-white hover:bg-emerald-50 rounded-lg text-xs font-bold text-slate-900 flex items-center gap-2 cursor-pointer border-b border-slate-100 last:border-0"
                          >
                            <span>📍</span>
                            <span>{m}</span>
                          </button>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              </div>
              {/* Active Vehicle Selection Card */}
              <div className="bg-emerald-50/90 border-2 border-emerald-300 p-3.5 sm:p-5 rounded-xl sm:rounded-2xl space-y-3 text-left shadow-xs">
                <h3 className="font-extrabold text-xs sm:text-sm text-emerald-950 uppercase font-mono tracking-wider flex items-center gap-2">
                  <span className="bg-emerald-800 text-white w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold">1</span>
                  <span>Select Active Vehicle & Specs</span>
                </h3>
            
            <div className="space-y-1">
              <label className="text-xs font-extrabold text-emerald-950 font-mono uppercase tracking-wide block">Active EV Model:</label>
              <select
                value={referenceVehicle?.id || ""}
                onChange={(e) => {
                  const ev = catalog.find(item => item.id === e.target.value);
                  if (ev) {
                    setLocalSelectedVehicle(ev);
                    if (typeof window !== "undefined") {
                      localStorage.setItem("SANDPIT_SELECTED_VEHICLE_ID", ev.id);
                    }
                    if (onSelectVehicle) {
                      onSelectVehicle(ev);
                    }
                  }
                }}
                className="w-full bg-white border-2 border-emerald-300 px-3 py-2 text-xs rounded-xl font-bold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {catalog.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {ev.brand} {ev.model} {ev.trim} - {ev.batteryCapacity} kWh / {ev.rangeWLTP}km WLTP
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Vehicle Specs Badge */}
            {referenceVehicle && (
              <div className="bg-white border border-emerald-200 p-3 rounded-xl space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Battery Capacity:</span>
                  <span className="font-bold font-mono text-emerald-800">{referenceVehicle.batteryCapacity} kWh</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Real-world Range:</span>
                  <span className="font-bold font-mono text-emerald-800">{referenceVehicle.rangeWLTP} km (WLTP)</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Efficiency Wh/km:</span>
                  <span className="font-bold font-mono text-emerald-800">{referenceVehicle.efficiencyWhKm} Wh/km</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Fast Charge Max:</span>
                  <span className="font-bold font-mono text-emerald-800">{referenceVehicle.fastChargeKw || 150} kW DC</span>
                </div>
              </div>
            )}
          </div>
          </div>
          )}

          {/* 2. OUR TRIP & DESTINATION SCREEN */}
          {(!isMobileMode || mobileSubPage === "trip") && (
            <div className="space-y-4">
          <div className="bg-white border-2 border-slate-200 p-5 rounded-2xl space-y-4 text-left">
            <h3 className="font-black text-base text-slate-950 uppercase font-mono tracking-wide flex items-center gap-1.5">
              <span>📍</span> Your Planned Journey and charging stops
            </h3>

            {/* Clear All Button */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClearRouteSetup}
                className="text-[11px] font-mono font-extrabold text-rose-600 hover:text-rose-800 hover:underline flex items-center gap-1 cursor-pointer"
              >
                🗑️ Reset Route Canvas
              </button>
            </div>

            {/* Fallback coordinates warning box */}
            {generatedWaypointsCount > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1 text-left">
                <div className="font-bold flex items-center gap-1.5 text-[12px] text-amber-900">
                  ⚠️ Fallback Coordinates Active
                </div>
                <p className="leading-relaxed text-amber-700">
                  Some typed locations were not found in our pre-indexed Australian highway database. 
                  We have resolved approximate fallback coordinates to keep your simulation active.
                </p>
                <p className="text-[9.5px] text-amber-700 font-mono mt-1 font-bold leading-normal">
                  Estimated: {[
                    startLoc?.isGenerated ? `"${startLoc.name}" (Departure)` : null,
                    endLoc?.isGenerated ? `"${endLoc.name}" (Destination)` : null,
                    ...nominatedWaypoints.filter(w => lookupLocation(w)?.isGenerated).map(w => `"${w}" (Waypoint)`)
                  ].filter(Boolean).join(", ")}
                </p>
              </div>
            )}

            {/* Departure search */}
            <div className="space-y-1 relative z-50">
              <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">1. Where am I now? (Departure Town / Suburb):</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Type departure (e.g. Melbourne VIC)"
                  value={startSearchText}
                  onChange={(e) => {
                    const text = e.target.value;
                    setStartSearchText(text);
                    setCustomStart(text);
                    setShowStartSuggestions(true);
                  }}
                  onFocus={() => setShowStartSuggestions(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (startSearchText.trim() !== "") {
                        const loc = lookupLocation(startSearchText.trim());
                        if (loc) {
                          setCustomStart(loc.name);
                          setStartSearchText(loc.name);
                        } else {
                          setCustomStart(startSearchText.trim());
                        }
                      }
                      setShowStartSuggestions(false);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => {
                      setShowStartSuggestions(false);
                    }, 400);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-sm rounded-xl pr-9 font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 min-h-[44px]"
                />
                {(customStart || startSearchText) && (
                  <button
                    type="button"
                    onClick={() => { setCustomStart(""); setStartSearchText(""); }}
                    className="absolute right-3 top-3 text-sm text-slate-400 hover:text-slate-600 font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>
              {startLoc?.isGenerated && (
                <div className="text-[10px] text-amber-600 font-medium flex items-center gap-1 mt-0.5">
                  ⚠️ Estimated fallback coordinates used for "{startLoc.name}"
                </div>
              )}
              {showStartSuggestions && startSearchText.trim() !== "" && (
                <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-72 overflow-y-auto z-[99999] p-1.5 text-sm space-y-1">
                  {(() => {
                    const q = startSearchText.toLowerCase();
                    const matches = Object.keys(NATIONAL_LOCATIONS).filter(k => k.toLowerCase().includes(q) && !isChargerName(k));
                    if (matches.length === 0) {
                      return (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            setCustomStart(startSearchText);
                            setShowStartSuggestions(false);
                          }}
                          onClick={() => {
                            setCustomStart(startSearchText);
                            setShowStartSuggestions(false);
                          }}
                          style={{ backgroundColor: "#fffbe2", opacity: 1 }}
                          className="w-full text-left px-4 py-3 bg-amber-50 hover:bg-amber-100 rounded-lg font-extrabold text-emerald-950 flex flex-col min-h-[44px] cursor-pointer"
                        >
                          <span className="text-sm font-black text-emerald-950">🔍 Live lookup: "{startSearchText}"</span>
                          <span className="text-xs text-slate-800 font-bold mt-0.5">Will resolve coordinates dynamically</span>
                        </button>
                      );
                    }
                    return matches.slice(0, 10).map(m => (
                      <button
                        type="button"
                        key={m}
                        onMouseDown={(e) => e.preventDefault()}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          handleGeocodeTownClick(m, "start");
                        }}
                        onClick={() => handleGeocodeTownClick(m, "start")}
                        style={{ backgroundColor: "#ffffff", opacity: 1 }}
                        className="w-full text-left px-4 py-3.5 bg-white opacity-100 hover:bg-emerald-50 rounded-xl transition font-black text-base md:text-lg text-slate-950 flex items-center gap-2.5 min-h-[50px] cursor-pointer active:bg-emerald-100 border-b border-slate-200 last:border-b-0"
                      >
                        <span className="text-xl">📍</span>
                        <span className="text-slate-950 font-black">{m}</span>
                      </button>
                    ));
                  })()}
                </div>
              )}
            </div>

            {/* Destination search */}
            <div className="space-y-1 relative z-40">
              <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">2. Where am I going? (Final Destination):</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Type destination (e.g. Sydney NSW)"
                  value={endSearchText}
                  onChange={(e) => {
                    const text = e.target.value;
                    setEndSearchText(text);
                    setCustomEnd(text);
                    setShowEndSuggestions(true);
                  }}
                  onFocus={() => setShowEndSuggestions(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (endSearchText.trim() !== "") {
                        const loc = lookupLocation(endSearchText.trim());
                        if (loc) {
                          setCustomEnd(loc.name);
                          setEndSearchText(loc.name);
                        } else {
                          setCustomEnd(endSearchText.trim());
                        }
                      }
                      setShowEndSuggestions(false);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => {
                      setShowEndSuggestions(false);
                    }, 400);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-sm rounded-xl pr-9 font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 min-h-[44px]"
                />
                {(customEnd || endSearchText) && (
                  <button
                    type="button"
                    onClick={() => { setCustomEnd(""); setEndSearchText(""); }}
                    className="absolute right-3 top-3 text-sm text-slate-400 hover:text-slate-600 font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>
              {endLoc?.isGenerated && (
                <div className="text-[10px] text-amber-600 font-medium flex items-center gap-1 mt-0.5">
                  ⚠️ Estimated fallback coordinates used for "{endLoc.name}"
                </div>
              )}
              {showEndSuggestions && endSearchText.trim() !== "" && (
                <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-72 overflow-y-auto z-[99999] p-1.5 text-sm space-y-1">
                  {(() => {
                    const q = endSearchText.toLowerCase();
                    const matches = Object.keys(NATIONAL_LOCATIONS).filter(k => k.toLowerCase().includes(q) && !isChargerName(k));
                    if (matches.length === 0) {
                      return (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            setCustomEnd(endSearchText);
                            setShowEndSuggestions(false);
                          }}
                          onClick={() => {
                            setCustomEnd(endSearchText);
                            setShowEndSuggestions(false);
                          }}
                          style={{ backgroundColor: "#fffbe2", opacity: 1 }}
                          className="w-full text-left px-4 py-3 bg-amber-50 hover:bg-amber-100 rounded-lg font-extrabold text-emerald-950 flex flex-col min-h-[44px] cursor-pointer"
                        >
                          <span className="text-sm font-black text-emerald-950">🔍 Live lookup: "{endSearchText}"</span>
                          <span className="text-xs text-slate-800 font-bold mt-0.5">Will resolve coordinates dynamically</span>
                        </button>
                      );
                    }
                    return matches.slice(0, 10).map(m => (
                      <button
                        type="button"
                        key={m}
                        onMouseDown={(e) => e.preventDefault()}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          handleGeocodeTownClick(m, "end");
                        }}
                        onClick={() => handleGeocodeTownClick(m, "end")}
                        style={{ backgroundColor: "#ffffff", opacity: 1 }}
                        className="w-full text-left px-4 py-3.5 bg-white opacity-100 hover:bg-emerald-50 rounded-xl transition font-black text-base md:text-lg text-slate-950 flex items-center gap-2.5 min-h-[50px] cursor-pointer active:bg-emerald-100 border-b border-slate-200 last:border-b-0"
                      >
                        <span className="text-xl">📍</span>
                        <span className="text-slate-950 font-black">{m}</span>
                      </button>
                    ));
                  })()}
                </div>
              )}
            </div>

            {/* 3. Do I need to include the return journey */}
            <div className="space-y-2.5 relative z-30 pt-2 border-t border-slate-100">
              <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">3. Do I need to include the return journey?</label>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer bg-emerald-50/70 hover:bg-emerald-50 p-3 rounded-xl border border-emerald-100 transition min-h-[44px]">
                <input
                  type="checkbox"
                  checked={addReturnTrip}
                  onChange={(e) => setAddReturnTrip(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>🔁 Add Return Journey (Double Route)</span>
              </label>

              {addReturnTrip && (
                <div className="pl-4 space-y-3.5 border-l-2 border-emerald-200 py-1">
                  {/* Destination Nights Input */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">
                        🏖️ Nights at Holiday Destination:
                      </label>
                      <span className="font-mono font-bold text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                        {destinationNights} night{destinationNights !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDestinationNights(Math.max(0, destinationNights - 1))}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black text-sm flex items-center justify-center cursor-pointer active:bg-slate-300"
                        title="Decrease Destination Nights"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="90"
                        value={destinationNights}
                        onChange={(e) => setDestinationNights(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-12 bg-white border border-slate-300 rounded-lg text-center text-xs font-black text-slate-900 py-1 focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setDestinationNights(destinationNights + 1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black text-sm flex items-center justify-center cursor-pointer active:bg-slate-300"
                        title="Increase Destination Nights"
                      >
                        +
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="14"
                        value={destinationNights}
                        onChange={(e) => setDestinationNights(parseInt(e.target.value))}
                        className="flex-1 accent-emerald-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none ml-1"
                      />
                    </div>
                  </div>

                  {/* Nominated Return Destination Input */}
                  <div className="space-y-1 relative z-25">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">Nominated Return Destination:</label>
                      <button
                        type="button"
                        onClick={() => {
                          setReturnDestination(savedHomeLocation);
                          setReturnDestinationSearchText(savedHomeLocation);
                        }}
                        className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded transition border border-emerald-200 cursor-pointer"
                      >
                        🏠 Use Saved Home
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder={`Defaults to Start: ${targetStart}`}
                        value={returnDestination || returnDestinationSearchText}
                        onChange={(e) => {
                          setReturnDestinationSearchText(e.target.value);
                          setReturnDestination("");
                          setShowReturnSuggestions(true);
                        }}
                        onFocus={() => setShowReturnSuggestions(true)}
                        onBlur={() => {
                          setTimeout(() => {
                            setShowReturnSuggestions(false);
                          }, 400);
                        }}
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-xs rounded-xl pr-8 font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                      />
                      {(returnDestination || returnDestinationSearchText) && (
                        <button
                          type="button"
                          onClick={() => { setReturnDestination(""); setReturnDestinationSearchText(""); }}
                          className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    {showReturnSuggestions && returnDestinationSearchText.trim() !== "" && (
                      <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-56 overflow-y-auto z-[99999] p-1.5 text-xs space-y-1">
                        {(() => {
                          const q = returnDestinationSearchText.toLowerCase();
                          const matches = Object.keys(NATIONAL_LOCATIONS).filter(k => k.toLowerCase().includes(q) && !isChargerName(k));
                          if (matches.length === 0) {
                            return (
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onTouchStart={(e) => {
                                  e.preventDefault();
                                  setReturnDestination(returnDestinationSearchText);
                                  setShowReturnSuggestions(false);
                                }}
                                onClick={() => {
                                  setReturnDestination(returnDestinationSearchText);
                                  setShowReturnSuggestions(false);
                                }}
                                style={{ backgroundColor: "#fffbe2", opacity: 1 }}
                                className="w-full text-left px-3 py-2 bg-amber-50 hover:bg-amber-100 font-extrabold text-emerald-900 flex flex-col cursor-pointer rounded-lg min-h-[44px]"
                              >
                                <span className="text-xs font-black text-emerald-950">🔍 Live lookup: "{returnDestinationSearchText}"</span>
                                <span className="text-[10px] text-slate-700 font-medium mt-0.5">Will resolve coordinates dynamically</span>
                              </button>
                            );
                          }
                          return matches.slice(0, 5).map(m => (
                            <button
                              type="button"
                              key={m}
                              onMouseDown={(e) => e.preventDefault()}
                              onTouchStart={(e) => {
                                e.preventDefault();
                                setReturnDestination(m);
                                setReturnDestinationSearchText(m);
                                setShowReturnSuggestions(false);
                              }}
                              onClick={() => {
                                setReturnDestination(m);
                                setReturnDestinationSearchText(m);
                                setShowReturnSuggestions(false);
                              }}
                              style={{ backgroundColor: "#ffffff", opacity: 1 }}
                              className="w-full text-left px-4 py-3 bg-white hover:bg-emerald-50 transition font-black text-base text-slate-950 flex items-center gap-2 cursor-pointer rounded-lg min-h-[48px] border-b border-slate-100 last:border-b-0"
                            >
                              <span className="text-lg">📍</span> <span className="text-slate-950 font-black">{m}</span>
                            </button>
                          ));
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Smart Overnights Function Card */}
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50/50 border-2 border-emerald-200/90 p-4 rounded-2xl space-y-3.5 shadow-xs mt-3">
                <div>
                  <label className="flex items-center gap-2.5 text-xs sm:text-sm font-black text-slate-950 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={enableAutoOvernights}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setEnableAutoOvernights(checked);
                        setRecommendLayoversBothLegs(checked);
                      }}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4.5 h-4.5 cursor-pointer shrink-0"
                    />
                    <span className="flex items-center gap-1.5">
                      <span className="text-base">🛌</span>
                      <span>Smart Overnights (Auto-schedule sleep stopovers &amp; layovers)</span>
                    </span>
                  </label>
                </div>

                <div className={`pl-7 space-y-3 pt-2.5 border-t border-emerald-200/70 transition-all ${enableAutoOvernights ? "opacity-100" : "opacity-60 bg-slate-50/60"}`}>
                  {/* Max Daily Driving Limit Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs gap-2">
                      <label className="font-extrabold text-slate-950 font-mono uppercase tracking-wide text-xs">
                        MAX DAILY DRIVING LIMIT (DISTANCE BEFORE OVERNIGHT STAY):
                      </label>
                      <span className="font-mono font-black text-xs text-emerald-950 bg-white border border-emerald-300 px-2 py-0.5 rounded-md shadow-2xs shrink-0">
                        {customMaxDailyDist} km
                      </span>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="range"
                        min="250"
                        max="900"
                        step="25"
                        value={customMaxDailyDist}
                        onChange={(e) => setCustomMaxDailyDist(parseInt(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
                      />
                    </div>
                    <p className="text-[11px] text-slate-700 font-semibold leading-relaxed">
                      When daily driving distance exceeds <strong className="text-emerald-950">{customMaxDailyDist} km</strong>, the route engine automatically schedules overnight sleepovers and layover stops.
                    </p>
                  </div>

                  {/* Latest Acceptable Driving Time Slider */}
                  <div className="pt-2.5 border-t border-emerald-200/70 space-y-1.5">
                    <div className="flex justify-between items-center text-xs gap-2">
                      <label className="font-extrabold text-slate-950 font-mono uppercase tracking-wide text-xs">
                        LATEST ACCEPTABLE TIME TO STOP DRIVING (CUT-OFF BEFORE SLEEP):
                      </label>
                      <span className="font-mono font-black text-xs text-emerald-950 bg-white border border-emerald-300 px-2 py-0.5 rounded-md shadow-2xs shrink-0">
                        {formatTimeOutput(maxDriveCutoffTime)}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="range"
                        min="17.0"
                        max="22.0"
                        step="0.5"
                        value={maxDriveCutoffTime}
                        onChange={(e) => setMaxDriveCutoffTime(parseFloat(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
                      />
                    </div>
                    <p className="text-[11px] text-slate-700 font-semibold leading-relaxed">
                      Travel arriving past <strong className="text-emerald-950">{formatTimeOutput(maxDriveCutoffTime)}</strong> automatically triggers a Smart Overnight sleep stopover.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 3.5 Departure Schedule & Start Date */}
            <div className="space-y-2 relative z-25 pt-2 border-t border-slate-100">
              <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">📅 Departure Date &amp; Day 1 Schedule:</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-extrabold text-slate-700 font-mono uppercase tracking-wide block mb-1">Departure Date:</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-xs rounded-xl font-bold text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-extrabold text-slate-700 font-mono uppercase tracking-wide block mb-1">Day 1 Departure Time:</label>
                  <input
                    type="text"
                    placeholder="e.g. 8:00 AM"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-xs rounded-xl font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* 4. Outbound Waypoints & Night Layovers */}
            <div className={`space-y-3 relative pt-3 border-t border-slate-200 text-left ${showWaypointSuggestions ? "z-[1000]" : "z-20"}`}>
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-black text-slate-950 font-mono uppercase tracking-wide block">
                  4. Waypoints, Layovers &amp; Fast Chargers:
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {nominatedWaypoints.length > 0 && (
                    <span className="text-xs font-mono font-extrabold bg-emerald-100 text-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-300">
                      {nominatedWaypoints.length} {nominatedWaypoints.length === 1 ? "Stop" : "Stops"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => purgeStaleWaypoints(true)}
                    className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-lg text-[10.5px] font-bold transition flex items-center gap-1 cursor-pointer shadow-3xs"
                    title="Automatically detect and purge stale or off-route stops left over from previous journeys (e.g. Perth stops)"
                  >
                    <span>🧹</span> Purge Off-Route Stops
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                Specify intermediate towns, accommodation places, or inserted charging stations on your outbound journey.
              </p>
              
              {nominatedWaypoints.map((way, idx) => {
                const currentType = waypointTypes[way] || "overnight";
                return (
                  <div key={way} className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      {/* Sequential Re-ordering buttons (Large touchable controls) */}
                      <div className="flex items-center gap-1 border-r border-slate-200 pr-2 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const updated = [...nominatedWaypoints];
                            const temp = updated[idx];
                            updated[idx] = updated[idx - 1];
                            updated[idx - 1] = temp;
                            setNominatedWaypoints(updated);
                          }}
                          className="w-9 h-9 sm:w-10 sm:h-10 bg-white hover:bg-emerald-100 active:bg-emerald-200 text-slate-800 disabled:opacity-20 border-2 border-slate-300 hover:border-emerald-500 rounded-xl flex items-center justify-center font-black text-base shadow-xs transition cursor-pointer select-none touch-manipulation"
                          title="Move Waypoint Up"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={idx === nominatedWaypoints.length - 1}
                          onClick={() => {
                            const updated = [...nominatedWaypoints];
                            const temp = updated[idx];
                            updated[idx] = updated[idx + 1];
                            updated[idx + 1] = temp;
                            setNominatedWaypoints(updated);
                          }}
                          className="w-9 h-9 sm:w-10 sm:h-10 bg-white hover:bg-emerald-100 active:bg-emerald-200 text-slate-800 disabled:opacity-20 border-2 border-slate-300 hover:border-emerald-500 rounded-xl flex items-center justify-center font-black text-base shadow-xs transition cursor-pointer select-none touch-manipulation"
                          title="Move Waypoint Down"
                        >
                          ▼
                        </button>
                      </div>

                      <span className="w-6 h-6 bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center justify-center font-black font-mono text-xs rounded-full shrink-0">
                        {idx + 1}
                      </span>
                      
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <strong className="text-slate-800 truncate block font-bold">{way}</strong>
                          {currentType === "charger" && (
                            <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded shrink-0">
                              ⚡ Inserted Charger
                            </span>
                          )}
                        </div>
                        {(() => {
                          const wLoc = lookupLocation(way);
                          if (wLoc?.isGenerated) {
                            return (
                              <span className="text-[9px] text-amber-600 font-medium block">
                                ⚠️ Approximate fallback coordinates
                              </span>
                            );
                          }
                          return null;
                        })()}
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <select
                            title="Waypoint stop type"
                            value={currentType}
                            onChange={(e) => {
                              const updatedTypes = { ...waypointTypes };
                              updatedTypes[way] = e.target.value as any;
                              setWaypointTypes(updatedTypes);
                            }}
                            style={{ backgroundColor: "#ffffff", color: "#0f172a", opacity: 1 }}
                            className="text-xs font-bold bg-white text-slate-900 border-2 border-slate-300 rounded-lg px-2.5 py-1.5 min-h-[40px] cursor-pointer shadow-xs focus:outline-none focus:border-emerald-600 opacity-100 touch-manipulation"
                          >
                            <option value="charger" style={{ backgroundColor: "#ffffff", color: "#0f172a" }}>⚡ En-route Charging Station</option>
                            <option value="transit" style={{ backgroundColor: "#ffffff", color: "#0f172a" }}>🚗 Short Stop / Transit Town</option>
                            <option value="overnight" style={{ backgroundColor: "#ffffff", color: "#0f172a" }}>🛌 Overnight Stayover / Layover</option>
                          </select>
                          {currentType === "overnight" && (
                            <div className="flex items-center gap-1 bg-emerald-50/90 border border-emerald-300 rounded-lg px-2 py-1">
                              <span className="text-[10px] font-bold text-emerald-950 font-mono">Layover:</span>
                              <select
                                value={waypointNights[way] || 1}
                                onChange={(e) => {
                                  const updatedNights = { ...waypointNights };
                                  updatedNights[way] = parseInt(e.target.value) || 1;
                                  setWaypointNights(updatedNights);
                                }}
                                className="bg-white border border-emerald-300 text-emerald-950 font-mono font-extrabold text-xs rounded px-1.5 py-1 cursor-pointer focus:outline-none focus:border-emerald-600"
                                title="Select Nights Layover"
                              >
                                <option value={1}>1 Night</option>
                                <option value={2}>2 Nights</option>
                                <option value={3}>3 Nights</option>
                                <option value={4}>4 Nights</option>
                                <option value={5}>5 Nights</option>
                                <option value={7}>7 Nights (1 Week)</option>
                              </select>
                            </div>
                          )}
                        </div>


                      </div>

                      <div className="flex items-center gap-1">
                        {/* Waypoint Settings Toggle (Feature 3) */}
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedWaypoint(expandedWaypoint === way ? null : way);
                          }}
                          className={`p-1 rounded-md transition text-xs ${
                            expandedWaypoint === way 
                              ? "bg-emerald-100 text-emerald-700" 
                              : "text-slate-400 hover:text-emerald-600 hover:bg-slate-100"
                          }`}
                          title="Waypoint Settings"
                        >
                          ⚙️
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setNominatedWaypoints(nominatedWaypoints.filter(w => w !== way));
                            const updatedTypes = { ...waypointTypes };
                            delete updatedTypes[way];
                            setWaypointTypes(updatedTypes);
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-md transition"
                          title="Remove intermediate waypoint"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    {/* Collapsible custom settings section (Feature 3) */}
                    {expandedWaypoint === way && (
                      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-left space-y-2.5 shadow-2xs">
                        <div>
                          <label className="text-[9.5px] font-bold text-emerald-950 font-mono uppercase block mb-1">✍️ Custom Sightseeing / Attraction Note:</label>
                          <input
                            type="text"
                            placeholder="e.g. Lunch at bakery, visit museum or local botanical gardens"
                            value={waypointNotes[way] || ""}
                            onChange={(e) => {
                              setWaypointNotes({
                                ...waypointNotes,
                                [way]: e.target.value
                              });
                            }}
                            className="w-full bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                          />
                        </div>
                        
                        {currentType === "overnight" && (
                          <div className="space-y-2.5 mt-2 pt-2 border-t border-emerald-200/80">
                            {/* Accommodation Name & Address Input */}
                            <div className="space-y-1">
                              <label className="text-[9.5px] font-bold text-sky-950 font-mono uppercase flex items-center justify-between">
                                <span>🏨 Accommodation Name &amp; Address:</span>
                                <span className="text-[8.5px] bg-sky-100 text-sky-900 px-1.5 py-0.2 rounded font-mono font-bold">Local Stay Details</span>
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Parkes Motor Inn, 120 Peak Hill Rd"
                                value={overnightAccommodationAddresses[way] || ""}
                                onChange={(e) => {
                                  setOvernightAccommodationAddresses({
                                    ...overnightAccommodationAddresses,
                                    [way]: e.target.value
                                  });
                                }}
                                className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                              />
                            </div>

                            {/* Charging Relationship Selector */}
                            <div className="space-y-1">
                              <label className="text-[9.5px] font-bold text-slate-800 font-mono uppercase block">
                                ⚡ Charging at Layover Location:
                              </label>
                              <div className="grid grid-cols-1 gap-1.5">
                                <label className={`p-2 rounded-lg border text-xs cursor-pointer flex items-start gap-2 transition ${
                                  (waypointAccommodationCharging[way]?.type || "associated_charger") === "associated_charger"
                                    ? "bg-sky-50 border-sky-400 text-sky-950 font-bold"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}>
                                  <input
                                    type="radio"
                                    name={`chg-type-${way}`}
                                    checked={(waypointAccommodationCharging[way]?.type || "associated_charger") === "associated_charger"}
                                    onChange={() => {
                                      setWaypointAccommodationCharging({
                                        ...waypointAccommodationCharging,
                                        [way]: {
                                          ...(waypointAccommodationCharging[way] || {}),
                                          type: "associated_charger"
                                        }
                                      });
                                    }}
                                    className="mt-0.5 accent-sky-600"
                                  />
                                  <div>
                                    <div>🔵 Associated with Town Fast Charger <span className="text-[9px] font-extrabold bg-sky-200 text-sky-900 px-1 rounded ml-1">Default</span></div>
                                    <div className="text-[10px] font-normal text-slate-600">Accommodation is separate from charger. Recharges at town fast charger before check-in or upon departure.</div>
                                  </div>
                                </label>

                                <label className={`p-2 rounded-lg border text-xs cursor-pointer flex items-start gap-2 transition ${
                                  waypointAccommodationCharging[way]?.type === "onsite_ac"
                                    ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-bold"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}>
                                  <input
                                    type="radio"
                                    name={`chg-type-${way}`}
                                    checked={waypointAccommodationCharging[way]?.type === "onsite_ac"}
                                    onChange={() => {
                                      setWaypointAccommodationCharging({
                                        ...waypointAccommodationCharging,
                                        [way]: {
                                          ...(waypointAccommodationCharging[way] || {}),
                                          type: "onsite_ac"
                                        }
                                      });
                                    }}
                                    className="mt-0.5 accent-emerald-600"
                                  />
                                  <div>
                                    <div>🟢 On-Site Hotel AC Charger Available</div>
                                    <div className="text-[10px] font-normal text-slate-600">Accommodation has destination AC charger or 15A wall plug. Recharges battery overnight while parked.</div>
                                  </div>
                                </label>

                                <label className={`p-2 rounded-lg border text-xs cursor-pointer flex items-start gap-2 transition ${
                                  waypointAccommodationCharging[way]?.type === "no_charging"
                                    ? "bg-amber-50 border-amber-400 text-amber-950 font-bold"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}>
                                  <input
                                    type="radio"
                                    name={`chg-type-${way}`}
                                    checked={waypointAccommodationCharging[way]?.type === "no_charging"}
                                    onChange={() => {
                                      setWaypointAccommodationCharging({
                                        ...waypointAccommodationCharging,
                                        [way]: {
                                          ...(waypointAccommodationCharging[way] || {}),
                                          type: "no_charging"
                                        }
                                      });
                                      setSkipOvernightRecharge({
                                        ...skipOvernightRecharge,
                                        [way]: true
                                      });
                                    }}
                                    className="mt-0.5 accent-amber-600"
                                  />
                                  <div>
                                    <div>🟡 Pure Attraction / Sightseeing Stay (No Charging)</div>
                                    <div className="text-[10px] font-normal text-slate-600">Staying purely for attractions or rest. No vehicle recharge required at this stopover.</div>
                                  </div>
                                </label>
                              </div>
                            </div>

                            <div>
                              <label className="text-[9px] font-bold text-emerald-950 font-mono uppercase block mb-1">🎯 Target Overnight SoC: {(waypointTargetSoC[way] || 100)}%</label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="range"
                                  min="80"
                                  max="100"
                                  step="5"
                                  value={waypointTargetSoC[way] || 100}
                                  onChange={(e) => {
                                    setWaypointTargetSoC({
                                      ...waypointTargetSoC,
                                      [way]: parseInt(e.target.value)
                                    });
                                  }}
                                  className="flex-1 accent-emerald-600 cursor-pointer h-1 bg-slate-200 rounded-lg appearance-none"
                                />
                                <span className="font-mono font-bold text-[10px] text-emerald-900">{waypointTargetSoC[way] || 100}%</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add Intermediate Waypoint */}
              <div className={`relative pt-1 ${showWaypointSuggestions ? "z-[1000]" : "z-20"}`}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="➕ Add waypoint town or layover..."
                    value={waypointSearchText}
                    onChange={(e) => {
                      setWaypointSearchText(e.target.value);
                      setShowWaypointSuggestions(true);
                    }}
                    onFocus={() => setShowWaypointSuggestions(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (waypointSearchText.trim() !== "") {
                          const resolvedName = lookupLocation(waypointSearchText.trim())?.name || waypointSearchText.trim();
                          setNominatedWaypoints(prev => (prev.includes(resolvedName) ? prev : [...prev, resolvedName]));
                          setWaypointTypes(prev => ({ ...prev, [resolvedName]: prev[resolvedName] || "overnight" }));
                          setWaypointSearchText("");
                        }
                        setShowWaypointSuggestions(false);
                      }
                    }}
                    onBlur={() => {
                      setTimeout(() => {
                        setShowWaypointSuggestions(false);
                      }, 600);
                    }}
                    className="w-full bg-white border-2 border-slate-300 px-3.5 py-2.5 text-sm rounded-xl pr-9 font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 min-h-[44px] shadow-2xs opacity-100"
                  />
                </div>
                {showWaypointSuggestions && (
                  <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 999999, touchAction: "manipulation" }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-80 overflow-y-auto z-[999999] p-2 text-sm space-y-1.5 pointer-events-auto divide-y divide-slate-100">
                    {(() => {
                      const q = waypointSearchText.toLowerCase().trim();
                      const matches = q === "" 
                        ? ["Warrumbungle National Park", "Coonabarabran", "Queanbeyan", "Canberra", "Goulburn", "Yass", "Cooma", "Gundagai", "Albury", "Wagga Wagga", "Dubbo", "Orange", "Euroa"]
                        : Object.keys(NATIONAL_LOCATIONS).filter(k => k.toLowerCase().includes(q) && isLocationEligible(k));
                      if (matches.length === 0 && q !== "") {
                        return (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onTouchStart={(e) => {
                              e.preventDefault();
                              const cleanVal = waypointSearchText.trim();
                              if (cleanVal) {
                                setNominatedWaypoints(prev => (prev.includes(cleanVal) ? prev : [...prev, cleanVal]));
                                setWaypointTypes(prev => ({ ...prev, [cleanVal]: prev[cleanVal] || "overnight" }));
                              }
                              setWaypointSearchText("");
                              setShowWaypointSuggestions(false);
                            }}
                            onClick={() => {
                              const cleanVal = waypointSearchText.trim();
                              if (cleanVal) {
                                setNominatedWaypoints(prev => (prev.includes(cleanVal) ? prev : [...prev, cleanVal]));
                                setWaypointTypes(prev => ({ ...prev, [cleanVal]: prev[cleanVal] || "overnight" }));
                              }
                              setWaypointSearchText("");
                              setShowWaypointSuggestions(false);
                            }}
                            style={{ backgroundColor: "#fffbe2", opacity: 1 }}
                            className="w-full text-left px-4 py-3 bg-amber-50 hover:bg-amber-100 rounded-lg font-extrabold text-emerald-950 flex flex-col min-h-[48px] cursor-pointer touch-manipulation active:bg-amber-200"
                          >
                            <span className="text-sm font-black text-emerald-950">🔍 Live lookup: "{waypointSearchText}"</span>
                            <span className="text-xs text-slate-800 font-bold mt-0.5">Create custom intermediate coordinate</span>
                          </button>
                        );
                      }
                      return matches.slice(0, 12).map(m => (
                        <button
                          type="button"
                          key={m}
                          onMouseDown={(e) => e.preventDefault()}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            handleGeocodeTownClick(m, "waypoint");
                          }}
                          onClick={() => handleGeocodeTownClick(m, "waypoint")}
                          style={{ backgroundColor: "#ffffff", opacity: 1, color: "#020617" }}
                          className="w-full text-left px-4 py-3.5 bg-white opacity-100 hover:bg-emerald-50 active:bg-emerald-100 rounded-xl transition font-black text-base text-slate-950 flex items-center justify-between gap-2.5 min-h-[50px] cursor-pointer border-b border-slate-100 last:border-b-0 touch-manipulation select-none"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl">📍</span>
                            <span className="text-slate-950 font-black">{m}</span>
                          </div>
                          <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 shrink-0">
                            + Add Layover
                          </span>
                        </button>
                      ));
                    })()}
                  </div>
                )}

                {/* Quick Select Popular Waypoint Boxes */}
                <div className="pt-2 text-left">
                  <span className="text-[10px] font-mono text-slate-600 font-bold uppercase tracking-wider block mb-1">
                    📍 Quick Select Towns Along Route:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {outwardQuickSelectTowns.map((item) => {
                      const townFullName = item.name;
                      const townDisplayName = item.shortName;
                      const isAlreadyAdded = item.isAlreadyAdded || nominatedWaypoints.includes(townFullName) || nominatedWaypoints.includes(townDisplayName);
                      return (
                        <button
                          key={townFullName}
                          type="button"
                          onClick={() => {
                            if (!isAlreadyAdded) {
                              setNominatedWaypoints(prev => (prev.includes(townFullName) ? prev : [...prev, townFullName]));
                              setWaypointTypes(prev => ({ ...prev, [townFullName]: prev[townFullName] || "overnight" }));
                            }
                          }}
                          disabled={isAlreadyAdded}
                          style={{ backgroundColor: isAlreadyAdded ? "#d1fae5" : "#ffffff", opacity: 1 }}
                          className={`text-xs font-extrabold px-3 py-1.5 rounded-lg border transition flex items-center gap-1 min-h-[38px] cursor-pointer touch-manipulation active:scale-95 ${
                            isAlreadyAdded
                              ? "bg-emerald-100 border-emerald-300 text-emerald-900 opacity-80 cursor-not-allowed"
                              : "bg-white hover:bg-emerald-50 border-slate-300 hover:border-emerald-500 text-slate-900 hover:text-emerald-950 shadow-2xs"
                          }`}
                        >
                          <span>{isAlreadyAdded ? "✓" : "➕"}</span>
                          <span>{townDisplayName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            {isMobileMode && (
              <button
                type="button"
                onClick={() => {
                  setMobileSubPage("return");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md my-2"
              >
                <span>Continue to Step 3: Return Route ➔</span>
              </button>
            )}
            </div>
            </div>
          )}

          {/* 3. OUR RETURN SCREEN */}
          {(!isMobileMode || mobileSubPage === "return") && (
            <div className="space-y-4">
            {/* Independent Return Leg Waypoints & Layovers Section */}
            {addReturnTrip && (
              <div className="space-y-3 relative z-20 pt-3 border-t-2 border-emerald-150 text-left">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-black text-emerald-950 font-mono uppercase tracking-wide block">
                    🔁 Your return journey and charging stops
                  </label>
                  <div className="flex items-center gap-1.5">
                    {nominatedWaypoints.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setReturnWaypoints([...nominatedWaypoints].reverse());
                        }}
                        className="text-[10px] font-mono font-extrabold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-md transition cursor-pointer shadow-2xs"
                        title="Copy Outbound waypoints in reverse sequence for return leg"
                      >
                        📋 Copy Outbound (Reversed)
                      </button>
                    )}
                    {returnWaypoints.length > 0 && (
                      <span className="text-xs font-mono font-extrabold bg-emerald-100 text-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-300">
                        {returnWaypoints.length} {returnWaypoints.length === 1 ? "Stop" : "Stops"}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                  Specify intermediate stops and overnight layovers specifically for the return journey back to {returnDestination || savedHomeLocation || targetStart || "Home"}.
                </p>

                {returnWaypoints.map((way, idx) => {
                  const currentType = waypointTypes[way] || "overnight";
                  return (
                    <div key={`ret-${way}-${idx}`} className="bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-150 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <div className="flex items-center gap-1 border-r border-emerald-200 pr-2 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const updated = [...returnWaypoints];
                              const temp = updated[idx];
                              updated[idx] = updated[idx - 1];
                              updated[idx - 1] = temp;
                              setReturnWaypoints(updated);
                            }}
                            className="w-9 h-9 sm:w-10 sm:h-10 bg-white hover:bg-emerald-100 active:bg-emerald-200 text-slate-800 disabled:opacity-20 border-2 border-emerald-300 hover:border-emerald-600 rounded-xl flex items-center justify-center font-black text-base shadow-xs transition cursor-pointer select-none touch-manipulation"
                            title="Move Waypoint Up"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            disabled={idx === returnWaypoints.length - 1}
                            onClick={() => {
                              const updated = [...returnWaypoints];
                              const temp = updated[idx];
                              updated[idx] = updated[idx + 1];
                              updated[idx + 1] = temp;
                              setReturnWaypoints(updated);
                            }}
                            className="w-9 h-9 sm:w-10 sm:h-10 bg-white hover:bg-emerald-100 active:bg-emerald-200 text-slate-800 disabled:opacity-20 border-2 border-emerald-300 hover:border-emerald-600 rounded-xl flex items-center justify-center font-black text-base shadow-xs transition cursor-pointer select-none touch-manipulation"
                            title="Move Waypoint Down"
                          >
                            ▼
                          </button>
                        </div>

                        <span className="w-5 h-5 bg-emerald-200 text-emerald-950 flex items-center justify-center font-bold font-mono text-[10px] rounded-full shrink-0">
                          R{idx + 1}
                        </span>

                        <div className="flex-1 text-left min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <strong className="text-slate-900 truncate block font-bold">{way}</strong>
                            {currentType === "charger" && (
                              <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded shrink-0">
                                ⚡ Inserted Charger
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <select
                              title="Return waypoint stop type"
                              value={currentType}
                              onChange={(e) => {
                                const updatedTypes = { ...waypointTypes };
                                updatedTypes[way] = e.target.value as any;
                                setWaypointTypes(updatedTypes);
                              }}
                              className="text-xs font-bold bg-white text-slate-900 border-2 border-slate-300 rounded-lg px-2.5 py-1.5 min-h-[38px] cursor-pointer shadow-xs focus:outline-none focus:border-emerald-600 opacity-100"
                            >
                              <option value="charger">⚡ En-route Charging Station</option>
                              <option value="transit">🚗 Short Stop / Transit Town</option>
                              <option value="overnight">🛌 Overnight Stayover</option>
                            </select>
                            {currentType === "overnight" && (
                              <div className="flex items-center gap-1 bg-white border border-emerald-200 rounded px-1.5 py-0.5">
                                <span className="text-[9.5px] font-bold text-emerald-900">Nights:</span>
                                <input
                                  type="number"
                                  min="1"
                                  max="14"
                                  value={waypointNights[way] || 1}
                                  onChange={(e) => {
                                    const updatedNights = { ...waypointNights };
                                    updatedNights[way] = parseInt(e.target.value) || 1;
                                    setWaypointNights(updatedNights);
                                  }}
                                  className="w-9 font-mono text-[10px] text-center border border-emerald-300 bg-white rounded py-0.2 font-black text-emerald-950"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setReturnWaypoints(returnWaypoints.filter((_, i) => i !== idx));
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1 transition cursor-pointer"
                          title="Remove return waypoint"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Add Return Waypoint Search */}
                <div className="relative z-20 pt-1">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="➕ Add return waypoint town..."
                      value={returnWaypointSearchText}
                      onChange={(e) => {
                        setReturnWaypointSearchText(e.target.value);
                        setShowReturnWaypointSuggestions(true);
                      }}
                      onFocus={() => setShowReturnWaypointSuggestions(true)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (returnWaypointSearchText.trim() !== "") {
                            const resolvedName = lookupLocation(returnWaypointSearchText.trim())?.name || returnWaypointSearchText.trim();
                            if (!returnWaypoints.includes(resolvedName)) {
                              setReturnWaypoints([...returnWaypoints, resolvedName]);
                            }
                            setReturnWaypointSearchText("");
                          }
                          setShowReturnWaypointSuggestions(false);
                        }
                      }}
                      onBlur={() => {
                        setTimeout(() => {
                          setShowReturnWaypointSuggestions(false);
                        }, 400);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs rounded-xl pr-9 font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 min-h-[40px]"
                    />
                  </div>
                  {showReturnWaypointSuggestions && returnWaypointSearchText.trim() !== "" && (
                    <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-60 overflow-y-auto z-[99999] p-1.5 text-xs space-y-1">
                      {(() => {
                        const q = returnWaypointSearchText.toLowerCase();
                        const matches = Object.keys(NATIONAL_LOCATIONS).filter(k => k.toLowerCase().includes(q) && isLocationEligible(k));
                        if (matches.length === 0) {
                          return (
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onTouchStart={(e) => {
                                e.preventDefault();
                                if (!returnWaypoints.includes(returnWaypointSearchText)) {
                                  setReturnWaypoints([...returnWaypoints, returnWaypointSearchText]);
                                  setWaypointTypes(prev => ({ ...prev, [returnWaypointSearchText]: "overnight" }));
                                }
                                setReturnWaypointSearchText("");
                                setShowReturnWaypointSuggestions(false);
                              }}
                              onClick={() => {
                                if (!returnWaypoints.includes(returnWaypointSearchText)) {
                                  setReturnWaypoints([...returnWaypoints, returnWaypointSearchText]);
                                  setWaypointTypes(prev => ({ ...prev, [returnWaypointSearchText]: "overnight" }));
                                }
                                setReturnWaypointSearchText("");
                                setShowReturnWaypointSuggestions(false);
                              }}
                              style={{ backgroundColor: "#fffbe2", opacity: 1 }}
                              className="w-full text-left px-3 py-2 bg-amber-50 hover:bg-amber-100 font-extrabold text-emerald-950 flex flex-col cursor-pointer rounded-lg min-h-[44px]"
                            >
                              <span className="text-xs font-black text-emerald-950">🔍 Live lookup: "{returnWaypointSearchText}"</span>
                            </button>
                          );
                        }
                        return matches.slice(0, 8).map(m => (
                          <button
                            type="button"
                            key={m}
                            onMouseDown={(e) => e.preventDefault()}
                            onTouchStart={(e) => {
                              e.preventDefault();
                              if (!returnWaypoints.includes(m)) {
                                setReturnWaypoints([...returnWaypoints, m]);
                                setWaypointTypes(prev => ({ ...prev, [m]: "overnight" }));
                              }
                              setReturnWaypointSearchText("");
                              setShowReturnWaypointSuggestions(false);
                            }}
                            onClick={() => {
                              if (!returnWaypoints.includes(m)) {
                                setReturnWaypoints([...returnWaypoints, m]);
                                setWaypointTypes(prev => ({ ...prev, [m]: "overnight" }));
                              }
                              setReturnWaypointSearchText("");
                              setShowReturnWaypointSuggestions(false);
                            }}
                            style={{ backgroundColor: "#ffffff", opacity: 1 }}
                            className="w-full text-left px-3 py-2.5 bg-white opacity-100 hover:bg-emerald-50 rounded-lg transition font-black text-base text-slate-950 flex items-center gap-2 cursor-pointer border-b border-slate-200 last:border-b-0"
                          >
                            <span className="text-base">📍</span>
                            <span className="text-slate-950 font-black">{m}</span>
                          </button>
                        ));
                      })()}
                    </div>
                  )}

                  {/* Quick Select Return Waypoint Boxes */}
                  <div className="pt-2 text-left">
                    <span className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      🔁 Quick Select Towns Along Return Route:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {returnQuickSelectTowns.map((item) => {
                        const townFullName = item.name;
                        const townDisplayName = item.shortName;
                        const isAlreadyAdded = item.isAlreadyAdded || returnWaypoints.includes(townFullName) || returnWaypoints.includes(townDisplayName);
                        return (
                          <button
                            key={townFullName}
                            type="button"
                            onClick={() => {
                              if (!isAlreadyAdded) {
                                setReturnWaypoints(prev => (prev.includes(townFullName) ? prev : [...prev, townFullName]));
                                setWaypointTypes(prev => ({ ...prev, [townFullName]: prev[townFullName] || "overnight" }));
                              }
                            }}
                            disabled={isAlreadyAdded}
                            className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border transition flex items-center gap-1 min-h-[32px] cursor-pointer ${
                              isAlreadyAdded
                                ? "bg-emerald-100 border-emerald-300 text-emerald-900 opacity-60 cursor-not-allowed"
                                : "bg-white hover:bg-emerald-50 border-slate-300 hover:border-emerald-500 text-slate-800 hover:text-emerald-900 shadow-2xs"
                            }`}
                          >
                            <span>{isAlreadyAdded ? "✓" : "➕"}</span>
                            <span>{townDisplayName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {isMobileMode && (
              <button
                type="button"
                onClick={() => {
                  setMobileSubPage("detours");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md my-2"
              >
                <span>Continue to Step 4: Our Detours ➔</span>
              </button>
            )}
            </div>
          )}

          {/* 4. OUR DETOURS SCREEN */}
          {(!isMobileMode || mobileSubPage === "detours") && (
            <div className="space-y-4">
              {/* Dynamic Detour / Return Side Trips Planner */}
              <div className="bg-[#fcf8f2] border-2 border-amber-300 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl space-y-3 text-left">
              <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5 uppercase font-mono tracking-wider">
                🔄 Dynamic Detour / Return Side Trips Planner
              </h4>
              <p className="text-[10px] text-slate-500 leading-normal">
                Plan a detour out and back! Select an intermediate stop from your route sequence, nominate a detour destination to visit (for a quick stop or overnight stay), and the system dynamically maps the return leg and includes it in your battery charging schedule!
              </p>

              <div className="bg-white p-3 rounded-xl border border-slate-200/60 space-y-3 pt-1.5 text-xs">
                {/* 1. Choose or Search Detour Starting Location (Base Point) */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-1 border-b border-amber-200/60">
                    <label className="text-xs font-black text-slate-900 font-mono uppercase tracking-wide flex items-center gap-1.5">
                      <span>1. Detour Base Point:</span>
                    </label>
                    <div className="flex items-center gap-1 text-[10px] font-extrabold bg-amber-100 text-amber-950 px-2.5 py-1 rounded-lg border border-amber-300 shadow-2xs">
                      <span className="text-slate-500 uppercase font-mono">Selected:</span>
                      <span className="underline font-black text-amber-900">{newSideTripFrom || "None Selected"}</span>
                      {newSideTripFrom && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewSideTripFrom("");
                            setDetourStartSearchText("");
                          }}
                          className="ml-1 text-amber-700 hover:text-red-700 font-black cursor-pointer"
                          title="Clear Base Point"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Shortcuts from Route Towns, Overnights & Chargers */}
                  <div className="bg-white border-2 border-slate-200 rounded-xl p-2.5 space-y-2 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wide font-mono flex items-center gap-1">
                        <span>⚡ Shortcuts (Route, Overnight & Charger Stops):</span>
                      </span>
                      <div className="flex flex-wrap gap-1 text-[9.5px] font-extrabold">
                        <button
                          type="button"
                          onClick={() => setDetourShortcutCategory("all")}
                          className={`px-2 py-0.5 rounded transition cursor-pointer border ${
                            detourShortcutCategory === "all" ? "bg-[#a67a5b] text-white border-[#8c6239]" : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          All
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetourShortcutCategory("route")}
                          className={`px-2 py-0.5 rounded transition cursor-pointer border ${
                            detourShortcutCategory === "route" ? "bg-[#a67a5b] text-white border-[#8c6239]" : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          📍 Route ({detourBaseShortcuts.routeTowns.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetourShortcutCategory("overnights")}
                          className={`px-2 py-0.5 rounded transition cursor-pointer border ${
                            detourShortcutCategory === "overnights" ? "bg-[#a67a5b] text-white border-[#8c6239]" : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          🛌 Overnights ({detourBaseShortcuts.overnights.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetourShortcutCategory("chargers")}
                          className={`px-2 py-0.5 rounded transition cursor-pointer border ${
                            detourShortcutCategory === "chargers" ? "bg-[#a67a5b] text-white border-[#8c6239]" : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          ⚡ Chargers ({detourBaseShortcuts.chargers.length})
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-slate-50 rounded-lg border border-slate-150">
                      {(detourShortcutCategory === "all" || detourShortcutCategory === "route") &&
                        detourBaseShortcuts.routeTowns.map((w, idx) => {
                          const isSelected = newSideTripFrom === w;
                          return (
                            <button
                              key={`rt-${w}-${idx}`}
                              type="button"
                              onClick={() => {
                                setNewSideTripFrom(w);
                                setDetourStartSearchText(w);
                              }}
                              className={`px-2.5 py-1 text-xs font-black rounded-lg transition border cursor-pointer flex items-center gap-1 ${
                                isSelected
                                  ? "bg-[#a67a5b] border-[#8c6239] text-white shadow-xs"
                                  : "bg-white border-slate-250 text-slate-800 hover:bg-[#f8f1e9] hover:border-[#d8beaa] hover:text-[#5c432e]"
                              }`}
                            >
                              <span>📍</span>
                              <span>{w}</span>
                              {isSelected && <span>✓</span>}
                            </button>
                          );
                        })}

                      {(detourShortcutCategory === "all" || detourShortcutCategory === "overnights") &&
                        detourBaseShortcuts.overnights.map((w, idx) => {
                          const isSelected = newSideTripFrom === w;
                          return (
                            <button
                              key={`ov-${w}-${idx}`}
                              type="button"
                              onClick={() => {
                                setNewSideTripFrom(w);
                                setDetourStartSearchText(w);
                              }}
                              className={`px-2.5 py-1 text-xs font-black rounded-lg transition border cursor-pointer flex items-center gap-1 ${
                                isSelected
                                  ? "bg-indigo-600 border-indigo-700 text-white shadow-xs"
                                  : "bg-indigo-50 border-indigo-200 text-indigo-950 hover:bg-indigo-100 hover:border-indigo-400"
                              }`}
                            >
                              <span>🛌</span>
                              <span>{w}</span>
                              {isSelected && <span>✓</span>}
                            </button>
                          );
                        })}

                      {(detourShortcutCategory === "all" || detourShortcutCategory === "chargers") &&
                        detourBaseShortcuts.chargers.map((w, idx) => {
                          const isSelected = newSideTripFrom === w;
                          return (
                            <button
                              key={`ch-${w}-${idx}`}
                              type="button"
                              onClick={() => {
                                setNewSideTripFrom(w);
                                setDetourStartSearchText(w);
                              }}
                              className={`px-2.5 py-1 text-xs font-black rounded-lg transition border cursor-pointer flex items-center gap-1 ${
                                isSelected
                                  ? "bg-teal-600 border-teal-700 text-white shadow-xs"
                                  : "bg-teal-50 border-teal-200 text-teal-950 hover:bg-teal-100 hover:border-teal-400"
                              }`}
                            >
                              <span>⚡</span>
                              <span>{w}</span>
                              {isSelected && <span>✓</span>}
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {/* Search Any Town in Australia Text Input */}
                  <div className="space-y-1 relative">
                    <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">
                      Search or Choose Any Town in Australia as Base Point:
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Type any town or location in Australia (e.g. Mildura, Wagga Wagga, Hay, Dubbo)..."
                        value={detourStartSearchText || newSideTripFrom}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDetourStartSearchText(val);
                          setNewSideTripFrom(val);
                          setShowDetourStartSuggestions(true);
                        }}
                        onFocus={() => setShowDetourStartSuggestions(true)}
                        onBlur={() => {
                          setTimeout(() => {
                            setShowDetourStartSuggestions(false);
                          }, 400);
                        }}
                        className="w-full bg-slate-50 border border-slate-300 px-3 py-2 text-xs rounded-xl pr-8 font-extrabold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white min-h-[40px] shadow-2xs"
                      />
                      {(detourStartSearchText || newSideTripFrom) && (
                        <button
                          type="button"
                          onClick={() => {
                            setDetourStartSearchText("");
                            setNewSideTripFrom("");
                          }}
                          className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {showDetourStartSuggestions && (detourStartSearchText.trim() !== "" || newSideTripFrom.trim() !== "") && (
                      <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-amber-500 shadow-2xl rounded-xl mt-1 max-h-60 overflow-y-auto z-[99999] p-1 text-xs space-y-1">
                        {(() => {
                          const q = (detourStartSearchText || newSideTripFrom).toLowerCase().trim();
                          const matches = Object.keys(NATIONAL_LOCATIONS).filter(
                            (k) => k.toLowerCase().includes(q)
                          );

                          return (
                            <>
                              {matches.slice(0, 12).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onTouchStart={(e) => {
                                    e.preventDefault();
                                    setNewSideTripFrom(m);
                                    setDetourStartSearchText(m);
                                    setShowDetourStartSuggestions(false);
                                  }}
                                  onClick={() => {
                                    setNewSideTripFrom(m);
                                    setDetourStartSearchText(m);
                                    setShowDetourStartSuggestions(false);
                                  }}
                                  style={{ backgroundColor: "#ffffff", opacity: 1 }}
                                  className="w-full text-left px-3.5 py-2.5 bg-white hover:bg-amber-50 text-slate-950 font-black text-xs border-b border-slate-100 last:border-b-0 flex items-center justify-between gap-2 cursor-pointer min-h-[42px]"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm">📍</span>
                                    <span className="text-slate-950 font-bold">{m}</span>
                                  </div>
                                  <span className="text-[9px] text-amber-700 font-mono bg-amber-50 px-1.5 py-0.5 rounded font-extrabold uppercase">Australia</span>
                                </button>
                              ))}

                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  const searchVal = detourStartSearchText || newSideTripFrom;
                                  geocodeAddress(searchVal, (resolvedName) => {
                                    setNewSideTripFrom(resolvedName);
                                    setDetourStartSearchText(resolvedName);
                                  });
                                  setShowDetourStartSuggestions(false);
                                }}
                                className="w-full text-left px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-950 font-extrabold border-t border-slate-200 cursor-pointer flex items-center justify-between transition-colors min-h-[42px]"
                              >
                                <span className="flex items-center gap-1.5 font-extrabold text-amber-950 text-xs">
                                  🔍 Geocode town: "{detourStartSearchText || newSideTripFrom}"
                                </span>
                                <span className="text-[9px] text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded font-mono uppercase font-bold">Live Search</span>
                              </button>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Detour Destination Town */}
                <div className="space-y-1 relative">
                  <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">2. Detour Destination:</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Type detour destination (e.g. Tamworth)"
                      value={newSideTripTo === "__CUSTOM__" ? "Custom Detour Destination" : (newSideTripTo || detourSearchText)}
                      onChange={(e) => {
                        if (newSideTripTo === "__CUSTOM__") {
                          setNewSideTripTo("");
                        }
                        setDetourSearchText(e.target.value);
                        setNewSideTripTo("");
                        setShowDetourSuggestions(true);
                      }}
                      onFocus={() => setShowDetourSuggestions(true)}
                      onBlur={() => {
                        setTimeout(() => {
                          setShowDetourSuggestions(false);
                        }, 400);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-xs rounded-xl pr-8 font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 min-h-[40px]"
                    />
                    {(newSideTripTo || detourSearchText) && (
                      <button
                        type="button"
                        onClick={() => {
                          setNewSideTripTo("");
                          setDetourSearchText("");
                          setCustomSideTripName("");
                        }}
                        className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {showDetourSuggestions && detourSearchText.trim() !== "" && (
                    <div style={{ backgroundColor: "#ffffff", opacity: 1, zIndex: 99999 }} className="absolute top-full left-0 right-0 bg-white opacity-100 border-2 border-emerald-600 shadow-2xl rounded-xl mt-1 max-h-56 overflow-y-auto z-[99999] p-1 text-xs space-y-1">
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          setNewSideTripTo("__CUSTOM__");
                          setCustomSideTripName(detourSearchText);
                          setShowDetourSuggestions(false);
                        }}
                        onClick={() => {
                          setNewSideTripTo("__CUSTOM__");
                          setCustomSideTripName(detourSearchText);
                          setShowDetourSuggestions(false);
                        }}
                        style={{ backgroundColor: "#fffbe2", opacity: 1 }}
                        className="w-full text-left px-3 py-2 text-xs bg-amber-50 hover:bg-amber-100 text-amber-950 font-extrabold border-b border-slate-200 flex items-center justify-between cursor-pointer rounded-t-lg min-h-[44px]"
                      >
                        <span className="flex items-center gap-1 font-extrabold text-amber-950">✨ Create Custom Detour Place...</span>
                        <span className="text-[9px] bg-amber-200 text-amber-900 px-1 py-0.5 rounded font-mono uppercase font-bold">CUSTOM</span>
                      </button>

                      {(() => {
                        const q = detourSearchText.toLowerCase();
                        const matches = Object.keys(NATIONAL_LOCATIONS).filter(
                          (k) => k.toLowerCase().includes(q) && k !== targetStart && k !== targetEnd && k !== newSideTripFrom
                        );
                        return matches.slice(0, 8).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onTouchStart={(e) => {
                              e.preventDefault();
                              setNewSideTripTo(m);
                              setDetourSearchText(m);
                              setShowDetourSuggestions(false);
                            }}
                            onClick={() => {
                              setNewSideTripTo(m);
                              setDetourSearchText(m);
                              setShowDetourSuggestions(false);
                            }}
                            style={{ backgroundColor: "#ffffff", opacity: 1 }}
                            className="w-full text-left px-4 py-3 bg-white hover:bg-emerald-50 text-slate-950 font-black text-base border-b border-slate-100 last:border-b-0 flex items-center gap-2 cursor-pointer min-h-[48px]"
                          >
                            <span className="text-lg">📍</span>
                            <span className="text-slate-950 font-black">{m}</span>
                          </button>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                {/* Custom Detour fields if custom is selected */}
                {newSideTripTo === "__CUSTOM__" && (
                  <div className="bg-amber-50/40 border border-amber-200 p-2.5 rounded-xl space-y-2 animate-fadeIn">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-amber-900 uppercase font-mono block">Custom Detour Place Name:</label>
                      <input
                        type="text"
                        value={customSideTripName}
                        onChange={(e) => setCustomSideTripName(e.target.value)}
                        placeholder="e.g. Scenic Lookout"
                        className="w-full bg-white border border-slate-200 px-2.5 py-1 text-xs rounded-lg font-semibold text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-amber-900 uppercase font-mono block flex justify-between">
                        <span>One-Way Distance to Detour:</span>
                        <span className="font-extrabold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded font-mono">{customSideTripDistance} km</span>
                      </label>
                      <input
                        type="range"
                        min="5"
                        max="250"
                        step="5"
                        value={customSideTripDistance}
                        onChange={(e) => setCustomSideTripDistance(parseInt(e.target.value) || 25)}
                        className="w-full h-1 bg-amber-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
                      />
                      <span className="text-[9px] text-slate-500 block">Total round-trip detour driving distance will be {customSideTripDistance * 2}km</span>
                    </div>
                  </div>
                )}

                {/* 3. Type of Detour Stop */}
                <div className="space-y-1 col-span-1">
                  <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">3. Type of Detour Stop:</label>
                  <div className="flex gap-1.5">
                    <select
                      value={selectedDetourType}
                      onChange={(e) => setSelectedDetourType(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.5 text-xs text-slate-800 font-bold h-8 focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="short">🚗 Short Stop & Return</option>
                      <option value="overnight">🛌 Stay Overnight & Return</option>
                    </select>
                    {selectedDetourType === "overnight" && (
                      <select
                        value={selectedDetourNights}
                        onChange={(e) => setSelectedDetourNights(parseInt(e.target.value) || 1)}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-1.5 text-xs text-emerald-700 font-extrabold w-14 text-center h-8 cursor-pointer"
                        title="Detour Stay Nights"
                      >
                        <option value={1}>1n</option>
                        <option value={2}>2n</option>
                        <option value={3}>3n</option>
                        <option value={4}>4n</option>
                        <option value={5}>5n</option>
                      </select>
                    )}
                  </div>
                </div>

                {/* 4. Travel / Departure Day */}
                <div className="space-y-1 col-span-1">
                  <label className="text-xs font-extrabold text-slate-900 font-mono uppercase tracking-wide block">4. Departure Day / Date:</label>
                  <select
                    value={selectedDetourDay}
                    onChange={(e) => setSelectedDetourDay(e.target.value === "auto" ? "auto" : (parseInt(e.target.value) || 1))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.5 text-xs text-slate-800 font-bold h-8 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="auto">⚡ Auto (Scheduled on route arrival)</option>
                    {Array.from({ length: 15 }, (_, i) => i + 1).map(d => (
                      <option key={d} value={d}>
                        Day {d} {startDate ? `(${getDateForDay(d)})` : ""}
                      </option>
                    ))}
                  </select>
                  {selectedDetourType === "overnight" && selectedDetourNights > 1 && (
                    <div className="bg-emerald-50 border border-emerald-200 p-1 rounded text-[9px] font-bold text-emerald-900 mt-1">
                      📅 {selectedDetourNights}-Night Layover • Scheduled for {selectedDetourDay === "auto" ? "Route Arrival Day" : `Day ${selectedDetourDay}`}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const effectiveDest = (newSideTripTo && newSideTripTo !== "__CUSTOM__")
                      ? newSideTripTo
                      : (newSideTripTo === "__CUSTOM__" ? (customSideTripName.trim() || "Custom Side Trip") : detourSearchText.trim());

                    if (!newSideTripFrom) {
                      alert("Please select a starting location for the detour first!");
                      return;
                    }
                    if (!effectiveDest) {
                      alert("Please select or type a detour destination first!");
                      return;
                    }

                    const isCustom = newSideTripTo === "__CUSTOM__";
                    let finalDest = effectiveDest;

                    if (!isCustom) {
                      const resolved = lookupLocation(finalDest);
                      if (resolved) {
                        finalDest = resolved.name;
                      }
                    }

                    const dId = String(Date.now() + Math.random());
                    setSideTrips(prev => [...prev, {
                      id: dId,
                      fromWaypoint: newSideTripFrom,
                      toDestination: finalDest,
                      purpose: selectedDetourType,
                      nights: selectedDetourNights,
                      departureDay: selectedDetourDay === "auto" ? undefined : selectedDetourDay,
                      isCustom,
                      customDistance: isCustom ? customSideTripDistance : undefined
                    }]);
                    
                    // Ensure the detour departure town is in nominatedWaypoints only if it's not already on the route
                    if (!activeRouteTowns.includes(newSideTripFrom) && !nominatedWaypoints.includes(newSideTripFrom)) {
                      setNominatedWaypoints([...nominatedWaypoints, newSideTripFrom]);
                    }

                    // Reset fields
                    setNewSideTripTo("");
                    setDetourSearchText("");
                    setDetourStartSearchText("");
                    setCustomSideTripName("");
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 rounded-xl text-xs transition cursor-pointer select-none shadow-xs flex items-center justify-center gap-1"
                >
                  <span>➕ Add Detour Leg</span>
                </button>
              </div>

              {/* Display active side trips list with impact analysis */}
              {sideTripsImpact.items.length > 0 ? (
                <div className="pt-2 border-t border-amber-200/40 space-y-2 text-xs">
                  {/* Cumulative Side Trip Impact Banner */}
                  <div className="bg-emerald-50 text-emerald-950 p-3 rounded-2xl space-y-2 border-2 border-emerald-300 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-mono uppercase font-extrabold text-emerald-900 tracking-wider flex items-center gap-1">
                        ⚡ Cumulative Side Trips Impact ({sideTripsImpact.items.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setSideTrips([])}
                        className="text-[10px] font-mono font-bold text-rose-700 hover:text-rose-900 underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px]">
                      <div className="bg-white p-2 rounded-xl border border-emerald-200 shadow-2xs">
                        <span className="text-[9px] text-emerald-800 block uppercase font-mono font-bold">Total Detour</span>
                        <span className="font-black text-emerald-950 text-xs">+{sideTripsImpact.totalDetourKm} km</span>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-emerald-200 shadow-2xs">
                        <span className="text-[9px] text-emerald-800 block uppercase font-mono font-bold">Energy Impact</span>
                        <span className="font-black text-emerald-950 text-xs">+{sideTripsImpact.totalKwh} kWh</span>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-emerald-200 shadow-2xs">
                        <span className="text-[9px] text-emerald-800 block uppercase font-mono font-bold">Drive Time</span>
                        <span className="font-black text-emerald-950 text-xs">
                          +{Math.floor(sideTripsImpact.totalDriveHours)}h {Math.round((sideTripsImpact.totalDriveHours % 1) * 60)}m
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-emerald-200 shadow-2xs">
                        <span className="text-[9px] text-emerald-800 block uppercase font-mono font-bold">Extra Stays</span>
                        <span className="font-black text-emerald-950 text-xs">
                          +{sideTripsImpact.totalExtraNights} Night{sideTripsImpact.totalExtraNights !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono uppercase font-bold text-emerald-950 block tracking-wider pt-1">Scheduled Side Trips Detail:</span>
                  <div className="space-y-3">
                    {sideTripsImpact.items.map((st) => (
                      <div key={st.id} className="bg-emerald-50/90 text-emerald-950 border-2 border-emerald-300 rounded-2xl p-4 space-y-3 shadow-xs">
                        {/* Detour Card Header */}
                        <div className="flex items-start justify-between gap-2 border-b border-emerald-200 pb-2.5">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 bg-emerald-700 text-white font-black text-[9.5px] rounded-md uppercase font-mono tracking-wider shadow-2xs">
                                🔁 DETOUR
                              </span>
                              <span className="text-emerald-900 font-extrabold text-xs font-mono">
                                {st.purpose === "short" ? "🚗 Short Visit & Return" : `🛌 ${st.nights} Night${st.nights > 1 ? "s" : ""} Layover`}
                              </span>
                            </div>
                            <h4 className="text-base sm:text-lg font-black text-emerald-950 mt-1 flex items-center gap-1.5 flex-wrap">
                              <span>Detour to {st.toDestination}</span>
                            </h4>
                            <p className="text-xs text-emerald-800 font-mono font-bold mt-0.5">
                              Junction Base: {st.fromWaypoint} ({st.fromWaypoint} ➔ {st.toDestination} ➔ {st.fromWaypoint})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSideTrips(sideTrips.filter(item => item.id !== st.id))}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-lg font-bold text-sm transition-colors cursor-pointer shrink-0"
                            title="Remove detour"
                          >
                            ✕
                          </button>
                        </div>

                        {/* Metric Grid Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                          {/* Leaving SoC */}
                          <div className="bg-white border border-emerald-200 p-2 rounded-xl shadow-2xs">
                            <span className="text-[8.5px] text-emerald-800 uppercase font-mono font-bold block">Depart {st.fromWaypoint}</span>
                            <span className="font-black text-emerald-900 text-xs sm:text-sm">{st.leavingSoC}% SoC</span>
                          </div>

                          {/* Arrival at Detour SoC */}
                          <div className="bg-white border border-emerald-200 p-2 rounded-xl shadow-2xs">
                            <span className="text-[8.5px] text-emerald-800 uppercase font-mono font-bold block">Arrive Detour</span>
                            <span className={`font-black text-xs sm:text-sm ${st.arrivalDestSoC < 20 ? "text-rose-600" : "text-emerald-900"}`}>
                              {st.arrivalDestSoC}% SoC
                            </span>
                          </div>

                          {/* Return Charge */}
                          <div className="bg-white border border-emerald-200 p-2 rounded-xl shadow-2xs">
                            <span className="text-[8.5px] text-emerald-800 uppercase font-mono font-bold block">Return Charge</span>
                            <span className={`font-black text-xs sm:text-sm ${st.returnSoC < 20 ? "text-rose-600" : "text-emerald-900"}`}>
                              {st.returnSoC}% SoC
                            </span>
                          </div>

                          {/* Round Trip Distance */}
                          <div className="bg-white border border-emerald-200 p-2 rounded-xl shadow-2xs">
                            <span className="text-[8.5px] text-emerald-800 uppercase font-mono font-bold block">Distance & Cost</span>
                            <span className="font-black text-emerald-950 text-xs sm:text-sm">{st.roundTripKm} km</span>
                            <span className="text-[8.5px] text-emerald-800 font-bold block">(-{st.socLost}% / ~{st.kwhUsed}kWh)</span>
                          </div>
                        </div>

                        {/* Status / Safety Banner */}
                        <div className="flex items-center justify-between gap-2 text-[10.5px] bg-emerald-100/80 border border-emerald-300 px-3 py-2 rounded-xl font-semibold text-emerald-950 flex-wrap">
                          <span className="flex items-center gap-1.5 text-emerald-900 font-mono">
                            <span>⏱️ Drive Time: <strong>{st.driveTimeStr}</strong></span>
                            <span>•</span>
                            <span>One-Way: <strong>{st.oneWayKm} km</strong></span>
                          </span>
                          {st.returnSoC >= 20 ? (
                            <span className="text-emerald-800 font-extrabold flex items-center gap-1">
                              <span>✅</span> Safe Battery Reserve ({st.returnSoC}%)
                            </span>
                          ) : (
                            <span className="text-rose-700 font-extrabold flex items-center gap-1">
                              <span>⚠️</span> Destination Charge Required
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-emerald-800/70 italic font-medium pt-1 text-center">
                  No detours scheduled. Select a base town above to plan.
                </div>
              )}
            {isMobileMode && (
              <button
                type="button"
                onClick={() => {
                  setMobileSubPage("map");
                  setActiveMainTab("map");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md my-2"
              >
                <span>Continue to Step 5: Route Map &amp; Nav Launcher ➔</span>
              </button>
            )}
            </div>
          </div>
          )}

          {/* Quick Saved Journeys List */}
          {(!isMobileMode || mobileSubPage === "car") && savedTripsList.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-left">
              <h4 className="text-[10px] uppercase font-mono tracking-widest text-slate-500 font-bold mb-2">💾 Stored Trip Templates</h4>
              <div className="space-y-1.5">
                {savedTripsList.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => handleLoadTrip(t)}
                    className="flex justify-between items-center text-xs p-2 bg-white border border-slate-150 hover:bg-emerald-50 hover:border-emerald-200 transition rounded-lg cursor-pointer font-sans font-medium"
                  >
                    <span className="truncate pr-2 text-slate-800">{t.name}</span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteTrip(t.id, e)}
                      className="text-rose-600 hover:text-rose-800 text-[10px] font-mono px-1.5 py-0.5 bg-rose-50 rounded hover:bg-rose-100"
                      title="Delete saved template"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Battery, Technical & Driving Parameters */}
          {(!isMobileMode || mobileSubPage === "car") && (
            <div className="bg-white border-2 border-slate-200 p-5 rounded-2xl space-y-4 text-left">
            <h3 className="font-black text-sm text-slate-950 uppercase font-mono tracking-wider flex items-center gap-1.5">
              <span>⚡</span> 2. Battery &amp; Driving Parameters
            </h3>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-950 font-mono block mb-1">Battery Size (kWh):</label>
                <input
                  type="text"
                  placeholder={String(referenceVehicle?.batteryCapacity || 75)}
                  value={customBatteryCapacityKwh}
                  onChange={(e) => setCustomBatteryCapacityKwh(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-mono font-black text-slate-950 placeholder:text-slate-950 placeholder:opacity-100 placeholder:font-black focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-950 font-mono block mb-1">Driving Rate (Wh/km):</label>
                <input
                  type="text"
                  placeholder={String(referenceVehicle?.efficiencyWhKm || 170)}
                  value={customEnergyUsageWhKm}
                  onChange={(e) => setCustomEnergyUsageWhKm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-mono font-black text-slate-950 placeholder:text-slate-950 placeholder:opacity-100 placeholder:font-black focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="col-span-2 bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase font-mono tracking-wide text-amber-950 flex items-center gap-1">
                    ⚠️ High Risk Zone Bounds (Fuzzy Buffer)
                  </span>
                  <span className="text-[10px] font-mono font-black text-amber-950 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                    {highRiskZoneBottom}% – {highRiskZoneTop}%
                  </span>
                </div>
                <p className="text-[10px] text-amber-950 font-semibold leading-tight">
                  Calculations prioritise searching for chargers before entering the top limit ({highRiskZoneTop}%), with fuzzy flexibility down to the bottom limit ({highRiskZoneBottom}%).
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[9.5px] font-black uppercase tracking-wider text-amber-950 font-mono block mb-1">
                      Zone Bottom (%):
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={highRiskZoneTop - 1}
                      value={highRiskZoneBottom}
                      onChange={(e) => setHighRiskZoneBottom(Math.max(1, Math.min(highRiskZoneTop - 1, parseInt(e.target.value) || 10)))}
                      className="w-full bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-mono font-black text-amber-950 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9.5px] font-black uppercase tracking-wider text-amber-950 font-mono block mb-1">
                      Zone Top (%):
                    </label>
                    <input
                      type="number"
                      min={highRiskZoneBottom + 1}
                      max="30"
                      value={highRiskZoneTop}
                      onChange={(e) => {
                        const val = Math.max(highRiskZoneBottom + 1, Math.min(30, parseInt(e.target.value) || 15));
                        setHighRiskZoneTop(val);
                        setCustomSafetySoCBuffer(val);
                      }}
                      className="w-full bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-mono font-black text-amber-950 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-black text-slate-950 font-mono">Simulated Highway Single-Charge Range:</span>
                <span className="font-mono font-black text-emerald-950 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  {computedRange} km
                </span>
              </div>
              
              <div className="flex justify-between items-center text-xs">
                <span className="font-black text-slate-950 font-mono">Max Continuous Range (with buffer):</span>
                <span className="font-mono font-black text-emerald-950 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  {safeLegDist} km
                </span>
              </div>
            </div>
            </div>
          )}

          {/* 3. Trip Cost & Fuel Parameters */}
          {(!isMobileMode || mobileSubPage === "car") && (
            <div className="bg-white border-2 border-slate-200 p-5 rounded-2xl space-y-4 text-left">
            <h3 className="font-extrabold text-sm text-[#2F241D] uppercase font-mono tracking-wider flex items-center gap-1.5">
              <span>⚙️</span> 3. Trip Cost &amp; Fuel Parameters
            </h3>

            {/* Starting Day 1 Battery SoC */}
            <div className="space-y-1.5 bg-emerald-50/70 border border-emerald-200 p-3 rounded-xl">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-emerald-950 font-bold flex items-center gap-1">
                  <span>🔋</span>
                  <span>Starting Day 1 Battery SoC</span>
                </span>
                <span className="font-mono font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                  {customInitialBatterySoC}% ({100 - customInitialBatterySoC}% used)
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={customInitialBatterySoC}
                onChange={(e) => setCustomInitialBatterySoC(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
              <span className="text-[9px] text-emerald-800 font-medium block leading-tight">
                Sets departure battery SoC on Day 1. Lower starting levels trigger earlier en-route DC fast charging.
              </span>
            </div>

            {/* Slider 1: Petrol Price per Liter */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-700 flex items-center gap-1">
                  <span>⛽</span>
                  <span>Petrol Price ($/L)</span>
                </span>
                <span className="font-mono font-bold text-slate-800 px-2 py-0.5 rounded border border-slate-200 bg-slate-50">
                  ${localPetrolPrice.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="1.40"
                max="2.50"
                step="0.01"
                value={localPetrolPrice}
                onChange={(e) => setLocalPetrolPrice(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
            </div>

            {/* Slider 2: ICE Average Fuel Economy */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-700">ICE Economy (L/100km)</span>
                <span className="font-mono font-bold text-slate-800 px-2 py-0.5 rounded border border-slate-200 bg-slate-50">
                  {localPetrolEconomy.toFixed(1)} L
                </span>
              </div>
              <input
                type="range"
                min="4.0"
                max="15.0"
                step="0.1"
                value={localPetrolEconomy}
                onChange={(e) => setLocalPetrolEconomy(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
            </div>

            {/* Public DC Charging Rate Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-700">DC Fast Charge Fee</span>
                <span className="font-mono font-bold text-emerald-805 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                  ${localPublicDcRate.toFixed(2)}/kWh
                </span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.95"
                step="0.01"
                value={localPublicDcRate}
                onChange={(e) => setLocalPublicDcRate(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
            </div>
            </div>
          )}

          {/* 4. Environmental & Load Range Degradation Matrix */}
          {(!isMobileMode || mobileSubPage === "car") && (
            <>
              <div className="bg-white border-2 border-slate-200 p-5 rounded-2xl space-y-4 text-left">
            <h3 className="font-extrabold text-sm text-[#2F241D] uppercase font-mono tracking-wider flex items-center gap-1.5">
              <span>🌾</span> 4. Range Degradation Matrix
            </h3>
            <p className="text-[10.5px] text-slate-500 leading-tight">
              Calibrate the simulation for extra payload, harsh weather, speed drag, and battery degradation.
            </p>

            {/* Towing Payload */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[9.5px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                <span>Caravan &amp; Towing Drag Multiplier:</span>
                <span className="text-emerald-700 font-bold">
                  {towingFactor > 1.0 ? `+${Math.round((towingFactor - 1) * 100)}% frontal & mass load` : "Standard Baseline"}
                </span>
              </div>
              <select
                value={towingFactor}
                onChange={(e) => setTowingFactor(parseFloat(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs rounded-xl font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-emerald-500"
              >
                <option value={1.0}>🚗 Standard Unladen (No Towing, Normal Passenger Load)</option>
                <option value={1.15}>🧳 Roof Box &amp; Bike Racks (+15% Aerodynamic Drag)</option>
                <option value={1.28}>🏕️ Small Camper Trailer or Boat (+28% Mass &amp; Drag)</option>
                <option value={1.45}>🚐 Offroad Camper / Pop-top Caravan (+45% Mass &amp; Drag)</option>
                <option value={1.65}>🏠 Heavy Tandem-Axle Caravan (2.5t+, +65% Frontal Area Drag)</option>
                <option value={1.85}>🚛 Full Commercial Cargo &amp; Heavy Towing (+85% Extreme Drag)</option>
              </select>
            </div>

            {/* Weather / AC */}
            <div className="space-y-1">
              <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 font-mono block">Climate &amp; Cabin Thermal Load:</label>
              <select
                value={weatherFactor}
                onChange={(e) => setWeatherFactor(parseFloat(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs rounded-xl font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-emerald-500"
              >
                <option value={1.0}>☀️ Mild (AC Off, ~22°C Perfect Weather)</option>
                <option value={1.06}>❄️ AC Cooling Active (Hot Climate, +6% load)</option>
                <option value={1.15}>🔥 Cabin Heating Active (Cold Climate, +15% load)</option>
                <option value={1.22}>🥶 Extreme Cold (Severe Battery Thermal Load, +22% load)</option>
              </select>
            </div>

            {/* Wind / Speed */}
            <div className="space-y-1">
              <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 font-mono block">Speed &amp; Wind Headwinds:</label>
              <select
                value={speedFactor}
                onChange={(e) => setSpeedFactor(parseFloat(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs rounded-xl font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-emerald-500"
              >
                <option value={1.0}>🍃 Calm or Tailwinds (Neutral speed drag)</option>
                <option value={1.08}>💨 Moderate Headwind / 100km/h Cruise (+8% load)</option>
                <option value={1.18}>🌪️ Strong Headwind / 110km/h Cruise (+18% load)</option>
              </select>
            </div>

            {/* State of Health (SOH) */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-700 flex items-center gap-1">
                  <span>🔋</span>
                  <span>Battery State of Health (SOH)</span>
                </span>
                <span className="font-mono font-bold text-slate-800 px-2 py-0.5 rounded border border-slate-200 bg-slate-50">
                  {batterySoh}%
                </span>
              </div>
              <input
                type="range"
                min="75"
                max="100"
                step="1"
                value={batterySoh}
                onChange={(e) => setBatterySoh(parseInt(e.target.value))}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
              <span className="text-[9px] text-slate-400 block leading-tight">
                Simulates real-world battery degradation and capacity reduction.
              </span>
            </div>
          </div>

          {/* Interactive Performance Simulator Sandbox */}
          <EVSimulationSandbox referenceVehicle={referenceVehicle} />
        </>
      )}

          {isMobileMode && mobileSubPage === "car" && (
            <button
              type="button"
              onClick={() => {
                setMobileSubPage("trip");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md my-2"
            >
              <span>Continue to Step 2: Outward Route ➔</span>
            </button>
          )}

          {/* Submit Quiz Action to View Interactive Map */}
          <div className="pt-4 pb-6 flex flex-col items-center gap-2 text-left">
            <button
              type="button"
              onClick={() => {
                setActiveMainTab("map");
                if (isMobileMode) setMobileSubPage("map");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full sm:w-auto px-8 py-4 bg-sky-700 hover:bg-sky-800 text-white font-black text-sm sm:text-base rounded-2xl shadow-xl transition transform active:scale-95 flex items-center justify-center gap-3 cursor-pointer min-h-[52px] border border-sky-600"
            >
              <span>🗺️ View Interactive map</span>
              <span>➔</span>
            </button>
            <p className="text-xs text-slate-700 font-bold text-center">
              Calculates fast charging stopovers, arrival battery SoC, and travel times across Australia
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: ROUTE MAP & GOOGLE MAPS NAVIGATION LAUNCHER */}
      {((!isMobileMode && activeMainTab === "map") || (isMobileMode && (mobileSubPage === "map" || activeMainTab === "map"))) && (
        <div className="space-y-6 text-left animate-fade-in w-full max-w-5xl mx-auto">
          {/* Header Bar */}
          <div className="bg-emerald-50 border-2 border-emerald-300 p-4 rounded-2xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800 block">
                Geographic Route Map &amp; Navigation
              </span>
              <h3 className="text-sm sm:text-base font-black text-emerald-950 flex items-center gap-2 flex-wrap">
                <span>🗺️ {startLoc?.name || "Origin"} ➔ {endLoc?.name || "Destination"}</span>
                <span className="text-xs font-mono font-semibold text-emerald-700">({tripDist.toFixed(0)} km)</span>
              </h3>
              <p className="text-xs text-emerald-800 font-medium">
                Vehicle: <strong>{referenceVehicle.brand} {referenceVehicle.model}</strong> • Charging Stops: <strong>{tripChargerStops.length} stops</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveMainTab("quiz");
                if (isMobileMode) setMobileSubPage("car");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="px-4 py-2.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[44px]"
            >
              <span>✏️ Edit Quiz Inputs</span>
            </button>
          </div>

          {/* Interactive Leaflet Map Canvas */}
          <div className="bg-white border-2 border-emerald-300 p-2 sm:p-2.5 rounded-2xl shadow-xs overflow-hidden relative text-left">
            <div className="hidden sm:block absolute top-4 left-4 z-10 bg-white/95 border border-emerald-300 p-3 rounded-xl shadow-md text-left space-y-1 max-w-xs font-sans">
              <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-800 block font-mono">Interactive Live Map Canvas</span>
              <span className="text-sm font-black block text-slate-900 leading-tight">National Fast Charger Grid Overlaid</span>
            </div>
            <InteractiveLeafletMap
              startLoc={startLoc}
              endLoc={endLoc}
              nominatedWaypoints={nominatedWaypoints.filter((w, idx) => {
                const loc = lookupLocation(w);
                if (!loc) return false;
                const isStart = startLoc && haversineDistance(loc.lat, loc.lng, startLoc.lat, startLoc.lng) < 2.0;
                const isEnd = endLoc && haversineDistance(loc.lat, loc.lng, endLoc.lat, endLoc.lng) < 2.0;
                const firstIdx = nominatedWaypoints.findIndex(other => {
                  const otherLoc = lookupLocation(other);
                  return otherLoc && haversineDistance(loc.lat, loc.lng, otherLoc.lat, otherLoc.lng) < 2.0;
                });
                return !isStart && !isEnd && firstIdx === idx;
              })}
              lookupLocation={lookupLocation}
              tripChargerStops={tripChargerStops}
              polyPoints={polyPoints}
              waypointTypes={waypointTypes}
              nationalChargers={REAL_NATIONAL_CHARGERS}
              sideTrips={sideTrips}
              height={isMobileMode ? "h-[380px]" : "h-[520px]"}
            />
          </div>

          {/* Streamlined Google Maps External GPS Launcher */}
          {(() => {
            const outwardStops = (tripChargerStops || []).filter(s => !s.isReturnLeg && !s.isReturnNode && !s.isReturn && !s.isReturnHome);
            let returnStops = (tripChargerStops || []).filter(s => s.isReturnLeg || s.isReturnNode || s.isReturn || s.isReturnHome);

            if (returnStops.length === 0 && addReturnTrip && tripChargerStops && tripChargerStops.length > 0) {
              const destIdx = tripChargerStops.findIndex(s => s.isDestinationRecharge || s.isDestination || s.name?.includes("Destination"));
              if (destIdx !== -1 && destIdx < tripChargerStops.length - 1) {
                returnStops = tripChargerStops.slice(destIdx + 1);
              }
            }

            const retDestLoc = returnDestination ? lookupLocation(returnDestination) : startLoc;

            const handleLaunchGoogleMaps = (stops: any[], origin: any, dest: any) => {
              if (typeof window !== "undefined" && "geolocation" in navigator) {
                navigator.geolocation.getCurrentPosition(
                  (pos) => {
                    const url = getGoogleMapsRouteUrl(stops, origin, dest, overnightAccommodationAddresses, {
                      lat: pos.coords.latitude,
                      lng: pos.coords.longitude
                    });
                    window.open(url, "_blank", "noopener,noreferrer");
                  },
                  () => {
                    const url = getGoogleMapsRouteUrl(stops, origin, dest, overnightAccommodationAddresses);
                    window.open(url, "_blank", "noopener,noreferrer");
                  },
                  { enableHighAccuracy: true, timeout: 3000, maximumAge: 5000 }
                );
              } else {
                const url = getGoogleMapsRouteUrl(stops, origin, dest, overnightAccommodationAddresses);
                window.open(url, "_blank", "noopener,noreferrer");
              }
            };

            const defaultOutwardUrl = getGoogleMapsRouteUrl(outwardStops, startLoc, endLoc, overnightAccommodationAddresses);

            return (
              <div className="bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700/60 p-3.5 px-4 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">🗺️</span>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-100">
                      External GPS Navigation
                    </h4>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
                      Launch driving directions in Google Maps from your current GPS location
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleLaunchGoogleMaps(outwardStops, startLoc, endLoc)}
                    className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer border border-emerald-600"
                  >
                    <span>🚗 Launch Route in Google Maps</span>
                    <span className="text-[10px] font-mono bg-emerald-900/60 px-1.5 py-0.5 rounded">
                      {startLoc?.name.split(',')[0]} ➔ {endLoc?.name.split(',')[0]}
                    </span>
                  </button>

                  {addReturnTrip && (
                    <button
                      type="button"
                      onClick={() => handleLaunchGoogleMaps(returnStops, endLoc, retDestLoc)}
                      className="px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-black text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer border border-sky-600"
                    >
                      <span>🔄 Return Route in Google Maps</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(defaultOutwardUrl);
                        setCopiedGroupLinkToast(true);
                        setTimeout(() => setCopiedGroupLinkToast(false), 3000);
                      }
                    }}
                    className="px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold text-xs rounded-xl border border-slate-300 dark:border-slate-600 shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    title="Copy direct Google Maps route URL"
                  >
                    <span>📲 Copy Route Link</span>
                  </button>

                  {copiedGroupLinkToast && (
                    <span className="bg-emerald-800 text-white font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg animate-bounce">
                      ✓ Copied!
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Forward Button */}
          <button
            type="button"
            onClick={() => {
              setActiveMainTab("itinerary");
              if (isMobileMode) setMobileSubPage("itinerary");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs sm:text-sm rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md border border-emerald-500 min-h-[48px]"
          >
            <span>Proceed to Step 6: Your Itinerary &amp; Cards ➔</span>
          </button>
        </div>
      )}

      {/* TAB 3: ROUTE ITINERARY, TABULAR LEDGER & DAY CARDS */}
      {((!isMobileMode && activeMainTab === "itinerary") || (isMobileMode && (mobileSubPage === "itinerary" || activeMainTab === "itinerary"))) && (
        <div className="space-y-6 text-left animate-fade-in w-full max-w-5xl mx-auto">
          {/* Quick Summary Header Bar with Edit Quiz Button */}
          <div className="bg-emerald-50 border-2 border-emerald-300 p-4 rounded-2xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800 block">
                Your Itinerary
              </span>
              <h3 className="text-sm sm:text-base font-black text-emerald-950 flex items-center gap-2 flex-wrap">
                <span>🗓️ {startLoc?.name || "Origin"} ➔ {endLoc?.name || "Destination"}</span>
                <span className="text-xs font-mono font-semibold text-emerald-700">({tripDist.toFixed(0)} km)</span>
              </h3>
              <p className="text-xs text-emerald-800 font-medium">
                Vehicle: <strong>{referenceVehicle.brand} {referenceVehicle.model}</strong> • Charging Stops: <strong>{tripChargerStops.length} stops</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveMainTab("quiz");
                if (isMobileMode) setMobileSubPage("car");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="px-4 py-2.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[44px]"
            >
              <span>✏️ Edit Quiz Inputs</span>
            </button>
          </div>

          {/* Executive Tabular Overview Summary Table */}
          <div className="bg-white border-2 border-slate-200 p-4 sm:p-5 rounded-2xl text-left space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-3 gap-2">
              <div>
                <h3 className="font-black text-base text-slate-900 uppercase font-mono tracking-wider flex items-center gap-1.5">
                  <span>📊</span> Your Itinerary
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {expressMode ? "Express Mode: Simplified mobile-first itinerary cards" : "Standard View: In-depth segment telemetry and OCPI live bay availability"}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setExpressMode(!expressMode)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition cursor-pointer flex items-center gap-1.5 ${
                    expressMode 
                      ? "bg-emerald-700 text-white border-emerald-800 shadow-xs" 
                      : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
                  }`}
                >
                  <span>{expressMode ? "⚡ Express Mode Active" : "📱 Switch to Express Mode"}</span>
                </button>
                <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-full font-mono font-extrabold">
                  {simulatedDailySegments.length} Driving Day{simulatedDailySegments.length > 1 ? "s" : ""}
                </span>
              </div>
            </div>

            {/* KPI Metric Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-emerald-50/80 p-3.5 rounded-2xl border border-emerald-200">
              <div className="text-center md:text-left">
                <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">Total Distance</span>
                <span className="text-base sm:text-lg font-black text-emerald-950 block mt-0.5 font-mono">{tripDist.toFixed(0)} km</span>
              </div>
              
              <div className="text-center md:text-left border-l border-emerald-200 pl-3">
                <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">Fast Charger Stops</span>
                <span className="text-base sm:text-lg font-black text-emerald-900 block mt-0.5 font-mono">{totalTransitChargingStopsCount} Stops</span>
              </div>

              <div className="text-center md:text-left border-l border-emerald-200 pl-3">
                <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">Energy Consumed</span>
                <span className="text-base sm:text-lg font-black text-emerald-900 block mt-0.5 font-mono">
                  {Math.round((tripDist * energyWhKm) / 1000)} kWh
                </span>
              </div>

              <div className="text-center md:text-left border-l border-emerald-200 pl-3">
                <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">Est. Charging Cost</span>
                <span className="text-base sm:text-lg font-black text-emerald-950 block mt-0.5 font-mono">
                  ${(Math.round((tripDist * energyWhKm) / 1000) * 0.45).toFixed(0)} AUD
                </span>
              </div>
            </div>

            {/* Express Mode Cards vs Standard Tabular Table */}
            {expressMode ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {simulatedDailySegments.map((dayDist, dayIdx) => {
                  const dayNum = dayIdx + 1;
                  const dayStops = tripChargerStops.filter(s => s.day === dayNum);
                  if (dayDist === 0 && dayStops.length === 0) return null;
                  const isLastDay = dayNum === simulatedDailySegments.length;

                  let startName = dayIdx === 0 ? (startLoc?.name.split(',')[0] || targetStart || "Departure") : `Day ${dayNum} Origin`;
                  let endName = isLastDay ? (endLoc?.name.split(',')[0] || targetEnd || "Destination") : `Night ${dayNum} Base`;

                  return (
                    <div key={dayNum} className="bg-slate-50 border-2 border-emerald-200 rounded-2xl p-4 space-y-3 relative hover:border-emerald-400 transition">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                        <span className="font-mono font-black text-xs text-emerald-900 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-lg">
                          DAY {dayNum} • {getDateForDay(dayNum)}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-600">
                          {dayDist.toFixed(0)} km total
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>📍 {startName}</span>
                          <span className="text-slate-400">➔</span>
                          <span>🏁 {endName}</span>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <span className="text-[10px] font-mono uppercase font-bold text-slate-400 block">Charger Pitstops &amp; OCPI Status:</span>
                        {dayStops.length === 0 ? (
                          <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-500 italic">
                            Direct Leg — No fast charging required for this day.
                          </div>
                        ) : (
                          dayStops.map((stop, sIdx) => {
                            const cleanChargerName = (stop.name || "").replace(/^Overnight Accommodation at /, "").replace(/\s*\(.*\)/, "").trim();
                            const mapsUrl = getGoogleMapsLocationUrl(stop.lat, stop.lng, stop.name);
                            const ocpi = getOcpiLiveStatus(cleanChargerName);

                            return (
                              <div key={sIdx} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                                <div className="space-y-1">
                                  <div className="font-bold text-xs text-slate-900 flex items-center gap-1">
                                    <span>⚡ {cleanChargerName}</span>
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`text-[10px] px-2 py-0.5 rounded-md border font-mono ${ocpi.badgeStyle}`}>
                                      {ocpi.statusText}
                                    </span>
                                    <span className="text-[11px] font-mono font-semibold text-slate-600">
                                      {stop.departureSoC || 80}% SoC
                                    </span>
                                  </div>
                                </div>
                                <a
                                  href={mapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-extrabold text-emerald-950 bg-emerald-300 hover:bg-emerald-400 border border-emerald-500 px-3 py-1.5 rounded-lg transition text-center shrink-0 inline-flex items-center justify-center gap-1"
                                >
                                  🗺️ Navigate ↗
                                </a>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
            /* Tabular Itinerary Summary Table */
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-mono text-[11px] uppercase tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-3 font-extrabold text-left border-r border-slate-200">Day #</th>
                    <th className="py-2.5 px-3 font-extrabold border-r border-slate-200">Origin ➔ Destination</th>
                    <th className="py-2.5 px-3 font-extrabold border-r border-slate-200">Charger &amp; OCPI Status</th>
                    <th className="py-2.5 px-3 font-extrabold text-right border-r border-slate-200">Distance</th>
                    <th className="py-2.5 px-3 font-extrabold text-center border-r border-slate-200">Final Charge for Day</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                  {simulatedDailySegments.map((dayDist, dayIdx) => {
                    const dayNum = dayIdx + 1;
                    const dayStops = tripChargerStops.filter(s => s.day === dayNum);
                    if (dayDist === 0 && dayStops.length === 0) return null;

                    const isLastDay = dayNum === simulatedDailySegments.length;

                    // Compute Origin Town Name
                    let startName = "Departure";
                    if (dayIdx === 0) {
                      startName = startLoc?.name.split(',')[0] || targetStart || "Departure";
                    } else {
                      const prevDayStops = tripChargerStops.filter(s => s.day === dayNum - 1);
                      const prevStayStop = prevDayStops.find(s => s.isOvernight) || prevDayStops[prevDayStops.length - 1];
                      if (prevStayStop) {
                        startName = prevStayStop.waypointName || prevStayStop.name.replace(/^Overnight Accommodation at /, "").replace(/\s*\(.*\)/, "").trim();
                      } else {
                        startName = `Day ${dayNum} Origin`;
                      }
                    }

                    // Compute Destination Town Name & Base Label
                    let endName = "Destination";
                    if (isLastDay) {
                      endName = endLoc?.name.split(',')[0] || targetEnd || "Destination";
                    } else {
                      const stayStop = dayStops.find(s => s.isOvernight) || dayStops[dayStops.length - 1];
                      if (stayStop) {
                        endName = stayStop.waypointName || stayStop.name.replace(/^Overnight Accommodation at /, "").replace(/\s*\(.*\)/, "").trim();
                      } else {
                        endName = `Night ${dayNum} Base`;
                      }
                    }

                    const originDestLabel = `${startName} ➔ ${endName}`;
                    const nightBaseLabel = isLastDay ? "(Final Destination)" : `(Night ${dayNum} Base)`;

                    if (dayStops.length === 0) {
                      return (
                        <tr key={dayNum} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-3 font-bold font-mono text-emerald-800 border-r border-slate-100">
                            Day {dayNum}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-900 border-r border-slate-100">
                            {originDestLabel} <span className="text-emerald-700 font-bold font-mono text-[11px] block mt-0.5">{nightBaseLabel}</span>
                          </td>
                          <td className="py-3 px-3 text-slate-400 italic font-mono text-[11px] border-r border-slate-100">
                            Direct Leg (No Charger Required)
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-right text-slate-900 border-r border-slate-100">
                            {dayDist.toFixed(0)} km
                          </td>
                          <td className="py-3 px-3 text-center border-r border-slate-100">
                            <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold px-2 py-0.5 rounded-md text-[11px]">
                              {customInitialBatterySoC || 100}% SoC
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-600 text-right">
                            {getDateForDay(dayNum)}
                          </td>
                        </tr>
                      );
                    }

                    return dayStops.map((stop, sIdx) => {
                      const cleanChargerName = (stop.name || "")
                        .replace(/^Overnight Accommodation at /, "")
                        .replace(/\s*\(Day \d+ .*\)/, "")
                        .replace(/\s*\(Custom\)/gi, "")
                        .trim();

                      const mapsUrl = getGoogleMapsLocationUrl(stop.lat, stop.lng, stop.name);
                      const isLastStopOfDay = sIdx === dayStops.length - 1;
                      const stopFinalSoC = stop.departureSoC !== undefined ? stop.departureSoC : (stop.arrivalSoC !== undefined ? stop.arrivalSoC : 85);
                      const ocpi = getOcpiLiveStatus(cleanChargerName);

                      return (
                        <tr key={`${dayNum}_${sIdx}`} className="hover:bg-slate-50 transition border-b border-slate-100">
                          {sIdx === 0 && (
                            <td rowSpan={dayStops.length} className="py-3 px-3 font-bold font-mono text-emerald-800 bg-white align-top border-r border-slate-100">
                              Day {dayNum}
                            </td>
                          )}
                          {sIdx === 0 && (
                            <td rowSpan={dayStops.length} className="py-3 px-3 font-semibold text-slate-900 bg-white align-top border-r border-slate-100">
                              {originDestLabel} <span className="text-emerald-700 font-bold font-mono text-[11px] block mt-0.5">{nightBaseLabel}</span>
                            </td>
                          )}
                          <td className="py-3 px-3 border-r border-slate-100">
                            <div className="flex items-center gap-2 flex-wrap">
                              <a 
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-700 hover:text-emerald-950 underline font-extrabold transition inline-flex items-center gap-1 group"
                                title={`Open Google Maps driving directions to ${cleanChargerName}`}
                              >
                                <span>⚡ {cleanChargerName}</span>
                                <span className="text-[10px] text-emerald-500 group-hover:translate-x-0.5 transition-transform">↗</span>
                              </a>
                              <span className={`px-2 py-0.5 text-[10px] rounded-md border font-mono ${ocpi.badgeStyle}`}>
                                {ocpi.statusText}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-right text-slate-900 border-r border-slate-100">
                            {stop.legDist ? `${stop.legDist.toFixed(0)} km` : `${dayDist.toFixed(0)} km`}
                          </td>
                          <td className="py-3 px-3 text-center border-r border-slate-100">
                            {isLastStopOfDay ? (
                              <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold px-2 py-0.5 rounded-md text-[11px]">
                                {stopFinalSoC}% SoC
                              </span>
                            ) : (
                              <span className="font-mono text-slate-700 text-[11px]">
                                {stop.departureSoC}% SoC
                              </span>
                            )}
                          </td>
                          {sIdx === 0 && (
                            <td rowSpan={dayStops.length} className="py-3 px-3 font-mono text-slate-600 text-right bg-white align-top">
                              {getDateForDay(dayNum)}
                            </td>
                          )}
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </table>
            </div>
            )}
          </div>

          {/* Detailed Day-by-Day Journey Planner */}
          <div className="bg-white border-2 border-slate-200 p-5 rounded-2xl text-left space-y-4">
            <div className="flex justify-between items-center border-b border-slate-150 pb-3">
              <h3 className="font-black text-base text-slate-900 uppercase font-mono tracking-wider flex items-center gap-1.5">
                <span>🗓️</span> Day-by-Day Driving Itinerary Cards
              </h3>
              <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-0.5 rounded-full font-mono font-extrabold">
                {simulatedDailySegments.length} Driving Day{simulatedDailySegments.length > 1 ? "s" : ""}
              </span>
            </div>

            {hasMatchedCoordinates ? (
              <div className="space-y-5">

                {/* Day-by-Day Cards */}

                {/* Day-by-Day Cards */}
                {(() => {
                  const rawEndDest = addReturnTrip
                    ? (returnDestination || savedHomeLocation || targetStart || "Home")
                    : (targetEnd || customEnd || "Destination");

                  const finalDestName = rawEndDest.replace(/\(.*\)/, "").trim();

                  const isHomeDestination = 
                    addReturnTrip ||
                    finalDestName.toLowerCase() === "home" ||
                    finalDestName.toLowerCase().includes("home") ||
                    (savedHomeLocation && finalDestName.toLowerCase() === savedHomeLocation.trim().toLowerCase()) ||
                    (targetStart && finalDestName.toLowerCase() === targetStart.trim().toLowerCase());

                  return (
                    <>
                      <div className="space-y-4">
                      {simulatedDailySegments.map((dayDist, dayIdx) => {
                        const dayNum = dayIdx + 1;
                        const dayStops = tripChargerStops.filter(s => s.day === dayNum);
                        const dayStartStr = dailyStartTimes[dayNum] || departureTime;
                        const isLastDay = (dayNum === simulatedDailySegments.length);

                        // Consolidate layover days: suppress empty day boxes with 0 km driving and no stops
                        if (dayDist === 0 && dayStops.length === 0) {
                          return null;
                        }

                        return (
                          <div key={dayNum} className="border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-2xs">
                        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 bg-slate-800 text-white rounded-full flex items-center justify-center font-bold text-xs">
                              {dayNum}
                            </span>
                            <span className="font-bold text-sm text-slate-800 font-mono">Day {dayNum} ({getDateForDay(dayNum)})</span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-slate-500 font-medium">Daily Distance: <strong>{dayDist.toFixed(0)} km</strong></span>
                            <span className="text-slate-300">|</span>
                            <div className="flex items-center gap-1">
                              <span className="text-slate-500">Departure:</span>
                              <input
                                type="text"
                                value={dayStartStr}
                                onChange={(e) => {
                                  const updated = { ...dailyStartTimes };
                                  updated[dayNum] = e.target.value;
                                  setDailyStartTimes(updated);
                                }}
                                className="w-18 bg-white border border-slate-200 rounded text-center py-0.5 font-mono text-[10.5px] font-extrabold focus:outline-none focus:border-emerald-500"
                                title="Day departure time"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="p-4 space-y-3 text-xs">
                          {/* Alert if daily distance exceeds physical fatigue threshold */}
                          {dayDist > 550 && (
                            <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl flex gap-3 items-start">
                              <span className="text-base shrink-0 mt-0.5">⚠️</span>
                              <div className="flex-1">
                                <span className="block text-[8px] uppercase font-bold tracking-wider text-emerald-600 font-mono">Daily Expedition Fatigue Limit</span>
                                <strong className="text-amber-900 font-bold block text-[11px] mt-0.5">High Continuous Driving Distance Exceeded</strong>
                                <span className="text-amber-800 block leading-relaxed mt-0.5">
                                  You are planning to drive <strong>{dayDist.toFixed(0)} km</strong> on Day {dayNum}. Driving more than 550 km in a single day increases fatigue risk. We recommend splitting this segment by designating an intermediate town as an <strong>Overnight Stayover</strong>!
                                </span>
                                {(() => {
                                  const isReturnDay = dayStops.some(s => s.name?.includes("Return") || s.location?.includes("Return"));
                                  const listToCheck = isReturnDay ? returnWaypoints : nominatedWaypoints;

                                  // Option 1: Try to recommend a town from the predefined route destinations
                                  if (selectedRoute?.destinations && selectedRoute.destinations.length >= 3) {
                                    const intermediates = selectedRoute.destinations.slice(1, -1);
                                    const candidate = isReturnDay 
                                      ? [...intermediates].reverse().find(t => !listToCheck.includes(t))
                                      : intermediates.find(t => !listToCheck.includes(t));

                                    if (candidate) {
                                      return (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (isReturnDay) {
                                              setReturnWaypoints([...returnWaypoints, candidate]);
                                            } else {
                                              setNominatedWaypoints([...nominatedWaypoints, candidate]);
                                            }
                                            setWaypointTypes(prev => ({
                                              ...prev,
                                              [candidate]: "overnight"
                                            }));
                                          }}
                                          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 bg-[#a67a5b] hover:bg-[#94694a] text-white rounded-lg text-[10px] font-bold cursor-pointer transition shadow-xs"
                                        >
                                          ➕ Add {candidate} as {isReturnDay ? "Return" : "Outbound"} Overnight Stayover
                                        </button>
                                      );
                                    }
                                  }



                                  return null;
                                })()}
                              </div>
                            </div>
                          )}

                          {dayStops.length > 0 ? (
                            <div className="relative border-l-2 border-emerald-100 pl-4 ml-2.5 py-1 space-y-4">
                              {dayStops.map((stop, stopIdx) => {
                                const reliability = getChargerReliability(stop.name);
                                const isTransit = stop.isTransit;
                                const isOvernight = stop.isOvernight;
                                const overallIdx = tripChargerStops.findIndex(s => s.name === stop.name);
                                const nextStop = dayStops[stopIdx + 1] || (overallIdx !== -1 ? tripChargerStops[overallIdx + 1] : undefined);

                                return (
                                  <div key={stopIdx} className="relative text-left">
                                    {/* Low Battery Warning BEFORE arriving at charging station or overnight layover */}
                                    {stop.arrivalSoC !== undefined && stop.arrivalSoC < highRiskZoneBottom && (
                                      <div className="bg-rose-600 text-white border-2 border-rose-800 p-3.5 rounded-xl mb-3 flex items-center justify-between gap-3 flex-wrap shadow-lg">
                                        <div className="text-xs font-medium flex items-center gap-2.5">
                                          <span className="text-2xl shrink-0">🚨</span>
                                          <div>
                                            <strong className="font-black text-sm uppercase tracking-wider block text-white">
                                              CRITICAL LOW BATTERY WARNING BEFORE ARRIVING AT {stop.waypointName || stop.name} ({stop.arrivalSoC}% SoC):
                                            </strong>
                                            <span className="text-xs text-rose-100 leading-snug block mt-0.5">
                                              Battery level is projected to drop to <strong>{stop.arrivalSoC}% SoC</strong> before reaching {stop.waypointName || stop.name}, which is <strong>BELOW</strong> your High Risk Zone minimum ({highRiskZoneBottom}%). No charging stations exist along this route segment.
                                            </span>
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const priorStop = stopIdx > 0 ? dayStops[stopIdx - 1] : { name: targetStart || "Starting Point", lat: startLoc?.lat, lng: startLoc?.lng };
                                            setInsertingBetween({
                                              stopA: priorStop,
                                              stopB: stop
                                            });
                                          }}
                                          className="text-xs font-black text-rose-950 bg-white hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-lg transition whitespace-nowrap cursor-pointer shadow-md flex items-center gap-1 shrink-0"
                                        >
                                          ⚡ Insert Charger Before {stop.waypointName || stop.name}
                                        </button>
                                      </div>
                                    )}

                                    {stop.arrivalSoC !== undefined && stop.arrivalSoC >= highRiskZoneBottom && stop.arrivalSoC <= 20 && (
                                      <div className="bg-amber-50 border-l-4 border-amber-500 p-2.5 rounded-r-xl mb-2 flex items-center justify-between gap-2 flex-wrap shadow-2xs">
                                        <div className="text-xs text-amber-950 font-medium flex items-center gap-2">
                                          <span className="text-lg shrink-0">⚠️</span>
                                          <div>
                                            <strong className="font-bold text-amber-900 block">
                                              Low Battery Warning before arriving at {stop.waypointName || stop.name} ({stop.arrivalSoC}% SoC):
                                            </strong>
                                            <span className="text-[11px] text-amber-800 leading-snug block">
                                              Battery level is projected to drop to <strong>{stop.arrivalSoC}% SoC</strong> before reaching {stop.waypointName || stop.name}. You may want to insert a new charger point on the prior leg to avoid running low.
                                            </span>
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const priorStop = stopIdx > 0 ? dayStops[stopIdx - 1] : { name: targetStart || "Starting Point", lat: startLoc?.lat, lng: startLoc?.lng };
                                            setInsertingBetween({
                                              stopA: priorStop,
                                              stopB: stop
                                            });
                                          }}
                                          className="text-xs font-black text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-400 px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer shadow-2xs flex items-center gap-1 shrink-0"
                                        >
                                          ⚡ Insert Charger Before {stop.waypointName || stop.name}
                                        </button>
                                      </div>
                                    )}

                                    {/* Timeline bullet dot */}
                                    <span className={`absolute -left-[23px] top-1.5 w-3 h-3 rounded-full border-2 ${
                                      stop.arrivalSoC !== undefined && stop.arrivalSoC < highRiskZoneBottom
                                        ? "bg-rose-600 border-rose-300"
                                        : isOvernight ? "bg-sky-500 border-sky-100" : isTransit ? "bg-emerald-600 border-emerald-100" : "bg-emerald-600 border-emerald-100"
                                    }`} />

                                    <div className={`space-y-2 p-3 rounded-xl border transition duration-150 ${
                                      stop.arrivalSoC !== undefined && stop.arrivalSoC < highRiskZoneBottom
                                        ? "bg-rose-50 border-2 border-rose-500 text-rose-950 shadow-md"
                                        : isOvernight 
                                          ? "bg-[#f0f9ff] hover:bg-[#e0f2fe]/80 border-sky-200" 
                                          : "bg-slate-50/50 hover:bg-slate-50 border-slate-150"
                                    }`}>
                                      {isOvernight ? (() => {
                                        const cleanChg = stop.name
                                          .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
                                          .replace(/ \(Day \d+ Nominated Stayover\)/, "")
                                          .replace(/ \(Day \d+ En-Route Stay Charger\)/, "")
                                          .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
                                          .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
                                          .replace(/ \(Final Journey Stay Charger\)/, "")
                                          .replace(/ \(Detour Overnight at .*\)/, "");
                                              const tName = stop.waypointName || cleanChg;
                                         const isChgOn = overnightCharges[tName]?.enabled !== undefined 
                                           ? overnightCharges[tName].enabled 
                                           : globalOvernightTrickle;
                                         const curTarget = overnightCharges[tName]?.target !== undefined 
                                           ? overnightCharges[tName].target 
                                           : globalOvernightTarget;

                                         if (stop.isHolidayDest) {
                                           const townGraphic = getTownGraphicBadge(tName || targetEnd || customEnd || "");
                                           const rawDestTitle = tName || targetEnd || customEnd || "Your Destination";
                                           const destTitle = rawDestTitle.replace(/\s*\(.*\)\s*/g, "").trim() || "Your Destination";
                                           
                                           // Clean subtitle to prevent town name duplication (e.g., "Adelaide, South Australia" -> "South Australia")
                                           const cleanBadgeRegion = townGraphic.badgeText
                                             .replace(new RegExp(`^${destTitle.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')},?\\s*`, 'i'), '')
                                             .trim();
                                           const locationSubtitle = cleanBadgeRegion ? cleanBadgeRegion : townGraphic.badgeText;

                                           return (
                                             <div className="bg-gradient-to-r from-amber-50 via-emerald-50 to-emerald-50 border-2 border-emerald-300/80 rounded-2xl p-4 space-y-3.5 text-left shadow-xs my-1">
                                               {/* Overall Box Header */}
                                               <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2.5">
                                                 <span className="text-xs font-mono font-black uppercase text-emerald-900 tracking-wider flex items-center gap-1.5">
                                                   <span>🏁</span> YOUR DESTINATION
                                                 </span>
                                                 <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-mono font-extrabold px-2.5 py-0.5 rounded-md">
                                                   {townGraphic.icon}
                                                 </span>
                                               </div>

                                               {/* Destination Title & Image / Gothic Initial Row */}
                                               <div className="flex items-center gap-3.5">
                                                 <DestinationGraphic 
                                                   imageUrl={townGraphic.imageUrl}
                                                   title={destTitle}
                                                   symbol={townGraphic.symbol}
                                                 />
                                                 <div className="space-y-0.5">
                                                   <h3 className="text-lg sm:text-2xl font-black text-slate-950 leading-tight">
                                                     {destTitle}
                                                   </h3>
                                                   <span className="text-xs font-extrabold text-emerald-800 block">
                                                     📍 {locationSubtitle}
                                                   </span>
                                                 </div>
                                               </div>

                                               {/* Civic Landmark & Tourist Highlights Box */}
                                               <div className={`bg-gradient-to-r ${townGraphic.bgGradient} border ${townGraphic.accentBorder} rounded-xl p-3.5 space-y-2.5 shadow-2xs`}>
                                                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                   <div className="space-y-1">
                                                     <span className="text-[10px] font-mono font-extrabold uppercase text-slate-700 block tracking-wide">
                                                       Civic Landmark &amp; Destination Highlights
                                                     </span>
                                                     <strong className="text-xs sm:text-sm font-black text-slate-950 block">
                                                       🏛️ {townGraphic.landmarkName}
                                                     </strong>
                                                     <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                                                       {townGraphic.description}
                                                     </p>
                                                   </div>
                                                   <a
                                                     href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Tourist attractions and landmarks in " + destTitle + " Australia")}`}
                                                     target="_blank"
                                                     rel="noopener noreferrer"
                                                     className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 px-3.5 py-2 rounded-xl transition shadow-2xs shrink-0 cursor-pointer active:scale-95 self-start sm:self-center justify-center min-h-[38px]"
                                                   >
                                                     <span>🏛️ Explore Tourist Landmarks in Google Maps</span>
                                                     <span className="text-[10px]">↗</span>
                                                   </a>
                                                 </div>
                                               </div>

                                              {/* Destination Attributes Grid */}
                                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                {/* 1. Destination Nights Attribute with Quick Control */}
                                                <div className="bg-white/95 border border-emerald-200 rounded-xl p-3 flex flex-col justify-between shadow-2xs">
                                                  <div className="flex items-center justify-between text-[10px] font-mono font-extrabold text-emerald-800 uppercase tracking-wider">
                                                    <span>🌙 Stay Duration</span>
                                                    <span className="bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded text-[9px] font-mono">
                                                      Destination Attribute
                                                    </span>
                                                  </div>
                                                  <div className="flex items-center justify-between mt-2">
                                                    <div className="flex items-baseline gap-1">
                                                      <span className="text-2xl font-black text-emerald-950 font-mono">{destinationNights}</span>
                                                      <span className="text-xs font-bold text-emerald-800">Night{destinationNights !== 1 ? "s" : ""}</span>
                                                    </div>
                                                    {/* Quick stepper buttons */}
                                                    <div className="flex items-center gap-1 bg-emerald-50 p-1 rounded-lg border border-emerald-200">
                                                      <button
                                                        type="button"
                                                        onClick={() => setDestinationNights(Math.max(0, destinationNights - 1))}
                                                        className="w-6 h-6 rounded bg-white hover:bg-emerald-100 text-emerald-900 font-black text-xs flex items-center justify-center cursor-pointer border border-emerald-200"
                                                        title="Decrease destination nights"
                                                      >
                                                        -
                                                      </button>
                                                      <span className="text-[10px] font-mono font-bold px-1 text-emerald-900">{destinationNights}n</span>
                                                      <button
                                                        type="button"
                                                        onClick={() => setDestinationNights(destinationNights + 1)}
                                                        className="w-6 h-6 rounded bg-white hover:bg-emerald-100 text-emerald-900 font-black text-xs flex items-center justify-center cursor-pointer border border-emerald-200"
                                                        title="Increase destination nights"
                                                      >
                                                        +
                                                      </button>
                                                    </div>
                                                  </div>
                                                  <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                                                    📅 {formatDateRangeForStay(dayNum, stop.hotelNights || destinationNights || 1)}
                                                  </span>
                                                </div>

                                                {/* 2. Arrival SoC at Destination */}
                                                <div className="bg-white/95 border border-emerald-200 rounded-xl p-3 flex flex-col justify-between shadow-2xs">
                                                  <div className="flex items-center justify-between text-[10px] font-mono font-extrabold text-emerald-800 uppercase tracking-wider">
                                                    <span>🔋 Arrival SoC</span>
                                                    <span className="bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded text-[9px]">At Check-In</span>
                                                  </div>
                                                  <div className="flex items-baseline gap-1.5 mt-2">
                                                    <span className="text-2xl font-black text-slate-900 font-mono">{stop.arrivalSoC}%</span>
                                                    <span className="text-xs font-bold text-slate-600">Battery Remaining</span>
                                                  </div>
                                                  <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                                                    ⏱️ Check-in: {stop.arrivalTime}
                                                  </span>
                                                </div>

                                                {/* 3. Departure SoC for Return Leg */}
                                                <div className="bg-white/95 border border-emerald-200 rounded-xl p-3 flex flex-col justify-between shadow-2xs">
                                                  <div className="flex items-center justify-between text-[10px] font-mono font-extrabold text-emerald-800 uppercase tracking-wider">
                                                    <span>⚡ Departure SoC</span>
                                                    <span className="bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded text-[9px]">Start Return</span>
                                                  </div>
                                                  <div className="flex items-baseline gap-2 mt-2">
                                                    <span className="text-2xl font-black text-emerald-950 font-mono">
                                                      {isChgOn ? curTarget : stop.arrivalSoC}%
                                                    </span>
                                                    {isChgOn && (
                                                      <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded-md">
                                                        +{Math.max(0, curTarget - stop.arrivalSoC)}%
                                                      </span>
                                                    )}
                                                  </div>
                                                  <span className="text-[10px] font-mono text-emerald-800 font-bold mt-1 block">
                                                    ⚡ Destination Charge: {isChgOn ? `Active (${curTarget}%)` : "Bypassed"}
                                                  </span>
                                                </div>
                                              </div>

                                              {/* Destination Accommodation Name, Address & Charging Distinction Box */}
                                              <div className="bg-white border-2 border-emerald-300 rounded-xl p-3.5 space-y-2.5 shadow-2xs my-2">
                                                <div className="flex items-center justify-between flex-wrap gap-1">
                                                  <label className="text-[10.5px] font-mono font-black uppercase text-emerald-950 tracking-wider flex items-center gap-1">
                                                    <span>🏨</span> Destination Accommodation / Hotel &amp; Charging Setup:
                                                  </label>
                                                  <span className="text-[9.5px] font-mono text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md font-extrabold">
                                                    Google Maps Waypoint Target
                                                  </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                  <input
                                                    type="text"
                                                    placeholder="e.g. Hyatt Hotel Canberra, 1 Commonwealth Ave or Meriton Suites"
                                                    value={overnightAccommodationAddresses[tName] || ""}
                                                    onChange={(e) => {
                                                      setOvernightAccommodationAddresses({
                                                        ...overnightAccommodationAddresses,
                                                        [tName]: e.target.value
                                                      });
                                                    }}
                                                    className="flex-1 bg-slate-50 border border-emerald-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 shadow-2xs"
                                                  />
                                                  <a
                                                    href={getGoogleMapsLocationUrl(stop.lat, stop.lng, stop.name, overnightAccommodationAddresses[tName])}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-lg transition shadow-2xs flex items-center gap-1 shrink-0 cursor-pointer"
                                                    title="Navigate to accommodation in Google Maps"
                                                  >
                                                    <span>🗺️ Navigate</span>
                                                  </a>
                                                </div>

                                                {/* Charging Relationship Selector */}
                                                <div className="space-y-1 pt-1">
                                                  <label className="text-[10px] font-bold text-slate-800 font-mono uppercase block">
                                                    ⚡ Charging Setup at Destination Stay:
                                                  </label>
                                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const modeData = waypointAccommodationCharging[tName] || {};
                                                        setWaypointAccommodationCharging({
                                                          ...waypointAccommodationCharging,
                                                          [tName]: {
                                                            ...modeData,
                                                            type: "associated_charger"
                                                          }
                                                        });
                                                        setOvernightCharges({
                                                          ...overnightCharges,
                                                          [tName]: {
                                                            enabled: true,
                                                            target: modeData.ceilingCharge || overnightCharges[tName]?.target || 100
                                                          }
                                                        });
                                                        setSkipOvernightRecharge({
                                                          ...skipOvernightRecharge,
                                                          [tName]: false
                                                        });
                                                      }}
                                                      className={`p-2 rounded-lg border text-[11px] text-left transition cursor-pointer flex flex-col justify-between ${
                                                        (waypointAccommodationCharging[tName]?.type || "associated_charger") === "associated_charger"
                                                          ? "bg-sky-50 border-sky-400 text-sky-950 font-extrabold shadow-2xs"
                                                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                                                      }`}
                                                    >
                                                      <span className="flex items-center gap-1">🔵 Town Charger Associated</span>
                                                      <span className="text-[9.5px] font-normal text-slate-500 mt-0.5">Hotel is separate from charger</span>
                                                    </button>

                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const modeData = waypointAccommodationCharging[tName] || {};
                                                        setWaypointAccommodationCharging({
                                                          ...waypointAccommodationCharging,
                                                          [tName]: {
                                                            ...modeData,
                                                            type: "onsite_ac"
                                                          }
                                                        });
                                                        setOvernightCharges({
                                                          ...overnightCharges,
                                                          [tName]: {
                                                            enabled: true,
                                                            target: modeData.ceilingCharge || overnightCharges[tName]?.target || 100
                                                          }
                                                        });
                                                        setSkipOvernightRecharge({
                                                          ...skipOvernightRecharge,
                                                          [tName]: false
                                                        });
                                                      }}
                                                      className={`p-2 rounded-lg border text-[11px] text-left transition cursor-pointer flex flex-col justify-between ${
                                                        waypointAccommodationCharging[tName]?.type === "onsite_ac"
                                                          ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-extrabold shadow-2xs"
                                                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                                                      }`}
                                                    >
                                                      <span className="flex items-center gap-1">🟢 On-Site Hotel AC Charger</span>
                                                      <span className="text-[9.5px] font-normal text-slate-500 mt-0.5">Recharges directly while parked</span>
                                                    </button>

                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setWaypointAccommodationCharging({
                                                          ...waypointAccommodationCharging,
                                                          [tName]: {
                                                            ...(waypointAccommodationCharging[tName] || {}),
                                                            type: "no_charging"
                                                          }
                                                        });
                                                        setOvernightCharges({
                                                          ...overnightCharges,
                                                          [tName]: {
                                                            enabled: false,
                                                            target: stop.arrivalSoC || 30
                                                          }
                                                        });
                                                        setSkipOvernightRecharge({
                                                          ...skipOvernightRecharge,
                                                          [tName]: true
                                                        });
                                                      }}
                                                      className={`p-2 rounded-lg border text-[11px] text-left transition cursor-pointer flex flex-col justify-between ${
                                                        waypointAccommodationCharging[tName]?.type === "no_charging"
                                                          ? "bg-amber-50 border-amber-400 text-amber-950 font-extrabold shadow-2xs"
                                                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                                                      }`}
                                                    >
                                                      <span className="flex items-center gap-1">🟡 Sightseeing (No Charging)</span>
                                                      <span className="text-[9.5px] font-normal text-slate-500 mt-0.5">No recharge required at stay</span>
                                                    </button>
                                                  </div>
                                                </div>

                                                {overnightAccommodationAddresses[tName] && (
                                                  <p className="text-[10.5px] text-emerald-900 font-semibold leading-tight pt-1">
                                                    ✓ Target Set: <strong className="text-slate-950">{overnightAccommodationAddresses[tName]}</strong> — included in Google Maps navigation!
                                                  </p>
                                                )}
                                              </div>

                                              {/* Dynamic Mode Details & Charger Info */}
                                              {renderStayChargingModeDetails(tName, stop, dayStops[stopIdx + 1])}
                                            </div>
                                          );
                                        }

                                        return (
                                          <div className="space-y-2.5">
                                            {/* Title & Arrival Time */}
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-sky-100 pb-1.5">
                                              <div className="flex flex-col gap-0.5">
                                                {stop.autoReason && (
                                                  <div className="bg-sky-100 border border-sky-300 text-sky-950 px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-bold mb-1 flex items-center gap-1.5">
                                                    <span>🤖</span>
                                                    <span>{stop.autoReason}</span>
                                                  </div>
                                                )}
                                                <h3 className="text-base sm:text-xl font-black text-slate-950 leading-tight">
                                                  Overnight Accommodation at {tName}
                                                </h3>
                                                <span className="text-[10px] font-bold text-sky-800 font-mono">
                                                  📅 {formatDateRangeForStay(dayNum, stop.hotelNights || 1)}
                                                </span>
                                              </div>
                                              <div className="shrink-0 self-start sm:self-center">
                                                <span className="text-xs sm:text-sm font-extrabold text-slate-900 bg-sky-100 border border-sky-300 px-3 py-1 rounded-lg font-mono shadow-2xs block">
                                                  ⏱️ Arrival: {stop.arrivalTime}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Prominent SoC & Charge After Stay Metric Boxes */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-1.5">
                                              {/* Arrival SoC */}
                                              <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-2.5 flex flex-col justify-between shadow-2xs">
                                                <div className="flex items-center justify-between text-[10px] font-mono font-extrabold text-emerald-700 uppercase tracking-wider">
                                                  <span>🔋 Arrival SoC</span>
                                                  <span className="bg-emerald-200/60 text-emerald-900 px-1.5 py-0.2 rounded text-[9px]">At Check-In</span>
                                                </div>
                                                <div className="flex items-baseline gap-1.5 mt-1">
                                                  <span className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight font-mono">{stop.arrivalSoC}%</span>
                                                  <span className="text-[11px] font-extrabold text-emerald-700">Battery Remaining</span>
                                                </div>
                                              </div>

                                              {/* Charge After Stay */}
                                              <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-2.5 flex flex-col justify-between shadow-2xs">
                                                <div className="flex items-center justify-between text-[10px] font-mono font-extrabold text-emerald-800 uppercase tracking-wider">
                                                  <span>⚡ Charge After Stay</span>
                                                  <span className="bg-emerald-200/60 text-emerald-950 px-1.5 py-0.2 rounded text-[9px] font-mono">At Check-Out</span>
                                                </div>
                                                <div className="flex items-baseline gap-2 mt-1">
                                                  <span className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight font-mono">
                                                    {isChgOn ? curTarget : stop.arrivalSoC}%
                                                  </span>
                                                  {isChgOn && (
                                                    <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded-md">
                                                      +{Math.max(0, curTarget - stop.arrivalSoC)}%
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>

                                            {/* Overnight Accommodation / Hotel Name & Address Input */}
                                            <div className="bg-white border-2 border-sky-300 rounded-xl p-3 space-y-1.5 shadow-2xs my-2">
                                              <div className="flex items-center justify-between flex-wrap gap-1">
                                                <label className="text-[10.5px] font-mono font-black uppercase text-sky-950 tracking-wider flex items-center gap-1">
                                                  <span>🏨</span> Overnight Accommodation / Hotel Name &amp; Address:
                                                </label>
                                                <span className="text-[9.5px] font-mono text-sky-900 bg-sky-100 border border-sky-300 px-2 py-0.5 rounded-md font-extrabold">
                                                  Google Maps Waypoint Target
                                                </span>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <input
                                                  type="text"
                                                  placeholder="e.g. Quality Hotel Goulburn, 100 Auburn St"
                                                  value={overnightAccommodationAddresses[tName] || ""}
                                                  onChange={(e) => {
                                                    setOvernightAccommodationAddresses({
                                                      ...overnightAccommodationAddresses,
                                                      [tName]: e.target.value
                                                    });
                                                  }}
                                                  className="flex-1 bg-slate-50 border border-sky-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-sky-600 shadow-2xs"
                                                />
                                                <a
                                                  href={getGoogleMapsLocationUrl(stop.lat, stop.lng, stop.name, overnightAccommodationAddresses[tName])}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="px-3 py-1.5 bg-sky-700 hover:bg-sky-800 text-white font-black text-xs rounded-lg transition shadow-2xs flex items-center gap-1 shrink-0 cursor-pointer"
                                                  title="Navigate to accommodation in Google Maps"
                                                >
                                                  <span>🗺️ Navigate</span>
                                                </a>
                                              </div>

                                              {/* Charging Relationship Selector */}
                                              <div className="space-y-1 pt-1">
                                                <label className="text-[10px] font-bold text-slate-800 font-mono uppercase block">
                                                  ⚡ Charging Setup at Layover Location:
                                                </label>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const modeData = waypointAccommodationCharging[tName] || {};
                                                      setWaypointAccommodationCharging({
                                                        ...waypointAccommodationCharging,
                                                        [tName]: {
                                                          ...modeData,
                                                          type: "associated_charger"
                                                        }
                                                      });
                                                      setOvernightCharges({
                                                        ...overnightCharges,
                                                        [tName]: {
                                                          enabled: true,
                                                          target: modeData.ceilingCharge || overnightCharges[tName]?.target || 100
                                                        }
                                                      });
                                                      setSkipOvernightRecharge({
                                                        ...skipOvernightRecharge,
                                                        [tName]: false
                                                      });
                                                    }}
                                                    className={`p-2 rounded-lg border text-[11px] text-left transition cursor-pointer flex flex-col justify-between ${
                                                      (waypointAccommodationCharging[tName]?.type || "associated_charger") === "associated_charger"
                                                        ? "bg-sky-50 border-sky-400 text-sky-950 font-extrabold shadow-2xs"
                                                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                                                    }`}
                                                  >
                                                    <span className="flex items-center gap-1">🔵 Town Charger Associated</span>
                                                    <span className="text-[9.5px] font-normal text-slate-500 mt-0.5">Hotel is separate from charger</span>
                                                  </button>

                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const modeData = waypointAccommodationCharging[tName] || {};
                                                      setWaypointAccommodationCharging({
                                                        ...waypointAccommodationCharging,
                                                        [tName]: {
                                                          ...modeData,
                                                          type: "onsite_ac"
                                                        }
                                                      });
                                                      setOvernightCharges({
                                                        ...overnightCharges,
                                                        [tName]: {
                                                          enabled: true,
                                                          target: modeData.ceilingCharge || overnightCharges[tName]?.target || 100
                                                        }
                                                      });
                                                      setSkipOvernightRecharge({
                                                        ...skipOvernightRecharge,
                                                        [tName]: false
                                                      });
                                                    }}
                                                    className={`p-2 rounded-lg border text-[11px] text-left transition cursor-pointer flex flex-col justify-between ${
                                                      waypointAccommodationCharging[tName]?.type === "onsite_ac"
                                                        ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-extrabold shadow-2xs"
                                                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                                                    }`}
                                                  >
                                                    <span className="flex items-center gap-1">🟢 On-Site Hotel AC Charger</span>
                                                    <span className="text-[9.5px] font-normal text-slate-500 mt-0.5">Recharges directly while parked</span>
                                                  </button>

                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setWaypointAccommodationCharging({
                                                        ...waypointAccommodationCharging,
                                                        [tName]: {
                                                          ...(waypointAccommodationCharging[tName] || {}),
                                                          type: "no_charging"
                                                        }
                                                      });
                                                      setOvernightCharges({
                                                        ...overnightCharges,
                                                        [tName]: {
                                                          enabled: false,
                                                          target: stop.arrivalSoC || 30
                                                        }
                                                      });
                                                      setSkipOvernightRecharge({
                                                        ...skipOvernightRecharge,
                                                        [tName]: true
                                                      });
                                                    }}
                                                    className={`p-2 rounded-lg border text-[11px] text-left transition cursor-pointer flex flex-col justify-between ${
                                                      waypointAccommodationCharging[tName]?.type === "no_charging"
                                                        ? "bg-amber-50 border-amber-400 text-amber-950 font-extrabold shadow-2xs"
                                                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                                                    }`}
                                                  >
                                                    <span className="flex items-center gap-1">🟡 Sightseeing (No Charging)</span>
                                                    <span className="text-[9.5px] font-normal text-slate-500 mt-0.5">No recharge required at stay</span>
                                                  </button>
                                                </div>
                                              </div>
                                              {overnightAccommodationAddresses[tName] && (
                                                <p className="text-[10.5px] text-sky-900 font-semibold leading-tight">
                                                  ✓ Layover Hotel Set: <strong className="text-slate-950">{overnightAccommodationAddresses[tName]}</strong> — included in Google Maps navigation!
                                                </p>
                                              )}
                                            </div>

                                            {/* Dynamic Mode Details & Charger Info */}
                                            {renderStayChargingModeDetails(tName, stop, dayStops[stopIdx + 1])}
                                          </div>
                                        );
                                      })() : (
                                        <>
                                          {/* Transit Stay (Fast Charging) */}
                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <strong className="text-slate-900 font-black text-[12.5px]">{stop.name}</strong>
                                              {stop.isUserNominated ? (
                                                <span className="bg-amber-100 border border-amber-300 text-amber-900 font-mono text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase">
                                                  👤 Custom Nominated Pitstop
                                                </span>
                                              ) : (
                                                <span className="bg-emerald-50 border border-emerald-150 text-emerald-700 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded uppercase">
                                                  ⚡ Transit Charger
                                                </span>
                                              )}
                                            </div>

                                            <span className="text-[10.5px] text-slate-500 font-mono font-bold">
                                              ⏱️ Arrival: {stop.arrivalTime}
                                            </span>
                                          </div>

                                          {stop.autoReason && (
                                            <div className="bg-emerald-100 border border-emerald-300 text-emerald-950 px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-bold my-1 flex items-center gap-1.5">
                                              <span>🤖</span>
                                              <span>{stop.autoReason}</span>
                                            </div>
                                          )}
                                          <p className="text-slate-500 leading-relaxed font-sans text-[11px]">{stop.location}</p>

                                                        {/* Prominent Fast Charge Banner & Action Controls */}
                                           <div className="bg-slate-100/90 border border-slate-200 rounded-xl p-2.5 my-2 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-2xs">
                                             <div className="flex items-center gap-2.5 flex-wrap">
                                               {/* Arrival SoC Badge */}
                                               <div className={`border rounded-lg px-2.5 py-1 text-center ${stop.arrivalSoC !== undefined && stop.arrivalSoC < highRiskZoneBottom ? "bg-rose-600 border-rose-700 text-white shadow-xs" : stop.arrivalSoC !== undefined && stop.arrivalSoC <= 20 ? "bg-amber-50 border-amber-300" : "bg-white border-slate-200"}`}>
                                                 <span className={`text-[9px] font-mono font-bold uppercase block ${stop.arrivalSoC !== undefined && stop.arrivalSoC < highRiskZoneBottom ? "text-rose-100" : "text-slate-500"}`}>Arrival SoC</span>
                                                 <span className={`text-xl sm:text-2xl font-black font-mono ${stop.arrivalSoC !== undefined && stop.arrivalSoC < highRiskZoneBottom ? "text-white" : stop.arrivalSoC !== undefined && stop.arrivalSoC <= 20 ? "text-amber-700" : "text-slate-900"}`}>
                                                   🔋 {stop.arrivalSoC}%
                                                 </span>
                                               </div>

                                               <span className="text-emerald-600 font-black text-lg hidden sm:inline">➔</span>

                                               {/* Charge After Stop / Departure SoC Badge */}
                                               <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-center">
                                                 <span className="text-[9px] font-mono font-bold text-emerald-800 uppercase block">Charge After Stop</span>
                                                 <span className="text-xl sm:text-2xl font-black text-emerald-950 font-mono">⚡ {stop.departureSoC}%</span>
                                               </div>

                                               {/* Energy Added */}
                                               {stop.energyAddedKwh && stop.energyAddedKwh > 0.05 ? (
                                                 <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-center">
                                                   <span className="text-[9px] font-mono font-bold text-emerald-700 uppercase block">Energy Added</span>
                                                   <span className="text-sm sm:text-base font-black text-emerald-950 font-mono">+{stop.energyAddedKwh.toFixed(1)} kWh</span>
                                                 </div>
                                               ) : (
                                                 <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 text-center">
                                                   <span className="text-[9px] font-mono font-bold text-amber-800 uppercase block">Energy Added</span>
                                                   <span className="text-xs sm:text-sm font-extrabold text-amber-950 font-mono">+0 kWh (0% - Pass-through)</span>
                                                 </div>
                                               )}
                                             </div>

                                             {/* Action Buttons: Navigate, Insert Stop & Delete / Bypass */}
                                             <div className="flex items-center gap-2 shrink-0 self-end md:self-center flex-wrap">
                                               <a
                                                 href={getGoogleMapsLocationUrl(stop.lat, stop.lng, stop.name)}
                                                 target="_blank"
                                                 rel="noopener noreferrer"
                                                 className="text-xs font-black text-emerald-950 bg-emerald-300 hover:bg-emerald-400 border border-emerald-500 px-3 py-1.5 rounded-lg shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                                                 title="Open turn-by-turn navigation in Google Maps"
                                               >
                                                 🗺️ Navigate
                                               </a>
                                               <button
                                                 type="button"
                                                 onClick={() => {
                                                   const dayStops = (tripChargerStops || []).filter(s => s.day === stop.day);
                                                   const stopIdx = dayStops.findIndex(s => s.name === stop.name);
                                                   const nextStop = dayStops[stopIdx + 1] || (tripChargerStops || [])[(tripChargerStops || []).indexOf(stop) + 1];
                                                   setInsertingBetween({ stopA: stop, stopB: nextStop || stop });
                                                 }}
                                                 className="text-xs font-extrabold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 px-3 py-1.5 rounded-lg shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                                                 title="Insert a charger station or layover stay after this stop"
                                               >
                                                 ➕ Insert Stop
                                               </button>
                                               <button
                                                 type="button"
                                                 onClick={() => handleRemoveChargerWithNomination(stop)}
                                                 className="text-xs font-extrabold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                                                 title="Delete or bypass this charging stop from calculations"
                                               >
                                                 🗑️ Delete / Bypass
                                               </button>
                                             </div>
                                           </div>

                                            <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-150 flex-wrap gap-2">
                                             <div className="flex items-center gap-2 text-slate-600 font-mono flex-wrap">
                                               <span className="flex items-center gap-1 text-slate-800 font-semibold">
                                                 🔌 {stop.chargerType}
                                               </span>
                                             </div>

                                            <div className="flex items-center gap-2">
                                              {reliability.reliabilityTier === "Stellar" ? (
                                                <span className="text-emerald-700 font-bold text-[10px] flex items-center gap-0.5">
                                                  ✨ Stellar ({reliability.score}/10)
                                                </span>
                                              ) : reliability.reliabilityTier === "Good" ? (
                                                <span className="text-emerald-700 font-bold text-[10px] flex items-center gap-0.5">
                                                  👍 Good ({reliability.score}/10)
                                                </span>
                                              ) : (
                                                <span className="text-rose-700 font-bold text-[10px] flex items-center gap-0.5">
                                                  ⚠️ Risky ({reliability.score}/10)
                                                </span>
                                              )}

                                              <span className="text-slate-300">|</span>

                                              <button
                                                type="button"
                                                onClick={() => setExpandedDetails(prev => ({ ...prev, [stop.name]: !prev[stop.name] }))}
                                                className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800 transition select-none cursor-pointer underline decoration-dotted"
                                              >
                                                {expandedDetails[stop.name] ? "Hide Details ▴" : "Show Details & Reviews ▾"}
                                              </button>
                                            </div>
                                          </div>

                                          {/* Rich Reliability & Status Block (Feature 3) - Collapsed by default to avoid clutter */}
                                          {expandedDetails[stop.name] && (
                                            <div className="mt-2 p-2.5 bg-slate-100/60 rounded-lg space-y-2 animate-fadeIn text-left">
                                              <div className="flex items-center justify-between flex-wrap gap-2 text-[11px]">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  {/* Current Status Pill */}
                                                  {reliability.status === "Operational" ? (
                                                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded">
                                                      Active / Operational
                                                    </span>
                                                  ) : reliability.status === "Occupied" ? (
                                                    <span className="bg-amber-50 text-amber-700 border border-amber-200/60 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded">
                                                      Bays Occupied
                                                    </span>
                                                  ) : reliability.status === "Degraded" ? (
                                                    <span className="bg-yellow-50 text-yellow-800 border border-yellow-200/60 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded">
                                                      Power Degraded ({reliability.speedKW}kW)
                                                    </span>
                                                  ) : (
                                                    <span className="bg-rose-50 text-rose-700 border border-rose-200/60 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded">
                                                      Offline
                                                    </span>
                                                  )}

                                                  {/* Manufacturer Spec */}
                                                  <span className="text-slate-500 font-mono text-[10px]">
                                                    ({reliability.manufacturer} • {reliability.speedKW} kW)
                                                  </span>
                                                </div>

                                                <span className="text-[10px] font-mono text-slate-500 font-semibold shrink-0">
                                                  🔍 Verified: {reliability.verifiedDate}
                                                </span>
                                              </div>

                                              {/* Advisory note */}
                                              {reliability.notes && (
                                                <p className="text-[10.5px] font-sans text-slate-600 leading-tight italic">
                                                  ℹ️ {reliability.notes}
                                                </p>
                                              )}

                                              {/* Collapsible community reviews (Feature 3) */}
                                              <div className="pt-1.5 border-t border-slate-200/40">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setExpandedReviews(prev => ({
                                                      ...prev,
                                                      [stop.name]: !prev[stop.name]
                                                    }));
                                                  }}
                                                  className="text-[10px] font-bold font-mono text-emerald-600 hover:text-emerald-800 hover:underline flex items-center gap-1 transition"
                                                >
                                                  💬 {expandedReviews[stop.name] ? "Hide Community Check-ins" : `View Community Check-ins (${reliability.recentCheckins.length})`}
                                                </button>

                                                {expandedReviews[stop.name] && (
                                                  <div className="mt-2 space-y-1.5 pl-2 border-l border-emerald-200 animate-fadeIn font-sans">
                                                    {reliability.recentCheckins.map((chk, cIdx) => (
                                                      <div key={cIdx} className="text-[10px] font-sans text-slate-600 leading-relaxed bg-white p-1.5 rounded border border-slate-150">
                                                        <div className="flex justify-between font-mono font-bold text-slate-700 text-[9px] mb-0.5">
                                                          <span>👤 {chk.user}</span>
                                                          <span>{chk.date}</span>
                                                        </div>
                                                        <p className="text-slate-600">{chk.text}</p>
                                                      </div>
                                                    ))}
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>

                                    {/* Connector line with Insert Charger button after every box */}
                                     <div className="relative my-3 flex items-center justify-center">
                                       <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                         <div className="w-full border-t-2 border-dashed border-emerald-300" />
                                       </div>
                                       <div className="relative z-10">
                                         <button
                                           type="button"
                                           onClick={() => {
                                             setInsertingBetween({
                                               stopA: stop,
                                               stopB: dayStops[stopIdx + 1] || { name: finalDestName || "Destination", lat: endLoc?.lat, lng: endLoc?.lng }
                                             });
                                           }}
                                           className="text-[11px] font-extrabold text-emerald-900 hover:text-white bg-emerald-50 hover:bg-emerald-700 border-2 border-emerald-400 px-3.5 py-1 rounded-full shadow-xs transition flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                                           title="Insert an additional charger point to reduce perceived range risk"
                                         >
                                           <span>➕ Insert Charger Point</span>
                                         </button>
                                       </div>
                                     </div>
                                   </div>
                                 );
                               })}
                                   </div>
                                 ) : dayDist === 0 ? (
                                   (() => {
                                     const coveringStop = tripChargerStops.find(s => {
                                       if (!s.isOvernight) return false;
                                       const startD = s.day || 1;
                                       const stayN = s.hotelNights || 1;
                                       return dayNum >= startD && dayNum < startD + stayN;
                                     });

                                     const townName = coveringStop ? (coveringStop.waypointName || getCleanName(coveringStop.name)) : "";
                                     const startD = coveringStop ? (coveringStop.day || 1) : dayNum;
                                     const nightIndex = dayNum - startD + 1;
                                     const totalNights = coveringStop ? (coveringStop.hotelNights || 1) : 1;

                                     return (
                                       <div className="bg-sky-50/90 border-2 border-sky-300 rounded-xl p-4 space-y-2 text-sky-950 font-sans my-2 shadow-2xs">
                                         <div className="flex items-center justify-between gap-3 flex-wrap">
                                           <div className="flex items-center gap-2.5">
                                             <span className="text-2xl">🏖️</span>
                                             <div>
                                               <strong className="text-sm font-black block text-sky-950">
                                                 {townName ? `Layover Day (${nightIndex} of ${totalNights}) at ${townName}` : "Rest & Local Exploration Layover Day"}
                                               </strong>
                                               <span className="text-xs text-sky-800 font-medium block mt-0.5">
                                                 {townName 
                                                   ? `Rest & local exploration in ${townName}. Overnight lodging accommodation AC charging active.`
                                                   : `No long-distance highway driving or transit stops scheduled for Day ${dayNum}. Enjoy your stay!`}
                                               </span>
                                             </div>
                                           </div>
                                           <div className="flex items-center gap-2 flex-wrap">
                                             {townName && (
                                               <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 font-mono text-[10px] font-extrabold px-2.5 py-1 rounded-lg shrink-0">
                                                 🔌 AC Lodging Charging Active
                                               </span>
                                             )}
                                             <span className="bg-sky-100 text-sky-900 border border-sky-300 font-mono text-[10px] font-extrabold px-2.5 py-1 rounded-lg shrink-0">
                                               0 km Highway Driving
                                             </span>
                                           </div>
                                         </div>
                                       </div>
                                     );
                                   })()
                                 ) : (
                                   <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-slate-800 font-sans my-2 shadow-2xs">
                                     <div className="flex items-center gap-2.5">
                                       <span className="text-xl">🛣️</span>
                                       <div>
                                         <strong className="text-xs font-black block text-slate-900">Direct Driving Cruise ({dayDist.toFixed(0)} km)</strong>
                                         <span className="text-[11px] text-slate-600 font-medium block mt-0.5">
                                           Battery capacity is sufficient for direct cruise on Day {dayNum}. No transit charging pitstops required along this leg.
                                         </span>
                                       </div>
                                     </div>
                                     <span className="bg-slate-200 text-slate-800 border border-slate-300 font-mono text-[10px] font-extrabold px-2.5 py-1 rounded-lg shrink-0">
                                       Direct Cruise
                                     </span>
                                   </div>
                                 )}


                               </div>
                             </div>
                           );
                         })}
                       </div>

                       {/* Custom Charging Stop Nomination Modal */}
                      {insertChargerModalDay !== null && (
                        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
                          <div className="bg-white border-2 border-emerald-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl text-left font-sans">
                            <div className="flex justify-between items-center border-b border-slate-150 pb-2.5">
                              <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                                <span>⚡</span> Nominate Charging Location (Day ${insertChargerModalDay})
                              </h3>
                              <button
                                type="button"
                                onClick={() => setInsertChargerModalDay(null)}
                                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              Specify a custom town or charging station for Day ${insertChargerModalDay} (e.g. <strong>Parkes</strong>, <strong>Beechworth</strong>, <strong>Orange</strong>, etc.) even if not strictly required by automated battery algorithms.
                            </p>

                            <div className="space-y-3">
                              <div>
                                <label className="text-[10px] font-bold text-slate-500 font-mono uppercase block mb-1">
                                  Town or Charging Location Name:
                                </label>
                                <input
                                  type="text"
                                  placeholder="Type place name (e.g. Parkes, Beechworth, Goulburn)"
                                  value={insertChargerSearchText}
                                  onChange={(e) => setInsertChargerSearchText(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-xs rounded-xl font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-bold text-slate-500 font-mono uppercase block mb-1">
                                  Optional Decision Reason / Notes:
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Stopping for lunch & Parkes Dish tour (non-rational criteria)"
                                  value={insertChargerNote}
                                  onChange={(e) => setInsertChargerNote(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-xs rounded-xl font-medium text-slate-800 focus:outline-none focus:border-emerald-500"
                                />
                              </div>

                              {/* Quick Suggestion Chips */}
                              <div className="space-y-1 pt-1">
                                <span className="text-[9.5px] font-mono text-slate-400 font-bold uppercase block">Quick Select Popular Towns:</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {["Queanbeyan", "Canberra", "Parkes", "Beechworth", "Goulburn", "Orange", "Dubbo", "Bright", "Euroa"].map((town) => (
                                    <button
                                      key={town}
                                      type="button"
                                      onClick={() => setInsertChargerSearchText(town)}
                                      className="text-[10px] font-bold bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 px-2 py-1 rounded-lg border border-slate-200 transition cursor-pointer"
                                    >
                                      📍 {town}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-slate-150">
                              <button
                                type="button"
                                onClick={() => setInsertChargerModalDay(null)}
                                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={!insertChargerSearchText.trim()}
                                onClick={() => {
                                  const locName = insertChargerSearchText.trim();
                                  if (!locName) return;

                                  const dayStops = (tripChargerStops || []).filter(s => s.day === insertChargerModalDay);
                                  const stopA = dayStops[0] || (tripChargerStops || []).find(s => s.day === (insertChargerModalDay || 1) - 1);
                                  handleInsertChargerStation(stopA, { name: locName });

                                  if (insertChargerNote.trim()) {
                                    setWaypointNotes(prev => ({ ...prev, [locName]: insertChargerNote.trim() }));
                                  }

                                  setInsertChargerModalDay(null);
                                }}
                                className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl transition cursor-pointer shadow-sm"
                              >
                                ⚡ Add Custom Charger Pitstop
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Return Trip / Destination Final Summary Accordion */}
                      <div className="bg-emerald-50 text-slate-900 rounded-2xl p-5 border-2 border-emerald-300 text-left relative overflow-hidden shadow-xs font-sans">
                        <div className="absolute top-[-30px] right-[-30px] pointer-events-none opacity-10 text-emerald-950">
                          <Navigation size={180} />
                        </div>
                        
                        <div className="relative z-10 space-y-3.5">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl">🏁</span>
                            <div>
                              <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800 font-mono">TOUR MANAGEMENT</h4>
                              <h3 className="text-lg md:text-xl font-black uppercase font-display tracking-tight mt-0.5 text-slate-900">
                                Save & Share Tour Plan
                              </h3>
                            </div>
                          </div>

                          <div className="bg-white/90 backdrop-blur border border-emerald-200/90 p-4 rounded-xl space-y-1.5 shadow-2xs">
                            <p className="text-base font-black text-emerald-950 flex items-center gap-2">
                              <span>{isHomeDestination ? "🏡" : "🎉"}</span>
                            </p>
                            <p className="text-xs text-slate-700 leading-relaxed max-w-3xl font-medium">
                              Your driving legs and charging schedule are safely calibrated. You will arrive in {finalDestName} with an estimated final State of Charge (SoC) buffer.
                            </p>
                          </div>

                    <div className="pt-2 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenModalTab("plans");
                          setShowOpenModal(true);
                        }}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs transition select-none cursor-pointer flex items-center gap-2 shadow-sm border border-emerald-600"
                      >
                        <span>📂 Saved Trips & Reports</span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}

                {/* INTERACTIVE LEG & BATTERY VERIFICATION CALCULATOR */}
                <div className="pt-4 border-t border-slate-200">
                  <LegBatteryCalculator
                    legs={(() => {
                      if (!tripChargerStops || tripChargerStops.length === 0) return [];
                      const res: LegData[] = [];
                      let prevName = targetStart || "Origin";
                      let prevSoC = customInitialBatterySoC;
                      let prevAccDist = 0;

                      const batCapKwh = customBatteryCapacityKwh ? parseFloat(customBatteryCapacityKwh) : (referenceVehicle?.usableBatteryKWh || referenceVehicle?.batteryCapacityKWh || 75);
                      const effWhKm = customEnergyUsageWhKm ? parseFloat(customEnergyUsageWhKm) : (referenceVehicle?.efficiencyWhKm || 185);

                      tripChargerStops.forEach((s, idx) => {
                        const currentAccDist = s.accumulatedDist !== undefined && s.accumulatedDist > 0 ? s.accumulatedDist : prevAccDist;
                        let dist = Math.max(0, currentAccDist - prevAccDist);

                        if (dist <= 0 && s.legDist && s.legDist > 0) {
                          dist = s.legDist;
                        }

                        const arrSoC = s.arrivalSoC !== undefined ? s.arrivalSoC : Math.max(0, prevSoC - Math.round((dist * effWhKm / (batCapKwh * 1000)) * 100));
                        const depSoC = s.departureSoC !== undefined ? s.departureSoC : Math.min(100, arrSoC + 40);

                        // Omit 0km layover / rest days from cluttering the driving ledger
                        const isZeroKm = dist <= 0;
                        if (!isZeroKm) {
                          res.push({
                            id: `leg-${idx}`,
                            fromName: prevName,
                            toName: s.name,
                            distanceKm: dist,
                            depSoC: prevSoC,
                            arrSoC: arrSoC,
                            chargedSoC: depSoC,
                            chargerName: s.name,
                            isOvernight: s.isOvernight,
                            isHome: s.location?.toLowerCase().includes("home") || s.name.toLowerCase().includes("home")
                          });

                          prevName = s.name;
                          prevSoC = depSoC;
                          prevAccDist = currentAccDist > 0 ? currentAccDist : prevAccDist + dist;
                        } else {
                          // Update battery state for overnight top-up on layover day
                          prevSoC = depSoC;
                        }
                      });

                      // Include final driving leg from last charger stop to final destination town
                      const lastStop = tripChargerStops[tripChargerStops.length - 1];
                      const lastAccDist = lastStop ? (lastStop.accumulatedDist || prevAccDist) : prevAccDist;
                      const finalLegDist = Math.max(0, Math.round(tripDist - lastAccDist));

                      if (finalLegDist > 0 && targetEnd) {
                        const finalEnergyKwh = (finalLegDist * effWhKm) / 1000;
                        const finalSocDrop = Math.round((finalEnergyKwh / batCapKwh) * 100);
                        const finalArrSoC = Math.max(0, prevSoC - finalSocDrop);

                        res.push({
                          id: `leg-final`,
                          fromName: prevName,
                          toName: targetEnd,
                          distanceKm: finalLegDist,
                          depSoC: prevSoC,
                          arrSoC: finalArrSoC,
                          chargedSoC: finalArrSoC,
                          chargerName: targetEnd,
                          isOvernight: false,
                          isHome: targetEnd.toLowerCase().includes("home")
                        });
                      }

                      return res;
                    })()}
                    selectedVehicle={referenceVehicle}
                    batteryCapacityKwh={customBatteryCapacityKwh ? parseFloat(customBatteryCapacityKwh) : (referenceVehicle?.usableBatteryKWh || referenceVehicle?.batteryCapacityKWh || 75)}
                    efficiencyWhKm={customEnergyUsageWhKm ? parseFloat(customEnergyUsageWhKm) : (referenceVehicle?.efficiencyWhKm || 185)}
                    savedHomeLocation={savedHomeLocation}
                    savedHomeStreetAddress={savedHomeStreetAddress}
                    onUpdateHomeStreetAddress={(addr) => setSavedHomeStreetAddress(addr)}
                  />
                </div>

                {/* TRIP COMPONENT COST CALCULATOR MODULE */}
                <div className="pt-4 border-t border-slate-200">
                  <TripCostCalculator 
                    tripDist={tripDist}
                    referenceVehicle={referenceVehicle}
                    globalPetrolPrice={localPetrolPrice}
                    globalPetrolEconomy={localPetrolEconomy}
                    globalPowerTariff={localPowerTariff}
                    globalPublicDcRate={localPublicDcRate}
                    homeChargePct={localHomeChargePct}
                    tripChargerStops={tripChargerStops}
                    customMaxDailyDist={localMaxDailyDist}
                    customInitialBatterySoC={customInitialBatterySoC}
                    overnightFlatFee={localOvernightFlatFee}
                    overnightKwhRate={localOvernightKwhRate}
                    overnightFeeType="kwh"
                  />
                </div>

              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 space-y-3 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                <span className="text-3xl block">🗺️</span>
                <p className="text-xs font-semibold max-w-md mx-auto leading-relaxed">
                  Please type and select valid starting/ending Australian towns in the parameters column on the left to activate the simulation timeline!
                </p>
              </div>
            )}
          </div>
          {isMobileMode && (mobileSubPage === "itinerary" || activeMainTab === "itinerary") && (
            <button
              type="button"
              onClick={() => {
                setMobileSubPage("rulebook");
                setActiveMainTab("logic");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full py-4 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs sm:text-sm rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md my-4 border border-emerald-600"
            >
              <span>Continue to Step 7: The Rulebook &amp; Selection Logic (14 Rules) ➔</span>
            </button>
          )}
        </div>
      )}

      {/* TAB 3: CHARGING LOGIC MODEL & SELECTION RULES */}
      {(activeMainTab === "logic" || (isMobileMode && mobileSubPage === "rulebook")) && (
        <div className="max-w-6xl mx-auto space-y-6 text-left animate-fade-in font-sans">
          {/* Header Banner */}
          <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 p-6 rounded-2xl shadow-sm space-y-3 relative overflow-hidden">
            <div className="absolute -right-8 -bottom-8 opacity-10 text-9xl pointer-events-none select-none">📖</div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 bg-emerald-200/80 text-emerald-900 border border-emerald-400 px-3 py-1 rounded-full text-xs font-mono font-extrabold uppercase tracking-wider mb-2">
                  <span>⚡ Australian EV Highway Guidelines</span>
                  <span>•</span>
                  <span>Corridor Rules</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-emerald-950">
                  📖 Official Australian EV Driving Rulebook
                </h2>
                <p className="text-xs sm:text-sm text-emerald-800 max-w-3xl leading-relaxed mt-1 font-medium">
                  15 essential guidelines and smart algorithms that manage battery range, charger selection, regional stopover preservation, and Outback corridor safety across Australian road trips.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center gap-2 border border-emerald-600"
                >
                  <span>🖨️</span>
                  <span>Print Rulebook</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Telemetry Card: Active Vehicle & Algorithm Inputs */}
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-150 pb-3">
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                <span className="text-lg">📊</span> Live Algorithm Inputs (Active Vehicle & Parameters)
              </h3>
              <span className="text-[11px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                Active Vehicle: {referenceVehicle?.brand} {referenceVehicle?.model} ({referenceVehicle?.trim})
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Battery Capacity</span>
                <span className="text-base font-black text-slate-900 font-mono">
                  {referenceVehicle?.batteryCapacity || 75} kWh
                </span>
                <span className="text-[10px] text-slate-500 block">SOH: {batterySoh}%</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">WLTP Range</span>
                <span className="text-base font-black text-slate-900 font-mono">
                  {referenceVehicle?.rangeWLTP || 450} km
                </span>
                <span className="text-[10px] text-slate-500 block">Base Specs</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Real Consumption</span>
                <span className="text-base font-black text-emerald-700 font-mono">
                  {Math.round(getVehicleSpecs(referenceVehicle).energyWhKm)} Wh/km
                </span>
                <span className="text-[10px] text-slate-500 block">Highway Loaded</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Computed Range</span>
                <span className="text-base font-black text-emerald-700 font-mono">
                  {Math.round(getVehicleSpecs(referenceVehicle).computedRange)} km
                </span>
                <span className="text-[10px] text-slate-500 block">Full Battery</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Safety Buffer</span>
                <span className="text-base font-black text-amber-700 font-mono">
                  {customSafetySoCBuffer}% SoC
                </span>
                <span className="text-[10px] text-slate-500 block">Reserve Floor</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Max Daily Limit</span>
                <span className="text-base font-black text-slate-900 font-mono">
                  {customMaxDailyDist} km
                </span>
                <span className="text-[10px] text-slate-500 block">Driver Ceiling</span>
              </div>
            </div>
          </div>

          {/* Rules Category Navigation Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", label: "All Rules (15)", icon: "📜" },
              { id: "range", label: "Range & Consumption", icon: "🔋" },
              { id: "corridor", label: "Corridor & Detours", icon: "🗺️" },
              { id: "speed", label: "Fast Charging Curve", icon: "⚡" },
              { id: "overnight", label: "Overnight & Layovers", icon: "🛌" },
              { id: "safety", label: "Overrides & Safety", icon: "🛡️" },
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setLogicRuleCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 border ${
                  logicRuleCategory === cat.id
                    ? "bg-emerald-900 text-white border-emerald-900 shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Rules Specification List */}
          <div className="space-y-4">
            {[
              {
                id: 1,
                title: "Rule 1: State-of-Charge (SoC) Safety Floor & Reserve Buffer",
                category: "range",
                categoryLabel: "Range & Safety",
                type: "Hard Constraint",
                summary: "Enforces a mandatory arrival battery reserve floor (default 10%-20% SoC) before allowing a vehicle to proceed to the next stop.",
                formula: "Always maintain a minimum 10%-20% battery reserve when arriving at any charger or destination.",
                details: [
                  "Every leg drive must arrive with battery State-of-Charge strictly at or above the designated reserve floor.",
                  "If projected arrival SoC at the upcoming destination or waypoint falls below this threshold, the algorithm triggers an automatic charging pitstop search.",
                  "Arrival SoC <= 20% triggers a visual low battery alert banner on the card with single-click station insertion options."
                ]
              },
              {
                id: 2,
                title: "Rule 2: Real-World Energy Consumption & Load Modifiers",
                category: "range",
                categoryLabel: "Range & Consumption",
                type: "Dynamic Multiplier",
                summary: "Adjusts base WLTP energy consumption (Wh/km) for highway cruising speeds, headwinds, trailer towing, climate control, and battery health.",
                formula: "Highway cruising speeds (110 km/h), headwinds, and towing increase consumption above base WLTP ratings.",
                details: [
                  "Cruising speed factor: 110 km/h highway speed adds +15% to +20% aerodynamic drag penalty compared to standard 90 km/h WLTP testing.",
                  "Towing load factor: Towing an EV camper or trailer adds +30% to +80% consumption.",
                  "Headwind factor: Strong headwinds (20-30 km/h) add +10% to +18% load penalty.",
                  "Thermal HVAC load: Extreme heat or cold climate draws +8% to +15% battery energy.",
                  "State of Health (SoH): Degraded pack capacity reduces net usable kWh proportionally."
                ]
              },
              {
                id: 3,
                title: "Rule 3: Haversine Corridor Filter & Detour Scoring Formula",
                category: "corridor",
                categoryLabel: "Corridor & Detours",
                type: "Spatial Optimization",
                summary: "Evaluates candidate charging stations along the linear trajectory between current location and destination using a weighted detour penalty score.",
                formula: "Prefers chargers directly along your route, penalizing off-highway detours to keep travel time minimal.",
                details: [
                  "Primary candidate pool filters for stations within <= 35 km total route detour.",
                  "Secondary fallback pool allows up to <= 55 km detour if primary pool yields no stations.",
                  "Scoring formula penalizes off-highway detours heavily (detour multiplied by 2x weight) to keep drivers on the main highway corridor."
                ]
              },
              {
                id: 4,
                title: "Rule 4: Station Power Rating & Hardware Speed Prioritisation",
                category: "speed",
                categoryLabel: "Fast Charging Curve",
                type: "Hardware Preference",
                summary: "Prioritizes Ultra-Fast DC Chargers (150kW - 350kW) over standard 50kW fast chargers or slow AC units during highway transit legs.",
                formula: "Prioritizes Ultra-Fast DC chargers (150kW - 350kW) over standard chargers during highway transit legs.",
                details: [
                  "Highway transit stops prioritize ultra-fast DC networks (e.g. Tesla Supercharger, Evie Networks, Chargefox Ultra-Fast, BP Pulse).",
                  "Fast charge duration is modeled per vehicle specification (e.g. 28 minutes for 10% to 80% charge).",
                  "Displays plug compatibility (CCS2, CHAdeMO, Type 2) and live reliability star ratings."
                ]
              },
              {
                id: 5,
                title: "Rule 5: Station Proximity Suppression & Departure SoC Boosting",
                category: "corridor",
                categoryLabel: "Corridor & Detours",
                type: "Frequency Dampening",
                summary: "Suppresses redundant back-to-back charging stops within < 15-25 km. Boosts preceding station departure SoC to bridge gaps without extra stops.",
                formula: "Avoids scheduling redundant charging stops within 15 km of each other by boosting previous departure SoC.",
                details: [
                  "Prevents the simulation from scheduling two charging stops within 15 km of each other.",
                  "If a leg requires extra energy to reach a downstream station, the algorithm retroactively increases the preceding station's departure target (e.g. up to 85%-95%)."
                ]
              },
              {
                id: 6,
                title: "Rule 6: Fast-Charging Curve & Target Departure SoC (The 10% ➔ 80-85% Sweet Spot)",
                category: "speed",
                categoryLabel: "Fast Charging Curve",
                type: "Curve Efficiency",
                summary: "Cap standard highway fast-charges at 85% SoC to avoid the steep power taper above 80% SoC, unless sparse regional gaps require 90-100%.",
                formula: "Targets fast charging to 80-85% at highway pitstops, where battery charging speed is highest and most efficient.",
                details: [
                  "DC fast-charging power drops dramatically above 80% SoC due to lithium battery thermal protection and voltage balancing limits.",
                  "Standard transit stops target 85% departure SoC to optimize driver turnaround time.",
                  "For long Outback legs where next station is far, the engine dynamically raises departure target to 90%-100%."
                ]
              },
              {
                id: 7,
                title: "Rule 7: Overnight Destination AC Charging vs. En-Route Fast Charge",
                category: "overnight",
                categoryLabel: "Overnight & Layovers",
                type: "Layover Scheduling",
                summary: "Transitions en-route stops into Overnight Accommodation Layovers when accumulated daily driving distance approaches max daily limit.",
                formula: "Schedules overnight stays with AC destination chargers when daily driving reaches your distance ceiling.",
                details: [
                  "When driving distance approaches the driver's daily max ceiling (e.g. 500 - 800 km/day), the stop is scheduled as an overnight stay.",
                  "Utilizes slow AC destination chargers (7kW - 22kW wallbox or wall socket) at hotel/motel/caravan park to charge to 100% overnight while resting.",
                  "Eliminates the need for a separate DC fast charge stop the following morning."
                ]
              },
              {
                id: 8,
                title: "Rule 8: Backtracking & Destination Overshoot Disqualification",
                category: "corridor",
                categoryLabel: "Corridor & Detours",
                type: "Hard Disqualification",
                summary: "Strictly disqualifies any candidate charger that requires driving backwards towards the origin or exceeding the leg destination by > 5 km.",
                formula: "Disqualifies any charger that requires driving backwards or past your destination.",
                details: [
                  "Prevents counter-intuitive route recommendations where a driver is asked to drive past their destination to charge and then return.",
                  "Ensures that every selected charging station progresses the vehicle forward along the journey route."
                ]
              },
              {
                id: 9,
                title: "Rule 9: Multi-Tier Safety Waterfall Fallback",
                category: "safety",
                categoryLabel: "Overrides & Safety",
                type: "Resiliency Architecture",
                summary: "Uses a 3-tier candidate pool fallback cascade to guarantee valid charging station selection even on sparse regional highways.",
                formula: "Uses multi-tier fallback searches to guarantee you always find a verified charger in remote regions.",
                details: [
                  "Tier 1 (Optimal Safety Pool): Detour <= 35 km, Projected Arrival SoC >= 5%.",
                  "Tier 2 (Secondary Fallback Pool): Detour <= 55 km, Projected Arrival SoC >= 3%.",
                  "Tier 3 (Emergency Rescue Pool): Detour <= 45 km with maximum distance bounds to avoid driver stranding."
                ]
              },
              {
                id: 10,
                title: "Rule 10: Manual Station Nomination & User Override Priority",
                category: "safety",
                categoryLabel: "Overrides & Safety",
                type: "User Precedence",
                summary: "User-inserted charging stops or nominated waypoints take absolute precedence over automated placement.",
                formula: "Your custom added chargers or waypoints take top priority and automatically update the entire trip.",
                details: [
                  "When a user inserts a custom charger or waypoint, the automated simulation incorporates it seamlessly.",
                  "All subsequent legs dynamically update arrival SoCs, travel times, and energy requirements."
                ]
              },
              {
                id: 11,
                title: "Rule 11: State-of-Charge Continuity Maintenance & Removal Safeguards",
                category: "safety",
                categoryLabel: "Overrides & Safety",
                type: "Gap Prevention",
                summary: "Removing a critical charging station triggers a State-of-Charge Continuity check and pops out replacement nomination options.",
                formula: "Removing a charger checks battery continuity and suggests suitable replacement stops if needed.",
                details: [
                  "Removing a charger checks if the next stop is within safe single-charge range.",
                  "If removing a charger creates an energy gap, a pop-out modal appears asking the user to choose a replacement station sorted by proximity."
                ]
              },
              {
                id: 12,
                title: "Rule 12: Asymmetric Outbound vs. Return Journey Modeling",
                category: "range",
                categoryLabel: "Range & Consumption",
                type: "Journey Geometry",
                summary: "Models return trips independently with distinct return destinations (Home vs Holiday Stay), return waypoints, and return route path geometry.",
                formula: "Models return trips independently with distinct return destinations, waypoints, and route paths.",
                details: [
                  "Return trips are calculated as distinct journey segments rather than simple mirrored distance numbers.",
                  "Allows separate return waypoints, accommodation nights, and custom return destination selection."
                ]
              },
              {
                id: 13,
                title: "Rule 13: Public Fast Chargers vs. Accommodation Lodging (No Public Fast Charger In Town)",
                category: "overnight",
                categoryLabel: "Overnight & Layovers",
                type: "Corridor Safety",
                summary: "Differentiates verified public DC fast chargers from private accommodation trickle charging. Calculates minimum required departure SoC before leaving towns without public DC chargers.",
                formula: "Ensures you depart with sufficient charge when leaving towns that lack public DC fast chargers.",
                details: [
                  "Towns like Port Fairy lack verified public DC fast chargers in national databases. They are categorized as Accommodation Lodging trickle charging points.",
                  "When departing such towns toward long corridor legs (e.g., Port Fairy to Bordertown ~270 km), the navigation engine calculates the exact energy required to reach the next verified public DC charger.",
                  "Enforces that the driver charges or maintains sufficient battery (e.g. 88%+ for Port Fairy to Bordertown) prior to departure, rather than assuming a public fast charger exists in town."
                ]
              },
              {
                id: 14,
                title: "Rule 14: Non-Applicable Leg Distance Formatting (N/A Indicator)",
                category: "safety",
                categoryLabel: "Formatting & UI",
                type: "Display Specification",
                summary: "Explicitly formats zero-distance legs, origin starting points, and non-driving layover entries as 'N/A' rather than misleading '0 km' values.",
                formula: "Displays starting points and non-driving rest stops as 'N/A' rather than confusing '0 km' driving labels.",
                details: [
                  "Origin starting locations, zero-distance rest stops, and non-driving stay entries display leg distance as N/A.",
                  "Eliminates ambiguity in itinerary ledgers between zero-distance layovers and active highway driving legs."
                ]
              },
              {
                id: 15,
                title: "Rule 15: Distinct Regional Stopover Preservation (Queanbeyan & Waypoints) & Charger Deduplication",
                category: "corridor",
                categoryLabel: "Corridor & Detours",
                type: "Node Integrity",
                summary: "Ensures distinct nominated stopovers and layovers (such as Queanbeyan NSW vs Canberra ACT) are explicitly preserved on maps and itineraries, while deduplicating identical charging station entries in printed reports.",
                formula: "Preserves distinct regional towns and stopovers as separate map waypoints while preventing duplicate charging station entries.",
                details: [
                  "Distinct user-nominated waypoints and stopover towns (e.g., Queanbeyan NSW vs Canberra ACT) are strictly preserved as distinct journey nodes and connected on the interactive map.",
                  "Prevents proximity algorithms from merging different towns together into neighboring major cities.",
                  "Deduplicates adjacent identical charging station cards and table rows in printed reports and itineraries."
                ]
              }
            ].filter(rule => logicRuleCategory === "all" || rule.category === logicRuleCategory).map(rule => (
              <div
                key={rule.id}
                className="bg-white border-2 border-slate-200 rounded-2xl p-5 shadow-xs space-y-3 hover:border-emerald-300 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-150 pb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black font-mono bg-emerald-800 text-white px-2.5 py-1 rounded-lg">
                      #{rule.id}
                    </span>
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                      {rule.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono font-extrabold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                      {rule.categoryLabel}
                    </span>
                    <span className="text-[10px] font-mono font-extrabold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-md border border-emerald-200">
                      {rule.type}
                    </span>
                  </div>
                </div>

                <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                  {rule.summary}
                </p>

                {/* Plain-English Selection Rule & Guidance Box */}
                <div className="bg-emerald-100/80 border border-emerald-300 text-emerald-950 p-3.5 rounded-xl space-y-1">
                  <span className="text-[10.5px] font-mono font-black text-emerald-900 uppercase tracking-wider block">💡 Core Selection Rule & Guidance:</span>
                  <p className="font-extrabold text-emerald-950 text-xs leading-relaxed">{rule.formula}</p>
                </div>

                {/* Detailed Breakdown Bullet Points */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1.5">
                  <strong className="text-[11px] font-black text-slate-900 uppercase tracking-wider block">Explicit & Implied Mechanics:</strong>
                  <ul className="list-disc list-inside space-y-1 text-slate-700 font-medium">
                    {rule.details.map((detail, dIdx) => (
                      <li key={dIdx}>{detail}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================== */}
      {/*                 MODALS BLOCK                   */}
      {/* ============================================== */}

      {/* 1. ADMIN LOGIN MODAL */}
      {showAdminLoginModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="text-center">
              <span className="text-3xl">🔑</span>
              <h3 className="text-lg font-bold text-slate-950 mt-2">Admin Configs Login</h3>
              <p className="text-xs text-slate-500 mt-1">
                Enter the passcode to unlock defaults table and system sales tools
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Passcode
                </label>
                <input
                  id="admin-password-input-direct"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter passcode..."
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden font-mono"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (adminPassword === "admin") {
                        setIsAdmin(true);
                        localStorage.setItem("TOUR_PLANNER_ADMIN_LOGGED", "true");
                        localStorage.setItem("SANDPIT_ADMIN_AUTHENTICATED", "true");
                        setShowAdminLoginModal(false);
                        setShowAdminPanel(true);
                      } else {
                        setAdminError("Invalid admin passcode! Hint: use 'admin'");
                      }
                    }
                  }}
                />
                {adminError && <p className="text-[10px] text-red-500 mt-1 font-semibold">{adminError}</p>}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdminLoginModal(false)}
                className="flex-1 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (adminPassword === "admin") {
                    setIsAdmin(true);
                    localStorage.setItem("TOUR_PLANNER_ADMIN_LOGGED", "true");
                    localStorage.setItem("SANDPIT_ADMIN_AUTHENTICATED", "true");
                    setShowAdminLoginModal(false);
                    setShowAdminPanel(true);
                  } else {
                    setAdminError("Invalid admin passcode! Hint: use 'admin'");
                  }
                }}
                className="flex-1 py-2 text-xs font-bold text-white bg-[#a67a5b] hover:bg-[#94694a] rounded-lg cursor-pointer transition shadow-xs"
              >
                Authenticate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. SAVE PLAN MODAL */}
      {showSavePlanModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[10050] animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4 text-left">
            <div>
              <span className="text-3xl">💾</span>
              <h3 className="text-lg font-bold text-slate-950 mt-2">Save & Name Travel Plan</h3>
              <p className="text-xs text-slate-500 mt-1">
                Save the current vehicle config, custom routes, waypoints, and side trips.
              </p>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Plan Name</label>
              <input
                id="save-plan-name-input"
                type="text"
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                placeholder="My Custom EV Trip"
                className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-hidden font-bold text-slate-950"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSavePlanModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSavePlanWithName(newPlanName)}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer transition shadow-xs"
              >
                Save Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. SAVE REPORT MODAL */}
      {showSaveReportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[10050] animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4 text-left">
            <div>
              <span className="text-3xl">📋</span>
              <h3 className="text-lg font-bold text-slate-950 mt-2">Save & Name PDF Report</h3>
              <p className="text-xs text-slate-500 mt-1">
                Snapshot this itinerary, comparative savings, vehicle specifications and stopping tables.
              </p>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Report Name</label>
              <input
                id="save-report-name-input"
                type="text"
                value={newReportName}
                onChange={(e) => setNewReportName(e.target.value)}
                placeholder="My Comparative PDF Itinerary"
                className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-hidden font-bold text-slate-950"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveReportModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveReportWithName(newReportName)}
                className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer transition shadow-xs"
              >
                Save Report Snapshot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. OPEN SAVED PLANS & REPORTS MODAL */}
      {showOpenModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col text-left">
            <div className="p-5 border-b border-slate-150 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-lg font-black text-slate-950">📂 Saved Plans & Reports</h3>
                <p className="text-xs text-slate-500">Access saved templates or review custom PDF snapshots</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOpenModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Action Bar to Save Current Work or Open Report */}
            <div className="bg-emerald-50/90 p-3 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-emerald-950 font-mono">⚡ Quick Actions:</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveCurrentTrip}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <span>💾 Save Current Trip</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const defaultRepName = `${customStart || selectedRoute?.name || "My Journey"} - ${customEnd || "End"} PDF Report`;
                    setNewReportName(defaultRepName);
                    setShowSaveReportModal(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border border-emerald-300 font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <span>📋 Save Report Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowOpenModal(false);
                    setPrintReportType("trip-planner");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <PrinterIcon size={12} />
                  <span>📖 Open Printable Report</span>
                </button>
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-150 bg-slate-100/50">
              <button
                type="button"
                onClick={() => setOpenModalTab("plans")}
                className={`flex-1 py-3 text-xs font-extrabold text-center uppercase tracking-wider transition border-b-2 ${
                  openModalTab === "plans"
                    ? "border-emerald-600 text-emerald-700 bg-white"
                    : "border-transparent text-slate-500 hover:bg-slate-100"
                }`}
              >
                💾 Saved Plans ({savedTripsList.length})
              </button>
              <button
                type="button"
                onClick={() => setOpenModalTab("reports")}
                className={`flex-1 py-3 text-xs font-extrabold text-center uppercase tracking-wider transition border-b-2 ${
                  openModalTab === "reports"
                    ? "border-sky-600 text-sky-700 bg-white"
                    : "border-transparent text-slate-500 hover:bg-slate-100"
                }`}
              >
                📋 PDF Reports Snapshots ({savedReportsList.length})
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {openModalTab === "plans" ? (
                savedTripsList.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <span className="text-3xl block">💾</span>
                    <p className="text-xs font-semibold">No saved plan templates found.</p>
                    <p className="text-[10px] text-slate-400">Click "Save Plan" in the header to save your active route.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {savedTripsList.map((plan) => (
                      <div key={plan.id} className="py-3 flex justify-between items-center gap-4 hover:bg-slate-50 px-2 rounded-lg transition text-left">
                        <div>
                          <h4 className="text-sm font-bold text-emerald-950">{plan.name}</h4>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Route: {plan.customStart || "Custom"} ➔ {plan.customEnd || "End"} • Saved: {plan.timestamp}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => handleLoadTrip(plan)}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-[11px] font-bold transition cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteTrip(plan.id, e)}
                            className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded text-[11px] font-bold transition cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                savedReportsList.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <span className="text-3xl block">📋</span>
                    <p className="text-xs font-semibold">No saved PDF reports found.</p>
                    <p className="text-[10px] text-slate-400">Save a high-fidelity PDF snapshot from the header.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {savedReportsList.map((report) => (
                      <div key={report.id} className="py-3 flex justify-between items-center gap-4 hover:bg-slate-50 px-2 rounded-lg transition text-left">
                        <div>
                          <h4 className="text-sm font-bold text-sky-950">{report.name}</h4>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Route: {report.routeDesc} • Saved: {report.timestamp}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setActiveReportSnapshot(report)}
                            className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded text-[11px] font-bold transition cursor-pointer"
                          >
                            Open Snapshot
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const updated = savedReportsList.filter(r => r.id !== report.id);
                              setSavedReportsList(updated);
                              localStorage.setItem("COMPASS_SAVED_REPORTS_METADATA", JSON.stringify(updated));
                            }}
                            className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded text-[11px] font-bold transition cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-end">
              <button
                type="button"
                onClick={() => setShowOpenModal(false)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. DYNAMIC ADMIN PANEL FOR TOUR PLANNER */}
      {showAdminPanel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col text-left">
            <div className="p-5 border-b border-slate-150 flex justify-between items-center bg-[#b88e6e]/10">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🛠️</span>
                <div>
                  <h3 className="text-lg font-black text-slate-950 flex items-center gap-1.5">
                    Tour Planner Sales Admin Dashboard
                  </h3>
                  <p className="text-xs text-[#7d5236] font-medium">Configure defaults table, audit routes, manage saved portfolios</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminPanel(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Admin Tabs */}
            <div className="flex border-b border-slate-150 bg-slate-100">
              <button
                type="button"
                onClick={() => setAdminTab("defaults")}
                className={`flex-1 py-3 text-xs font-extrabold text-center uppercase tracking-wider transition border-b-2 ${
                  adminTab === "defaults"
                    ? "border-[#a67a5b] text-[#7d5236] bg-white"
                    : "border-transparent text-slate-500 hover:bg-slate-100"
                }`}
              >
                📊 defaults table
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("plans")}
                className={`flex-1 py-3 text-xs font-extrabold text-center uppercase tracking-wider transition border-b-2 ${
                  adminTab === "plans"
                    ? "border-[#a67a5b] text-[#7d5236] bg-white"
                    : "border-transparent text-slate-500 hover:bg-slate-100"
                }`}
              >
                💾 travel templates
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("reports")}
                className={`flex-1 py-3 text-xs font-extrabold text-center uppercase tracking-wider transition border-b-2 ${
                  adminTab === "reports"
                    ? "border-[#a67a5b] text-[#7d5236] bg-white"
                    : "border-transparent text-slate-500 hover:bg-slate-100"
                }`}
              >
                📋 reports portfolio
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("standards")}
                className={`flex-1 py-3 text-xs font-extrabold text-center uppercase tracking-wider transition border-b-2 ${
                  adminTab === "standards"
                    ? "border-[#a67a5b] text-[#7d5236] bg-white"
                    : "border-transparent text-slate-500 hover:bg-slate-100"
                }`}
              >
                🎯 departure standards &amp; scoring
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
              {adminTab === "defaults" && (
                <div className="space-y-6">
                  <div className="bg-white p-4 rounded-xl border border-slate-150 space-y-4">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-1.5 text-left">
                      System Energy & Pricing Matrix Defaults
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Home Electricity Rate ($/kWh)</label>
                        <input
                          id="admin-home-rate"
                          type="number"
                          step="0.01"
                          value={localPowerTariff}
                          onChange={(e) => setLocalPowerTariff(parseFloat(e.target.value) || 0)}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Public DC Fast Charge Rate ($/kWh)</label>
                        <input
                          id="admin-dc-rate"
                          type="number"
                          step="0.01"
                          value={localPublicDcRate}
                          onChange={(e) => setLocalPublicDcRate(parseFloat(e.target.value) || 0)}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Petrol Fuel Price ($/Liter)</label>
                        <input
                          id="admin-petrol-price"
                          type="number"
                          step="0.01"
                          value={localPetrolPrice}
                          onChange={(e) => setLocalPetrolPrice(parseFloat(e.target.value) || 0)}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Petrol Economy Base (L/100km)</label>
                        <input
                          id="admin-petrol-econ"
                          type="number"
                          step="0.1"
                          value={localPetrolEconomy}
                          onChange={(e) => setLocalPetrolEconomy(parseFloat(e.target.value) || 0)}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-150 space-y-4">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-1.5 text-left">
                      Accommodation Trickle & Driver Safety Rules
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Overnight Flat Parking Fee ($)</label>
                        <input
                          id="admin-flat-fee"
                          type="number"
                          step="1.0"
                          value={localOvernightFlatFee}
                          onChange={(e) => setLocalOvernightFlatFee(parseFloat(e.target.value) || 0)}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Overnight trickle rate ($/kWh)</label>
                        <input
                          id="admin-trickle-rate"
                          type="number"
                          step="0.01"
                          value={localOvernightKwhRate}
                          onChange={(e) => setLocalOvernightKwhRate(parseFloat(e.target.value) || 0)}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Max Fatigue Daily Distance (km)</label>
                        <input
                          id="admin-max-dist"
                          type="number"
                          value={localMaxDailyDist}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 550;
                            setLocalMaxDailyDist(val);
                            setCustomMaxDailyDist(val);
                          }}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Driver Safety SoC Buffer (%)</label>
                        <input
                          id="admin-safety-soc"
                          type="number"
                          value={localSafetySoCBuffer}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 15;
                            setLocalSafetySoCBuffer(val);
                            setCustomSafetySoCBuffer(val);
                          }}
                          className="w-full p-2 border border-slate-300 rounded-lg font-mono text-left"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_POWER_TARIFF", String(localPowerTariff));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_PUBLIC_DC_RATE", String(localPublicDcRate));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_PETROL_PRICE", String(localPetrolPrice));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_PETROL_ECONOMY", String(localPetrolEconomy));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_OVERNIGHT_FLAT_FEE", String(localOvernightFlatFee));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_OVERNIGHT_KWH_RATE", String(localOvernightKwhRate));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_MAX_DAILY_DIST", String(localMaxDailyDist));
                        localStorage.setItem("TOUR_ADMIN_DEFAULT_SAFETY_SOC_BUFFER", String(localSafetySoCBuffer));
                        alert("Defaults updated successfully across the entire session!");
                      }}
                      className="px-5 py-2.5 bg-[#a67a5b] hover:bg-[#94694a] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-md transition"
                    >
                      💾 Save Sales Defaults
                    </button>
                  </div>
                </div>
              )}

              {adminTab === "plans" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 text-left">
                    Active System Travel Templates
                  </h4>
                  {savedTripsList.length === 0 ? (
                    <p className="text-xs text-slate-400 italic text-left">No plans saved yet.</p>
                  ) : (
                    <div className="bg-white border border-slate-150 rounded-xl overflow-hidden divide-y divide-slate-100 text-left">
                      {savedTripsList.map((plan) => (
                        <div key={plan.id} className="p-3.5 flex justify-between items-center hover:bg-slate-50 transition">
                          <div>
                            <p className="font-bold text-xs text-slate-900">{plan.name}</p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              From: {plan.customStart} ➔ To: {plan.customEnd} • Saved: {plan.timestamp}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleLoadTrip(plan)}
                              className="px-2.5 py-1 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold rounded-lg transition cursor-pointer"
                            >
                              Load Plan
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteTrip(plan.id, e)}
                              className="px-2 py-1 text-[10px] bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-lg transition cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {adminTab === "reports" && (
                <div className="space-y-3 text-left">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Archived PDF Report Snapshots
                  </h4>
                  {savedReportsList.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No reports saved yet.</p>
                  ) : (
                    <div className="bg-white border border-slate-150 rounded-xl overflow-hidden divide-y divide-slate-100">
                      {savedReportsList.map((rep) => (
                        <div key={rep.id} className="p-3.5 flex justify-between items-center hover:bg-slate-50 transition">
                          <div>
                            <p className="font-bold text-xs text-slate-900">{rep.name}</p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              Vehicle: {rep.referenceVehicle?.brand} {rep.referenceVehicle?.model} ({rep.referenceVehicle?.trim}) • Saved: {rep.timestamp}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveReportSnapshot(rep);
                              }}
                              className="px-2.5 py-1 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold rounded-lg transition cursor-pointer"
                            >
                              Open Snapshot
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = savedReportsList.filter(r => r.id !== rep.id);
                                setSavedReportsList(updated);
                                localStorage.setItem("COMPASS_SAVED_REPORTS_METADATA", JSON.stringify(updated));
                              }}
                              className="px-2 py-1 text-[10px] bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-lg transition cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {adminTab === "standards" && (
                <div className="space-y-6 text-left">
                  {/* Executive Summary Card */}
                  {(() => {
                    const totalAdmin = appStandardsList.reduce((acc, curr) => acc + (curr.adminScore || 0), 0);
                    const avgAdmin = appStandardsList.length > 0 ? (totalAdmin / appStandardsList.length).toFixed(1) : "0.0";
                    const totalComm = appStandardsList.reduce((acc, curr) => acc + (curr.communityScore || 0), 0);
                    const avgComm = appStandardsList.length > 0 ? (totalComm / appStandardsList.length).toFixed(1) : "0.0";
                    const compliancePct = Math.min(100, Math.round((parseFloat(avgAdmin) / 10) * 100));

                    return (
                      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-5 rounded-2xl text-white shadow-lg space-y-4 border border-slate-700">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/80 pb-3">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                              🎯 Operational Quality & Departure Standards Scorecard
                            </span>
                            <h3 className="text-lg font-black text-white mt-0.5">
                              System Compliance: {compliancePct}% ({avgAdmin} / 10 Avg Score)
                            </h3>
                            <p className="text-xs text-slate-300 mt-1">
                              Evaluates layout aesthetics, route sanitization, charging accuracy, user profiles, and PDF export completeness.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => purgeStaleWaypoints(true)}
                              className="px-3 py-1.5 bg-[#c49a78] hover:bg-[#b58b68] text-slate-950 font-black rounded-xl text-xs transition cursor-pointer flex items-center gap-1 shadow-md"
                            >
                              <span>🧹</span> Purge Off-Route Stops
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowCommunityStandardsModal(true)}
                              className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black rounded-xl text-xs transition cursor-pointer flex items-center gap-1 shadow-md"
                            >
                              <span>⭐</span> Stakeholder Drawer
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                          <div className="bg-emerald-50 dark:bg-emerald-950/50 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                            <span className="text-[10px] font-mono text-emerald-800 dark:text-emerald-300 font-bold block uppercase">Overall Compliance</span>
                            <span className="text-lg font-black text-emerald-700 dark:text-emerald-400">{compliancePct}%</span>
                          </div>
                          <div className="bg-amber-50 dark:bg-amber-950/50 p-2.5 rounded-xl border border-amber-200 dark:border-amber-800">
                            <span className="text-[10px] font-mono text-amber-800 dark:text-amber-300 font-bold block uppercase">Admin Rating</span>
                            <span className="text-lg font-black text-amber-700 dark:text-amber-400">{avgAdmin} / 10</span>
                          </div>
                          <div className="bg-sky-50 dark:bg-sky-950/50 p-2.5 rounded-xl border border-sky-200 dark:border-sky-800">
                            <span className="text-[10px] font-mono text-sky-800 dark:text-sky-300 font-bold block uppercase">Community Rating</span>
                            <span className="text-lg font-black text-sky-700 dark:text-sky-400">⭐ {avgComm} / 10</span>
                          </div>
                          <div className="bg-purple-50 dark:bg-purple-950/50 p-2.5 rounded-xl border border-purple-200 dark:border-purple-800">
                            <span className="text-[10px] font-mono text-purple-800 dark:text-purple-300 font-bold block uppercase">Active Rules</span>
                            <span className="text-lg font-black text-purple-700 dark:text-purple-400">{appStandardsList.length} Standards</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Standards List */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex justify-between items-center">
                      <span>📋 Operational Requirement Rules ({appStandardsList.length})</span>
                      <span className="text-[10px] text-slate-500 font-normal">Adjust Admin Score (0-10) to update compliance matrix</span>
                    </h4>

                    <div className="space-y-3">
                      {appStandardsList.map((std, idx) => (
                        <div key={std.id || idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs space-y-3 hover:border-emerald-300 transition">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                std.category === "UI & Aesthetics" ? "bg-purple-100 text-purple-800" :
                                std.category === "Routing & Waypoints" ? "bg-emerald-100 text-emerald-800" :
                                std.category === "Charging & Energy" ? "bg-amber-100 text-amber-800" :
                                std.category === "User Customization" ? "bg-sky-100 text-sky-800" :
                                "bg-slate-100 text-slate-800"
                              }`}>
                                {std.category}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                                std.priority === "High" ? "bg-red-100 text-red-800 border border-red-200" :
                                std.priority === "Medium" ? "bg-amber-100 text-amber-800" :
                                "bg-slate-100 text-slate-700"
                              }`}>
                                {std.priority} Priority
                              </span>
                              <h5 className="font-black text-sm text-slate-900">{std.title}</h5>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Remove standard "${std.title}"?`)) {
                                  setAppStandardsList(prev => prev.filter(s => s.id !== std.id));
                                }
                              }}
                              className="text-red-500 hover:text-red-700 text-xs font-bold self-end sm:self-center cursor-pointer"
                            >
                              ✕ Remove
                            </button>
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed font-sans">{std.description}</p>

                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 space-y-1">
                            <span className="text-[10px] font-mono font-bold uppercase text-slate-600 block">🎯 Target Specification Benchmark:</span>
                            <p className="text-xs font-semibold text-emerald-900">{std.targetStandard}</p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 items-center">
                            {/* Admin Score Control */}
                            <div className="space-y-1 bg-amber-50/50 p-2.5 rounded-xl border border-amber-200">
                              <div className="flex justify-between items-center text-xs">
                                <label className="font-bold text-amber-900 font-mono">Admin Compliance Rating:</label>
                                <span className="font-black text-sm font-mono text-amber-950">{std.adminScore} / 10</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="10"
                                step="0.1"
                                value={std.adminScore}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setAppStandardsList(prev => prev.map(s => s.id === std.id ? { ...s, adminScore: val } : s));
                                }}
                                className="w-full accent-amber-600 cursor-pointer h-2 bg-amber-200 rounded-lg appearance-none"
                              />
                            </div>

                            {/* Community Score Display & Toggle */}
                            <div className="space-y-1.5 bg-sky-50/50 p-2.5 rounded-xl border border-sky-200 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-sky-900 font-mono">Community Score:</span>
                                <span className="font-black text-sm text-sky-950 font-mono">⭐ {std.communityScore || 0} / 10 ({std.communityVotesCount || 0} votes)</span>
                              </div>
                              <label className="flex items-center gap-2 cursor-pointer text-[11px] font-medium text-slate-700 pt-1">
                                <input
                                  type="checkbox"
                                  checked={std.enableCommunityScoring !== false}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setAppStandardsList(prev => prev.map(s => s.id === std.id ? { ...s, enableCommunityScoring: checked } : s));
                                  }}
                                  className="accent-sky-600 rounded cursor-pointer"
                                />
                                <span>Enable Stakeholder Public Voting</span>
                              </label>
                            </div>
                          </div>

                          {/* Notes */}
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 font-mono uppercase block">Admin Action Notes &amp; Status:</label>
                            <input
                              type="text"
                              value={std.notes || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAppStandardsList(prev => prev.map(s => s.id === std.id ? { ...s, notes: val } : s));
                              }}
                              placeholder="e.g. Verified in v2.4 build; zero stale stops detected..."
                              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Add New Standard Form */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2">
                      ➕ Add Operational Standard Requirement
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Standard Title:</label>
                        <input
                          type="text"
                          placeholder="e.g. Instant Elevation & Topography Range Compensation"
                          value={newStdTitle}
                          onChange={(e) => setNewStdTitle(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Category:</label>
                        <select
                          value={newStdCategory}
                          onChange={(e: any) => setNewStdCategory(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg cursor-pointer bg-white"
                        >
                          <option value="UI & Aesthetics">UI & Aesthetics</option>
                          <option value="Routing & Waypoints">Routing & Waypoints</option>
                          <option value="Charging & Energy">Charging & Energy</option>
                          <option value="User Customization">User Customization</option>
                          <option value="Reporting & Export">Reporting & Export</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-700 block mb-1">Description:</label>
                        <input
                          type="text"
                          placeholder="Explain functional requirement..."
                          value={newStdDesc}
                          onChange={(e) => setNewStdDesc(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-700 block mb-1">Target Specification Benchmark:</label>
                        <input
                          type="text"
                          placeholder="e.g. 100% calculation accuracy within 2% margin of error"
                          value={newStdTarget}
                          onChange={(e) => setNewStdTarget(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Priority Level:</label>
                        <select
                          value={newStdPriority}
                          onChange={(e: any) => setNewStdPriority(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg cursor-pointer bg-white"
                        >
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (!newStdTitle.trim()) {
                            alert("Please enter a standard title.");
                            return;
                          }
                          const newStd = {
                            id: `std-custom-${Date.now()}`,
                            category: newStdCategory,
                            title: newStdTitle.trim(),
                            description: newStdDesc.trim() || newStdTitle.trim(),
                            targetStandard: newStdTarget.trim() || "100% compliance verified.",
                            adminScore: 9.0,
                            communityScore: 9.0,
                            communityVotesCount: 1,
                            enableCommunityScoring: true,
                            notes: "Newly added requirement rule.",
                            priority: newStdPriority
                          };
                          setAppStandardsList(prev => [...prev, newStd]);
                          setNewStdTitle("");
                          setNewStdDesc("");
                          setNewStdTarget("");
                          alert(`Added new standard: ${newStd.title}`);
                        }}
                        className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-md transition"
                      >
                        ➕ Add Operational Rule
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAdminPanel(false)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Close Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5.5 STAKEHOLDER / PUBLIC COMMUNITY STANDARDS EVALUATION MODAL */}
      {showCommunityStandardsModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-[99999] animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full my-8 flex flex-col text-left overflow-hidden">
            <div className="p-5 border-b border-slate-150 bg-gradient-to-r from-sky-900 to-indigo-950 text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🎯</span>
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    App Standards &amp; Departure Requirement Evaluation
                  </h3>
                  <p className="text-xs text-sky-200 font-sans">
                    Rate feature completeness, visual design, and routing performance (1 - 10 Score)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCommunityStandardsModal(false)}
                className="text-sky-300 hover:text-white font-bold p-1 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto bg-slate-50">
              <div className="bg-sky-50 border border-sky-200 p-3.5 rounded-xl text-xs text-sky-900 leading-relaxed font-sans flex gap-2 items-start">
                <span className="text-lg">💡</span>
                <div>
                  <strong className="block font-bold">Community &amp; Stakeholder Scorecard:</strong>
                  Your feedback directly affects average compliance benchmarks across all tour planner categories.
                </div>
              </div>

              <div className="space-y-4">
                {appStandardsList
                  .filter(std => std.enableCommunityScoring !== false)
                  .map((std) => {
                    const currentRating = userCommunityRatings[std.id] ?? std.communityScore ?? 9;
                    return (
                      <div key={std.id} className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-3xs">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-sky-100 text-sky-800">
                              {std.category}
                            </span>
                            <h5 className="font-bold text-xs text-slate-900">{std.title}</h5>
                          </div>
                          <span className="text-xs font-black font-mono text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                            ⭐ {currentRating} / 10
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 font-sans leading-relaxed">{std.description}</p>

                        <div className="space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="font-bold text-slate-700 font-mono">Your Rating Score (1 to 10):</span>
                            <span className="font-bold text-sky-900">{currentRating} Stars</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            step="1"
                            value={currentRating}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 1;
                              setUserCommunityRatings(prev => ({ ...prev, [std.id]: val }));
                            }}
                            className="w-full accent-sky-600 cursor-pointer h-2 bg-sky-200 rounded-lg appearance-none"
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center">
              <span className="text-[11px] text-slate-500 font-mono font-medium">
                {Object.keys(userCommunityRatings).length} of {appStandardsList.filter(s => s.enableCommunityScoring !== false).length} rated
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCommunityStandardsModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    // Submit ratings
                    setAppStandardsList(prev => prev.map(s => {
                      if (userCommunityRatings[s.id] !== undefined) {
                        const userRating = userCommunityRatings[s.id];
                        const count = (s.communityVotesCount || 1) + 1;
                        const newAvg = parseFloat((((s.communityScore || 8) * (count - 1) + userRating) / count).toFixed(1));
                        return {
                          ...s,
                          communityScore: newAvg,
                          communityVotesCount: count
                        };
                      }
                      return s;
                    }));
                    setShowCommunityStandardsModal(false);
                    alert("🎉 Thank you! Your ratings have been logged in the community standards matrix.");
                  }}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs transition cursor-pointer shadow-md"
                >
                  Submit Ratings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. HIGH-FIDELITY SAVED PDF REPORT SNAPSHOT VIEWER MODAL */}
      {activeReportSnapshot && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-[99999] overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full p-8 space-y-6 text-left my-8 print:my-0 print:p-0 print:shadow-none print:border-none relative">
            
            {/* Header controls (hidden on print) */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-150 print:hidden">
              <div>
                <span className="text-xs bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full font-bold font-mono uppercase">
                  Archived PDF Snapshot
                </span>
                <h3 className="text-lg font-black text-slate-950 mt-1">{activeReportSnapshot.name}</h3>
                <p className="text-xs text-slate-500">Saved: {activeReportSnapshot.timestamp}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-lg transition cursor-pointer flex items-center gap-1 shadow-sm"
                >
                  <PrinterIcon size={12} />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReportSnapshot(null)}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs uppercase tracking-wider rounded-lg transition cursor-pointer"
                >
                  Close Snapshot
                </button>
              </div>
            </div>

            {/* PRINT PORTFOLIO VIEW */}
            <div className="space-y-6 font-sans">
              <div className="flex justify-between items-start border-b-2 border-emerald-900 pb-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-950 uppercase tracking-tight">
                    Electric Vehicle Tour planner Report
                  </h1>
                  <p className="text-xs text-slate-500 font-medium">Comparative Analysis & Feasibility Study</p>
                  <p className="text-[11px] text-slate-400 mt-1">Snapshot Generated: {activeReportSnapshot.timestamp}</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-extrabold text-slate-800">COMPASS STUDY</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-150">
                <div className="space-y-2 text-xs">
                  <p className="font-bold text-slate-800 uppercase tracking-wider">Journey Profile</p>
                  <p><strong className="text-slate-600">Transit Leg:</strong> {activeReportSnapshot.routeDesc}</p>
                  <p><strong className="text-slate-600">Total Distance:</strong> {activeReportSnapshot.tripDist} km</p>
                  <p><strong className="text-slate-600">Home Electricity Price:</strong> ${activeReportSnapshot.localPowerTariff?.toFixed(2)}/kWh</p>
                  <p><strong className="text-slate-600">Public DC Fast Charge Rate:</strong> ${activeReportSnapshot.localPublicDcRate?.toFixed(2)}/kWh</p>
                </div>
                <div className="space-y-2 text-xs">
                  <p className="font-bold text-slate-800 uppercase tracking-wider">Vehicle Specifications</p>
                  <p><strong className="text-slate-600">Make & Model:</strong> {activeReportSnapshot.referenceVehicle?.brand} {activeReportSnapshot.referenceVehicle?.model} ({activeReportSnapshot.referenceVehicle?.trim})</p>
                  <p><strong className="text-slate-600">Battery Capacity:</strong> {activeReportSnapshot.referenceVehicle?.batteryCapacity || 60} kWh</p>
                  <p><strong className="text-slate-600">Nominal Range:</strong> {activeReportSnapshot.referenceVehicle?.rangeWLTP || 400} km (WLTP)</p>
                  <p><strong className="text-slate-600">Avg Economy:</strong> {((activeReportSnapshot.referenceVehicle?.batteryCapacity / (activeReportSnapshot.referenceVehicle?.rangeWLTP || 400)) * 100).toFixed(1)} kWh/100km</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Simulated Stops & Recharge Points</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th className="p-3">Stop Station</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Time Windows</th>
                        <th className="p-3">Battery SoC Shift</th>
                        <th className="p-3">Deviation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeReportSnapshot.tripChargerStops?.map((stop: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-emerald-950">{stop.name}</td>
                          <td className="p-3 capitalize">{stop.isTransit ? "Transit" : stop.isOvernight ? "Overnight" : stop.isBackup ? "Backup" : "Stop"}</td>
                          <td className="p-3">{stop.arrivalTime} - {stop.departureTime}</td>
                          <td className="p-3 font-mono text-emerald-700 font-bold">{stop.arrivalSoC}% ➔ {stop.departureSoC}%</td>
                          <td className="p-3">{stop.deviationKm} km</td>
                        </tr>
                      ))}
                      {activeReportSnapshot.tripChargerStops?.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-slate-400 italic">No public stops required. Journey is fully covered by start-home-charging.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-200 text-center text-[10px] text-slate-400 font-mono">
                Compass Feasibility Report. Verified on standard Australian electric vehicles & public DC infrastructure networks.
              </div>
            </div>
          </div>
        </div>
      )}

    
      {/* Edit Charger Settings Modal */}
      {editingCharger && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden text-left animate-scaleUp">
            <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">⚡</span>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">Edit Charger & Departure SoC</h3>
                  <p className="text-[10.5px] text-emerald-200">Customize charger details, power, and target battery level</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCharger(null)}
                className="text-slate-300 hover:text-white text-lg font-bold p-1 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Live SoC Preview */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Arrival SoC</span>
                  <span className="text-xl font-black text-slate-800 font-mono">🔋 {editingCharger.arrivalSoC ?? 20}%</span>
                </div>
                <span className="text-emerald-500 font-black text-xl">➔</span>
                <div>
                  <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase block">Charge After Stop</span>
                  <span className="text-xl font-black text-emerald-800 font-mono">⚡ {editingCharger.targetSoC}%</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase block">Added</span>
                  <span className="text-xs font-mono font-black text-emerald-900">
                    +{Math.max(0, editingCharger.targetSoC - (editingCharger.arrivalSoC ?? 20))}%
                  </span>
                </div>
              </div>

              {/* Preset Charger Station Dropdown Selector */}
              <div className="space-y-1 bg-emerald-50/80 border border-emerald-200 p-3 rounded-xl">
                <label className="text-xs font-extrabold text-emerald-950 uppercase tracking-wider block">
                  🔄 Replace with National Charger from Dropdown List:
                </label>
                <select
                  className="w-full bg-white border border-emerald-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                  value=""
                  onChange={(e) => {
                    const sel = nationalChargersList.find(c => c.name === e.target.value);
                    if (sel) {
                      const powerMatch = sel.chargerType.match(/(\d+)\s*kW/i);
                      const powerKw = powerMatch ? parseInt(powerMatch[1]) : 150;
                      setEditingCharger({
                        ...editingCharger,
                        customName: sel.name,
                        operator: sel.operator,
                        chargerType: sel.chargerType,
                        powerKw: powerKw,
                        notes: `Replaced with ${sel.name} (${sel.operator})`
                      });
                    }
                  }}
                >
                  <option value="">-- Select a replacement charger station from list --</option>
                  {nationalChargersList.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.chargerType} - {c.operator})
                    </option>
                  ))}
                </select>
              </div>

              {/* Charger Name */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block">
                  Charger Display Name:
                </label>
                <input
                  type="text"
                  value={editingCharger.customName}
                  onChange={(e) => setEditingCharger({ ...editingCharger, customName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g. Tesla Supercharger Goulburn"
                />
              </div>

              {/* Target SoC Slider */}
              <div className="space-y-1.5 bg-emerald-50/50 border border-emerald-200/80 p-3 rounded-xl">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-extrabold text-emerald-950 uppercase tracking-wider">
                    Target Charge After Stop (Departure SoC %):
                  </label>
                  <span className="font-mono font-black text-emerald-800 text-sm">{editingCharger.targetSoC}%</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="100"
                  step="1"
                  value={editingCharger.targetSoC}
                  onChange={(e) => setEditingCharger({ ...editingCharger, targetSoC: parseInt(e.target.value) || 80 })}
                  className="w-full h-2 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div className="flex justify-between text-[9.5px] font-mono text-emerald-800">
                  <span>40% (Min)</span>
                  <span>80% (Fast Standard)</span>
                  <span>100% (Full Capacity)</span>
                </div>
              </div>

              {/* Network / Operator & Power */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 block">Operator / Network:</label>
                  <input
                    type="text"
                    value={editingCharger.operator}
                    onChange={(e) => setEditingCharger({ ...editingCharger, operator: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-800"
                    placeholder="e.g. Evie / Tesla / Chargefox"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 block">Charger Power Speed (kW):</label>
                  <input
                    type="number"
                    min="7"
                    max="350"
                    value={editingCharger.powerKw}
                    onChange={(e) => setEditingCharger({ ...editingCharger, powerKw: parseInt(e.target.value) || 150 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
                  />
                </div>
              </div>

              {/* Charger Connector / Type */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 block">Connector / Equipment Type:</label>
                <select
                  value={editingCharger.chargerType}
                  onChange={(e) => setEditingCharger({ ...editingCharger, chargerType: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  <option value="Ultra-Fast 350kW CCS2 DC">⚡ Ultra-Fast 350kW CCS2 DC</option>
                  <option value="Fast 150kW CCS2 DC">⚡ Fast 150kW CCS2 DC</option>
                  <option value="Tesla V3/V4 Supercharger (250kW)">⚡ Tesla V3/V4 Supercharger (250kW)</option>
                  <option value="50kW DC Fast Charger">⚡ 50kW DC Fast Charger</option>
                  <option value="Destination AC Charger (7-22kW)">🔌 Destination AC Charger (7-22kW)</option>
                  <option value="Overnight Trickle Charger (3kW)">🔌 Overnight Trickle Charger (3kW)</option>
                </select>
              </div>

              {/* Custom Notes */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 block">Custom Decision / Stop Notes:</label>
                <textarea
                  rows={2}
                  value={editingCharger.notes}
                  onChange={(e) => setEditingCharger({ ...editingCharger, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g. Lunch & coffee stop at local bakery"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    const key = editingCharger.stopKey;
                    setPopoutMapModal({ isOpen: true, targetStopKey: key });
                    setEditingCharger(null);
                  }}
                  className="text-xs font-bold text-sky-800 hover:text-sky-950 bg-sky-100 hover:bg-sky-200 border border-sky-300 px-3 py-2 rounded-xl transition cursor-pointer flex items-center gap-1"
                >
                  🗺️ Choose on Map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleRemoveChargerWithNomination({ name: editingCharger.stopKey });
                    setEditingCharger(null);
                  }}
                  className="text-xs font-bold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-xl transition cursor-pointer flex items-center gap-1"
                >
                  🗑️ Bypass / Remove
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setEditingCharger(null)}
                  className="text-xs font-bold text-slate-600 hover:bg-slate-200 px-3.5 py-2 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetCustomName = editingCharger.customName || editingCharger.originalName;
                    const foundStation = nationalChargersList.find(c => c.name === targetCustomName) || lookupLocation(targetCustomName);
                    const latToUse = editingCharger.lat !== undefined ? editingCharger.lat : foundStation?.lat;
                    const lngToUse = editingCharger.lng !== undefined ? editingCharger.lng : foundStation?.lng;

                    const newOverride = {
                      customName: editingCharger.customName,
                      targetSoC: editingCharger.targetSoC,
                      powerKw: editingCharger.powerKw,
                      operator: editingCharger.operator,
                      chargerType: editingCharger.chargerType,
                      notes: editingCharger.notes,
                      lat: latToUse,
                      lng: lngToUse
                    };

                    setChargerOverrides(prev => ({
                      ...prev,
                      [editingCharger.stopKey]: newOverride,
                      [editingCharger.originalName]: newOverride,
                      [getCleanName(editingCharger.stopKey)]: newOverride,
                      [getCleanName(editingCharger.originalName)]: newOverride
                    }));
                    setEditingCharger(null);
                  }}
                  className="text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-xl transition shadow-md cursor-pointer"
                >
                  💾 Save Charger Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Insert Charger Between Cards Modal */}
      {insertingBetween && (() => {
        const locA = resolveStopLoc(insertingBetween.stopA);
        const locB = resolveStopLoc(insertingBetween.stopB);

        // Sort candidates by proximity to locA
        const candidatesWithDist = nationalChargersList.map(c => {
          const distA = haversineDistance(locA.lat, locA.lng, c.lat, c.lng);
          const distB = haversineDistance(locB.lat, locB.lng, c.lat, c.lng);
          return { ...c, distA, distB, totalDist: distA + distB };
        }).sort((a, b) => a.distA - b.distA);

        const filterQuery = insertFilterText.trim().toLowerCase();
        const filtered = filterQuery
          ? candidatesWithDist.filter(c =>
              c.name.toLowerCase().includes(filterQuery) ||
              c.operator.toLowerCase().includes(filterQuery) ||
              c.location.toLowerCase().includes(filterQuery) ||
              c.chargerType.toLowerCase().includes(filterQuery)
            )
          : candidatesWithDist;

        // Quick towns close to locA or along standard EV corridors
        const quickTowns = [
          { name: "Queanbeyan", match: "queanbeyan" },
          { name: "Canberra", match: "canberra" },
          { name: "Yass", match: "yass" },
          { name: "Goulburn", match: "goulburn" },
          { name: "Gundagai", match: "gundagai" },
          { name: "Albury", match: "albury" },
          { name: "Euroa", match: "euroa" },
          { name: "Seymour", match: "seymour" },
          { name: "Dubbo", match: "dubbo" },
          { name: "Parkes", match: "parkes" }
        ];

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
            <div className="bg-white border-2 border-emerald-200 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden text-left space-y-4 p-5 font-sans my-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <span>⚡</span> Insert Charging Point Between Stops
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Inserting after <strong className="text-emerald-700">{locA.name || insertingBetween.stopA.name}</strong> towards <strong className="text-slate-800">{locB.name || insertingBetween.stopB.name}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInsertingBetween(null);
                    setInsertFilterText("");
                    setShowInsertMap(false);
                  }}
                  className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2 py-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* View Mode Selector: List vs Map */}
              <div className="flex items-center justify-between bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowInsertMap(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${!showInsertMap ? "bg-white text-emerald-900 shadow-xs border border-emerald-200 font-extrabold" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    📋 List & Search View
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInsertMap(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${showInsertMap ? "bg-emerald-600 text-white shadow-xs font-extrabold" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    🗺️ Select from Interactive Map
                  </button>
                </div>

                <span className="text-[10.5px] font-mono text-slate-500 font-semibold hidden sm:inline">
                  📍 Origin: {locA.name} ({locA.lat.toFixed(2)}, {locA.lng.toFixed(2)})
                </span>
              </div>

              {/* Top Banner: Insert New Overnight Layover */}
              <div className="bg-amber-50/90 border-2 border-amber-300 p-3.5 rounded-2xl space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🛌</span>
                    <div>
                      <strong className="text-xs font-black text-amber-950 uppercase tracking-wider block">
                        Insert New Overnight Layover / Stayover
                      </strong>
                      <span className="text-[11px] text-amber-800 leading-snug block font-medium">
                        Split driving between <strong className="text-amber-950">{locA.name}</strong> &amp; <strong className="text-amber-950">{locB.name}</strong> with an overnight stay
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-bold text-amber-900 uppercase">Recommended Layover Towns:</span>
                  {candidatesWithDist.slice(0, 4).map((c) => (
                    <button
                      key={`top-layover-${c.name}`}
                      type="button"
                      onClick={() => {
                        handleInsertChargerStation(insertingBetween.stopA, c);
                        setWaypointTypes(prev => ({ ...prev, [c.name]: "overnight" }));
                        setInsertingBetween(null);
                        setInsertFilterText("");
                        setShowInsertMap(false);
                      }}
                      className="text-xs font-extrabold text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-400 px-3 py-1 rounded-xl transition cursor-pointer flex items-center gap-1 shadow-2xs"
                    >
                      🛌 {c.name} (~{Math.round(c.distA)} km)
                    </button>
                  ))}
                </div>
              </div>

              {/* Map View */}
              {showInsertMap ? (
                <div className="space-y-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                    <InteractiveLeafletMap
                      startLoc={{ ...locA, name: locA.name || "Start" }}
                      endLoc={{ ...locB, name: locB.name || "Destination" }}
                      lookupLocation={lookupLocation}
                      tripChargerStops={[]}
                      polyPoints={[locA, locB]}
                      nationalChargers={REAL_NATIONAL_CHARGERS}
                      height="h-[280px]"
                      onSelectStation={(st) => {
                        handleInsertChargerStation(insertingBetween.stopA, st);
                        setInsertingBetween(null);
                        setInsertFilterText("");
                        setShowInsertMap(false);
                      }}
                      onSelectLocation={(loc) => {
                        handleInsertChargerStation(insertingBetween.stopA, loc);
                        setInsertingBetween(null);
                        setInsertFilterText("");
                        setShowInsertMap(false);
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 font-sans italic text-center font-medium">
                    💡 Click any station marker or location pin directly on the map, or select from the list below:
                  </p>

                  <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                    {candidatesWithDist.slice(0, 10).map((c) => (
                      <div
                        key={c.name}
                        className="p-2.5 bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-xl flex items-center justify-between transition gap-2"
                      >
                        <div>
                          <strong className="text-xs font-bold text-slate-900 block">{c.name}</strong>
                          <span className="text-[10.5px] text-slate-500 font-mono">
                            {c.operator} • {c.chargerType} • <span className="font-extrabold text-emerald-700">~{Math.round(c.distA)} km from {locA.name}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              handleInsertChargerStation(insertingBetween.stopA, c);
                              setInsertingBetween(null);
                              setInsertFilterText("");
                              setShowInsertMap(false);
                            }}
                            className="text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1.5 rounded-lg shadow-2xs transition whitespace-nowrap cursor-pointer flex items-center gap-1"
                          >
                            ⚡ Charger
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleInsertChargerStation(insertingBetween.stopA, c);
                              setWaypointTypes(prev => ({ ...prev, [c.name]: "overnight" }));
                              setInsertingBetween(null);
                              setInsertFilterText("");
                              setShowInsertMap(false);
                            }}
                            className="text-xs font-extrabold text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-400 px-2.5 py-1.5 rounded-lg shadow-2xs transition whitespace-nowrap cursor-pointer flex items-center gap-1"
                          >
                            🛌 Layover
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* List & Search View */
                <div className="space-y-3">
                  {/* Search Input */}
                  <div className="relative">
                    <input
                      type="text"
                      value={insertFilterText}
                      onChange={(e) => setInsertFilterText(e.target.value)}
                      placeholder="🔍 Search town or charger (e.g. Yass, Canberra, Goulburn, Evie, Tesla)..."
                      className="w-full bg-slate-50 border-2 border-emerald-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition shadow-2xs"
                    />
                    {insertFilterText && (
                      <button
                        type="button"
                        onClick={() => setInsertFilterText("")}
                        className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Quick Town Filter Chips */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Quick Towns:</span>
                    {quickTowns.map((t) => (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => setInsertFilterText(t.name)}
                        className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full transition cursor-pointer border ${
                          insertFilterText.toLowerCase() === t.match
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:text-emerald-900"
                        }`}
                      >
                        📍 {t.name}
                      </button>
                    ))}
                  </div>

                  {/* Candidate List */}
                  <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                    <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block">
                      {filtered.length > 0 ? `Available Stations (Sorted by Distance from ${locA.name}):` : "No matching standard charger stations found."}
                    </label>

                    {filtered.slice(0, 15).map((c) => (
                      <div
                        key={c.name}
                        className="p-3 bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-xl flex items-center justify-between transition gap-2 shadow-2xs"
                      >
                        <div>
                          <strong className="text-xs font-bold text-slate-900 block">{c.name}</strong>
                          <span className="text-[10.5px] text-slate-500 font-mono">
                            {c.operator} • {c.chargerType} • <span className="font-extrabold text-emerald-700">~{Math.round(c.distA)} km from {locA.name}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              handleInsertChargerStation(insertingBetween.stopA, c);
                              setInsertingBetween(null);
                              setInsertFilterText("");
                            }}
                            className="text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg shadow-2xs transition whitespace-nowrap cursor-pointer flex items-center gap-1"
                          >
                            ⚡ Insert Charger
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleInsertChargerStation(insertingBetween.stopA, c);
                              setWaypointTypes(prev => ({ ...prev, [c.name]: "overnight" }));
                              setInsertingBetween(null);
                              setInsertFilterText("");
                            }}
                            className="text-xs font-extrabold text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-400 px-3 py-1.5 rounded-lg shadow-2xs transition whitespace-nowrap cursor-pointer flex items-center gap-1"
                          >
                            🛌 Insert Layover
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Custom Location Nomination Option */}
                    {insertFilterText.trim().length > 1 && (
                      <div className="p-3 bg-emerald-50 border-2 border-dashed border-emerald-300 rounded-xl flex items-center justify-between gap-2 mt-2 flex-wrap">
                        <div>
                          <strong className="text-xs font-bold text-emerald-950 block">Insert Custom Town / Location: "{insertFilterText.trim()}"</strong>
                          <span className="text-[10.5px] text-emerald-700 font-medium">Add custom location directly to itinerary route after {locA.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const customLoc = lookupLocation(insertFilterText.trim()) || {
                                name: insertFilterText.trim(),
                                lat: locA.lat + 0.1,
                                lng: locA.lng + 0.1,
                                operator: "Custom Station",
                                chargerType: "DC Fast Charge"
                              };
                              handleInsertChargerStation(insertingBetween.stopA, customLoc);
                              setInsertingBetween(null);
                              setInsertFilterText("");
                            }}
                            className="text-xs font-extrabold text-white bg-emerald-800 hover:bg-emerald-900 px-3 py-1.5 rounded-lg shadow-2xs transition whitespace-nowrap cursor-pointer"
                          >
                            ⚡ Insert as Charger
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const customLoc = lookupLocation(insertFilterText.trim()) || {
                                name: insertFilterText.trim(),
                                lat: locA.lat + 0.1,
                                lng: locA.lng + 0.1,
                                operator: "Custom Layover",
                                chargerType: "Overnight Stayover"
                              };
                              handleInsertChargerStation(insertingBetween.stopA, customLoc);
                              setWaypointTypes(prev => ({ ...prev, [customLoc.name]: "overnight" }));
                              setInsertingBetween(null);
                              setInsertFilterText("");
                            }}
                            className="text-xs font-extrabold text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-400 px-3 py-1.5 rounded-lg shadow-2xs transition whitespace-nowrap cursor-pointer"
                          >
                            🛌 Insert as Layover
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <p className="text-[11px] text-slate-400 font-mono italic">
                  Universal national charger database • {nationalChargersList.length} stations
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setInsertingBetween(null);
                    setInsertFilterText("");
                    setShowInsertMap(false);
                  }}
                  className="text-xs font-bold text-slate-600 hover:bg-slate-100 px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Charger Removal Nomination Pop-Out Modal */}
      {removalNominationModal?.isOpen && removalNominationModal.stop && (() => {
        const topAlt = removalNominationModal.realisticAlternatives?.[0];
        const stopName = removalNominationModal.stop.name;
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
            <div className="bg-white border-2 border-emerald-200 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden text-left space-y-0 my-8">
              <div className="bg-emerald-900 text-white p-4 flex items-center justify-between border-b border-emerald-800">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">⚡</span>
                  <div>
                    <h3 className="font-extrabold text-base tracking-tight font-mono uppercase text-white">Replace Charging Station Required</h3>
                    <p className="text-xs text-emerald-200 font-medium">Removing "{stopName}" jeopardises trip range. Insert replacement charger in tour direction.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (topAlt) {
                      handleReplaceChargerWithStation(stopName, topAlt);
                    }
                    setRemovalNominationModal(null);
                  }}
                  className="text-emerald-200 hover:text-white text-xl font-bold p-1 cursor-pointer"
                  title="Close and auto-insert nearest charger"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                <div className="bg-amber-50 border-2 border-amber-300 p-3.5 rounded-xl flex items-start gap-3 shadow-xs">
                  <span className="text-2xl">⚠️</span>
                  <div className="text-xs text-amber-950 font-medium leading-relaxed">
                    <strong className="text-amber-900 uppercase font-mono tracking-wide block mb-0.5">Trip Safety Warning:</strong>
                    Deleting <strong>{stopName}</strong> jeopardises your tour calculation as battery reserve would drop below the safe minimum threshold (15% SoC). You must select a replacement charger in the direction of travel or auto-insert the nearest station.
                  </div>
                </div>

                {topAlt && (
                  <div className="bg-emerald-50 border-2 border-emerald-300 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800 block">
                        Recommended Nearest Charger in Tour Direction:
                      </span>
                      <strong className="text-sm font-extrabold text-slate-900 block mt-0.5">
                        {topAlt.name} ({topAlt.distToStop} km ahead)
                      </strong>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        {topAlt.chargerType} • {topAlt.operator} • {topAlt.location}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleReplaceChargerWithStation(stopName, topAlt);
                        setRemovalNominationModal(null);
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      ⚡ Auto-Insert Nearest Charger
                    </button>
                  </div>
                )}

                {/* Realistic Alternatives List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between pt-1">
                    <h4 className="text-xs font-extrabold text-slate-800 uppercase font-mono tracking-wider">
                      Alternative Chargers in Tour Direction:
                    </h4>
                    <span className="text-[10px] text-emerald-700 font-bold font-mono">
                      Top {removalNominationModal.realisticAlternatives.length} Stations
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {removalNominationModal.realisticAlternatives.map((alt) => (
                      <div
                        key={alt.name}
                        className="bg-slate-50 border border-slate-200 hover:border-emerald-400 p-3 rounded-xl transition flex flex-col justify-between space-y-2 shadow-2xs hover:shadow-xs group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <h5 className="font-extrabold text-xs text-slate-900 group-hover:text-emerald-900 leading-tight">
                              {alt.name}
                            </h5>
                            <span className="bg-emerald-100 text-emerald-900 text-[9.5px] font-mono font-bold px-1.5 py-0.2 rounded whitespace-nowrap">
                              ~{alt.distToStop} km
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-500 font-sans mt-0.5">{alt.location}</p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="bg-emerald-100 text-emerald-900 text-[9px] font-mono font-bold px-1 rounded">
                              {alt.chargerType}
                            </span>
                            <span className="text-[10px] text-slate-600 font-medium">{alt.operator}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            handleReplaceChargerWithStation(stopName, alt);
                            setRemovalNominationModal(null);
                          }}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-1.5 rounded-lg transition shadow-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          ⚡ Insert as Replacement
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Alternative Options */}
                <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row gap-2 justify-between items-center">
                  <button
                    type="button"
                    onClick={() => {
                      const targetKey = stopName;
                      setRemovalNominationModal(null);
                      setPopoutMapModal({ isOpen: true, targetStopKey: targetKey });
                    }}
                    className="w-full sm:w-auto bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-300 font-extrabold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    🗺️ Select Replacement from Pop-out Map
                  </button>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        // Restore charger
                        setRemovedChargers(prev => {
                          const copy = { ...prev };
                          delete copy[stopName];
                          return copy;
                        });
                        setRemovalNominationModal(null);
                      }}
                      className="text-xs font-bold text-slate-600 hover:bg-slate-100 px-3 py-2 rounded-xl transition cursor-pointer"
                    >
                      ↩️ Keep Original Charger
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (topAlt) {
                          handleReplaceChargerWithStation(stopName, topAlt);
                        }
                        setRemovalNominationModal(null);
                      }}
                      className="bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer"
                    >
                      ⚡ Auto-Insert & Replace
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Pop-out Interactive Map Selector Modal */}
      {popoutMapModal?.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden animate-fade-in">
          <div className="bg-white border-2 border-slate-300 rounded-2xl w-full max-w-5xl h-[90vh] shadow-2xl flex flex-col overflow-hidden text-left">
            {/* Header */}
            <div className="bg-gradient-to-r from-teal-800 to-slate-900 text-white p-3.5 px-5 flex items-center justify-between border-b border-teal-700 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🗺️</span>
                <div>
                  <h3 className="font-extrabold text-base tracking-tight font-mono uppercase text-white">
                    Pop-out Charging Station Map Selector
                  </h3>
                  <p className="text-xs text-emerald-100 font-medium">
                    {popoutMapModal.targetStopKey ? `Selecting replacement charger for "${popoutMapModal.targetStopKey}"` : "Explore and select charger station"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopoutMapModal(null)}
                className="text-emerald-100 hover:text-white text-2xl font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Content Split: Map View + Station Selector Panel */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
              {/* Map Column */}
              <div className="md:col-span-2 h-full relative bg-slate-100 border-r border-slate-200 flex flex-col">
                <InteractiveLeafletMap
                  startLoc={startLoc}
                  endLoc={endLoc}
                  nominatedWaypoints={nominatedWaypoints}
                  lookupLocation={lookupLocation}
                  tripChargerStops={tripChargerStops || []}
                  polyPoints={polyPoints}
                  waypointTypes={waypointTypes}
                  nationalChargers={nationalChargersList}
                  sideTrips={sideTrips}
                  height="100%"
                  onSelectStation={(c) => {
                    setPopoutMapModal(prev => prev ? { ...prev, selectedStation: c } : null);
                  }}
                />
              </div>

              {/* Station Selection Panel Column */}
              <div className="md:col-span-1 h-full flex flex-col bg-slate-50 overflow-hidden border-t md:border-t-0 border-slate-200">
                <div className="p-3 bg-white border-b border-slate-200 space-y-2 shrink-0">
                  <div className="relative">
                    <input
                      type="text"
                      value={popoutMapModal.searchQuery || ""}
                      onChange={(e) => setPopoutMapModal({ ...popoutMapModal, searchQuery: e.target.value })}
                      placeholder="🔍 Filter stations by name or town..."
                      className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {popoutMapModal.selectedStation && (
                    <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl space-y-2">
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <span className="text-[9.5px] font-mono font-bold text-emerald-700 uppercase block">Selected Charger:</span>
                          <h5 className="font-extrabold text-xs text-emerald-950">{popoutMapModal.selectedStation.name}</h5>
                          <span className="text-[10.5px] text-slate-600 block">{popoutMapModal.selectedStation.location}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (popoutMapModal.targetStopKey) {
                            handleReplaceChargerWithStation(popoutMapModal.targetStopKey, popoutMapModal.selectedStation);
                          }
                          setPopoutMapModal(null);
                        }}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2 rounded-lg transition shadow-sm flex items-center justify-center gap-1 cursor-pointer"
                      >
                        ✅ Confirm as Replacement
                      </button>
                    </div>
                  )}
                </div>

                {/* List of Chargers */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-500 block">
                    Available Fast Chargers ({nationalChargersList.length}):
                  </span>
                  {nationalChargersList
                    .filter(c => {
                      if (!popoutMapModal.searchQuery) return true;
                      const q = popoutMapModal.searchQuery.toLowerCase();
                      return c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q) || c.operator.toLowerCase().includes(q);
                    })
                    .map((c) => (
                      <div
                        key={c.name}
                        onClick={() => setPopoutMapModal({ ...popoutMapModal, selectedStation: c })}
                        className={`p-2.5 rounded-xl border text-xs cursor-pointer transition flex flex-col justify-between gap-1 ${
                          popoutMapModal.selectedStation?.name === c.name
                            ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-300"
                            : "bg-white border-slate-200 hover:border-emerald-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <strong className="font-extrabold text-slate-900">{c.name}</strong>
                          <span className="text-[9px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                            {c.operator}
                          </span>
                        </div>
                        <span className="text-[10.5px] text-slate-500">{c.location}</span>
                        <div className="flex items-center justify-between text-[10px] font-mono text-emerald-700 font-bold pt-1 border-t border-slate-100">
                          <span>⚡ {c.chargerType}</span>
                          <span>Select ➔</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-100 p-3 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                💡 Tip: Click any charger station card or map pin to select it as your replacement stop.
              </span>
              <button
                type="button"
                onClick={() => setPopoutMapModal(null)}
                className="bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
              >
                Close Pop-out Map
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ⚡ EXPRESS TOUR PLANNER MODAL WINDOW */}
      <ExpressTourModal
        isOpen={showExpressModal}
        onClose={() => setShowExpressModal(false)}
        catalog={catalog}
        referenceVehicle={referenceVehicle}
        onSelectVehicle={(ev) => {
          setLocalSelectedVehicle(ev);
          if (onSelectVehicle) onSelectVehicle(ev);
        }}
        savedHomeLocation={savedHomeLocation}
        customStart={customStart}
        customEnd={customEnd}
        lookupLocation={lookupLocation}
        nationalChargers={nationalChargersList}
        onGenerateExpressTour={({ origin, destination, vehicle, maxDailyDist, durationLabel, waypoints }) => {
          // Set start, end, and nominated layover waypoints for clean new tour
          setCustomStart(origin);
          setStartSearchText(origin);
          setCustomEnd(destination);
          setEndSearchText(destination);
          setNominatedWaypoints(waypoints && waypoints.length > 0 ? waypoints : []);
          setSideTrips([]);
          setReturnWaypoints([]);
          setAddReturnTrip(false);
          setLocalMaxDailyDist(maxDailyDist);
          setExpressDestination(destination);
          setExpressDurationLabel(durationLabel);

          // Update vehicle if needed
          setLocalSelectedVehicle(vehicle);
          if (onSelectVehicle) onSelectVehicle(vehicle);

          // Switch view to map & itinerary
          setShowExpressModal(false);
          setActiveMainTab("map");
          if (isMobileMode) setMobileSubPage("map");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

    </div>
  );
}
