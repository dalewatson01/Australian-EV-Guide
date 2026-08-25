import React, { useState, useEffect } from "react";
import { 
  Battery, 
  Sun, 
  Zap, 
  Wind, 
  Sliders, 
  DollarSign, 
  CheckCircle, 
  Activity, 
  ChevronDown, 
  ChevronUp, 
  Info,
  Droplet,
  Compass,
  ArrowRight,
  Car,
  Settings,
  Sparkles,
  Gauge
} from "lucide-react";
import { EV } from "../types";

interface RunningMyEVProps {
  catalog?: EV[];
  selectedState: string;
  selectedVehicle?: EV | null;
  onSelectVehicle?: (ev: EV) => void;
  solarAtHome?: boolean;
  onSolarAtHomeChange?: (solar: boolean) => void;
  solarRate?: number;
  onSolarRateChange?: (rate: number) => void;
  gridRate?: number;
  onGridRateChange?: (rate: number) => void;
  annualKm?: number;
  onAnnualKmChange?: (km: number) => void;
  powerCompany?: string;
  onPowerCompanyChange?: (companyId: string) => void;
  powerTariff?: number;
  onPowerTariffChange?: (tariff: number) => void;
  focusedSection?: "all" | "lifespan" | "charging";
}

function getBatteryChemistry(ev: EV | null | undefined): "LFP" | "NMC" {
  if (!ev) return "LFP";
  const brand = (ev.brand || "").toLowerCase();
  const model = (ev.model || "").toLowerCase();
  const trim = (ev.trim || "").toLowerCase();
  const features = (ev.features || []).map(f => f.toLowerCase());
  
  if (features.some(f => f.includes("lfp") || f.includes("blade") || f.includes("phosphate"))) {
    return "LFP";
  }
  if (features.some(f => f.includes("nmc") || f.includes("nickel") || f.includes("cobalt"))) {
    return "NMC";
  }
  
  if (brand.includes("byd")) return "LFP";
  if (brand.includes("aion") || brand.includes("gac")) return "LFP";
  
  if (brand.includes("tesla")) {
    if (trim.includes("long range") || trim.includes("performance") || model.includes("long range") || model.includes("performance")) {
      return "NMC";
    }
    return "LFP";
  }
  
  if (brand.includes("mg")) {
    if (trim.includes("51") || model.includes("51") || trim.includes("excite 51")) {
      return "LFP";
    }
    if (ev.batteryCapacity > 60) return "NMC";
    return "LFP";
  }

  if (ev.batteryCapacity >= 65) {
    return "NMC";
  }
  return "LFP";
}

