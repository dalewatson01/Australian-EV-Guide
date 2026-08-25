import React, { useEffect, useRef, useState } from "react";
import { getChargerReliability } from "../utils/chargerReliability";

interface LatLng {
  lat: number;
  lng: number;
  name?: string;
}

interface ChargerStop {
  lat: number;
  lng: number;
  name: string;
  isBackup?: boolean;
  isDestination?: boolean;
}

interface InteractiveLeafletMapProps {
  startLoc: (LatLng & { name: string }) | null;
  endLoc: (LatLng & { name: string }) | null;
  nominatedWaypoints?: string[];
  lookupLocation: (name: string) => (LatLng & { name: string; isGenerated?: boolean }) | null;
  tripChargerStops: ChargerStop[];
  polyPoints: { lat: number; lng: number; name?: string; isReturn?: boolean }[];
  waypointTypes?: Record<string, "transit" | "overnight" | "charger" | "backup">;
  nationalChargers?: any[];
  sideTrips?: any[];
  height?: string;
  onSelectStation?: (station: any) => void;
  onSelectLocation?: (loc: { lat: number; lng: number; name: string }) => void;
  initialInAppNavMode?: boolean;
}

export default function InteractiveLeafletMap({
  startLoc,
  endLoc,
  nominatedWaypoints = [],
  lookupLocation,
  tripChargerStops,
  polyPoints,
  waypointTypes,
  nationalChargers = [],
  sideTrips = [],
  height = "h-[480px]",
  onSelectStation,
  onSelectLocation,
  initialInAppNavMode = false
}: InteractiveLeafletMapProps) {
  const [isLeafletReady, setIsLeafletReady] = useState<boolean>(false);
  const [outboundRoadPath, setOutboundRoadPath] = useState<{ lat: number; lng: number }[]>([]);
  const [returnRoadPath, setReturnRoadPath] = useState<{ lat: number; lng: number }[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const returnPolylineRef = useRef<any>(null);

  const [reliabilityFilter, setReliabilityFilter] = useState<string>("all");
  const [showAllStations, setShowAllStations] = useState<boolean>(() => !!onSelectStation);
  const [sideTripRoadPaths, setSideTripRoadPaths] = useState<Record<string, { lat: number; lng: number }[]>>({});

  // LIVE IN-APP REAL-TIME NAVIGATION STATE
  const [isNavigating, setIsNavigating] = useState<boolean>(initialInAppNavMode);
  const [isNavPlaying, setIsNavPlaying] = useState<boolean>(true);
  const [navPointIndex, setNavPointIndex] = useState<number>(0);
  const [simSpeedMultiplier, setSimSpeedMultiplier] = useState<number>(10);
  const [voiceGuidance, setVoiceGuidance] = useState<boolean>(true);
  const [useDeviceGps, setUseDeviceGps] = useState<boolean>(true);
  const [realGpsPos, setRealGpsPos] = useState<{ lat: number; lng: number; speed?: number; heading?: number } | null>(null);
  const [isPopoutNavOpen, setIsPopoutNavOpen] = useState<boolean>(false);
  const [liveNavOrigin, setLiveNavOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [dynamicNavRoadPath, setDynamicNavRoadPath] = useState<{ lat: number; lng: number }[]>([]);
  const [isNightHud, setIsNightHud] = useState<boolean>(false);
  const [is3DTilted, setIs3DTilted] = useState<boolean>(false);
  const [showCarPlayGuide, setShowCarPlayGuide] = useState<boolean>(false);

  const carMarkerRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const lastSpokenMsgRef = useRef<string>("");

  const outboundPoints = React.useMemo(() => {
    if (!polyPoints || polyPoints.length < 2) return [];
    const firstReturnIdx = polyPoints.findIndex((p) => p.isReturn === true);
    if (firstReturnIdx === -1) {
      return polyPoints;
    }
    return polyPoints.slice(0, Math.max(1, firstReturnIdx));
  }, [polyPoints]);

  const returnPoints = React.useMemo(() => {
    if (!polyPoints || polyPoints.length < 2) return [];
    const firstReturnIdx = polyPoints.findIndex((p) => p.isReturn === true);
    if (firstReturnIdx === -1) {
      return [];
    }
    const startIdx = Math.max(0, firstReturnIdx - 1);
    return polyPoints.slice(startIdx);
  }, [polyPoints]);

  useEffect(() => {
    if (!outboundPoints || outboundPoints.length < 2) {
      setOutboundRoadPath((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const filtered = outboundPoints.filter((p, i, self) =>
      i === 0 || p.lat !== self[i - 1].lat || p.lng !== self[i - 1].lng
    );

    if (filtered.length < 2) {
      setOutboundRoadPath((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const coordStr = filtered.map(p => `${p.lng},${p.lat}`).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

    let active = true;
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (!active) return;
        if (data && data.routes && data.routes[0] && data.routes[0].geometry) {
          const coords = data.routes[0].geometry.coordinates.map((c: any) => ({
            lat: c[1],
            lng: c[0]
          }));
          setOutboundRoadPath(coords);
        } else {
          setOutboundRoadPath((prev) => (prev.length === 0 ? prev : []));
        }
      })
      .catch(() => {
        if (active) setOutboundRoadPath((prev) => (prev.length === 0 ? prev : []));
      });

    return () => {
      active = false;
    };
  }, [outboundPoints]);

  useEffect(() => {
    if (!returnPoints || returnPoints.length < 2) {
      setReturnRoadPath((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const filtered = returnPoints.filter((p, i, self) =>
      i === 0 || p.lat !== self[i - 1].lat || p.lng !== self[i - 1].lng
    );

    if (filtered.length < 2) {
      setReturnRoadPath((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const coordStr = filtered.map(p => `${p.lng},${p.lat}`).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

    let active = true;
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (!active) return;
        if (data && data.routes && data.routes[0] && data.routes[0].geometry) {
          const coords = data.routes[0].geometry.coordinates.map((c: any) => ({
            lat: c[1],
            lng: c[0]
          }));
          setReturnRoadPath(coords);
        } else {
          setReturnRoadPath((prev) => (prev.length === 0 ? prev : []));
        }
      })
      .catch(() => {
        if (active) setReturnRoadPath((prev) => (prev.length === 0 ? prev : []));
      });

    return () => {
      active = false;
    };
  }, [returnPoints]);

  // Helper distance calculation
  const getNavDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Build unified nav road path points
  const navRoadPath = React.useMemo(() => {
    if (isNavigating && dynamicNavRoadPath.length > 5) {
      return dynamicNavRoadPath;
    }
    if (outboundRoadPath && outboundRoadPath.length > 5) {
      return outboundRoadPath;
    }
    // Fallback: interpolate points between polyPoints or start/charger/end locations
    const raw: { lat: number; lng: number; name?: string }[] = [];
    const activeOrigin = liveNavOrigin || (startLoc ? { lat: startLoc.lat, lng: startLoc.lng } : null);
    if (activeOrigin) raw.push({ lat: activeOrigin.lat, lng: activeOrigin.lng, name: "Current GPS" });
    tripChargerStops.forEach(s => raw.push({ lat: s.lat, lng: s.lng, name: s.name }));
    if (endLoc) raw.push({ lat: endLoc.lat, lng: endLoc.lng, name: endLoc.name });

    if (raw.length < 2) return [];

    const dense: { lat: number; lng: number; name?: string }[] = [];
    for (let i = 0; i < raw.length - 1; i++) {
      const p1 = raw[i];
      const p2 = raw[i + 1];
      const dist = getNavDistance(p1.lat, p1.lng, p2.lat, p2.lng);
      const steps = Math.max(10, Math.round(dist / 2)); // 1 point per ~2 km
      for (let s = 0; s <= steps; s++) {
        const ratio = s / steps;
        dense.push({
          lat: p1.lat + (p2.lat - p1.lat) * ratio,
          lng: p1.lng + (p2.lng - p1.lng) * ratio,
          name: s === steps ? p2.name : p1.name
        });
      }
    }
    return dense;
  }, [isNavigating, dynamicNavRoadPath, outboundRoadPath, liveNavOrigin, startLoc, tripChargerStops, endLoc]);

  // Total route distance along navRoadPath
  const totalNavKm = React.useMemo(() => {
    if (navRoadPath.length < 2) return 1;
    let sum = 0;
    for (let i = 0; i < navRoadPath.length - 1; i++) {
      sum += getNavDistance(navRoadPath[i].lat, navRoadPath[i].lng, navRoadPath[i + 1].lat, navRoadPath[i + 1].lng);
    }
    return Math.max(1, sum);
  }, [navRoadPath]);

  // Current car position
  const currentCarPos = React.useMemo(() => {
    if (useDeviceGps && realGpsPos) {
      return { lat: realGpsPos.lat, lng: realGpsPos.lng };
    }
    if (navRoadPath.length === 0) {
      return liveNavOrigin || (startLoc ? { lat: startLoc.lat, lng: startLoc.lng } : { lat: -31.95, lng: 115.86 });
    }
    const idx = Math.min(navRoadPath.length - 1, Math.max(0, navPointIndex));
    return navRoadPath[idx];
  }, [useDeviceGps, realGpsPos, navRoadPath, navPointIndex, startLoc, liveNavOrigin]);

  // Calculate distance traveled and remaining
  const { distTraveledKm, distRemainingKm, nextWaypointInfo, simSoC } = React.useMemo(() => {
    if (navRoadPath.length < 2) {
      return { distTraveledKm: 0, distRemainingKm: 0, nextWaypointInfo: { name: endLoc?.name || "Destination", dist: 0, type: "destination" }, simSoC: 90 };
    }

    const safeIdx = Math.min(navRoadPath.length - 1, Math.max(0, navPointIndex));
    let traveled = 0;
    for (let i = 0; i < safeIdx; i++) {
      traveled += getNavDistance(navRoadPath[i].lat, navRoadPath[i].lng, navRoadPath[i + 1].lat, navRoadPath[i + 1].lng);
    }
    const remaining = Math.max(0, totalNavKm - traveled);

    // Find next upcoming charger/waypoint stop
    const currentPos = navRoadPath[safeIdx];
    let closestUpcoming = { name: endLoc?.name || "Destination", dist: remaining, type: "destination" };
    let minUpcomingDist = 999999;

    const allStops = [
      ...tripChargerStops.map(s => ({ name: s.name, lat: s.lat, lng: s.lng, type: "charger" })),
      ...nominatedWaypoints.map(w => {
        const loc = lookupLocation(w);
        return loc ? { name: loc.name, lat: loc.lat, lng: loc.lng, type: "waypoint" } : null;
      }).filter(Boolean) as any[],
      { name: endLoc?.name || "Destination", lat: endLoc?.lat || 0, lng: endLoc?.lng || 0, type: "destination" }
    ];

    allStops.forEach(st => {
      const d = getNavDistance(currentPos.lat, currentPos.lng, st.lat, st.lng);
      if (d > 0.3 && d < minUpcomingDist) {
        minUpcomingDist = d;
        closestUpcoming = { name: st.name, dist: d, type: st.type };
      }
    });

    // EV SoC simulation: Starts at 90%, drops ~0.15% per km, recharges at charger stops
    let currentSoC = 90;
    let distSinceLastCharge = 0;
    for (let i = 0; i < safeIdx; i++) {
      const legD = getNavDistance(navRoadPath[i].lat, navRoadPath[i].lng, navRoadPath[i + 1].lat, navRoadPath[i + 1].lng);
      distSinceLastCharge += legD;
      const pt = navRoadPath[i];
      const isNearCharger = tripChargerStops.some(cs => getNavDistance(pt.lat, pt.lng, cs.lat, cs.lng) < 3.0);
      if (isNearCharger && distSinceLastCharge > 20) {
        currentSoC = Math.min(95, currentSoC + 45); // Recharge top-up
        distSinceLastCharge = 0;
      } else {
        currentSoC = Math.max(8, currentSoC - (legD * 0.16));
      }
    }

    return {
      distTraveledKm: Math.round(traveled),
      distRemainingKm: Math.round(remaining),
      nextWaypointInfo: closestUpcoming,
      simSoC: Math.round(currentSoC)
    };
  }, [navRoadPath, navPointIndex, totalNavKm, tripChargerStops, nominatedWaypoints, endLoc, lookupLocation]);

  // Real device GPS watcher
  useEffect(() => {
    if (!useDeviceGps) return;
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      alert("Geolocation is not supported by your browser/device.");
      setUseDeviceGps(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speed: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0,
          heading: pos.coords.heading || 0
        };
        setRealGpsPos(coords);
        setLiveNavOrigin({ lat: coords.lat, lng: coords.lng });
      },
      (err) => {
        console.warn("GPS error:", err);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 1000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [useDeviceGps]);

  // Handle map size recalculation when entering popout window mode
  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => {
        try {
          mapRef.current?.invalidateSize();
        } catch (e) {}
      }, 150);
    }
  }, [isPopoutNavOpen, isNavigating]);

  // Real-time animation timer loop
  useEffect(() => {
    if (!isNavigating || !isNavPlaying || useDeviceGps || navRoadPath.length === 0) return;

    const intervalMs = Math.max(100, 1000 / simSpeedMultiplier);
    const timer = setInterval(() => {
      setNavPointIndex(prev => {
        if (prev >= navRoadPath.length - 1) {
          setIsNavPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isNavigating, isNavPlaying, useDeviceGps, navRoadPath, simSpeedMultiplier]);

  // 1. Immediately zero-in & acquire live GPS location on opening turn-by-turn navigation
  useEffect(() => {
    if (!isNavigating) return;

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setLiveNavOrigin(coords);
          setRealGpsPos((prev) => prev || { lat: coords.lat, lng: coords.lng, speed: 0 });

          if (mapRef.current) {
            try {
              mapRef.current.setView([coords.lat, coords.lng], 16, { animate: true });
              mapRef.current.invalidateSize();
            } catch (e) {}
          }
        },
        (err) => {
          console.warn("Geolocation fallback to start location:", err);
          if (startLoc && mapRef.current) {
            try {
              mapRef.current.setView([startLoc.lat, startLoc.lng], 16, { animate: true });
            } catch (e) {}
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 2000 }
      );
    } else if (startLoc && mapRef.current) {
      try {
        mapRef.current.setView([startLoc.lat, startLoc.lng], 16, { animate: true });
      } catch (e) {}
    }
  }, [isNavigating, isPopoutNavOpen, startLoc]);

  // 2. Fetch/recalculate dynamic least-cost driving path from GPS position to first layover/charger stop
  useEffect(() => {
    if (!isNavigating) {
      setDynamicNavRoadPath([]);
      return;
    }

    const activeStart = realGpsPos
      ? { lat: realGpsPos.lat, lng: realGpsPos.lng }
      : (liveNavOrigin || (startLoc ? { lat: startLoc.lat, lng: startLoc.lng } : null));

    if (!activeStart) return;

    // Collect upcoming stops: GPS location, First layover / charger stop, then remaining stops
    const routeTargets: { lat: number; lng: number; name?: string }[] = [activeStart];

    // Add chargers / layovers
    if (tripChargerStops && tripChargerStops.length > 0) {
      tripChargerStops.forEach(cs => routeTargets.push({ lat: cs.lat, lng: cs.lng, name: cs.name }));
    } else if (nominatedWaypoints && nominatedWaypoints.length > 0) {
      nominatedWaypoints.forEach(w => {
        const loc = lookupLocation(w);
        if (loc) routeTargets.push({ lat: loc.lat, lng: loc.lng, name: loc.name });
      });
    }

    if (endLoc) {
      routeTargets.push({ lat: endLoc.lat, lng: endLoc.lng, name: endLoc.name });
    }

    if (routeTargets.length < 2) return;

    // Build OSRM coordinate string for least-cost route from GPS location to first layover/charger stop
    const coordStr = routeTargets.map(p => `${p.lng},${p.lat}`).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

    let active = true;
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (!active) return;
        if (data && data.routes && data.routes[0] && data.routes[0].geometry) {
          const coords = data.routes[0].geometry.coordinates.map((c: any) => ({
            lat: c[1],
            lng: c[0]
          }));
          setDynamicNavRoadPath(coords);
        }
      })
      .catch((err) => {
        console.warn("OSRM dynamic nav routing error:", err);
      });

    return () => {
      active = false;
    };
  }, [isNavigating, liveNavOrigin, realGpsPos?.lat, realGpsPos?.lng, startLoc, tripChargerStops, nominatedWaypoints, endLoc, lookupLocation]);

  // Render & animate car marker on Leaflet map
  useEffect(() => {
    const map = mapRef.current;
    const L = (window as any).L;
    if (!map || !L || !isLeafletReady) return;

    if (!isNavigating) {
      if (carMarkerRef.current) {
        try { carMarkerRef.current.remove(); } catch (e) {}
        carMarkerRef.current = null;
      }
      return;
    }

    // Custom EV Car Icon HTML (Small Electric Car with charging bolt badge & pulse ring)
    const carIconHtml = `
      <div style="position: relative; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center;">
        <div style="position: absolute; inset: 0; background-color: rgba(16, 185, 129, 0.35); border-radius: 9999px; animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="position: absolute; inset: 2px; background: linear-gradient(135deg, #059669, #047857); border: 2.5px solid #ffffff; border-radius: 9999px; box-shadow: 0 4px 14px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; color: #ffffff; font-size: 20px;">
          🚘
          <span style="position: absolute; top: -3px; right: -3px; background: #fbbf24; color: #78350f; font-size: 10px; font-weight: 900; padding: 1px 3px; border-radius: 6px; border: 1.5px solid #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.2);">⚡</span>
        </div>
      </div>
    `;

    const carIcon = L.divIcon({
      html: carIconHtml,
      className: "custom-nav-car-icon",
      iconSize: [48, 48],
      iconAnchor: [24, 24]
    });

    if (!carMarkerRef.current) {
      carMarkerRef.current = L.marker([currentCarPos.lat, currentCarPos.lng], {
        icon: carIcon,
        zIndexOffset: 1000
      }).addTo(map);
    } else {
      carMarkerRef.current.setLatLng([currentCarPos.lat, currentCarPos.lng]);
    }

    // Auto-center map smooth follow car position
    map.panTo([currentCarPos.lat, currentCarPos.lng], {
      animate: true,
      duration: 0.3
    });
  }, [isNavigating, currentCarPos, isLeafletReady]);

  // Speech guidance announcement
  const speakVoiceInstruction = (text: string) => {
    if (!voiceGuidance || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (lastSpokenMsgRef.current === text) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
      lastSpokenMsgRef.current = text;
    } catch (e) {}
  };

  // Announce approaching waypoints and low battery warnings
  useEffect(() => {
    if (!isNavigating || !voiceGuidance) return;
    if (simSoC <= 18 && simSoC > 5) {
      speakVoiceInstruction(`Battery level low: ${simSoC}% remaining. Proceeding to designated charging hub.`);
    } else if (nextWaypointInfo.dist > 0.1 && nextWaypointInfo.dist < 5.0) {
      const msg = `In ${nextWaypointInfo.dist.toFixed(1)} kilometers, prepare to stop at ${nextWaypointInfo.name}`;
      speakVoiceInstruction(msg);
    } else if (distRemainingKm === 0) {
      speakVoiceInstruction(`You have arrived at your destination: ${endLoc?.name || "End of trip"}`);
    }
  }, [isNavigating, voiceGuidance, nextWaypointInfo, distRemainingKm, endLoc, simSoC]);
  useEffect(() => {
    if (!sideTrips || sideTrips.length === 0) {
      setSideTripRoadPaths((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }

    let active = true;
    sideTrips.forEach((st) => {
      const fromLoc = lookupLocation(st.fromWaypoint);
      let toLoc = lookupLocation(st.toDestination);
      if (st.isCustom && fromLoc) {
        const dVal = st.customDistance || 20;
        const offsetDeg = dVal / (1.28 * 111.32);
        toLoc = {
          name: st.toDestination,
          lat: fromLoc.lat + offsetDeg,
          lng: fromLoc.lng
        };
      }

      if (fromLoc && toLoc) {
        const stKey = String(st.id || `${st.fromWaypoint}_${st.toDestination}`);
        const url = `https://router.project-osrm.org/route/v1/driving/${fromLoc.lng},${fromLoc.lat};${toLoc.lng},${toLoc.lat};${fromLoc.lng},${fromLoc.lat}?overview=full&geometries=geojson`;

        fetch(url)
          .then(res => res.json())
          .then(data => {
            if (!active) return;
            if (data && data.routes && data.routes[0] && data.routes[0].geometry) {
              const coords = data.routes[0].geometry.coordinates.map((c: any) => ({
                lat: c[1],
                lng: c[0]
              }));
              setSideTripRoadPaths(prev => ({ ...prev, [stKey]: coords }));
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      active = false;
    };
  }, [sideTrips, lookupLocation]);

  useEffect(() => {
    // If window.L is already present, prepare map immediately
    if ((window as any).L) {
      setIsLeafletReady(true);
      return;
    }

    // Fallback polling check in case of slow or deferred loading
    const checkL = setInterval(() => {
      if ((window as any).L) {
        setIsLeafletReady(true);
        clearInterval(checkL);
      }
    }, 100);
    
    // Safety timeout to clear interval
    const timeout = setTimeout(() => {
      clearInterval(checkL);
    }, 10000);

    return () => {
      clearInterval(checkL);
      clearTimeout(timeout);
    };
  }, []);

  // Initialize leaf map
  useEffect(() => {
    if (!isLeafletReady || !containerRef.current) return;

    const L = (window as any).L;
    if (!L) return;

    // Check if container already possesses a Leaflet instance
    if (mapRef.current) {
      try {
        mapRef.current.remove();
      } catch (err) {
        console.warn("Leaflet clear error:", err);
      }
      mapRef.current = null;
    }

    // Initialize map
    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true
    }).setView([-27.0, 134.0], 4); // Standard visual center of Australia

    // Add CartoDB tile server based on Day/Night HUD setting
    const initialTileUrl = isNightHud
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

    tileLayerRef.current = L.tileLayer(initialTileUrl, {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    markersGroupRef.current = markersGroup;

    if (onSelectStation) {
      map.on("popupopen", (e: any) => {
        const popupEl = e.popup?.getElement();
        if (!popupEl) return;
        const btn = popupEl.querySelector(".select-station-pop-btn");
        if (btn) {
          btn.onclick = (evt: Event) => {
            evt.stopPropagation();
            const station = (e.popup as any)._stationRef;
            if (station) {
              onSelectStation(station);
            }
          };
        }
      });
    }

    if (onSelectLocation || onSelectStation) {
      map.on("click", (e: any) => {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        const name = `Map Pin (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
        if (onSelectLocation) {
          onSelectLocation({ lat, lng, name });
        } else if (onSelectStation) {
          onSelectStation({ name, lat, lng, operator: "Custom Pin", chargerType: "DC Fast Charge" });
        }
      });
    }

    // Invalidate size on load and resize to ensure full tile rendering in modals/tabs
    const forceResize = () => {
      try {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
        }
      } catch (e) {}
    };

    forceResize();
    const t1 = setTimeout(forceResize, 150);
    const t2 = setTimeout(forceResize, 500);

    // Trigger update on container resize
    const resizeObserver = new ResizeObserver(() => {
      forceResize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      resizeObserver.disconnect();
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (err) {}
        mapRef.current = null;
      }
    };
  }, [isLeafletReady, isPopoutNavOpen]);

  // Dynamically toggle map tiles between Daytime Voyager & High-Contrast Night Driver Dark Matter HUD
  useEffect(() => {
    const map = mapRef.current;
    const L = (window as any).L;
    if (!map || !L) return;

    if (tileLayerRef.current) {
      try {
        tileLayerRef.current.remove();
      } catch (e) {}
    }

    const tileUrl = isNightHud
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

    tileLayerRef.current = L.tileLayer(tileUrl, {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }).addTo(map);
  }, [isNightHud]);

// Popup HTML generator for nice high-fidelity crowd-checks and reliability ratings
function getChargerPopupHtml(stop: any, rel: any, isPlanned: boolean, allowSelect: boolean = false) {
  const ratingPercent = rel.score * 10;

  // Status Badge
  let statusBadge = '';
  if (rel.status === "Operational") {
    statusBadge = `<span style="background-color: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; font-family: monospace;">● OPERATIONAL</span>`;
  } else if (rel.status === "Degraded") {
    statusBadge = `<span style="background-color: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; font-family: monospace;">● SLOW / DEGRADED</span>`;
  } else if (rel.status === "Occupied") {
    statusBadge = `<span style="background-color: rgba(59, 130, 246, 0.15); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; font-family: monospace;">● BAYS OCCUPIED</span>`;
  } else {
    statusBadge = `<span style="background-color: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; font-family: monospace;">● OFFLINE</span>`;
  }

  // Tier Badge
  let tierBadge = '';
  if (rel.reliabilityTier === "Stellar") {
    tierBadge = `<span style="color: #10b981; font-weight: bold; background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.25); padding: 2px 6px; border-radius: 4px; font-size: 9.5px; font-family: sans-serif;">⭐ STELLAR (9.0+)</span>`;
  } else if (rel.reliabilityTier === "Good") {
    tierBadge = `<span style="color: #6366f1; font-weight: bold; background-color: rgba(99, 102, 241, 0.1); border: 1px solid rgba(99, 102, 241, 0.25); padding: 2px 6px; border-radius: 4px; font-size: 9.5px; font-family: sans-serif;">👍 GOOD RATING</span>`;
  } else {
    tierBadge = `<span style="color: #f43f5e; font-weight: bold; background-color: rgba(244, 63, 94, 0.1); border: 1px solid rgba(244, 63, 94, 0.25); padding: 2px 6px; border-radius: 4px; font-size: 9.5px; font-family: sans-serif;">⚠️ HIGH-RISK</span>`;
  }

  const reviewsHtml = rel.recentCheckins.map((review: any) => {
    const icon = review.status === "success" ? "✔" : review.status === "warning" ? "⚠" : "✖";
    const color = review.status === "success" ? "#10b981" : review.status === "warning" ? "#f59e0b" : "#ef4444";
    return `
      <div style="border-bottom: 1px solid #f1f5f9; padding: 6px 0; font-size: 11px; line-height: 1.4; font-family: sans-serif;">
        <div style="display: flex; justify-content: space-between; align-items: center; font-weight: bold; color: #334155; background-color: #f8fafc; padding: 2px 4px; border-radius: 4px; margin-bottom: 2px;">
          <span style="color: ${color};">${icon} ${review.user}</span>
          <span style="color: #94a3b8; font-weight: normal; font-size: 10px;">${review.date}</span>
        </div>
        <p style="margin: 0; color: #475569; font-style: italic;">"${review.text}"</p>
      </div>
    `;
  }).join('');

  const selectBtnHtml = allowSelect ? `
    <div style="border-top: 1px solid #e2e8f0; padding-top: 8px; margin-top: 8px;">
      <button 
        type="button" 
        class="select-station-pop-btn" 
        style="width: 100%; background-color: #047857; color: #ffffff; font-weight: 800; font-size: 11px; padding: 7px 10px; border-radius: 8px; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);"
      >
        ➕ Select & Insert Station
      </button>
    </div>
  ` : '';

  return `
    <div style="padding: 4px; font-family: system-ui, -apple-system, sans-serif; max-width: 270px; color: #0f172a;">
      <div style="border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 9px; text-transform: uppercase; font-family: monospace; font-weight: 800; color: #4f46e5; letter-spacing: 0.05em;">
            ${isPlanned ? "★ PLANNED EN-ROUTE STOP" : "ALTERNATE NEARBY HUB"}
          </span>
          <span style="font-size: 9px; font-family: monospace; color: #64748b;">${stop.operator || "Operator"}</span>
        </div>
        <h4 style="font-size: 13px; font-weight: 800; color: #1e293b; margin: 4px 0 0 0; line-height: 1.25;">${stop.name}</h4>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; align-items: center;">
        ${statusBadge}
        ${tierBadge}
        <span style="background-color: #f1f5f9; color: #334155; font-family: monospace; font-size: 9px; padding: 2px 4px; border-radius: 4px; font-weight: 800;">${rel.speedKW}kW</span>
      </div>

      <div style="background-color: rgba(79, 70, 229, 0.04); border: 1px solid rgba(79, 70, 229, 0.15); border-radius: 6px; padding: 8px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; margin-bottom: 4px;">
          <span style="font-weight: 700; color: #334155;">Community Reliability:</span>
          <span style="font-family: monospace; font-weight: 900; color: #4f46e5;">${rel.score} / 10</span>
        </div>
        <div style="width: 100%; background: #e2e8f0; height: 5px; border-radius: 9999px; overflow: hidden; margin-bottom: 6px;">
          <div style="background: linear-gradient(to right, #6366f1, #10b981); height: 100%; width: ${ratingPercent}%;"></div>
        </div>
        <p style="font-size: 10px; color: #475569; margin: 0; line-height: 1.4; font-weight: 500;">🔔 ${rel.notes}</p>
      </div>

      <div style="margin-bottom: 4px;">
        <span style="display: block; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; font-family: monospace; letter-spacing: 0.05em; margin-bottom: 4px;">Recent Crowd Check-ins:</span>
        <div style="max-height: 110px; overflow-y: auto; padding-right: 4px;">
          ${reviewsHtml}
        </div>
      </div>

      <div style="font-size: 9px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 6px; margin-top: 8px; display: flex; justify-content: space-between; align-items: center; font-family: monospace;">
        <span>Hardware: ${rel.manufacturer}</span>
        <span>${rel.verifiedDate}</span>
      </div>
      ${selectBtnHtml}
    </div>
  `;
}

  // Update trip path, stopovers, and charger nodes
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    const L = (window as any).L;

    if (!map || !markersGroup || !L) return;

    // Clear previous layers to update swiftly
    markersGroup.clearLayers();
    if (polylineRef.current) {
      try {
        polylineRef.current.remove();
      } catch (e) {}
      polylineRef.current = null;
    }
    if (returnPolylineRef.current) {
      try {
        returnPolylineRef.current.remove();
      } catch (e) {}
      returnPolylineRef.current = null;
    }

    const bounds: any[] = [];

    // Helper filter check
    const matchesFilter = (name: string, rel: any) => {
      if (reliabilityFilter === "stellar") {
        return rel.score >= 8.5;
      }
      if (reliabilityFilter === "high-speed") {
        return rel.speedKW >= 150;
      }
      if (reliabilityFilter === "degraded-busy") {
        return rel.status !== "Operational";
      }
      return true; // "all"
    };

    // 1. Departure Point / Live GPS Location
    const currentGpsPoint = realGpsPos ? { lat: realGpsPos.lat, lng: realGpsPos.lng } : liveNavOrigin;
    if (isNavigating && currentGpsPoint) {
      const gpsIcon = L.divIcon({
        className: "gps-origin-marker-div",
        html: `
          <div class="relative flex items-center justify-center">
            <div class="absolute w-8 h-8 rounded-full bg-sky-500/40 animate-ping"></div>
            <div class="w-8 h-8 rounded-full bg-sky-600 border-2 border-white text-white flex items-center justify-center text-sm shadow-lg font-black select-none">📍</div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      L.marker([currentGpsPoint.lat, currentGpsPoint.lng], { icon: gpsIcon })
        .bindPopup(`
          <div class="p-2 font-sans">
            <span class="block font-black text-sky-900 text-sm">📡 Current Live GPS Location</span>
            <span class="text-slate-600 text-xs font-mono block mt-0.5">${currentGpsPoint.lat.toFixed(4)}, ${currentGpsPoint.lng.toFixed(4)}</span>
          </div>
        `)
        .addTo(markersGroup);
      bounds.push([currentGpsPoint.lat, currentGpsPoint.lng]);
    } else if (startLoc) {
      const depIcon = L.divIcon({
        className: "dept-marker-div",
        html: `
          <div class="relative flex items-center justify-center">
            <div class="absolute w-7 h-7 rounded-full bg-emerald-500/30 animate-ping"></div>
            <div class="w-8 h-8 rounded-full bg-white border-2 border-emerald-600 flex items-center justify-center text-sm shadow-md cursor-pointer hover:scale-110 transition hover:border-emerald-500">🏡</div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      L.marker([startLoc.lat, startLoc.lng], { icon: depIcon })
        .bindPopup(`
          <div class="p-2 font-sans">
            <span class="block font-black text-emerald-900 text-sm">🏡 Departure Point</span>
            <span class="text-slate-800 text-xs font-bold block mt-0.5">${startLoc.name}</span>
          </div>
        `)
        .addTo(markersGroup);
      bounds.push([startLoc.lat, startLoc.lng]);
    }

    // 2. Destination Point
    if (endLoc) {
      const destIcon = L.divIcon({
        className: "dest-marker-div",
        html: `
          <div class="relative flex items-center justify-center">
            <div class="absolute w-7 h-7 rounded-full bg-emerald-500/30 animate-pulse"></div>
            <div class="w-8 h-8 rounded-full bg-white border-2 border-emerald-600 flex items-center justify-center text-sm shadow-md cursor-pointer hover:scale-110 transition hover:border-emerald-500">🏁</div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      L.marker([endLoc.lat, endLoc.lng], { icon: destIcon })
        .bindPopup(`
          <div class="p-2 font-sans">
            <span class="block font-black text-emerald-900 text-sm">🏁 Destination Base</span>
            <span class="text-slate-850 text-xs font-bold block mt-0.5">${endLoc.name}</span>
          </div>
        `)
        .addTo(markersGroup);
      bounds.push([endLoc.lat, endLoc.lng]);
    }

    // 3. User Nominated Waypoint Stops
    (Array.isArray(nominatedWaypoints) ? nominatedWaypoints : []).forEach((wp, idx) => {
      const loc = lookupLocation(wp);
      if (loc) {
        const isOvernight = waypointTypes?.[wp] === "overnight";
        
        const htmlContent = isOvernight
          ? `
            <div class="relative flex items-center justify-center animate-bounce">
              <div class="absolute w-7 h-7 rounded-full bg-violet-500/40 animate-pulse"></div>
              <div class="w-7 h-7 rounded-full bg-white border-2 border-violet-600 flex items-center justify-center text-[11px] shadow-md cursor-pointer hover:scale-110 transition hover:border-violet-500">🛌</div>
            </div>
          `
          : `
            <div class="w-6.5 h-6.5 rounded-full bg-white border-2 border-emerald-600 flex items-center justify-center text-[11px] shadow-sm cursor-pointer hover:scale-110 transition hover:border-emerald-400">📍</div>
          `;

        const wayIcon = L.divIcon({
          className: "wp-marker-div",
          html: htmlContent,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const popupText = isOvernight
          ? `
            <div class="p-2 font-sans">
              <span class="block font-black text-violet-900 text-sm">🛌 Overnight Stay Stopover</span>
              <span class="text-slate-850 text-xs font-bold block mt-0.5">${loc.name}</span>
            </div>
          `
          : `
            <div class="p-2 font-sans">
              <span class="block font-black text-emerald-900 text-sm">📍 Waypoint #${idx + 1}</span>
              <span class="text-slate-800 text-xs font-bold block mt-0.5">${loc.name}</span>
            </div>
          `;

        L.marker([loc.lat, loc.lng], { icon: wayIcon })
          .bindPopup(popupText)
          .addTo(markersGroup);
        bounds.push([loc.lat, loc.lng]);
      }
    });

    // 4. EV Charging Stopovers (Suggested primary vs backup alternates)
    tripChargerStops.forEach((stop) => {
      const rel = getChargerReliability(stop.name);
      
      // Determine if planned charger satisfies current reliability filter
      const isFilteredOut = !matchesFilter(stop.name, rel);
      const opacity = isFilteredOut ? 0.35 : 1.0;

      const isBackup = stop.isBackup;
      const isDest = stop.isDestination;
      const isOvernight = (stop as any).isOvernight;
      
      // Color coded glowing pulse underlay based on category & reliability level
      let glowColorClass = "bg-emerald-400/25";
      let ringColorClass = "border-emerald-600";
      let textIndicatorColor = "text-emerald-700 font-bold";

      if (isOvernight) {
        glowColorClass = "bg-violet-500/25";
        ringColorClass = "border-violet-600";
        textIndicatorColor = "text-violet-700 font-bold";
      } else if (isBackup) {
        glowColorClass = "bg-amber-400/25";
        ringColorClass = "border-amber-600";
        textIndicatorColor = "text-amber-800 font-bold";
      } else if (isDest) {
        glowColorClass = "bg-cyan-400/25";
        ringColorClass = "border-cyan-600";
        textIndicatorColor = "text-cyan-700 font-bold";
      }

      // Overwrite based on active reliability status highlights
      if (rel.status === "Offline") {
        glowColorClass = "bg-rose-500/40";
        ringColorClass = "border-rose-650";
        textIndicatorColor = "text-rose-700 font-bold";
      } else if (rel.status === "Degraded") {
        glowColorClass = "bg-amber-400/30";
        ringColorClass = "border-amber-600";
        textIndicatorColor = "text-amber-800 font-bold";
      } else if (rel.status === "Occupied") {
        glowColorClass = "bg-emerald-500/30";
        ringColorClass = "border-emerald-600";
        textIndicatorColor = "text-emerald-700 font-bold";
      }

      const charHtml = isOvernight
        ? `
          <div class="relative flex items-center justify-center hover:scale-110 transition duration-150" style="opacity: ${opacity}">
            <div class="absolute w-5.5 h-5.5 rounded-full ${glowColorClass} animate-pulse"></div>
            <div class="w-6.5 h-6.5 rounded-full bg-white border-2 ${ringColorClass} font-extrabold flex items-center justify-center text-[10px] shadow-sm ${textIndicatorColor} select-none cursor-pointer">🛌</div>
          </div>
        `
        : `
          <div class="relative flex items-center justify-center hover:scale-110 transition duration-150" style="opacity: ${opacity}">
            <div class="absolute w-5.5 h-5.5 rounded-full ${glowColorClass} animate-pulse"></div>
            <div class="w-6 h-6 rounded-full bg-white border-2 ${ringColorClass} font-extrabold flex items-center justify-center text-[10px] shadow-sm ${textIndicatorColor} select-none cursor-pointer">⚡</div>
          </div>
        `;

      const chargIcon = L.divIcon({
        className: "charger-marker-div",
        html: charHtml,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const popupHtml = getChargerPopupHtml(stop, rel, true, !!onSelectStation);
      const m = L.marker([stop.lat, stop.lng], { icon: chargIcon });
      const p = L.popup().setContent(popupHtml);
      (p as any)._stationRef = stop;
      m.bindPopup(p);
      if (onSelectStation) {
        m.on("click", () => {
          onSelectStation(stop);
        });
      }
      m.addTo(markersGroup);
      bounds.push([stop.lat, stop.lng]);
    });

    // 4.5 Plot other surrounding national chargers
    if (showAllStations && nationalChargers && nationalChargers.length > 0) {
      nationalChargers.forEach((charger) => {
        // Avoid duplicate plotting on map
        const isAlreadyPlanned = tripChargerStops.some(
          s => s.lat === charger.lat && s.lng === charger.lng
        ) || (startLoc && startLoc.lat === charger.lat && startLoc.lng === charger.lng)
          || (endLoc && endLoc.lat === charger.lat && endLoc.lng === charger.lng);

        if (isAlreadyPlanned) return;

        const rel = getChargerReliability(charger.name);
        const match = matchesFilter(charger.name, rel);
        if (!match) return; // Hide non-matching alternates completely to avoid screen clutter

        // Style nearby stations modestly but dynamically with bright white backgrounds
        let dotColor = "text-slate-600";
        let ringColor = "border-slate-500";
        let shadowColor = "rgba(100, 116, 139, 0.2)";

        if (rel.status === "Offline") {
          dotColor = "text-rose-600";
          ringColor = "border-rose-500 animate-pulse";
          shadowColor = "rgba(244, 63, 94, 0.45)";
        } else if (rel.status === "Degraded" || rel.status === "Occupied") {
          dotColor = "text-emerald-650";
          ringColor = "border-emerald-500";
          shadowColor = "rgba(99, 102, 241, 0.4)";
        } else if (rel.score >= 8.5) {
          dotColor = "text-emerald-650";
          ringColor = "border-emerald-650";
          shadowColor = "rgba(16, 185, 129, 0.4)";
        }

        const altHtml = `
          <div class="relative flex items-center justify-center hover:scale-125 transition duration-150">
            <div class="w-4.5 h-4.5 rounded-full bg-white border-2 ${ringColor} flex items-center justify-center text-[8px] font-black shadow-xs ${dotColor} select-none cursor-pointer" style="box-shadow: 0 0 4px ${shadowColor}">⚡</div>
          </div>
        `;

        const altChargIcon = L.divIcon({
          className: "alt-charger-marker-div",
          html: altHtml,
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });

        const popupHtml = getChargerPopupHtml(charger, rel, false, !!onSelectStation);

        const mAlt = L.marker([charger.lat, charger.lng], { icon: altChargIcon });
        const pAlt = L.popup().setContent(popupHtml);
        (pAlt as any)._stationRef = charger;
        mAlt.bindPopup(pAlt);

        if (onSelectStation) {
          mAlt.on("click", () => {
            onSelectStation(charger);
          });
        }
        mAlt.addTo(markersGroup);
      });
    }

    // 5a. Outbound / Navigation route track polyline
    const isDynamicNav = isNavigating && dynamicNavRoadPath.length > 0;
    const activeOutboundPoints = isDynamicNav
      ? dynamicNavRoadPath
      : (outboundRoadPath.length > 0 ? outboundRoadPath : outboundPoints);

    if (activeOutboundPoints && activeOutboundPoints.length > 0) {
      const pathCoords = activeOutboundPoints.map((p) => [p.lat, p.lng]);
      const pathLine = L.polyline(pathCoords, {
        color: isDynamicNav ? "#0284c7" : "#4f46e5", // Vibrant Sky Blue for live GPS route
        weight: isDynamicNav ? 6.5 : 4.5,
        opacity: 0.95,
        lineCap: "round",
        lineJoin: "round",
        dashArray: (outboundRoadPath.length > 0 || isDynamicNav) ? undefined : "2, 6"
      }).addTo(map);

      polylineRef.current = pathLine;
      if (outboundRoadPath.length === 0 || isDynamicNav) {
        pathCoords.forEach((pt) => bounds.push(pt as [number, number]));
      }
    }

    // 5b. Return route track polyline (Black line for return journey)
    const activeReturnPoints = returnRoadPath.length > 0 ? returnRoadPath : returnPoints;
    if (activeReturnPoints && activeReturnPoints.length > 0) {
      const returnCoords = activeReturnPoints.map((p) => [p.lat, p.lng]);
      const returnPathLine = L.polyline(returnCoords, {
        color: "#0f172a", // Bold Black / Slate 950 return trip path
        weight: 5.0,
        opacity: 0.95,
        lineCap: "round",
        lineJoin: "round",
        dashArray: "8, 6" // Dashed black line so it stands out distinctly even if overlapping outbound roads
      }).addTo(map);

      returnPolylineRef.current = returnPathLine;
      if (returnRoadPath.length === 0) {
        returnCoords.forEach((pt) => bounds.push(pt));
      }
    }

    // 5c. Plot side trip detour road paths prominently ON TOP of main route tracks in vibrant green (both directions)
    if (sideTrips && sideTrips.length > 0) {
      sideTrips.forEach((st) => {
        let loc = lookupLocation(st.toDestination);
        if (st.isCustom) {
          const baseLoc = lookupLocation(st.fromWaypoint);
          if (baseLoc) {
            const dVal = st.customDistance || 20;
            const offsetDeg = dVal / (1.28 * 111.32);
            loc = {
              name: st.toDestination,
              lat: baseLoc.lat + offsetDeg,
              lng: baseLoc.lng
            };
          }
        }

        if (loc) {
          const isOvernight = st.purpose === "overnight";
          const iconContent = isOvernight
            ? `
              <div class="relative flex items-center justify-center animate-bounce">
                <div class="absolute w-7 h-7 rounded-full bg-violet-500/40 animate-pulse"></div>
                <div class="w-7 h-7 rounded-full bg-white border-2 border-violet-600 flex items-center justify-center text-[11px] shadow-md cursor-pointer hover:scale-110 transition hover:border-violet-500">🛌</div>
              </div>
            `
            : `
              <div class="relative flex items-center justify-center">
                <div class="absolute w-7 h-7 rounded-full bg-emerald-500/30 animate-pulse"></div>
                <div class="w-7 h-7 rounded-full bg-white border-2 border-emerald-600 flex items-center justify-center text-[11px] shadow-md cursor-pointer hover:scale-110 transition hover:border-emerald-500">🔁</div>
              </div>
            `;

          const sideTripIcon = L.divIcon({
            className: "sidetrip-marker-div",
            html: iconContent,
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });

          const popupHtml = isOvernight
            ? `
              <div class="p-2 font-sans">
                <span class="block font-black text-violet-900 text-xs uppercase tracking-wider">🛌 Return Side-Trip Stay</span>
                <span class="text-slate-850 text-sm font-bold block mt-0.5">${loc.name}</span>
                <span class="text-slate-500 text-xs block mt-1">Duration: ${st.nights} night${st.nights > 1 ? "s" : ""}</span>
                <span class="text-slate-500 text-xs block">Detour from: ${st.fromWaypoint}</span>
              </div>
            `
            : `
              <div class="p-2 font-sans">
                <span class="block font-black text-amber-900 text-xs uppercase tracking-wider">🔁 Return Side-Trip Detour</span>
                <span class="text-slate-850 text-sm font-bold block mt-0.5">${loc.name}</span>
                <span class="text-slate-500 text-xs block mt-1">Short daytime return detour</span>
                <span class="text-slate-500 text-xs block">Detour from: ${st.fromWaypoint}</span>
              </div>
            `;

          L.marker([loc.lat, loc.lng], { icon: sideTripIcon })
            .bindPopup(popupHtml)
            .addTo(markersGroup);

          const stKey = String(st.id || `${st.fromWaypoint}_${st.toDestination}`);
          const roadPath = sideTripRoadPaths[stKey];
          const fromLoc = lookupLocation(st.fromWaypoint);

          if (roadPath && roadPath.length > 0) {
            const outboundCoords = roadPath.map(p => [p.lat, p.lng]);
            const returnCoords = [...outboundCoords].reverse();
            const roundTripCoords = [...outboundCoords, ...returnCoords];

            // Draw vibrant emerald green road path in BOTH directions on top of map
            L.polyline(roundTripCoords, {
              color: "#10b981", // Vibrant Emerald Green
              weight: 6.0,
              opacity: 0.98,
              lineCap: "round",
              lineJoin: "round",
              dashArray: "10, 5"
            }).addTo(map);

            outboundCoords.forEach(pt => bounds.push(pt as [number, number]));
          } else if (fromLoc) {
            // Both directions fallback
            L.polyline([[fromLoc.lat, fromLoc.lng], [loc.lat, loc.lng], [fromLoc.lat, fromLoc.lng]], {
              color: "#10b981", // Vibrant Emerald Green fallback
              weight: 6.0,
              opacity: 0.98,
              lineCap: "round",
              lineJoin: "round",
              dashArray: "10, 5"
            }).addTo(map);
          }

          bounds.push([loc.lat, loc.lng]);
        }
      });
    }

    // Auto fit path when not navigating so map responds immediately!
    if (bounds.length > 0 && !isNavigating) {
      try {
        map.fitBounds(L.latLngBounds(bounds), {
          padding: [30, 30],
          maxZoom: 12,
          animate: true,
          duration: 0.4
        });
      } catch (err) {}
    }
  }, [startLoc, endLoc, nominatedWaypoints, tripChargerStops, polyPoints, outboundPoints, returnPoints, outboundRoadPath, returnRoadPath, isLeafletReady, reliabilityFilter, showAllStations, nationalChargers, sideTrips, sideTripRoadPaths, lookupLocation, isPopoutNavOpen, isNavigating, dynamicNavRoadPath, liveNavOrigin, realGpsPos?.lat, realGpsPos?.lng]);

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Quick Access Bar for In-App Real-Time Navigation */}
      <div className="bg-gradient-to-r from-teal-800 via-emerald-700 to-teal-900 text-white p-3.5 px-5 rounded-2xl shadow-md border border-teal-600 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🚘</span>
          <div className="text-left">
            <h4 className="text-xs font-black uppercase tracking-wider text-emerald-200 font-mono">
              In-App Google-Style Real-Time Navigation
            </h4>
            <p className="text-xs text-emerald-100 font-medium">
              Turn-by-turn driving HUD &amp; live EV telemetry keep you right inside the app
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!isNavigating) {
                setNavPointIndex(0);
              }
              setIsNavigating(prev => !prev);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 shadow-md border ${
              isNavigating
                ? "bg-emerald-100 text-emerald-950 border-emerald-300 hover:bg-emerald-200"
                : "bg-emerald-400 text-slate-950 border-emerald-300 hover:bg-emerald-300"
            }`}
          >
            <span>{isNavigating ? "🛑 Exit Nav" : "▶️ Start Navigation"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNavPointIndex(0);
              setIsNavigating(true);
              setIsPopoutNavOpen(true);
            }}
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-2.5 shadow-xl border-2 border-amber-300 bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 text-white hover:from-teal-700 hover:to-emerald-700 transform hover:scale-[1.03] active:scale-95"
          >
            <span className="text-lg">🗔</span>
            <span>Pop-out Nav Window</span>
            <span className="bg-amber-300 text-amber-950 text-[10px] font-black px-2 py-0.5 rounded-md font-mono border border-amber-400 shadow-2xs">
              FULL HUD
            </span>
          </button>
        </div>
      </div>

      {/* 1. GOOGLE MAPS STYLE TOP TURN-BY-TURN DIRECTION BANNER - OUTSIDE MAP (ABOVE) */}
      {isNavigating && !isPopoutNavOpen && (
        <div className="bg-emerald-700 dark:bg-emerald-800 text-white p-3.5 sm:p-4 rounded-2xl border border-emerald-500 shadow-lg animate-fadeIn text-left space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* Turn Maneuver Icon Card */}
              <div className="w-12 h-12 bg-white text-emerald-800 rounded-xl flex items-center justify-center text-2xl font-black shadow-md shrink-0">
                {nextWaypointInfo.type === "charger" ? "⚡" : nextWaypointInfo.type === "waypoint" ? "📍" : "🏁"}
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-2xl sm:text-3xl font-black text-white font-sans tracking-tight leading-none">
                  {nextWaypointInfo.dist < 1 
                    ? `In ${(nextWaypointInfo.dist * 1000).toFixed(0)} m` 
                    : `In ${nextWaypointInfo.dist.toFixed(1)} km`}
                </div>
                <h4 className="text-sm sm:text-base font-bold text-emerald-50 leading-snug line-clamp-1 mt-0.5">
                  {nextWaypointInfo.type === "charger" 
                    ? `Stop & Charge at ${nextWaypointInfo.name}`
                    : nextWaypointInfo.type === "waypoint"
                    ? `Next Waypoint: ${nextWaypointInfo.name}`
                    : `Arrive at ${nextWaypointInfo.name}`}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
              <span className="text-xs font-mono font-bold text-emerald-900 bg-emerald-300 px-3 py-1 rounded-full uppercase tracking-wider">
                {nextWaypointInfo.type === "charger" ? "EV Hub" : "En-Route"}
              </span>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                useDeviceGps 
                  ? "bg-purple-300 text-purple-950 font-extrabold animate-pulse" 
                  : "bg-emerald-800/80 text-emerald-100 border border-emerald-600"
              }`}>
                <span>{useDeviceGps ? "📡 Live GPS Active" : "🎮 Sim Route"}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-emerald-100 font-medium pt-1.5 border-t border-emerald-600/60">
            <span className="truncate">Departure: <strong>{startLoc?.name.split(',')[0]}</strong></span>
            <span className="truncate ml-2">Destination: <strong>{endLoc?.name.split(',')[0]}</strong></span>
          </div>
        </div>
      )}

      {/* Map Window Container - 100% UNOBSTRUCTED AND SPACIOUS */}
      <div 
        className={`w-full relative ${height.startsWith("h-") ? height : "h-full"} rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 shadow-xl`}
        style={height.includes("%") || height.includes("px") || height.includes("vh") ? { height, minHeight: isNavigating ? "520px" : "440px" } : { minHeight: isNavigating ? "520px" : "440px" }}
      >
        {!isLeafletReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-[1000] space-y-2">
            <div className="w-8 h-8 rounded-full border-2 border-slate-950 border-t-transparent animate-spin"></div>
            <span className="text-xs font-mono font-bold text-slate-900 tracking-wider">INITIALIZING INTERACTIVE MAP MODULE...</span>
          </div>
        )}

        {isPopoutNavOpen ? (
          <div className="w-full h-full min-h-[440px] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-6 text-center space-y-3 rounded-2xl border-2 border-dashed border-teal-300 dark:border-teal-700">
            <span className="text-4xl animate-bounce">🗔</span>
            <div>
              <h3 className="text-base font-black text-slate-900 font-sans">
                Turn-By-Turn Navigation Detached into Pop-out Window
              </h3>
              <p className="text-xs text-slate-600 font-medium max-w-md mt-1">
                The map and live driving telemetry are currently running in the pop-out overlay window for maximum space.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPopoutNavOpen(false)}
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer"
            >
              Dock Map Back Into Main Page
            </button>
          </div>
        ) : (
          <>
            <div
              ref={containerRef}
              className={`w-full h-full z-10 transition-transform duration-500 ease-out origin-bottom ${
                is3DTilted ? "[transform:rotateX(52deg)_rotateZ(-6deg)_scale(1.18)] perspective-[1000px] shadow-2xl" : ""
              }`}
            />
            
            {/* Floating Driver HUD Quick Overlay Controls */}
            <div className="absolute top-3 right-3 z-[400] flex flex-col gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  if (mapRef.current && currentCarPos) {
                    mapRef.current.setView([currentCarPos.lat, currentCarPos.lng], 16, { animate: true });
                  }
                }}
                className="px-3 py-2 bg-slate-900/90 hover:bg-slate-900 text-white rounded-xl shadow-lg font-black text-xs border border-slate-700/80 flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105"
                title="Recenter Map View on Vehicle Position"
              >
                <span>🎯 Recenter</span>
              </button>
              <button
                type="button"
                onClick={() => setIs3DTilted(prev => !prev)}
                className={`px-3 py-2 rounded-xl shadow-lg font-black text-xs border flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105 ${
                  is3DTilted
                    ? "bg-teal-500 text-slate-950 border-teal-300 shadow-md font-extrabold"
                    : "bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-900"
                }`}
                title={is3DTilted ? "Switch to Standard 2D Flat Map View" : "Switch to 3D Tilted Perspective Driving View"}
              >
                <span>{is3DTilted ? "🗺️ 2D Flat View" : "🏔️ 3D Perspective"}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsNightHud(prev => !prev)}
                className={`px-3 py-2 rounded-xl shadow-lg font-black text-xs border flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105 ${
                  isNightHud 
                    ? "bg-amber-400 text-slate-950 border-amber-300" 
                    : "bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-900"
                }`}
                title={isNightHud ? "Switch to Daylight Bright Map" : "Switch to Night-Driver Glare-Free Dark Map"}
              >
                <span>{isNightHud ? "☀️ Day HUD" : "🌙 Night HUD"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCarPlayGuide(true)}
                className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-lg font-black text-xs border border-emerald-500/80 flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105"
                title="Apple CarPlay & Driver HUD Setup"
              >
                <span>🚗 CarPlay</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* 2. GOOGLE MAPS STYLE BOTTOM CONTROLS & TELEMETRY DOCK - OUTSIDE MAP (BELOW) */}
      {isNavigating && (
        <div className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg animate-fadeIn space-y-4 text-left">
          {/* Top Row: Playback Controls & GPS / Speech Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
            {/* Simulation Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsNavPlaying(prev => !prev)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer text-xs"
                title={isNavPlaying ? "Pause Simulation" : "Resume Drive Simulation"}
              >
                <span>{isNavPlaying ? "⏸️ Pause Drive" : "▶️ Resume Drive"}</span>
              </button>

              <button
                type="button"
                onClick={() => setNavPointIndex(prev => Math.max(0, prev - 10))}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold transition flex items-center justify-center border border-slate-200 dark:border-slate-600 cursor-pointer text-xs"
                title="Step Back 10 Waypoints"
              >
                ⏮️ -10
              </button>

              <button
                type="button"
                onClick={() => setNavPointIndex(prev => Math.min(navRoadPath.length - 1, prev + 10))}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold transition flex items-center justify-center border border-slate-200 dark:border-slate-600 cursor-pointer text-xs"
                title="Step Forward 10 Waypoints"
              >
                ⏭️ +10
              </button>
            </div>

            {/* Toggles: Voice & Real Device GPS */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceGuidance(prev => !prev)}
                className={`px-3 py-2 rounded-xl font-bold transition flex items-center gap-1.5 border text-xs cursor-pointer ${
                  voiceGuidance 
                    ? "bg-sky-600 text-white border-sky-500 shadow-xs" 
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600"
                }`}
                title={voiceGuidance ? "Voice Guidance Active (Audio Voice Prompts)" : "Voice Guidance Muted"}
              >
                <span>{voiceGuidance ? "🔊 Voice On" : "🔇 Voice Off"}</span>
              </button>

              <button
                type="button"
                onClick={() => setUseDeviceGps(prev => !prev)}
                className={`px-3 py-2 rounded-xl font-bold transition flex items-center gap-1.5 border text-xs cursor-pointer ${
                  useDeviceGps 
                    ? "bg-purple-600 text-white border-purple-500 shadow-xs" 
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600"
                }`}
                title={useDeviceGps ? "Using Real Device GPS" : "Use Real Device Location"}
              >
                <span>📡 {useDeviceGps ? "GPS Connected" : "Connect Real GPS"}</span>
              </button>
            </div>
          </div>

          {/* Middle Row: Telemetry Cards */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              {/* Big ETA */}
              <div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-sans tracking-tight leading-none">
                  ~{(distRemainingKm / 85).toFixed(1)} hrs
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block mt-0.5">
                  Estimated ETA
                </span>
              </div>

              <div className="h-8 w-px bg-slate-200 dark:bg-slate-700"></div>

              <div>
                <div className="text-base font-bold text-slate-800 dark:text-slate-200">
                  {distRemainingKm} km
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Remaining Distance
                </span>
              </div>
            </div>

            {/* Status Badges */}
            <div className="flex items-center gap-2">
              {/* Battery SoC */}
              <div className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-extrabold px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 shadow-2xs">
                <span>🔋</span>
                <span>{simSoC}% Battery SoC</span>
              </div>

              {/* Speed Limit / Current Speed */}
              <div className="bg-white dark:bg-slate-800 border-2 border-red-600 text-slate-900 dark:text-slate-100 font-black px-3 py-1 rounded-lg text-xs shadow-2xs flex items-center gap-1">
                <span>🚘</span>
                <span>{useDeviceGps ? `${realGpsPos?.speed || 0} km/h` : `${Math.round(95 * (simSpeedMultiplier / 10))} km/h`}</span>
              </div>
            </div>
          </div>

          {/* Bottom Row: Scrubber Timeline & Clarified Speed Multiplier Selector */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <div className="flex-1 w-full space-y-1">
              <div className="flex justify-between text-xs font-sans text-slate-600 dark:text-slate-400 font-semibold">
                <span>Driven: <strong>{distTraveledKm} km</strong></span>
                <span>Remaining: <strong>{distRemainingKm} km</strong></span>
              </div>
              <input
                type="range"
                min="0"
                max={Math.max(1, navRoadPath.length - 1)}
                value={navPointIndex}
                onChange={(e) => {
                  const idx = parseInt(e.target.value) || 0;
                  setNavPointIndex(idx);
                }}
                className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none"
              />
            </div>

            {/* Speed Multipliers with clear explanatory label */}
            <div className="flex flex-col gap-1 shrink-0">
              <div className="flex items-center gap-1">
                <span className="text-xs font-sans text-slate-600 dark:text-slate-300 font-bold mr-1">
                  Fast-Forward Sim Speed:
                </span>
                {[1, 5, 10, 25, 50].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSimSpeedMultiplier(m)}
                    disabled={useDeviceGps}
                    className={`px-2 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                      simSpeedMultiplier === m && !useDeviceGps
                        ? "bg-emerald-600 text-white font-black shadow-2xs"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600 disabled:opacity-40"
                    }`}
                    title={useDeviceGps ? "Simulation speed disabled during live device GPS drive" : `Set route simulation fast-forward to ${m}x`}
                  >
                    {m === 1 ? "1x (Real)" : `${m}x`}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium text-right">
                {useDeviceGps 
                  ? "📡 Live GPS: Physical vehicle motion controls speed." 
                  : "🎮 Sim Speed: Fast-forwards test drive along route."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. FULL-SCREEN MAXIMIZED GOOGLE MAPS STYLE TURN-BY-TURN POP-OUT NAVIGATION WINDOW */}
      {isPopoutNavOpen && (
        <div className="fixed inset-0 z-[99999] bg-[#f7f4ee] w-screen h-screen flex flex-col text-left animate-fadeIn overflow-hidden">
          {/* Header Bar */}
          <div className="bg-[#184e56] text-white p-3 px-4 sm:px-6 border-b border-teal-600 flex items-center justify-between shrink-0 shadow-md">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🗔</span>
              <div>
                <h3 className="text-sm sm:text-base font-black tracking-tight text-white font-sans flex items-center gap-2">
                  <span>Turn-By-Turn Navigation Window</span>
                  <span className="bg-emerald-300/30 text-emerald-100 text-[10px] font-mono px-2 py-0.5 rounded-md uppercase font-bold border border-emerald-400/40">
                    Full Screen HUD
                  </span>
                </h3>
                <p className="text-xs text-emerald-100 font-medium hidden sm:block">
                  {startLoc?.name.split(',')[0]} ➔ {endLoc?.name.split(',')[0]} ({distRemainingKm} km remaining)
                </p>
              </div>
            </div>

            {/* Right Controls & Exit */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-emerald-950 bg-emerald-100 px-3 py-1 rounded-full uppercase hidden md:inline-block border border-emerald-300 shadow-xs">
                🔋 {simSoC}% Battery SoC
              </span>
              <button
                type="button"
                onClick={() => setVoiceGuidance(prev => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer shadow-xs ${
                  voiceGuidance ? "bg-sky-600 text-white border-sky-400" : "bg-white/90 text-slate-800 border-slate-300 hover:bg-white"
                }`}
              >
                {voiceGuidance ? "🔊 Voice On" : "🔇 Muted"}
              </button>
              <button
                type="button"
                onClick={() => setUseDeviceGps(prev => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer shadow-xs ${
                  useDeviceGps ? "bg-purple-600 text-white border-purple-400" : "bg-white/90 text-slate-800 border-slate-300 hover:bg-white"
                }`}
              >
                {useDeviceGps ? "📡 Live GPS Active" : "🎮 Sim Route"}
              </button>
              <button
                type="button"
                onClick={() => setIsPopoutNavOpen(false)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl transition cursor-pointer ml-1.5 shadow-md border border-rose-400 flex items-center gap-1.5"
              >
                <span>✕ Exit Full Nav</span>
              </button>
            </div>
          </div>

          {/* Top Direction Banner */}
          <div className="bg-emerald-700 text-white p-3.5 px-4 sm:px-6 border-b border-emerald-600 shadow-md shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 bg-white text-emerald-800 rounded-2xl flex items-center justify-center text-2xl font-black shadow-md shrink-0">
                  {nextWaypointInfo.type === "charger" ? "⚡" : nextWaypointInfo.type === "waypoint" ? "📍" : "🏁"}
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-white font-sans tracking-tight leading-none">
                    {nextWaypointInfo.dist < 1 
                      ? `In ${(nextWaypointInfo.dist * 1000).toFixed(0)} m` 
                      : `In ${nextWaypointInfo.dist.toFixed(1)} km`}
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-emerald-50 leading-snug line-clamp-1 mt-0.5">
                    {nextWaypointInfo.type === "charger" 
                      ? `Stop & Charge at ${nextWaypointInfo.name}`
                      : nextWaypointInfo.type === "waypoint"
                      ? `Next Waypoint: ${nextWaypointInfo.name}`
                      : `Arrive at ${nextWaypointInfo.name}`}
                  </h4>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-black text-emerald-100">
                  ~{(distRemainingKm / 85).toFixed(1)} hrs
                </div>
                <span className="text-[11px] text-emerald-200 font-medium block">ETA Arrival</span>
              </div>
            </div>
          </div>

          {/* Maximized Full Viewport Map Canvas Area */}
          <div className="flex-1 w-full h-full relative bg-slate-100 overflow-hidden">
            <div
              ref={containerRef}
              className={`w-full h-full z-10 transition-transform duration-500 ease-out origin-bottom ${
                is3DTilted ? "[transform:rotateX(52deg)_rotateZ(-6deg)_scale(1.18)] perspective-[1000px] shadow-2xl" : ""
              }`}
            />

            {/* Floating Driver HUD Quick Overlay Controls in Popout Nav */}
            <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  if (mapRef.current && currentCarPos) {
                    mapRef.current.setView([currentCarPos.lat, currentCarPos.lng], 16, { animate: true });
                  }
                }}
                className="px-4 py-2.5 bg-slate-900/90 hover:bg-slate-900 text-white rounded-xl shadow-xl font-black text-xs border border-slate-700/80 flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105"
                title="Recenter Map View on Vehicle Position"
              >
                <span>🎯 Recenter</span>
              </button>
              <button
                type="button"
                onClick={() => setIs3DTilted(prev => !prev)}
                className={`px-3 py-2 rounded-xl shadow-lg font-black text-xs border flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105 ${
                  is3DTilted
                    ? "bg-teal-500 text-slate-950 border-teal-300 shadow-md font-extrabold"
                    : "bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-900"
                }`}
                title={is3DTilted ? "Switch to Standard 2D Flat Map View" : "Switch to 3D Tilted Perspective Driving View"}
              >
                <span>{is3DTilted ? "🗺️ 2D Flat View" : "🏔️ 3D Perspective"}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsNightHud(prev => !prev)}
                className={`px-4 py-2.5 rounded-xl shadow-xl font-black text-xs border flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105 ${
                  isNightHud 
                    ? "bg-amber-400 text-slate-950 border-amber-300" 
                    : "bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-900"
                }`}
                title={isNightHud ? "Switch to Daylight Bright Map" : "Switch to Night-Driver Glare-Free Dark Map"}
              >
                <span>{isNightHud ? "☀️ Day HUD" : "🌙 Night HUD"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCarPlayGuide(true)}
                className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-xl font-black text-xs border border-emerald-500/80 flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition hover:scale-105"
                title="Apple CarPlay & Driver HUD Setup"
              >
                <span>🚗 CarPlay Guide</span>
              </button>
            </div>
          </div>

          {/* Bottom Telemetry & Controls */}
          <div className="bg-white text-slate-800 p-3.5 px-4 sm:px-6 border-t-2 border-[#e6d8c8] shadow-2xl shrink-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs font-sans">
                <span className="font-extrabold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 shadow-2xs">
                  🔋 {simSoC}% Battery SoC
                </span>
                <span className="text-slate-300">•</span>
                <span className="font-bold text-slate-700">Remaining: {distRemainingKm} km</span>
                <span className="text-slate-300">•</span>
                <span className="font-bold text-slate-700">Driven: {distTraveledKm} km</span>
              </div>

              {/* Simulation Fast-Forward Speed Controls */}
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-600 font-bold mr-1 hidden sm:inline">Sim Fast-Forward Speed:</span>
                {[1, 5, 10, 25, 50].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSimSpeedMultiplier(m)}
                    disabled={useDeviceGps}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      simSpeedMultiplier === m && !useDeviceGps
                        ? "bg-emerald-600 text-white font-black shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 disabled:opacity-40"
                    }`}
                    title={useDeviceGps ? "Fast-forward disabled during live GPS drive" : `Set simulation test drive speed to ${m}x`}
                  >
                    {m === 1 ? "1x (Real)" : `${m}x`}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 font-medium italic">
              💡 Fast-forward simulation speed lets you test route progress along the map without driving. Connect to Live Device GPS for real vehicle driving.
            </p>
          </div>
        </div>
      )}

      {/* Map Legend & Layer Controls Panel located down below the map window */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl text-xs font-sans shadow-sm text-slate-900 dark:text-slate-100 flex flex-wrap items-start justify-between gap-4 text-left">
        {/* Map Legend Key */}
        <div className="flex flex-col gap-1.5 min-w-[220px] flex-1">
          <span className="font-extrabold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-1 uppercase tracking-wider text-[10px]">📍 Map Key &amp; Legend</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] pt-1">
            <div className="flex items-center gap-1.5">
              <span>🏡</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Departure</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>🏁</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Destination</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>📍</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Waypoint</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-amber-600">⚡</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">EV Hub</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-[10px]">
              <span className="w-3.5 h-1 bg-emerald-600 rounded-xs inline-block"></span>
              <span>Outbound Route</span>
            </div>
            {returnPoints.length > 0 && (
              <div className="flex items-center gap-1.5 font-bold text-[10px]">
                <span className="w-3.5 border-b-2 border-dashed border-slate-900 dark:border-slate-100 inline-block"></span>
                <span>Return Journey</span>
              </div>
            )}
          </div>
        </div>

        {/* Layer List & Live Reliability Controls */}
        <div className="flex flex-col gap-1.5 min-w-[240px] flex-1">
          <span className="font-extrabold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-1 uppercase tracking-wider text-[10px]">⚡ Reliability Layer List</span>
          <div className="flex flex-wrap items-center gap-3 font-sans pt-1">
            <label className="flex items-center gap-1.5 cursor-pointer select-none text-slate-800 dark:text-slate-200 hover:text-slate-950">
              <input 
                type="checkbox" 
                checked={showAllStations} 
                onChange={(e) => setShowAllStations(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-teal-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
              />
              <span className="text-[11px] font-semibold">Show surrounding charging hubs</span>
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Filter:</span>
              <select
                value={reliabilityFilter}
                onChange={(e) => setReliabilityFilter(e.target.value)}
                className="bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-[11px] text-slate-900 dark:text-slate-100 rounded-md px-2 py-0.5 focus:outline-none cursor-pointer"
              >
                <option value="all">⚡ All Stations</option>
                <option value="stellar">⭐ Exceptional (≥ 8.5/10)</option>
                <option value="high-speed">🚀 Ultra/Fast (≥ 150kW)</option>
                <option value="degraded-busy">⚠️ Warning / Busy Only</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* APPLE CARPLAY & DRIVER HUD DEPLOYMENT MODAL */}
      {showCarPlayGuide && (
        <div className="fixed inset-0 z-[100000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn text-left">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 max-w-2xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto font-sans">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🚗</span>
                <div>
                  <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100">
                    Apple CarPlay &amp; Driver HUD Deployment Guide
                  </h3>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                    Turn-by-turn guidance optimized for vehicle displays &amp; Apple CarPlay
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCarPlayGuide(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-black text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-4 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
                  <span>📲 Option 1: Full-Screen CarPlay Standalone Mode (In-Car Browser / iPhone)</span>
                </div>
                <p className="text-emerald-800 dark:text-emerald-300 font-medium leading-relaxed">
                  1. Open this EV Route Planner in Safari on your iPhone/iPad connected to Apple CarPlay or your car screen.<br />
                  2. Tap <strong>Share ➔ Add to Home Screen</strong> in iOS Safari.<br />
                  3. Launch the <strong>EV Route HUD</strong> icon. The app launches in full-screen standalone mode with status bar hidden, full turn-by-turn voice prompts, and glare-free Night HUD support.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
                  <span>💻 Option 2: Apple CarPlay Native Xcode App Bridge (iOS Swift)</span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 font-medium">
                  For native CarPlay deployments with <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-[11px] font-mono">CPMapTemplate</code> or <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-[11px] font-mono">WKWebView</code>:
                </p>
                <pre className="bg-slate-900 text-slate-100 p-3.5 rounded-xl overflow-x-auto text-[10.5px] font-mono leading-relaxed border border-slate-800">
{`// CarPlaySceneDelegate.swift
import UIKit
import CarPlay
import WebKit

class CarPlaySceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate {
    func templateApplicationScene(_ scene: CPTemplateApplicationScene, didConnect mapTemplate: CPMapTemplate) {
        let webView = WKWebView(frame: UIScreen.main.bounds)
        let request = URLRequest(url: URL(string: "${typeof window !== "undefined" ? window.location.href : "https://your-ev-app.com"}")!)
        webView.load(request)
        
        let window = CPWindow(frame: UIScreen.main.bounds)
        window.rootViewController = UIViewController()
        window.rootViewController?.view = webView
        scene.carWindow = window
    }
}`}
                </pre>
              </div>

              <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-sky-950 dark:text-sky-100 text-xs">🔊 Audio Voice Guidance Diagnostic</h4>
                  <p className="text-sky-800 dark:text-sky-300 text-[11px] font-medium">Test turn-by-turn spoken guidance through car speakers or Bluetooth audio connection.</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakVoiceInstruction("CarPlay turn-by-turn voice guidance connected. Proceed on the recommended route.")}
                  className="px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer shrink-0 border border-sky-500"
                >
                  🔊 Test Audio Voice
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowCarPlayGuide(false)}
                className="px-5 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