export default function RunningMyEV({ 
  catalog = [],
  selectedState,
  selectedVehicle = null,
  onSelectVehicle,
  solarAtHome = false,
  onSolarAtHomeChange,
  solarRate = 0.00,
  onSolarRateChange,
  gridRate = 0.19,
  onGridRateChange,
  annualKm = 15000,
  onAnnualKmChange,
  powerCompany = "globird-zero-hero",
  onPowerTariffChange,
  powerTariff = 0.19,
  focusedSection = "all"
}: RunningMyEVProps) {
  
  // Section states derived or kept local as default fallback
  const [climateHeat, setClimateHeat] = useState<"shaded" | "hot">("shaded");
  const [dcFastFreq, setDcFastFreq] = useState<"rare" | "weekly" | "daily">("rare");

  // Local state for dashboard adjustments
  const [isLiveConfigOpen, setIsLiveConfigOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Section 3: Speed, drag & preconditioning
  const [cruiseSpeed, setCruiseSpeed] = useState<number>(100);
  const [acConfig, setAcConfig] = useState<"off" | "mild" | "extreme">("mild");
  const [preconditioning, setPreconditioning] = useState<boolean>(true);

  // Section 4: Tyre & Brake setting
  const [accStyle, setAccStyle] = useState<"eco" | "commute" | "sport">("commute");
  const [regenSetting, setRegenSetting] = useState<"none" | "medium" | "onepedal">("onepedal");

  // Section 5: Accordion question toggle
  const [openAccordion, setOpenAccordion] = useState<number | null>(null);

  const toggleAccordion = (index: number) => {
    setOpenAccordion(openAccordion === index ? null : index);
  };

  // Section 12V Auxiliary Battery States
  const [twelveVoltParasiticDrain, setTwelveVoltParasiticDrain] = useState<"low" | "medium" | "high">("low");
  const [twelveVoltMaintenanceMode, setTwelveVoltMaintenanceMode] = useState<boolean>(true);
  const [twelveVoltBatteryAge, setTwelveVoltBatteryAge] = useState<number>(2);

  // Derive EV chemistry and battery characteristics
  const dynamicVehicle = selectedVehicle || (catalog && catalog.length > 0 ? catalog[0] : null);
  const batteryCap = dynamicVehicle?.batteryCapacity || 60;
  
  // Derive battery chemistry dynamically using the same robust algorithm as App
  const chemType = getBatteryChemistry(dynamicVehicle);
  const isLfpChoice = chemType === "LFP";

  // pre-initialize usual charge limits based on recommended chemistry
  const [usualChargePct, setUsualChargePct] = useState<number>(isLfpChoice ? 100 : 80);

  // Synchronize charge percentage if vehicle transforms
  useEffect(() => {
    setUsualChargePct(isLfpChoice ? 100 : 80);
  }, [dynamicVehicle?.id]);

  // Handle local commuting vs parent state sync
  const commuteDaily = Math.max(10, Math.round(annualKm / 365));

  // Charge methods toggles
  const [chargeMethod, setChargeMethod] = useState<"solar" | "offpeak" | "peak" | "public_dc">("offpeak");

  // Sync initial charge method with solar presence
  useEffect(() => {
    if (solarAtHome) {
      setChargeMethod("solar");
    } else {
      setChargeMethod("offpeak");
    }
  }, [solarAtHome]);

  // Filter categories
  const filteredCatalog = catalog.filter(ev => 
    `${ev.brand} ${ev.model} ${ev.trim}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ===================== CALCULATION ENGINES =====================

  // Plan presets smart scheduling for complex tariff modelling
  const [chargeSchedules, setChargeSchedules] = useState<Record<string, number>>({
    "globird-midday": 60,     // Midday free window (11:00 AM - 2:00 PM)
    "globird-peak": 10,       // Peak hours (2:00 PM - 8:00 PM)
    "amber-midday": 70,       // Midday solar abundance (11:00 AM - 2:00 PM)
    "amber-peak": 10,         // Peak wholesale hours (5:00 PM - 9:00 PM)
    "origin-ev": 80,          // Overnight (1:00 AM - 6:00 AM) off-peak priority
  });

  // Calculate live effective off-peak grid billing rates based on chosen plan profiles
  let activeOffpeakRate = gridRate;
  if (powerCompany === "globird-zero-hero") {
    const middayShare = chargeSchedules["globird-midday"] ?? 60;
    const peakShare = chargeSchedules["globird-peak"] ?? 10;
    const shoulderShare = Math.max(0, 100 - middayShare - peakShare);
    // GloBird Zero Hero: Free midday (0.00), Shoulder (0.22), Peak (0.39)
    activeOffpeakRate = (middayShare / 100) * 0.00 + (shoulderShare / 100) * 0.22 + (peakShare / 100) * 0.39;
  } else if (powerCompany === "amber-smart" || powerCompany === "amber-wholesale") {
    const middayShare = chargeSchedules["amber-midday"] ?? 70;
    const peakShare = chargeSchedules["amber-peak"] ?? 10;
    const shoulderShare = Math.max(0, 100 - middayShare - peakShare);
    // Amber Wholesale: Midday cheap solar (0.02), Shoulder (0.24), Peak wholesale (0.48)
    activeOffpeakRate = (middayShare / 100) * 0.02 + (shoulderShare / 100) * 0.24 + (peakShare / 100) * 0.48;
  } else if (powerCompany === "origin-ev") {
    const share = chargeSchedules["origin-ev"] ?? 80;
    activeOffpeakRate = (share / 100) * 0.08 + ((100 - share) / 100) * 0.24;
  } else {
    activeOffpeakRate = gridRate;
  }

  // Safely propagate realistic blended tariff rates back to parent components (TCO, Spec summaries)
  useEffect(() => {
    if (onPowerTariffChange && Math.abs(powerTariff - activeOffpeakRate) > 0.001) {
      onPowerTariffChange(activeOffpeakRate);
    }
  }, [activeOffpeakRate, powerTariff, onPowerTariffChange]);

  // 1. Battery SOH degradation over 8 years
  const calculateSohResults = () => {
    let baseSoh = 98.0; 
    const targetYears = 8;
    
    // Yearly degradation base rate
    let annualDegradation = chemType === "LFP" ? 0.95 : 1.55;

    // Charger habit coefficient
    if (chemType === "NMC") {
      if (usualChargePct === 100) {
        annualDegradation += 0.95; // NMC hates sitting at 100%
      } else if (usualChargePct === 90) {
        annualDegradation += 0.35;
      } else {
        annualDegradation += 0.05; // 80% sweet spot
      }
    } else {
      // LFP loves being fully charged
      if (usualChargePct === 100) {
        annualDegradation += 0.10; // LFP handles 100% easily
      } else if (usualChargePct === 90) {
        annualDegradation += 0.20; 
      } else {
        annualDegradation += 0.35; // LFP likes cell calibration
      }
    }

    // Hot unshaded environment penalty
    if (climateHeat === "hot") {
      annualDegradation += chemType === "NMC" ? 0.6 : 0.45;
    }

    // DC Highway charge thermal fatigue
    if (dcFastFreq === "weekly") {
      annualDegradation += 0.22;
    } else if (dcFastFreq === "daily") {
      annualDegradation += 0.85; 
    }

    const finalSoh = Math.max(50, Math.round(baseSoh - (annualDegradation * targetYears)));
    const originalRange = dynamicVehicle?.rangeWLTP || 450;
    const currentRange = Math.round(originalRange * (finalSoh / 100));

    let habitGrade = "Excellent";
    let habitColor = "text-emerald-500";
    if (finalSoh < 75) {
      habitGrade = "Severe Wear";
      habitColor = "text-rose-650";
    } else if (finalSoh < 82) {
      habitGrade = "Moderate Wear";
      habitColor = "text-amber-500";
    } else if (finalSoh < 88) {
      habitGrade = "Good Care";
      habitColor = "text-emerald-400";
    }

    return { finalSoh, currentRange, habitGrade, habitColor };
  };

  const soh = calculateSohResults();

  // 2. Solar Tariffs & Cost Modeling
  const evEfficiencyWh = dynamicVehicle?.efficiencyWhKm ? (dynamicVehicle.efficiencyWhKm / 10) : 16.5; 
  const weeklyKm = commuteDaily * 7;
  const weeklyKwhNeeded = (weeklyKm / 100) * evEfficiencyWh;

  // Pricing values per kWh mapped dynamically
  const chargeCosts: Record<string, number> = {
    solar: solarRate > 0 ? solarRate : 0.05,        // Direct solar export loss or customized solar
    offpeak: activeOffpeakRate,                     // Live predicted effective rate based on smart scheduler
    peak: 0.38,                                     // Standard retail peak daytime rate
    public_dc: 0.74                                 // Highway fast charger network
  };

  const selectedIncurredRate = chargeCosts[chargeMethod];
  const weeklyChargingCost = weeklyKwhNeeded * selectedIncurredRate;

  // Equivalent Internal Combustion Fuel Costs (8.5L/100km at typical $2.15/L)
  const fuelConsumptionPer100 = 8.5;
  const typicalPetrolPrice = 2.15; 
  const weeklyPetrolCost = (weeklyKm / 100) * fuelConsumptionPer100 * typicalPetrolPrice;
  const weeklySavings = Math.max(0, weeklyPetrolCost - weeklyChargingCost);
  const yearlySavings = weeklySavings * 52;

  // CO2 offset emissions: Petrol baseline (2.3kg CO2 / Litre)
  const litresSavedWeekly = (weeklyKm / 100) * fuelConsumptionPer100;
  const co2AbatementKgWeekly = litresSavedWeekly * 2.31;
  const co2AbatementKgYearly = co2AbatementKgWeekly * 52;

  // 3. Cruise speed drag multiplier
  const baselineSpeed = 90; 
  const dragRatio = Math.pow(cruiseSpeed / baselineSpeed, 2);

  // AC Penalty factor
  let acPenalty = 1.0;
  if (acConfig === "mild") acPenalty = 1.05; 
  if (acConfig === "extreme") acPenalty = 1.25; 

  const preconditioningFactor = preconditioning ? 0.94 : 1.06;
  const totalRangeAdjustment = dragRatio * acPenalty * preconditioningFactor;
  const nominalRangeWLTP = dynamicVehicle?.rangeWLTP || 480;
  const realisticHighwayRange = Math.round(nominalRangeWLTP / totalRangeAdjustment);
  const percentageOfAdvertised = Math.round((realisticHighwayRange / nominalRangeWLTP) * 100);

  // 4. Tyre Friction details
  const getFrictionalCalculations = () => {
    let tyreLifespanKm = 50000;
    let tyreBonusMessage = "";

    if (accStyle === "commute") {
      tyreLifespanKm = 40000;
    } else if (accStyle === "sport") {
      tyreLifespanKm = 24000;
      tyreBonusMessage = "⚠️ Sports acceleration increases friction on premium high-torque compounds.";
    } else {
      tyreLifespanKm = 55000;
      tyreBonusMessage = "🌱 Smooth eco gliding preserves tread and blocks heat build-up.";
    }

    let brakePadLifespanKm = 50000;
    if (regenSetting === "none") {
      brakePadLifespanKm = 45000; 
    } else if (regenSetting === "medium") {
      brakePadLifespanKm = 85000; 
    } else {
      brakePadLifespanKm = 145000; 
    }

    return { tyreLifespanKm, brakePadLifespanKm, tyreBonusMessage };
  };

  const friction = getFrictionalCalculations();

  // 12V auxiliary battery state calculation engine
  const getTwelveVoltSohResults = () => {
    let annualBase = 15; // Lead-acid base degradation is about 15% per year
    let drainPenalty = twelveVoltParasiticDrain === "high" ? 12 : twelveVoltParasiticDrain === "medium" ? 5 : 0;
    let saver = twelveVoltMaintenanceMode ? 6 : 0;
    let finalTwelveVoltSoh = Math.max(10, Math.min(100, Math.round(100 - (annualBase + drainPenalty - saver) * twelveVoltBatteryAge)));
    
    let stateLabel = "Healthy - Normal Charge";
    let stateColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
    let iconLabel = "🛡️";
    let grade = "Optimal";

    if (finalTwelveVoltSoh < 45) {
      stateLabel = "Critical - High Failure Risk";
      stateColor = "text-rose-700 bg-rose-50 border-rose-200";
      iconLabel = "🚨";
      grade = "Replace Immediately";
    } else if (finalTwelveVoltSoh < 70) {
      stateLabel = "Weak - Moderate Degradation";
      stateColor = "text-amber-700 bg-amber-50 border-amber-250";
      iconLabel = "⚠️";
      grade = "Monitor / Refresh";
    }

    return { finalTwelveVoltSoh, stateLabel, stateColor, iconLabel, grade };
  };

  const twelveVolt = getTwelveVoltSohResults();

  const accordionQuestions = [
    {
      title: "Why does my EV still have a 12V battery, and what is 'dead 12V bricking'?",
      answer: "Even though your EV has a massive high-voltage traction battery, all the core safety systems, door locks, hazard lights, computer dashboards, and main battery relays are powered exclusively by a standard 12V auxiliary battery (similar to petrol cars). If this 12V battery drains completely (e.g., due to aftermarket dashcams, leaving a door cracked open, or high standby parasitic loads when parked for weeks), the vehicle cannot engage its high-voltage contactors to turn on—effectively 'bricking' the car even if the main high-voltage pack is at 100%! Most modern EVs automatically top up the 12V battery from the main pack periodically when parked, but keeping accessories on without putting the car in 'Utility/Camp Mode' can quickly drain it."
    },
    {
      title: "What is the '20-80%' battery rule, and is NMC really that sensitive?",
      answer: "Lithium-ion NMC (Nickel Manganese Cobalt) batteries experience accelerated chemical stress when parked at very high states of charge (above 80% to 100%) or depleted below 20%. For everyday suburban commutes, restricting your charging ceiling to 80% avoids heat build-up and voltage strain, doubling the theoretical lifespan of the battery structure. However, LFP (Lithium Iron Phosphate) chemistries possess a different crystal structure that thrives on regular 100% top-ups to calibrate their battery management systems!"
    },
    {
      title: "Why does driving at 110 km/h drain my range so much faster than 90 km/h?",
      answer: "In physics, aerodynamic drag increases exponentially as speed rises. Specifically, drag force is proportional to the square of your speed, and the power required to overcome that drag rises with the cube of your speed! Moving from 90 km/h up to 110 km/h increases wind resistance by nearly 50%, requiring significantly more energy out of the direct-drive motor. It is usually more efficient on long highway legs to maintain a steady 100 km/h."
    },
    {
      title: "Is standard 3-pin household socket charging really too slow?",
      answer: "A standard domestic Australian 10A socket delivers roughly 2.3 kW. This will trickle-charge about 10–12 km of range per hour. If your daily commute is under 40 km, plugging in overnight (say for 10 hours) recuperates 100+ km of travel—making a specialized high-power wallbox optional. However, installing a dedicated 7.4 kW home wallbox charges an EV over 3 times faster (~40–45 km range/hr), allowing you to gobble up cheap solar power during narrow solar sponge slots!"
    },
    {
      title: "Will my vehicle insurance premiums be significantly higher?",
      answer: "Electric vehicles can carry higher insurance premiums initially because high-voltage components, composite battery enclosures, and aluminum crash frames require specialized body shop repairs. However, many premium EV models include hyper-autonomous active safety arrays (like lane tracking, LiDAR collision protection) which lower crash risk. This triggers risk discount offsets. Shopping around for specialized EV insurers can yield parity with conventional petrol vehicles."
    },
    {
      title: "Why does EV travel sometimes cost more or look comparable to hybrid/petrol on long road trips?",
      answer: "While everyday home charging at off-peak rates (10¢–20¢/kWh) or with residential solar is exceptionally cheap (saving up to 80% compared to petrol), long-distance tours alter this cost landscape. Long road trips depend heavily on commercial public DC fast charging networks, which command a heavy premium (typically 55¢–75¢/kWh). Additionally, overnight stops often feature flat-rate lodging charging fees (e.g., $15 AUD flat fee) which stack up as static overheads. Finally, driving at sustained highway speeds (100–110 km/h) dramatically increases aerodynamic drag, raising energy consumption (kWh/100km) and narrowing the running cost margin when compared to high-efficiency, self-charging petrol-hybrids."
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn text-left pt-2 font-sans" id="running-ev-workspace-wrapper">
      
      <div className="bg-slate-50 text-slate-900 p-6 sm:p-8 rounded-3xl flex flex-col justify-between gap-6 border-2 border-slate-250 shadow-xs relative overflow-hidden" id="owner-active-dash-banner">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10 w-full">
          <div className="space-y-1.5 max-w-2xl text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-700 font-mono text-[9.5px] uppercase font-bold tracking-wider rounded-full text-white shadow-xs">
              <Compass size={11} className="animate-spin-slow" /> Active Owner Optimizer
            </div>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-950">
              RUNNING MY {dynamicVehicle ? dynamicVehicle.brand : "EV"}: <span className="text-emerald-750 font-black">Calibration Deck</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-sans font-medium">
              This dashboard is customized with your solar, utility, and driving profiles. Change your selected vehicle or tweak variables instantly below to sync with all parts of your owner journey.
            </p>
          </div>
          
          {/* Always Visible Primary Active Vehicle Selector */}
          <div className="bg-white border-2 border-emerald-200 p-4 rounded-xl w-full md:w-80 shrink-0 text-left space-y-2 relative z-10 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold font-mono tracking-wider text-emerald-800 uppercase block">🚗 ACTIVE EV CHASSIS</span>
              {dynamicVehicle && (
                <span className="text-[9px] font-mono font-bold bg-emerald-100/60 border border-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded">
                  {chemType} Battery
                </span>
              )}
            </div>
            
            <div className="relative">
              <select
                id="header-vehicle-quick-selector"
                value={dynamicVehicle?.id || ""}
                onChange={(e) => {
                  const ev = catalog.find(x => x.id === e.target.value);
                  if (ev && onSelectVehicle) onSelectVehicle(ev);
                }}
                className="w-full bg-white border border-emerald-300 text-slate-900 rounded-lg py-2 px-3 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer appearance-none"
              >
                {catalog.map(ev => (
                  <option key={ev.id} value={ev.id} className="bg-white text-slate-900">
                    {ev.brand} {ev.model} {ev.trim} ({ev.batteryCapacity} kWh)
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-emerald-800">
                <ChevronDown size={14} />
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-600 pt-1 border-t border-slate-150 font-mono">
              <span>Range: <strong className="text-emerald-800 font-black">{dynamicVehicle?.rangeWLTP || 400} km</strong></span>
              <span>Capacity: <strong className="text-slate-800 font-black">{batteryCap} kWh</strong></span>
            </div>
          </div>
        </div>

        {/* Live Calibration Drawer Toggler */}
        <div className="flex justify-end relative z-10">
          <button
            type="button"
            onClick={() => setIsLiveConfigOpen(!isLiveConfigOpen)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-800 font-sans text-xs font-bold uppercase rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm"
          >
            <Settings size={14} className="text-emerald-100" />
            <span>⚙️ Edit Driving & Electric Rates ({solarAtHome ? "Solar active" : "Grid only"})</span>
            {isLiveConfigOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>

        {/* Live Calibration Drawer */}
        {isLiveConfigOpen && (
          <div className="bg-white p-5 rounded-2xl border-2 border-emerald-200 relative z-10 text-xs text-slate-800 space-y-5 animate-slideDown text-left shadow-lg">
            <div className="flex items-center gap-1.5 border-b border-slate-150 pb-2.5">
              <Sliders className="w-4 h-4 text-emerald-700" />
              <h4 className="font-bold text-emerald-950 uppercase tracking-wider text-[11px] font-mono">UTILITY RATES & COMMUTE ESTIMATOR WORKBENCH</h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* 1. Commute km details */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-bold font-mono uppercase text-emerald-800">🚙 ANNUAL DRIVING DISTANCE</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (onAnnualKmChange) onAnnualKmChange(3650);
                      }}
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition cursor-pointer"
                      title="Set to precisely 10 km/day"
                    >
                      📍 10 km/day
                    </button>
                    <strong className="text-emerald-950 font-mono font-black">{annualKm.toLocaleString()} km</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onAnnualKmChange) onAnnualKmChange(Math.max(1000, annualKm - 500));
                    }}
                    className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center cursor-pointer select-none text-xs transition border border-slate-300"
                  >
                    -
                  </button>
                  <input
                    type="range"
                    min="1000"
                    max="45000"
                    step="500"
                    value={annualKm}
                    onChange={(e) => {
                      if (onAnnualKmChange) onAnnualKmChange(parseInt(e.target.value));
                    }}
                    className="flex-1 accent-emerald-600 cursor-pointer h-1.5 bg-slate-200 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (onAnnualKmChange) onAnnualKmChange(Math.min(45000, annualKm + 500));
                    }}
                    className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center cursor-pointer select-none text-xs transition border border-slate-300"
                  >
                    +
                  </button>
                </div>
                <div className="text-[9px] text-emerald-800 font-sans text-center font-semibold">
                  Averages {(annualKm / 365).toFixed(1)} km / day
                </div>
              </div>

              {/* 2. Utility metrics */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-bold font-mono uppercase text-emerald-800">🔌 OFF-PEAK GRID RATE</span>
                  <strong className="text-emerald-800 font-mono font-black">{(gridRate * 100).toFixed(0)}¢/kWh</strong>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.45"
                  step="0.01"
                  value={gridRate}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (onGridRateChange) onGridRateChange(val);
                  }}
                  className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-slate-200 rounded"
                />
              </div>

              {/* 3. Solar panels toggler and slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-bold font-mono uppercase text-emerald-800">☀️ ROOFTOP SOLAR PANEL STATUS</span>
                  <strong className="text-emerald-950 font-black">{solarAtHome ? "ACTIVE" : "NO SOLAR"}</strong>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onSolarAtHomeChange) onSolarAtHomeChange(true);
                    }}
                    className={`py-1 text-[10.5px] font-bold rounded cursor-pointer transition ${
                      solarAtHome ? "bg-emerald-600 text-white" : "bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium border border-slate-200"
                    }`}
                  >
                    Solar active
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSolarAtHomeChange) onSolarAtHomeChange(false);
                    }}
                    className={`py-1 text-[10.5px] font-bold rounded cursor-pointer transition ${
                      !solarAtHome ? "bg-emerald-600 text-white" : "bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium border border-slate-200"
                    }`}
                  >
                    Grid only
                  </button>
                </div>

                {solarAtHome && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="font-bold font-mono uppercase text-slate-500">☀️ SOLAR FEED-IN TARIFF</span>
                      <strong className="text-sky-850 font-mono font-black">{(solarRate * 100).toFixed(0)}¢/kWh</strong>
                    </div>
                    <input
                      type="range"
                      min="0.00"
                      max="0.15"
                      step="0.01"
                      value={solarRate}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (onSolarRateChange) onSolarRateChange(val);
                      }}
                      className="w-full accent-sky-600 cursor-pointer h-1.5 bg-slate-200 rounded"
                    />
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* Footer info badge */}
        <div className="flex flex-wrap md:flex-nowrap gap-2 justify-between items-center bg-slate-100 p-3.5 rounded-2xl relative z-10 text-xs border border-slate-200 text-slate-800 text-left shadow-3xs">
          <div className="flex items-center gap-2 truncate">
            <span className="text-base shrink-0">🚙</span>
            <span className="truncate">Active Configured EV: <strong className="text-slate-950 font-black capitalize">{dynamicVehicle ? `${dynamicVehicle.brand} ${dynamicVehicle.model}` : "Matching vehicle needed"}</strong></span>
            <span className="font-mono text-slate-500 divide-x tracking-wider text-[10px] hidden sm:inline ml-1.5">
              • {batteryCap} kWh • {chemType} CHEMISTRY
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-auto text-slate-700 font-medium">
            <span>Annual Driving:</span>
            <strong className="text-slate-950 font-mono font-black">{annualKm.toLocaleString()} km/year</strong>
          </div>
        </div>

      </div>

      {/* Grid of Interactive Modules */}
      <div className={focusedSection === "charging" ? "space-y-6" : "grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"}>
        
        {/* MODULE 1: BATTERY HEALTH & DEGRADATION PROTECTOR */}
        {(focusedSection === "all" || focusedSection === "lifespan") && (
          <div className="bg-white border-2 border-slate-200 p-6 sm:p-8 md:p-10 rounded-3xl shadow-sm space-y-6 flex flex-col justify-between text-left min-h-[75vh] md:min-h-[80vh]" id="card-battery-degradation-simulator">
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 bg-sky-50 rounded-lg text-sky-700">
                <Battery size={16} className="font-bold shrink-0" />
              </span>
              <h3 className="font-sans font-bold text-base text-slate-950 tracking-tight">
                01. Keep your battery healthy for 15+ years by fine-tuning your charging habits
              </h3>
            </div>
            <div className="space-y-2 bg-sky-50/50 p-4 rounded-xl border border-sky-100 font-sans">
              <p className="text-xs text-sky-955 font-bold leading-normal">
                💡 Why this matters: EV batteries can degrade if kept constantly at 100% or drained to 0%. Adopting high-value daily charging routines prolongs your pack's lifespan and secures maximum resale value.
              </p>
              <p className="text-xs text-sky-900 font-medium">
                🎯 Action to take: Adjust the typical charge ceilings and rapid charging cycles below to see how they directly preserve your pack's chemical State of Health (SOH) over time.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-slate-100">
            {/* Battery Chemistry selection */}
            <div>
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block mb-1.5">A. Battery Cell Chemistry Type (Derived dynamically)</span>
              <div className="grid grid-cols-1 gap-2">
                <div className="p-3 border border-slate-150 bg-slate-50 rounded-lg flex items-center justify-between text-xs">
                  <div>
                    <span className="font-black text-slate-800 uppercase block">{chemType === "LFP" ? "⚡ LFP (Lithium Iron Phosphate)" : "🔋 NMC (Nickel Manganese Cobalt)"}</span>
                    <span className="text-[10.5px] text-slate-500 font-medium">
                      {chemType === "LFP" 
                        ? "Has crystal matrix that thrives with regular 100% full charges. High cycle life (~3000 cycles)." 
                        : "Extremely lightweight with high energy density. Stress increases at extreme states of charge."
                      }
                    </span>
                  </div>
                  <span className="bg-emerald-600 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded">Matched</span>
                </div>
              </div>
            </div>

            {/* Habit Slider selection */}
            <div>
              <div className="flex justify-between items-center text-slate-600 mb-1">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">B. Usual Charging Ceiling Target</span>
                <strong className="text-slate-900 text-xs font-mono">{usualChargePct}% State</strong>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[80, 90, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setUsualChargePct(pct)}
                    className={`py-1.5 text-xs font-semibold rounded border transition-all cursor-pointer ${
                      usualChargePct === pct 
                        ? "bg-emerald-700 border-emerald-700 text-white font-bold"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    Set to {pct}%
                  </button>
                ))}
              </div>
              <p className="text-[9.5px] text-slate-505 leading-normal mt-1 italic font-medium">
                {chemType === "NMC" && usualChargePct === 100 && "⚠️ Warning: NMC structures degrade much faster when left permanently at 100%."}
                {chemType === "NMC" && usualChargePct === 80 && "☘️ Perfect habit! Restricting NMC ceiling to 80% maximizes cell cycle life enormously."}
                {chemType === "LFP" && usualChargePct === 100 && "✅ Excellent! LFP chemistry thrives on full weekly charging to calibrate SoC."}
              </p>
            </div>

            {/* Garage and DC Fast frequency options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1">C. Climate & Parking Shield</span>
                <select
                  value={climateHeat}
                  onChange={(e) => setClimateHeat(e.target.value as "shaded" | "hot")}
                  className="bg-slate-50 border border-slate-200 py-2 px-3 text-xs w-full focus:outline-none focus:border-sky-500 rounded-lg cursor-pointer text-slate-800 font-medium"
                >
                  <option value="shaded">🌳 Cool Shaded Garage / Mild Climate</option>
                  <option value="hot">☀️ Unshaded Hot Driveway (40°C+ ambient)</option>
                </select>
              </div>

              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1">D. High Power DC Charging Frequency</span>
                <select
                  value={dcFastFreq}
                  onChange={(e) => setDcFastFreq(e.target.value as "rare" | "weekly" | "daily")}
                  className="bg-slate-50 border border-slate-200 py-2 px-3 text-xs w-full focus:outline-none focus:border-sky-500 rounded-lg cursor-pointer text-slate-800 font-medium"
                >
                  <option value="rare">🏠 Rarely (Prioritize Slow Home AC Charging)</option>
                  <option value="weekly">⚡ Weekly (Occasional Roadtrip fast charges)</option>
                  <option value="daily">🔥 Daily (Uber/High-Usage public DC dependance)</option>
                </select>
              </div>
            </div>
          </div>

          {/* CALCULATED OUTPUT SLATE */}
          <div className="mt-5 p-4 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl space-y-3 font-mono text-left relative">
            <span className="text-[9px] uppercase text-amber-800 font-extrabold block">★ Chemical Projection After 8 Years / 150k km</span>
            
            <div className="grid grid-cols-2 gap-4 divide-x divide-slate-200">
              <div className="pr-1">
                <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider leading-tight">Estimated Battery Health (SoH)</span>
                <span className="text-2xl font-black tracking-tight text-slate-900">{soh.finalSoh}%</span>
                <span className={`block text-[10px] font-bold tracking-wider font-sans mt-0.5 ${soh.habitColor}`}>
                  {soh.habitGrade} Status
                </span>
              </div>
              <div className="pl-4">
                <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider leading-tight">Realistic Range Available</span>
                <span className="text-2xl font-black tracking-tight text-emerald-800">~ {soh.currentRange} km</span>
                <span className="block text-[9px] text-slate-500 font-sans mt-0.5">
                  decreased from {dynamicVehicle?.rangeWLTP || 450} km baseline
                </span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-500/20 text-slate-700 rounded-lg flex items-start gap-2.5 font-sans font-medium text-[11px] leading-relaxed mt-2" id="ai-expert-box-1">
              <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
                <Sparkles className="w-5 h-5 text-emerald-700 inline" />
              </div>
              <div>
                <strong className="text-emerald-800 block mb-0.5 uppercase tracking-wide text-[10px] font-bold">AI Pro Verdict:</strong>
                {chemType === "NMC" ? 
                  "To optimize this NMC pack, charge to 80% daily, reserving 100% strictly for long-leg regional country voyages." : 
                  "Charge this LFP pack to 100% at least once a week. This keeps the battery management system calibrated so you don't experience sudden state percentage drops!"
                }
              </div>
            </div>
          </div>
        </div>
        )}

        {/* MODULE 2: SMART RECHARGING & FUEL COST CALCULATOR */}
        {(focusedSection === "all" || focusedSection === "charging") && (
          <div className="bg-white border-2 border-slate-200 p-6 sm:p-8 md:p-10 rounded-3xl shadow-sm space-y-6 flex flex-col justify-between text-left min-h-[75vh] md:min-h-[80vh]" id="card-ev-solar-savings-optimizer">
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 bg-yellow-50 rounded-lg text-yellow-650">
                <Sun size={16} className="font-bold shrink-0" />
              </span>
              <h3 className="font-sans font-bold text-base text-slate-950 tracking-tight">
                02. Stop overpaying for electricity — Schedule charging during off-peak windows or solar peak times
              </h3>
            </div>
            <div className="space-y-2 bg-[#fdfbf7] p-4 rounded-xl border border-[#ebdcc7] font-sans">
              <p className="text-xs text-slate-900 font-bold leading-normal">
                💰 Why this matters: Charging at standard daytime rates can cost 38¢/kWh, but overnight off-peak plans drops your cost to 8-15¢/kWh, and home solar daytime charging is virtually free (0¢/kWh).
              </p>
              <p className="text-xs text-slate-800 font-medium font-sans">
                🎯 Action to take: Tap your preferred charging source below, choose your power provider, and see exactly how much money you save compared to a petrol car.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-slate-100">
            {/* Daily Commute Distance slider */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-slate-600 text-xs font-sans font-semibold">
                <span className="text-[10px] font-mono text-[#050a12]">A. DAILY VEHICLE USAGE (DERIVED FROM COMMUTE SURVEY)</span>
                <strong className="text-[#1a1a1a] text-xs font-mono">{commuteDaily} km / day</strong>
              </div>
              <p className="text-[10px] text-slate-400 leading-none">Averages {commuteDaily} km daily based on {annualKm.toLocaleString()} km annual setting.</p>
            </div>

            {/* Plugs source options */}
            <div>
              <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1.5">B. CHOOSE WHEN & WHERE YOU CHARGE:</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setChargeMethod("solar")}
                  className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between h-15 ${
                    chargeMethod === "solar"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="text-[10.5px] font-extrabold block">☀️ Free Home Solar Panels</span>
                  <span className="text-[8.5px] font-normal font-mono text-slate-500">{(solarRate * 100).toFixed(1)}¢/kWh (Using daytime panels)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChargeMethod("offpeak")}
                  className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between h-15 ${
                    chargeMethod === "offpeak"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="text-[10.5px] font-extrabold block">🌙 Mapped Off-Peak Tariff</span>
                  <span className="text-[8.5px] font-normal font-mono text-slate-500">{(powerTariff * 100).toFixed(1)}¢/kWh (Direct Overnight Tariff)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChargeMethod("peak")}
                  className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between h-15 ${
                    chargeMethod === "peak"
                      ? "border-rose-500 bg-rose-50 text-rose-955 font-bold"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="text-[10.5px] font-extrabold block">🏠 Daytime Peak Rate</span>
                  <span className="text-[8.5px] font-normal font-mono text-slate-500">38.0¢/kWh (Plugged in peak hours)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChargeMethod("public_dc")}
                  className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between h-15 ${
                    chargeMethod === "public_dc"
                      ? "border-sky-500 bg-sky-50 text-sky-955 font-bold"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="text-[10.5px] font-extrabold block">⚡ Public Fast DC Chargers</span>
                  <span className="text-[8.5px] font-normal font-mono text-slate-500">74.0¢/kWh (Public travel stations)</span>
                </button>
              </div>
            </div>

            {/* Smart Preset Cost Modeler / Scheduler */}
            {chargeMethod === "offpeak" && ["globird-zero-hero", "amber-smart", "amber-wholesale", "origin-ev"].includes(powerCompany) && (
              <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-4 font-sans">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-mono font-bold text-emerald-700 block uppercase tracking-wider">
                    🔌 Preset Billing Estimator & Smart Alignment
                  </span>
                  <span className="text-[9.5px] font-mono bg-emerald-100 text-emerald-850 px-2 py-0.5 rounded-full font-bold">
                    {powerCompany === "globird-zero-hero" ? "GloBird Zero Hero" : (powerCompany === "amber-smart" || powerCompany === "amber-wholesale") ? "Amber Wholesale" : "Origin Loop EV"}
                  </span>
                </div>
                
                {powerCompany === "globird-zero-hero" && (() => {
                  const middayShare = chargeSchedules["globird-midday"] ?? 60;
                  const peakShare = chargeSchedules["globird-peak"] ?? 10;
                  const shoulderShare = Math.max(0, 100 - middayShare - peakShare);
                  const middayKwh = (middayShare / 100) * weeklyKwhNeeded;
                  const shoulderKwh = (shoulderShare / 100) * weeklyKwhNeeded;
                  const peakKwh = (peakShare / 100) * weeklyKwhNeeded;
                  const middayCost = 0;
                  const shoulderCost = shoulderKwh * 0.22;
                  const peakCost = peakKwh * 0.39;
                  const totalWeeklyCost = middayCost + shoulderCost + peakCost;

                  return (
                    <div className="space-y-4">
                      <div className="bg-white p-3.5 border border-emerald-100 rounded-xl space-y-3">
                        <p className="text-[11px] text-slate-700 leading-relaxed font-semibold">
                          Your GloBird Zero Hero plan provides <strong className="text-emerald-800">3 FREE charging hours daily (11:00 AM – 2:00 PM)</strong>. Standard shoulder is 22¢/kWh, and peak hours are 39¢/kWh.
                        </p>
                        
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                            <span className="block text-[8.5px] text-emerald-850 font-bold uppercase tracking-wider">Midday (Free)</span>
                            <strong className="block text-sm text-emerald-950 font-mono">0.0¢<span className="text-[9px] font-normal">/kWh</span></strong>
                            <span className="text-[8.5px] text-emerald-700 block mt-0.5">11am – 2pm</span>
                          </div>
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                            <span className="block text-[8.5px] text-blue-850 font-bold uppercase tracking-wider">Shoulder</span>
                            <strong className="block text-sm text-blue-950 font-mono">22.0¢<span className="text-[9px] font-normal">/kWh</span></strong>
                            <span className="text-[8.5px] text-emerald-700 block mt-0.5">Standard Off-peak</span>
                          </div>
                          <div className="p-2 bg-rose-50 border border-rose-100 rounded-lg">
                            <span className="block text-[8.5px] text-rose-850 font-bold uppercase tracking-wider">Peak Rate</span>
                            <strong className="block text-sm text-rose-950 font-mono">39.0¢<span className="text-[9px] font-normal">/kWh</span></strong>
                            <span className="text-[8.5px] text-rose-700 block mt-0.5">2pm – 8pm</span>
                          </div>
                        </div>

                        {/* Visual Allocation Bar */}
                        <div className="space-y-1">
                          <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider block">Your Weekly Charging Distribution:</span>
                          <div className="w-full h-4 rounded-full bg-slate-100 overflow-hidden flex text-[9px] font-bold text-white text-center font-mono select-none">
                            {middayShare > 0 && (
                              <div style={{ width: `${middayShare}%` }} className="bg-emerald-500 h-full flex items-center justify-center transition-all duration-300" title={`Midday Window: ${middayShare}%`}>
                                {middayShare}%
                              </div>
                            )}
                            {shoulderShare > 0 && (
                              <div style={{ width: `${shoulderShare}%` }} className="bg-emerald-500 h-full flex items-center justify-center transition-all duration-300" title={`Shoulder Window: ${shoulderShare}%`}>
                                {shoulderShare}%
                              </div>
                            )}
                            {peakShare > 0 && (
                              <div style={{ width: `${peakShare}%` }} className="bg-rose-500 h-full flex items-center justify-center transition-all duration-300" title={`Peak Window: ${peakShare}%`}>
                                {peakShare}%
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Interactive Sliders */}
                        <div className="space-y-2.5 pt-1">
                          {/* Slider 1: Midday */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10.5px]">
                              <span className="font-semibold text-slate-700 flex items-center gap-1">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                                Charge during Free 11am–2pm Window:
                              </span>
                              <strong className="text-emerald-800 font-mono">{middayShare}%</strong>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={middayShare}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                setChargeSchedules(prev => {
                                  const nextMidday = val;
                                  const nextPeak = prev["globird-peak"] ?? 10;
                                  const adjustedPeak = nextMidday + nextPeak > 100 ? 100 - nextMidday : nextPeak;
                                  return { ...prev, "globird-midday": nextMidday, "globird-peak": adjustedPeak };
                                });
                              }}
                              className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-100 rounded-lg"
                            />
                          </div>

                          {/* Slider 2: Peak */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10.5px]">
                              <span className="font-semibold text-slate-700 flex items-center gap-1">
                                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                                Charge during Peak 2pm–8pm Hours:
                              </span>
                              <strong className="text-rose-800 font-mono">{peakShare}%</strong>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={peakShare}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                setChargeSchedules(prev => {
                                  const nextPeak = val;
                                  const nextMidday = prev["globird-midday"] ?? 60;
                                  const adjustedMidday = nextMidday + nextPeak > 100 ? 100 - nextPeak : nextMidday;
                                  return { ...prev, "globird-midday": adjustedMidday, "globird-peak": nextPeak };
                                });
                              }}
                              className="w-full accent-rose-500 cursor-pointer h-1.5 bg-slate-100 rounded-lg"
                            />
                          </div>

                          {/* Read-only: Shoulder */}
                          <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium pt-0.5">
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                              Residual Shoulder Overnight charging:
                            </span>
                            <span className="font-mono font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded">{shoulderShare}%</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3 bg-white border border-emerald-100 rounded-xl text-[10.5px] text-slate-700 leading-relaxed space-y-1.5 shadow-3xs">
                        <div>
                          💡 <strong>Billing Predictor:</strong> Out of <strong>{weeklyKwhNeeded.toFixed(1)} kWh</strong> weekly needed:
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 ml-1 font-medium text-slate-650">
                          <li><strong className="text-emerald-700">{middayKwh.toFixed(1)} kWh</strong> free of charge ($0.00)</li>
                          <li><strong className="text-emerald-700">{shoulderKwh.toFixed(1)} kWh</strong> at shoulder tariff (${shoulderCost.toFixed(2)} weekly)</li>
                          <li><strong className="text-rose-700">{peakKwh.toFixed(1)} kWh</strong> at peak tariff (${peakCost.toFixed(2)} weekly)</li>
                        </ul>
                        <div className="pt-2 border-t border-dashed border-slate-150 flex justify-between font-bold text-slate-800 text-[11px]">
                          <span>Est. Blended Tariff:</span>
                          <span className="font-mono text-emerald-700">{(activeOffpeakRate * 100).toFixed(1)}¢ / kWh</span>
                        </div>
                        <div className="flex justify-between font-bold text-slate-850 text-[11px]">
                          <span>Total Weekly Energy Cost:</span>
                          <span className="font-mono text-emerald-700">${totalWeeklyCost.toFixed(2)} / week</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {(powerCompany === "amber-smart" || powerCompany === "amber-wholesale") && (() => {
                  const middayShare = chargeSchedules["amber-midday"] ?? 70;
                  const peakShare = chargeSchedules["amber-peak"] ?? 10;
                  const shoulderShare = Math.max(0, 100 - middayShare - peakShare);
                  const middayKwh = (middayShare / 100) * weeklyKwhNeeded;
                  const shoulderKwh = (shoulderShare / 100) * weeklyKwhNeeded;
                  const peakKwh = (peakShare / 100) * weeklyKwhNeeded;
                  const middayCost = middayKwh * 0.02;
                  const shoulderCost = shoulderKwh * 0.24;
                  const peakCost = peakKwh * 0.48;
                  const totalWeeklyCost = middayCost + shoulderCost + peakCost;

                  return (
                    <div className="space-y-4">
                      <div className="bg-white p-3.5 border border-emerald-100 rounded-xl space-y-3">
                        <p className="text-[11px] text-slate-700 leading-relaxed font-semibold">
                          Your Amber plan tracks real-time wholesale pricing. Solar midday abundance averages <strong className="text-emerald-800">2¢/kWh</strong>, shoulder averages 24¢/kWh, and peak wholesale averages 48¢/kWh.
                        </p>
                        
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                            <span className="block text-[8.5px] text-emerald-850 font-bold uppercase tracking-wider">Midday Solar</span>
                            <strong className="block text-sm text-emerald-950 font-mono">2.0¢<span className="text-[9px] font-normal">/kWh</span></strong>
                            <span className="text-[8.5px] text-emerald-700 block mt-0.5">11am – 2pm</span>
                          </div>
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                            <span className="block text-[8.5px] text-blue-850 font-bold uppercase tracking-wider">Shoulder</span>
                            <strong className="block text-sm text-blue-950 font-mono">24.0¢<span className="text-[9px] font-normal">/kWh</span></strong>
                            <span className="text-[8.5px] text-emerald-700 block mt-0.5">Off-Peak Hours</span>
                          </div>
                          <div className="p-2 bg-amber-50 border border-amber-100 rounded-lg">
                            <span className="block text-[8.5px] text-amber-850 font-bold uppercase tracking-wider">Wholesale Peak</span>
                            <strong className="block text-sm text-amber-950 font-mono">48.0¢<span className="text-[9px] font-normal">/kWh</span></strong>
                            <span className="text-[8.5px] text-amber-700 block mt-0.5">5pm – 9pm</span>
                          </div>
                        </div>

                        {/* Visual Allocation Bar */}
                        <div className="space-y-1">
                          <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider block">Your Weekly Charging Distribution:</span>
                          <div className="w-full h-4 rounded-full bg-slate-100 overflow-hidden flex text-[9px] font-bold text-white text-center font-mono select-none">
                            {middayShare > 0 && (
                              <div style={{ width: `${middayShare}%` }} className="bg-emerald-500 h-full flex items-center justify-center transition-all duration-300" title={`Midday Solar: ${middayShare}%`}>
                                {middayShare}%
                              </div>
                            )}
                            {shoulderShare > 0 && (
                              <div style={{ width: `${shoulderShare}%` }} className="bg-emerald-500 h-full flex items-center justify-center transition-all duration-300" title={`Shoulder Window: ${shoulderShare}%`}>
                                {shoulderShare}%
                              </div>
                            )}
                            {peakShare > 0 && (
                              <div style={{ width: `${peakShare}%` }} className="bg-amber-500 h-full flex items-center justify-center transition-all duration-300" title={`Peak Window: ${peakShare}%`}>
                                {peakShare}%
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Interactive Sliders */}
                        <div className="space-y-2.5 pt-1">
                          {/* Slider 1: Midday */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10.5px]">
                              <span className="font-semibold text-slate-700 flex items-center gap-1">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                                Charge during Cheap Midday Solar:
                              </span>
                              <strong className="text-emerald-800 font-mono">{middayShare}%</strong>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={middayShare}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                setChargeSchedules(prev => {
                                  const nextMidday = val;
                                  const nextPeak = prev["amber-peak"] ?? 10;
                                  const adjustedPeak = nextMidday + nextPeak > 100 ? 100 - nextMidday : nextPeak;
                                  return { ...prev, "amber-midday": nextMidday, "amber-peak": adjustedPeak };
                                });
                              }}
                              className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-100 rounded-lg"
                            />
                          </div>

                          {/* Slider 2: Peak */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10.5px]">
                              <span className="font-semibold text-slate-700 flex items-center gap-1">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                                Charge during Peak Wholesale Hours:
                              </span>
                              <strong className="text-amber-800 font-mono">{peakShare}%</strong>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={peakShare}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                setChargeSchedules(prev => {
                                  const nextPeak = val;
                                  const nextMidday = prev["amber-midday"] ?? 70;
                                  const adjustedMidday = nextMidday + nextPeak > 100 ? 100 - nextPeak : nextMidday;
                                  return { ...prev, "amber-midday": adjustedMidday, "amber-peak": nextPeak };
                                });
                              }}
                              className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-100 rounded-lg"
                            />
                          </div>

                          {/* Read-only: Shoulder */}
                          <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium pt-0.5">
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                              Residual Shoulder Overnight charging:
                            </span>
                            <span className="font-mono font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded">{shoulderShare}%</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3 bg-white border border-emerald-100 rounded-xl text-[10.5px] text-slate-700 leading-relaxed space-y-1.5 shadow-3xs">
                        <div>
                          💡 <strong>Billing Predictor:</strong> Out of <strong>{weeklyKwhNeeded.toFixed(1)} kWh</strong> weekly needed:
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 ml-1 font-medium text-slate-650">
                          <li><strong className="text-emerald-700">{middayKwh.toFixed(1)} kWh</strong> solar cheap window (${middayCost.toFixed(2)} weekly)</li>
                          <li><strong className="text-emerald-700">{shoulderKwh.toFixed(1)} kWh</strong> shoulder window (${shoulderCost.toFixed(2)} weekly)</li>
                          <li><strong className="text-rose-700">{peakKwh.toFixed(1)} kWh</strong> peak window (${peakCost.toFixed(2)} weekly)</li>
                        </ul>
                        <div className="pt-2 border-t border-dashed border-slate-150 flex justify-between font-bold text-slate-800 text-[11px]">
                          <span>Est. Blended Tariff:</span>
                          <span className="font-mono text-emerald-700">{(activeOffpeakRate * 100).toFixed(1)}¢ / kWh</span>
                        </div>
                        <div className="flex justify-between font-bold text-slate-850 text-[11px]">
                          <span>Total Weekly Energy Cost:</span>
                          <span className="font-mono text-emerald-700">${totalWeeklyCost.toFixed(2)} / week</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {powerCompany === "origin-ev" && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-700 leading-relaxed font-semibold">
                      Your Origin Loop plan charges at <strong className="text-emerald-900">8¢/kWh overnight (1:00 AM – 6:00 AM)</strong>. Grid peak charging during other hours defaults to 24¢/kWh.
                    </p>
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[10.5px] font-semibold text-slate-650">
                        <span>How much charging is done in the late-night (1 AM – 6 AM) saver window?</span>
                        <strong className="text-emerald-950 font-mono text-xs">{(chargeSchedules["origin-ev"] ?? 80)}% of charge</strong>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={chargeSchedules["origin-ev"] ?? 80}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setChargeSchedules(prev => ({ ...prev, "origin-ev": val }));
                        }}
                        className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-emerald-100 rounded-lg"
                      />
                      <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                        <span>0% (Peak Daytime)</span>
                        <span>100% (Pure overnight loop)</span>
                      </div>
                    </div>
                    <div className="p-2.5 bg-white border border-emerald-150 rounded-lg text-[10.5px] text-slate-650 leading-snug">
                      💡 <strong>Billing Predictor:</strong> Out of <strong>{weeklyKwhNeeded.toFixed(1)} kWh</strong> weekly, <strong>{(((chargeSchedules["origin-ev"] ?? 80) / 100) * weeklyKwhNeeded).toFixed(1)} kWh</strong> is billed overnight at <strong>8¢/kWh</strong>. Your effective average is <strong className="text-slate-900 font-mono font-bold">{(activeOffpeakRate * 100).toFixed(1)}¢ / kWh</strong>.
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Card 1: Running Costs */}
              <div className="p-5 bg-white border border-slate-200 rounded-xl text-left flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[9.5px] uppercase font-bold tracking-wider mb-2">
                    <DollarSign className="w-3.5 h-3.5 text-slate-500" />
                    Weekly Running Costs
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="text-xs text-slate-650 font-sans flex justify-between items-center bg-slate-50/50 p-2.5 rounded border border-slate-100">
                      <span>🔌 EV Charging Cost:</span>
                      <strong className="text-slate-900 font-mono font-bold">${weeklyChargingCost.toFixed(2)}</strong>
                    </div>
                    <div className="text-xs text-slate-650 font-sans flex justify-between items-center bg-slate-50/50 p-2.5 rounded border border-slate-100">
                      <span>⛽ Petrol baseline:</span>
                      <strong className="text-slate-505 font-mono line-through">${weeklyPetrolCost.toFixed(2)}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Annual Savings */}
              <div className="p-5 bg-emerald-50/60 border border-emerald-150 rounded-xl text-left flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-emerald-800 font-mono text-[9.5px] uppercase font-bold tracking-wider mb-2">
                    <Zap className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                    Annual Savings
                  </div>
                  <div className="mt-1">
                    <span className="text-2xl font-display font-black text-emerald-800 tracking-tight block">
                      +${Math.round(yearlySavings).toLocaleString()} <span className="text-xs font-mono text-emerald-700 font-bold">AUD</span>
                    </span>
                    <span className="text-[10.5px] text-emerald-950 leading-relaxed mt-1 block">
                      Saved every year compared to internal combustion gasoline baseline.
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Carbon Avoidance */}
              <div className="p-5 bg-amber-50/60 border border-amber-150 rounded-xl text-left flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-amber-850 font-mono text-[9.5px] uppercase font-bold tracking-wider mb-2">
                    <Wind className="w-3.5 h-3.5 text-amber-600" />
                    Carbon Prevention
                  </div>
                  <div className="mt-1">
                    <span className="text-2xl font-display font-black text-amber-900 tracking-tight block">
                      ~{Math.round(co2AbatementKgYearly).toLocaleString()} <span className="text-xs font-mono text-amber-700 font-bold">kg</span>
                    </span>
                    <span className="text-[10.5px] text-amber-950 leading-relaxed mt-1 block">
                      Of tailpipe CO2 greenhouse greenhouse emission avoided annually.
                    </span>
                  </div>
                </div>
              </div>

            </div>

            <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-slate-800 rounded-lg flex items-start gap-2.5 font-sans font-medium text-[11px] leading-relaxed" id="ai-expert-box-2">
              <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
                <Sun className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <strong className="text-emerald-850 block mb-0.5 uppercase tracking-wide text-[10px]">AI Smart Utility Advice:</strong>
                {solarAtHome 
                  ? "Rooftop solar excess is detected! Synchronizing midday charges bypasses grid billing completely, netting 100% clean, self-produced electromotive flow!" 
                  : "Consider adding time-of-use tariffs. Your overnight utility power is priced below standard petrol, representing a massive annual discount!"
                }
              </div>
            </div>
          </div>
        </div>
        )}

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch mt-6">
        
        {/* MODULE 3: AERODYNAMICS SPEED STRESS & HIGHWAY PRE-CONDITIONING */}
        <div className="bg-white border-2 border-slate-200 p-6 sm:p-8 md:p-10 rounded-3xl shadow-sm space-y-6 flex flex-col justify-between text-left min-h-[75vh] md:min-h-[80vh]" id="card-aerodynamics-speed-efficiency">
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 bg-emerald-50 rounded-lg text-emerald-700">
                <Wind size={16} className="font-bold shrink-0" />
              </span>
              <h3 className="font-sans font-bold text-base text-slate-950 tracking-tight">
                03. Defeat aerodynamic drag — Find your optimal cruising speed and driving range
              </h3>
            </div>
            <div className="space-y-2 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 font-sans">
              <p className="text-xs text-emerald-950 font-bold leading-normal">
                🚀 Why this matters: Aerodynamic resistance increases exponentially at highway speeds. Speeding up from 100km/h to 115km/h can cut your real-world battery range by over 20%.
              </p>
              <p className="text-xs text-emerald-900 font-medium font-sans">
                🎯 Action to take: Tap or drag the highway slider below to simulate cruising speeds, toggle winter pre-heating, and see exactly how many real-world kilometers you can get on a single charge.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-slate-100">
            {/* Speed selection */}
            <div>
              <div className="flex justify-between items-center text-slate-600 text-xs font-semibold mb-1 font-sans">
                <span className="text-[10px] font-mono text-slate-400">A. TARGET HIGHWAY HIGHWAY SPEED</span>
                <strong className="text-slate-900 font-mono text-xs">{cruiseSpeed} km/h</strong>
              </div>
              <input
                type="range"
                min="80"
                max="130"
                step="5"
                value={cruiseSpeed}
                onChange={(e) => setCruiseSpeed(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded appearance-none cursor-pointer accent-emerald-700"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-mono font-semibold uppercase">
                <span>80 km/h (Scenic Backroads)</span>
                <span>130 km/h (NT Speed Zones)</span>
              </div>
            </div>

            {/* Heating AC settings and preconditioning */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1">B. Cabin Climate Load</span>
                <select
                  value={acConfig}
                  onChange={(e) => setAcConfig(e.target.value as "off" | "mild" | "extreme")}
                  className="bg-slate-50 border border-slate-200 py-2 px-3 text-xs w-full focus:outline-none focus:border-emerald-500 rounded-lg cursor-pointer text-slate-800 font-medium font-sans"
                >
                  <option value="off">💨 Cabin Climate Fan Only (Off)</option>
                  <option value="mild">❄️ Standard AC active / Moderate Cooling</option>
                  <option value="extreme">🔥 Extreme Heating Active (Winter Heat-pump Load)</option>
                </select>
              </div>

              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1">C. Mains Outlet Preconditioning</span>
                <div className="flex items-center h-10">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={preconditioning}
                      onChange={(e) => setPreconditioning(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 accent-emerald-700 mt-0.5"
                    />
                    <span className="text-[11.5px] text-slate-700 font-semibold font-sans">
                      Preconditioning Active while plugged in
                      <span className="text-[8.5px] block font-normal text-slate-400 leading-none">Pre-cools battery/cabin before departure</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl font-mono text-left space-y-2">
            <span className="text-[9px] uppercase tracking-wider text-emerald-800 font-extrabold block">🚨 Aerodynamic Drag Impact Verdict</span>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="pr-1 text-left">
                <span className="text-[10px] text-slate-500 block uppercase font-bold leading-normal">Driving Wind Resistance Multiplier</span>
                <span className="text-xl font-black text-slate-900">{dragRatio.toFixed(2)}x drag force</span>
                <span className="text-[8.5px] text-slate-500 block font-sans">relative to lab baseline 90 km/h baseline</span>
              </div>
              
              <div className="sm:pl-4 text-left">
                <span className="text-[10px] text-slate-500 block uppercase font-bold leading-normal">Realistic Estimated Driving Range</span>
                <span className="text-xl font-black text-emerald-800">{realisticHighwayRange} km</span>
                <span className="text-[8.5px] text-slate-500 block font-sans mt-0.5">
                  ({percentageOfAdvertised}% of advertised {nominalRangeWLTP}km WLTP)
                </span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-500/20 text-slate-700 rounded-lg flex items-start gap-2.5 font-sans font-medium text-[11px] leading-relaxed mt-2" id="ai-expert-box-3">
              <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
                <Wind className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <strong className="text-emerald-800 block mb-0.5 uppercase tracking-wide text-[10px] font-bold">AI Drag Force Diagnostic:</strong>
                Air conditioning cabin temperature regulates the direct voltage drawing line. By turning on <strong>preconditioning</strong> while connected to home AC mains power, cells pre-balance perfectly—saving up to 8% range loss!
              </div>
            </div>
          </div>
        </div>

        {/* MODULE 4: TYRE COMPOUND FRICTION & REGEN BRAKE LONGEVITY */}
        <div className="bg-white border-2 border-slate-200 p-6 sm:p-8 md:p-10 rounded-3xl shadow-sm space-y-6 flex flex-col justify-between text-left min-h-[75vh] md:min-h-[80vh]" id="card-ev-maintenance-mechanics">
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
                <Droplet size={16} className="font-bold shrink-0" />
              </span>
              <h3 className="font-sans font-bold text-base text-slate-955 tracking-tight">
                04. Make brakes and tyres last twice as long with regenerative braking
              </h3>
            </div>
            <div className="space-y-2 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 font-sans">
              <p className="text-xs text-emerald-955 font-bold leading-normal">
                🛞 Why this matters: Instant motor torque puts higher stress on tyres, but electromagnetic regenerative braking (one-pedal driving) recaptures kinetic energy into the battery instead of wearing out physical brake pads.
              </p>
              <p className="text-xs text-emerald-900 font-medium font-sans">
                🎯 Action to take: Choose your torque style and regenerative braking strength below to calculate the expected mileage lifespan of your tyres and pads.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-slate-100">
            {/* Driving launch pattern */}
            <div>
              <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1.5">A. Torque Launch Driving Style</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "eco", label: "🌱 Gentle Glide", desc: "Preserves rubber" },
                  { key: "commute", label: "🚗 Standard Mix", desc: "Typical usage" },
                  { key: "sport", label: "🔥 Red-Light Rocket", desc: "Smokey torque" }
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setAccStyle(item.key as "eco" | "commute" | "sport")}
                    className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between font-sans ${
                      accStyle === item.key
                        ? "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span className="text-[11px] font-bold block">{item.label}</span>
                    <span className="text-[8.5px] font-normal text-slate-505 leading-none mt-1">{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Regen Braking settings */}
            <div>
              <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1.5">B. Electromagnetic Regenerative Braking setting</span>
              <div className="grid grid-cols-3 gap-2 font-sans">
                {[
                  { key: "none", label: "🚫 Coast Only", desc: "No regen recovery" },
                  { key: "medium", label: "⚡ Medium Blended", desc: "Shared braking load" },
                  { key: "onepedal", label: "🔋 One-Pedal Drive", desc: "Max motor deceleration" }
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setRegenSetting(item.key as "none" | "medium" | "onepedal")}
                    className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between ${
                      regenSetting === item.key
                        ? "border-emerald-500 bg-emerald-50/70 text-emerald-950 font-bold"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span className="text-[11px] font-bold block">{item.label}</span>
                    <span className="text-[8.5px] font-normal text-slate-505 leading-none mt-1">{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5">
            <div className="grid grid-cols-2 gap-4 divide-x divide-slate-200 font-sans text-left">
              <div>
                <span className="text-[9.5px] font-mono text-slate-400 block uppercase font-bold leading-none">Est. Tyre Lifespan</span>
                <span className="text-xl font-display font-black text-slate-900 mt-1 block">
                  ~ {friction.tyreLifespanKm.toLocaleString()} km
                </span>
                <span className="text-[8px] font-mono text-slate-400 block uppercase mt-0.5">using high-compound ev tyres</span>
              </div>

              <div className="pl-4">
                <span className="text-[9.5px] font-mono text-slate-500 block uppercase font-bold leading-none">Brake pads lifespan</span>
                <span className="text-xl font-display font-black text-emerald-800 mt-1 block">
                  ~ {friction.brakePadLifespanKm.toLocaleString()} km
                </span>
                <span className="text-[8px] font-mono text-[#10b981] block uppercase mt-0.5 font-bold">magnetic regeneration save</span>
              </div>
            </div>

            <div className="p-3 bg-pink-100 border border-pink-200 text-slate-900 rounded-lg flex items-start gap-2.5 font-sans font-medium text-[11px] leading-relaxed mt-2" id="ai-expert-box-4">
              <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
                <Droplet className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <strong className="text-red-750 block mb-0.5 uppercase tracking-wide text-[10px]">AI Friction & Wear Advisor:</strong>
                {accStyle === "sport" && "⚠️ Extreme launch behaviors degrade high-grip performance rubber at double speed. "}
                {regenSetting === "onepedal" && "⭐ One-Pedal driving forces the electric motor to act as a generator during slow down, capturing energy and sparing physical brake discs fully."}
                {accStyle !== "sport" && regenSetting !== "onepedal" && "💡 Keep smooth driving. Restricting high-torque matches and using regenerative braking extends tyre and pad lifespan."}
              </div>
            </div>
          </div>
        </div>

        {/* MODULE 5: 12V AUXILIARY BATTERY HEALTH MONITOR & EDUCATION */}
        {(focusedSection === "all" || focusedSection === "lifespan") && (
          <div className="bg-white border-2 border-slate-200 p-6 sm:p-8 md:p-10 rounded-3xl shadow-sm space-y-6 flex flex-col justify-between text-left min-h-[75vh] md:min-h-[80vh]" id="card-12v-battery-health-simulator">
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="p-1.5 bg-emerald-50 rounded-lg text-emerald-700">
                  <Activity size={16} className="font-bold shrink-0" />
                </span>
                <h3 className="font-sans font-bold text-base text-slate-950 tracking-tight">
                  05. Monitor your 12V auxiliary battery health and prevent stand-by "dead bricking"
                </h3>
              </div>
              <div className="space-y-2 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 font-sans">
                <p className="text-xs text-emerald-955 font-bold leading-normal">
                  💡 Why this matters: All safety systems, hazard lights, computer displays, and main high-voltage contactors are powered exclusively by a standard 12V lead-acid or Li-ion auxiliary battery. If this 12V cell drains completely, the entire vehicle bricks!
                </p>
                <p className="text-xs text-emerald-900 font-medium">
                  🎯 Action to take: Tune the standby parasitic load, battery age, and top-up schedules below to simulate auxiliary state of health (SOH) and prevent emergency breakdown events.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-slate-100">
              {/* Parasitic load selector */}
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block mb-1.5">A. Accessory Standby Parasitic Load</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: "low", label: "🍃 Standard Low", desc: "Pure vehicle standby" },
                    { key: "medium", label: "📹 Dashcam Active", desc: "Always-on surveillance" },
                    { key: "high", label: "🚨 Critical Accessory", desc: "OBD scanners / Door open" }
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTwelveVoltParasiticDrain(item.key as "low" | "medium" | "high")}
                      className={`p-2 rounded-lg border-2 text-center transition-all cursor-pointer flex flex-col justify-between ${
                        twelveVoltParasiticDrain === item.key
                          ? "border-emerald-500 bg-emerald-50/70 text-emerald-950 font-bold"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span className="text-[11px] font-bold block">{item.label}</span>
                      <span className="text-[8.5px] font-normal text-slate-500 leading-none mt-1">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Maintenance Schedule Switch */}
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block mb-1.5">B. Battery Saver / Smart Sleep Mode</span>
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1.5 font-sans">
                  <button
                    type="button"
                    onClick={() => setTwelveVoltMaintenanceMode(true)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition ${
                      twelveVoltMaintenanceMode ? "bg-emerald-600 text-white" : "hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    Enabled (HV Top-ups ON)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTwelveVoltMaintenanceMode(false)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition ${
                      !twelveVoltMaintenanceMode ? "bg-amber-600 text-white" : "hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    Disabled (Risky deep sleep)
                  </button>
                </div>
              </div>

              {/* Auxiliary battery age slider */}
              <div>
                <div className="flex justify-between items-center text-slate-600 mb-1">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">C. 12V Auxiliary Battery Age</span>
                  <strong className="text-slate-900 text-xs font-mono">{twelveVoltBatteryAge} {twelveVoltBatteryAge === 1 ? "Year" : "Years"}</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={twelveVoltBatteryAge}
                  onChange={(e) => setTwelveVoltBatteryAge(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-slate-200 rounded"
                />
              </div>
            </div>

            {/* CALCULATED OUTPUT SLATE */}
            <div className="mt-5 p-4 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl space-y-3 font-mono text-left relative">
              <span className="text-[9px] uppercase text-emerald-800 font-extrabold block">★ Auxiliary 12V Health Diagnostics</span>
              
              <div className="grid grid-cols-2 gap-4 divide-x divide-slate-200">
                <div className="pr-1">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider leading-tight">12V State of Health (SOH)</span>
                  <span className="text-2xl font-black tracking-tight text-slate-900">{twelveVolt.finalTwelveVoltSoh}%</span>
                  <span className={`block text-[10px] font-bold tracking-wider font-sans mt-0.5`}>
                    Grade: <strong className="text-emerald-800">{twelveVolt.grade}</strong>
                  </span>
                </div>

                <div className="pl-4">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider leading-tight">Operational Status</span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold font-sans mt-1.5 border ${twelveVolt.stateColor}`}>
                    <span>{twelveVolt.iconLabel}</span>
                    <span>{twelveVolt.stateLabel}</span>
                  </span>
                </div>
              </div>

              <div className="p-3 bg-emerald-55/70 border border-emerald-150 text-emerald-950 rounded-lg flex items-start gap-2.5 font-sans font-medium text-[11px] leading-relaxed mt-2" id="ai-12v-expert-box">
                <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
                  <Sparkles className="w-5 h-5 text-emerald-600 animate-pulse" />
                </div>
                <div>
                  <strong className="text-emerald-900 block mb-0.5 uppercase tracking-wide text-[10px]">12V Maintenance Guide:</strong>
                  {twelveVoltBatteryAge >= 4 && "⚠️ Auxiliary cells usually wear out after 3-4 years. Proactively replacing yours avoids lock-outs. "}
                  {twelveVoltParasiticDrain === "high" && "🚨 Constant active accessory loads deplete high-voltage reserve blocks while trying to preserve 12V. Avoid leaving devices in OBD ports overnight. "}
                  {twelveVoltMaintenanceMode ? "⭐ Smart battery saver is active, periodically pulsing current from the massive high-voltage pack to trickle charge your 12V battery." : "⚠️ Warning: Smart saver disabled! Long holiday storage will deplete the 12V battery and lock you out."}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* SECTION 5: ACCORDION FOR RUNNING QUESTIONS */}
      <div className="bg-[#fcfdfd] border-2 border-slate-200 p-6 sm:p-8 md:p-10 rounded-3xl shadow-sm text-left font-sans min-h-[70vh] flex flex-col justify-between" id="section-ev-running-questions-accordion">
        <div className="space-y-3 mb-6">
          <div className="flex items-center gap-2">
            <Info size={18} className="text-emerald-600 animate-pulse" />
            <h3 className="text-xl font-display font-bold text-slate-900">
              Get instant answers to critical questions about highway charging, public safety, and cold weather
            </h3>
          </div>
          <div className="space-y-2 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 font-sans">
            <p className="text-xs text-emerald-950 font-bold leading-normal">
              🙋 Why this matters: Unfamiliarity shouldn't hinder your driving confidence. This reference compiles official advice and owner experiences across Australia to keep your road trips simple and safe.
            </p>
            <p className="text-xs text-emerald-900 font-medium font-sans">
              🎯 Action to take: Click any question below to immediately expand practical, clear answers about real-world highway charging layouts, towing limits, and heat degradation.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {accordionQuestions.map((qa, index) => {
            const isOpen = openAccordion === index;
            return (
              <div key={index} className="py-3.5">
                <button
                  type="button"
                  onClick={() => toggleAccordion(index)}
                  className="flex items-center justify-between w-full text-left font-sans text-xs sm:text-sm font-extrabold text-slate-900 hover:text-emerald-800 transition cursor-pointer select-none"
                >
                  <span className="flex items-start gap-2.5">
                    <span className="text-emerald-600 shrink-0 select-none">Q{index + 1}.</span>
                    <span>{qa.title}</span>
                  </span>
                  <span className="text-slate-400 shrink-0 ml-2">
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-2.5 pl-6 pr-4 text-xs text-slate-600 leading-relaxed font-sans font-medium animate-fadeIn">
                    {qa.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
