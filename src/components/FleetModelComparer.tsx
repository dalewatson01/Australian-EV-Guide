import React, { useState, useEffect, useMemo } from "react";
import { EV } from "../types";
import { 
  getCalculatedStateDriveaway, 
  calculateVictoriaSavings 
} from "../evData";
import { 
  Zap, 
  DollarSign, 
  Check, 
  Car, 
  Trash2, 
  Sliders, 
  TrendingUp, 
  Award,
  AlertTriangle,
  Info,
  Calendar,
  Layers,
  Leaf,
  Sparkles
} from "lucide-react";
import { renderCarPattern } from "./CarRenderer";

function SafeImage({ src, alt, className, bodyType }: { src: string | undefined; alt: string; className?: string; bodyType?: string }) {
  const [error, setError] = useState(false);
  const text = alt || "EV Model Image";

  // Check for client-side user uploaded image overrides matching the model alt text
  const resolvedSrc = useMemo(() => {
    try {
      const parts = text.split(" ");
      if (parts.length >= 1) {
        const b = parts[0].toLowerCase().trim();
        const m = parts.slice(1).join(" ").toLowerCase().trim();
        const lookupKey = `ev_custom_img_${b}_${m}`.replace(/[^a-z0-9]+/g, "_");
        const stored = localStorage.getItem(lookupKey);
        if (stored) return stored;

        // Try exact match matching
        const simpleKey = `${b}-${m}`.replace(/[^a-z0-9]+/g, "-");
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("ev_custom_img_") && k.toLowerCase().includes(simpleKey)) {
            const val = localStorage.getItem(k);
            if (val) return val;
          }
        }
      }
    } catch (e) {
      // ignore
    }
    return src;
  }, [src, text]);

  const parts = text.split(" ");
  const brand = parts[0] || "EV";
  const model = parts.slice(1).join(" ") || "Model";

  const renderContent = () => {
    if (resolvedSrc && !error && !resolvedSrc.includes("blueprint")) {
      return (
        <img
          src={resolvedSrc}
          alt={alt}
          className="w-full h-full object-contain p-1"
          referrerPolicy="no-referrer"
          onError={() => setError(true)}
        />
      );
    }
    return renderCarPattern(brand, model, bodyType, true);
  };

  return (
    <div className={`w-full h-full relative overflow-hidden flex items-center justify-center select-none bg-gradient-to-tr from-slate-50 to-slate-100 border border-slate-200/60 rounded-xl ${className || ""}`}>
      <div className="w-full h-full flex items-center justify-center relative pb-6">
        {renderContent()}
      </div>
      {/* Elegantly name vehicle model clearly across the bottom of the card image */}
      <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 backdrop-blur-xs py-1.5 px-2.5 text-center border-t border-white/10 z-10">
        <span className="text-[10px] font-black text-white uppercase tracking-wider block truncate">
          {brand} {model}
        </span>
      </div>
    </div>
  );
}

interface FleetModelComparerProps {
  catalog: EV[];
  fleetSize: number;
  fleetAvgDailyKm: number;
  selectedState: string;
  petrolEconomy: number;
  petrolPrice: number;
  powerTariff: number;
  onSelectActiveFleetModel?: (id: string, modelType: "passenger" | "delivery" | "heavy") => void;
  onFleetStateChange?: (state: {
    col1Id: string;
    col2Id: string;
    col3Id: string;
    compareMode: "compare-full" | "fleet-mix";
    allocations: Record<string, number>;
  }) => void;
}

export default function FleetModelComparer({
  catalog,
  fleetSize,
  fleetAvgDailyKm,
  selectedState,
  petrolEconomy,
  petrolPrice,
  powerTariff,
  onSelectActiveFleetModel,
  onFleetStateChange
}: FleetModelComparerProps) {
  // Classify any vehicle into one of the 3 corporate classes
  const getVehicleFleetClass = (ev: EV): "passenger" | "delivery" | "heavy" => {
    if (ev.bodyType === "Van") {
      return "delivery";
    }
    if (ev.bodyType === "Ute / Truck" || ev.bodyType === "Large SUV") {
      return "heavy";
    }
    return "passenger";
  };

  // Sort catalog once
  const sortedCatalog = React.useMemo(() => {
    return [...catalog].sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
  }, [catalog]);

  // Dynamic defaults optimized for fleet users to showcase a mixed ecosystem
  const initCol1 = catalog.find(c => getVehicleFleetClass(c) === "passenger") || catalog[0];
  const initCol2 = catalog.find(c => getVehicleFleetClass(c) === "delivery") || catalog[1] || catalog[0];
  const initCol3 = catalog.find(c => getVehicleFleetClass(c) === "heavy") || catalog[2] || catalog[0];

  const [col1Id, setCol1Id] = useState<string>(() => initCol1?.id || "");
  const [col2Id, setCol2Id] = useState<string>(() => initCol2?.id || "");
  const [col3Id, setCol3Id] = useState<string>(() => initCol3?.id || "");

  // Category filters for each column's selection pool using unified classes
  const [col1Category, setCol1Category] = useState<string>("all");
  const [col2Category, setCol2Category] = useState<string>("all");
  const [col3Category, setCol3Category] = useState<string>("all");

  const categoryOptions = [
    { value: "all", label: "📂 All Vehicle Classes" },
    { value: "passenger", label: "🚗 Passenger Pool (Sedans, Hatches, SUVs)" },
    { value: "delivery", label: "🚐 Cargo & Delivery (Vans)" },
    { value: "heavy", label: "🛻 Heavy Duty / Utes & Trucks" }
  ];

  const col1Options = React.useMemo(() => {
    if (col1Category === "all") return sortedCatalog;
    return sortedCatalog.filter(item => getVehicleFleetClass(item) === col1Category);
  }, [sortedCatalog, col1Category]);

  const col2Options = React.useMemo(() => {
    if (col2Category === "all") return sortedCatalog;
    return sortedCatalog.filter(item => getVehicleFleetClass(item) === col2Category);
  }, [sortedCatalog, col2Category]);

  const col3Options = React.useMemo(() => {
    if (col3Category === "all") return sortedCatalog;
    return sortedCatalog.filter(item => getVehicleFleetClass(item) === col3Category);
  }, [sortedCatalog, col3Category]);

  // Mode: "compare-full" (compare full fleet size of each) vs "fleet-mix" (allocate vehicle mix)
  const [compareMode, setCompareMode] = useState<"compare-full" | "fleet-mix">("compare-full");

  // Mix allocations (counts of each model, initialized to split the total fleet size)
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  // Sync allocations length if fleetSize changes
  useEffect(() => {
    const defaultShare = Math.floor(fleetSize / 3);
    const remainder = fleetSize % 3;
    setAllocations({
      [col1Id]: defaultShare + (remainder > 0 ? 1 : 0),
      [col2Id]: defaultShare + (remainder > 1 ? 1 : 0),
      [col3Id]: defaultShare
    });
  }, [fleetSize, col1Id, col2Id, col3Id]);

  // Notify parent state on any state change
  useEffect(() => {
    if (onFleetStateChange) {
      onFleetStateChange({
        col1Id,
        col2Id,
        col3Id,
        compareMode,
        allocations
      });
    }
  }, [col1Id, col2Id, col3Id, compareMode, allocations, onFleetStateChange]);

  // Retrieve the 3 vehicles
  const v1 = catalog.find(c => c.id === col1Id) || catalog[0];
  const v2 = catalog.find(c => c.id === col2Id) || catalog[1] || catalog[0];
  const v3 = catalog.find(c => c.id === col3Id) || catalog[2] || catalog[1] || catalog[0];

  if (!v1) {
    return <div className="text-xs text-slate-500">No vehicle catalog available for fleet comparison.</div>;
  }

  // Calculate bulk discount percentage based on count
  const getBulkDiscountRate = (count: number) => {
    if (count <= 5) return 0.03;
    if (count <= 15) return 0.08;
    if (count <= 40) return 0.12;
    return 0.15;
  };

  // Safe driveaway helper
  const getDriveaway = (ev: EV) => {
    const stateKey = selectedState === "VIC" ? "driveawayEst" : `driveaway${selectedState}`;
    return getCalculatedStateDriveaway(ev, stateKey);
  };

  // Individual model calculations
  const getSimSpecs = (ev: EV, qty: number) => {
    const resolvedClass: "passenger" | "delivery" | "heavy" = getVehicleFleetClass(ev);

    // Standard single driveaway & MSRP
    const driveawaySingle = getDriveaway(ev);
    const msrpSingle = ev.priceMSRP;

    // Apply bulk discount onto standard MSRP & driveaway
    const dRate = getBulkDiscountRate(qty);
    const driveawayBulkTotal = driveawaySingle * qty * (1 - dRate);
    const msrpBulkTotal = msrpSingle * qty * (1 - dRate);

    // Operational energy draw details
    // Standard Wh/km fallback if not provided
    const efficiency = ev.efficiencyWhKm || (resolvedClass === "heavy" ? 280 : (resolvedClass === "delivery" ? 180 : 150));
    const kwhPerKm = efficiency / 1000;
    
    // Average travel daily per vehicle
    const dailyKwhPerVehicle = fleetAvgDailyKm * kwhPerKm;
    const totalDailyKwh = dailyKwhPerVehicle * qty;

    // Financial running costs daily versus equivalent petrol
    const petrolEconomyClassMultiplier = resolvedClass === "heavy" ? 19.5 : (resolvedClass === "delivery" ? 11.5 : 8.5);
    const petrolDailyFuelCost = (fleetAvgDailyKm / 100) * petrolEconomyClassMultiplier * petrolPrice * qty;
    
    // EV charging cost (blended: assuming 75% night off-peak tariff, 25% solar arbitrage or direct off-peak)
    const evDailyChargeCost = totalDailyKwh * powerTariff;
    const dailySavings = Math.max(0, petrolDailyFuelCost - evDailyChargeCost);
    const annualSavings = dailySavings * 365;

    // ESG Greenhouse Abatement
    // VIC grid: 0.62, NSW: 0.55, QLD: 0.60, etc.
    const stateGridIntensity = selectedState === "VIC" ? 0.62 : (selectedState === "NSW" ? 0.55 : (selectedState === "QLD" ? 0.60 : (selectedState === "SA" ? 0.18 : (selectedState === "ACT" ? 0.00 : (selectedState === "TAS" ? 0.02 : (selectedState === "WA" ? 0.48 : 0.45))))));
    const annualCollectiveKm = qty * fleetAvgDailyKm * 365;
    
    // CO2 intensity: Petrol standard vs EV grid demand
    const petrolEmissionFactorKey = resolvedClass === "heavy" ? 0.780 : (resolvedClass === "delivery" ? 0.220 : 0.145);
    const petrolAnnualCO2Kg = annualCollectiveKm * petrolEmissionFactorKey;
    const evAnnualCO2Kg = (totalDailyKwh * 365) * stateGridIntensity;
    const netAvertedCO2Kg = Math.max(0, petrolAnnualCO2Kg - evAnnualCO2Kg);
    const netAvertedCO2Tonnes = netAvertedCO2Kg / 1000;
    const accuCreditValue = netAvertedCO2Tonnes * 38.50; // $38.50/tonne corporate guideline offset value

    return {
      resolvedClass,
      driveawaySingle,
      msrpSingle,
      discountPercentage: Math.round(dRate * 100),
      driveawayBulkTotal,
      efficiency,
      totalDailyKwh,
      evDailyChargeCost,
      petrolDailyFuelCost,
      dailySavings,
      annualSavings,
      netAvertedCO2Tonnes,
      accuCreditValue,
      batteryType: ev.batteryCapacity >= 65 ? "NMC Lithium" : "LFP Blade Battery"
    };
  };

  const sims = {
    col1: getSimSpecs(v1, compareMode === "compare-full" ? fleetSize : (allocations[col1Id] || 0)),
    col2: getSimSpecs(v2, compareMode === "compare-full" ? fleetSize : (allocations[col2Id] || 0)),
    col3: getSimSpecs(v3, compareMode === "compare-full" ? fleetSize : (allocations[col3Id] || 0))
  };

  // Combined fleet mix stats (only relevant when in "fleet-mix" mode)
  const totalAllocated = (allocations[col1Id] || 0) + (allocations[col2Id] || 0) + (allocations[col3Id] || 0);
  const isAllocationMatch = totalAllocated === fleetSize;

  const combinedMixStats = React.useMemo(() => {
    const q1 = allocations[col1Id] || 0;
    const q2 = allocations[col2Id] || 0;
    const q3 = allocations[col3Id] || 0;

    const totalQty = q1 + q2 + q3;
    if (totalQty === 0) return null;

    const s1 = getSimSpecs(v1, q1);
    const s2 = getSimSpecs(v2, q2);
    const s3 = getSimSpecs(v3, q3);

    const driveawaySum = (q1 > 0 ? s1.driveawayBulkTotal : 0) + (q2 > 0 ? s2.driveawayBulkTotal : 0) + (q3 > 0 ? s3.driveawayBulkTotal : 0);
    const dailyKwhSum = (q1 > 0 ? s1.totalDailyKwh : 0) + (q2 > 0 ? s2.totalDailyKwh : 0) + (q3 > 0 ? s3.totalDailyKwh : 0);
    const dailySavingsSum = (q1 > 0 ? s1.dailySavings : 0) + (q2 > 0 ? s2.dailySavings : 0) + (q3 > 0 ? s3.dailySavings : 0);
    const co2TonnesSum = (q1 > 0 ? s1.netAvertedCO2Tonnes : 0) + (q2 > 0 ? s2.netAvertedCO2Tonnes : 0) + (q3 > 0 ? s3.netAvertedCO2Tonnes : 0);
    const accuSum = (q1 > 0 ? s1.accuCreditValue : 0) + (q2 > 0 ? s2.accuCreditValue : 0) + (q3 > 0 ? s3.accuCreditValue : 0);

    return {
      totalQty,
      driveawaySum,
      dailyKwhSum,
      dailySavingsSum,
      annualSavingsSum: dailySavingsSum * 365,
      co2TonnesSum,
      accuSum,
      avgWhKm: ((s1.efficiency * q1) + (s2.efficiency * q2) + (s3.efficiency * q3)) / totalQty
    };
  }, [allocations, col1Id, col2Id, col3Id, v1, v2, v3, fleetAvgDailyKm, petrolPrice, powerTariff, selectedState]);

  // Allocation modifier
  const adjustAlloc = (id: string, amount: number) => {
    const current = allocations[id] || 0;
    const nextVal = Math.max(0, current + amount);
    setAllocations(prev => ({
      ...prev,
      [id]: nextVal
    }));
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 md:p-6 space-y-6 antialiased shadow-xs" id="fleet-multi-model-comparer">
      <div className="border-b border-slate-200 pb-4">
        <div className="flex items-center gap-1.5 text-[#d97706] font-mono text-[10px] font-bold uppercase tracking-wider">
          <Layers size={13} />
          Procurement Division
        </div>
        <h3 className="text-xl font-serif italic font-bold text-slate-905 mt-0.5">
          Fleet Model Comparer & Custom Allocation Mixer
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-4xl">
          Model, compare, and allocate commercial electric vehicles (vans, trucks, and utes) alongside passenger sedans/SUVs across bulk pricing matrices, depot utility tariffs, and carbon offset frameworks.
        </p>
      </div>

      {/* Dynamic Selector for Single vs Mix Modeling - Visual highlight */}
      <div className="bg-[#fcfcfa] p-4.5 border border-slate-200 rounded-2xl space-y-3">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#d97706] font-extrabold block">
          Select Fleet Procurement Strategy
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setCompareMode("compare-full")}
            className={`flex items-start text-left p-4 rounded-xl border transition-all cursor-pointer ${
              compareMode === "compare-full"
                ? "bg-white border-slate-950 ring-2 ring-slate-950 shadow-xs"
                : "bg-slate-50/50 border-slate-200 hover:bg-slate-50 text-slate-700"
            }`}
          >
            <div className="shrink-0 mr-3 mt-1 h-5 w-5 rounded-full border-2 border-slate-900 flex items-center justify-center">
              {compareMode === "compare-full" && <div className="h-2.5 w-2.5 rounded-full bg-slate-900" />}
            </div>
            <div>
              <span className="text-xs font-sans font-black text-slate-950 block">🟢 Option A: Single-Model / Uniform Fleet</span>
              <p className="text-[11px] text-slate-550 leading-relaxed mt-1">
                Deploy 100% of your fleet using a single, uniform model type of vehicle. Perfect for single-purpose commercial transport or homogeneous pool cars.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCompareMode("fleet-mix")}
            className={`flex items-start text-left p-4 rounded-xl border transition-all cursor-pointer ${
              compareMode === "fleet-mix"
                ? "bg-white border-slate-950 ring-2 ring-slate-950 shadow-xs animate-fadeIn"
                : "bg-slate-50/50 border-slate-200 hover:bg-slate-50 text-slate-700"
            }`}
          >
            <div className="shrink-0 mr-3 mt-1 h-5 w-5 rounded-full border-2 border-slate-900 flex items-center justify-center">
              {compareMode === "fleet-mix" && <div className="h-2.5 w-2.5 rounded-full bg-slate-900" />}
            </div>
            <div>
              <span className="text-xs font-sans font-black text-slate-950 block">🎨 Option B: Multi-Model / Custom Fleet Mix</span>
              <p className="text-[11px] text-slate-550 leading-relaxed mt-1">
                Model a diverse enterprise ecosystem. Distribute your total <strong className="font-extrabold text-slate-800">{fleetSize} units</strong> among different categories (e.g., mixing Passenger SUVs, Last-Mile Vans, & Heavy Work Trucks).
              </p>
            </div>
          </button>
        </div>
      </div>

      {compareMode === "fleet-mix" && (
        <div className="bg-amber-50/50 border border-amber-250 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs font-sans">
          <div className="space-y-1 text-left">
            <span className="font-bold block text-amber-900 flex items-center gap-1">
              <Sparkles size={14} className="text-[#d97706]" />
              Interactive Multi-Model Fleet Allocation
            </span>
            <p className="text-[11px] text-slate-650 leading-relaxed max-w-3xl">
              Distribute your total <strong className="font-extrabold text-slate-800">{fleetSize} core vehicles</strong> across these 3 target models. Adjust quantities underneath each columns below to balance heavy rigidly powered segments against passenger sedans!
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Total Allocated:</span>
            <span className={`px-3 py-1 font-mono font-black text-sm rounded ${
              isAllocationMatch ? "bg-emerald-100 text-emerald-800 border-emerald-300 border" : "bg-red-100 text-red-850 border-red-350 border animate-pulse"
            }`}>
              {totalAllocated} / {fleetSize} units
            </span>
          </div>
        </div>
      )}

      {/* THREE-COLUMN GRID COMPARISON CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { 
            key: "col1", 
            ev: v1, 
            setEvId: setCol1Id, 
            sim: sims.col1, 
            allocQty: allocations[col1Id] || 0, 
            changeKey: col1Id,
            category: col1Category,
            setCategory: (cat: string) => {
              setCol1Category(cat);
              const filtered = cat === "all" ? sortedCatalog : sortedCatalog.filter(item => getVehicleFleetClass(item) === cat);
              if (filtered.length > 0) {
                if (!filtered.some(f => f.id === col1Id)) {
                  setCol1Id(filtered[0].id);
                  if (compareMode === "fleet-mix") {
                    setAllocations(prev => {
                      const nextAlloc = { ...prev };
                      const curVal = nextAlloc[col1Id] || 0;
                      delete nextAlloc[col1Id];
                      nextAlloc[filtered[0].id] = curVal;
                      return nextAlloc;
                    });
                  }
                }
              }
            },
            options: col1Options
          },
          { 
            key: "col2", 
            ev: v2, 
            setEvId: setCol2Id, 
            sim: sims.col2, 
            allocQty: allocations[col2Id] || 0, 
            changeKey: col2Id,
            category: col2Category,
            setCategory: (cat: string) => {
              setCol2Category(cat);
              const filtered = cat === "all" ? sortedCatalog : sortedCatalog.filter(item => getVehicleFleetClass(item) === cat);
              if (filtered.length > 0) {
                if (!filtered.some(f => f.id === col2Id)) {
                  setCol2Id(filtered[0].id);
                  if (compareMode === "fleet-mix") {
                    setAllocations(prev => {
                      const nextAlloc = { ...prev };
                      const curVal = nextAlloc[col2Id] || 0;
                      delete nextAlloc[col2Id];
                      nextAlloc[filtered[0].id] = curVal;
                      return nextAlloc;
                    });
                  }
                }
              }
            },
            options: col2Options
          },
          { 
            key: "col3", 
            ev: v3, 
            setEvId: setCol3Id, 
            sim: sims.col3, 
            allocQty: allocations[col3Id] || 0, 
            changeKey: col3Id,
            category: col3Category,
            setCategory: (cat: string) => {
              setCol3Category(cat);
              const filtered = cat === "all" ? sortedCatalog : sortedCatalog.filter(item => getVehicleFleetClass(item) === cat);
              if (filtered.length > 0) {
                if (!filtered.some(f => f.id === col3Id)) {
                  setCol3Id(filtered[0].id);
                  if (compareMode === "fleet-mix") {
                    setAllocations(prev => {
                      const nextAlloc = { ...prev };
                      const curVal = nextAlloc[col3Id] || 0;
                      delete nextAlloc[col3Id];
                      nextAlloc[filtered[0].id] = curVal;
                      return nextAlloc;
                    });
                  }
                }
              }
            },
            options: col3Options
          }
        ].map((col, index) => {
          const qty = compareMode === "compare-full" ? fleetSize : col.allocQty;

          // Helper to get friendly vehicle classification labels
          const getReadableVehicleClass = (bodyType: string) => {
            switch (bodyType) {
              case "Hatchback": return "🚗 Hatchback (Small/Passenger)";
              case "Sedan": return "🚗 Sedan (Passenger Pool)";
              case "Compact SUV": return "🚙 Compact SUV (City/Pool)";
              case "Medium SUV": return "🚙 Medium SUV (Executive/Pool)";
              case "Large SUV": return "🚙 Large SUV (Family/Utility)";
              case "Performance": return "🏎️ High Performance Sport";
              case "Van": return "🚐 Commercial Cargo Van";
              case "Ute / Truck": return "🛻 Fleet Ute & Rigid Truck";
              default: return "🚗 Passenger EV";
            }
          };

          return (
            <div 
              key={col.key} 
              className={`bg-white border text-left p-4 md:p-5 rounded-2xl flex flex-col justify-between transition-all shadow-xs relative ${
                qty > 0 
                  ? "border-slate-350 ring-1 ring-slate-205" 
                  : "border-slate-200 hover:border-slate-300 opacity-80"
              }`}
            >
              <div>
                {/* Column Selection Dropdown */}
                <div className="border-b border-slate-100 pb-3 mb-3 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-mono uppercase bg-[#112F20] text-emerald-300 px-2 py-0.5 rounded font-bold tracking-wider">
                      Model Choice {index + 1}
                    </span>
                    {qty > 0 && (
                      <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.2 border border-emerald-150 rounded">
                        {qty} Units active
                      </span>
                    )}
                  </div>

                  {/* 1. Category Classification Selector */}
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-mono uppercase tracking-wider text-slate-500 font-bold block">
                      📁 Classification Category
                    </label>
                    <select
                      value={col.category}
                      onChange={(e) => col.setCategory(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-[11px] px-2.5 py-1.5 rounded-lg font-bold text-slate-800 focus:outline-none cursor-pointer focus:border-slate-900"
                    >
                      {categoryOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  
                  {/* 2. Brand & Model dropdown filtered within Category */}
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-mono uppercase tracking-wider text-slate-500 font-bold block">
                      ⚡ Vehicle Choice List
                    </label>
                    <select
                      value={col.ev.id}
                      onChange={(e) => {
                        col.setEvId(e.target.value);
                        if (compareMode === "fleet-mix") {
                          // Transfer alloc volume
                          setAllocations(prev => {
                            const nextAlloc = { ...prev };
                            const currentVol = nextAlloc[col.ev.id] || 0;
                            delete nextAlloc[col.ev.id];
                            nextAlloc[e.target.value] = currentVol;
                            return nextAlloc;
                          });
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 text-xs font-serif-editorial italic font-extrabold p-2.5 focus:outline-none focus:border-slate-500 rounded-xl cursor-pointer text-slate-805"
                    >
                      {col.options.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.brand} {item.model} ({item.trim})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {/* Dynamic friendly Classification Badge */}
                  <div className="pt-1 select-none">
                    <span className="text-[9.5px] font-sans font-bold bg-slate-100 text-slate-700 py-1 px-2.5 rounded-md inline-block">
                      🏷️ {getReadableVehicleClass(col.ev.bodyType)}
                    </span>
                    <span className="text-[9.5px] block font-mono text-slate-400 mt-1">{col.ev.trim} • {col.ev.batteryCapacity}kWh</span>
                  </div>
                </div>

                {/* Allocation Counter for Fleet MIX Mode */}
                {compareMode === "fleet-mix" && (
                  <div className="bg-slate-50 border border-slate-200 p-3.5 text-center space-y-2 mb-4 rounded-xl">
                    <span className="text-[9px] uppercase tracking-wider text-slate-450 block font-mono font-bold">Configure Sector quantity</span>
                    <div className="flex justify-center items-center gap-4">
                      <button
                        type="button"
                        onClick={() => adjustAlloc(col.changeKey, -1)}
                        className="w-7 h-7 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-mono font-extrabold rounded-md flex items-center justify-center cursor-pointer shadow-2xs select-none active:scale-95"
                      >
                        -
                      </button>
                      <span className="text-lg font-mono font-black text-slate-900 w-10 text-center">{col.allocQty}</span>
                      <button
                        type="button"
                        onClick={() => adjustAlloc(col.changeKey, 1)}
                        className="w-7 h-7 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-mono font-extrabold rounded-md flex items-center justify-center cursor-pointer shadow-2xs select-none active:scale-95"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-[9px] block text-slate-400">{(col.allocQty / (fleetSize || 1) * 100).toFixed(0)}% mix of core capacity</span>
                  </div>
                )}

                {/* Static Specs card image */}
                <div className="w-full h-24 rounded-xl bg-slate-50/60 border border-slate-100 overflow-hidden mb-4 p-1 flex items-center justify-center">
                  <SafeImage src={col.ev.imageUrl} alt={`${col.ev.brand} ${col.ev.model}`} className="w-full h-full object-contain" bodyType={col.ev.bodyType} />
                </div>

                {/* Key Spec metrics layout list */}
                <div className="space-y-2 mt-4 text-[11px] font-mono">
                  <div className="flex justify-between pb-1.5 border-b border-dashed border-slate-150 text-slate-505">
                    <span>MSRP (per unit)</span>
                    <span className="font-extrabold text-slate-900">${col.ev.priceMSRP.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex justify-between pb-1.5 border-b border-dashed border-slate-150 text-slate-505">
                    <span>Local Driveaway (VIC style)</span>
                    <span className="font-extrabold text-slate-900">${col.sim.driveawaySingle.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between pb-1.5 border-b border-dashed border-slate-150 text-slate-505">
                    <span>WLTP Driving Range</span>
                    <span className="font-extrabold text-slate-900 text-amber-700">{col.ev.rangeWLTP} km</span>
                  </div>

                  <div className="flex justify-between pb-1.5 border-b border-dashed border-slate-150 text-slate-505">
                    <span>Battery Capacity</span>
                    <span className="font-extrabold text-slate-900">{col.ev.batteryCapacity} kWh ({col.sim.batteryType})</span>
                  </div>

                  <div className="flex justify-between pb-1.5 border-b border-dashed border-slate-150 text-slate-505">
                    <span>Simulated Consumption</span>
                    <span className="font-extrabold text-[#4f46e5]">{col.sim.efficiency} Wh / km</span>
                  </div>

                  {qty > 0 && (
                    <>
                      <div className="py-2.5 bg-slate-50 rounded-xl px-2.5 my-3 grid grid-cols-2 gap-2 text-[10px] text-slate-550 border border-slate-105">
                        <div>
                          <span className="text-[8px] uppercase font-bold text-slate-400 block tracking-wider">Subtotal MSRP Cost</span>
                          <span className="font-bold text-slate-905 block mt-0.5">${Math.round(col.sim.msrpSingle * qty).toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[8px] uppercase font-bold text-slate-400 block tracking-wider">Bulk Corp Outlay</span>
                          <span className="font-bold text-emerald-800 block mt-0.5">${Math.round(col.sim.driveawayBulkTotal).toLocaleString()}</span>
                          <span className="text-[7.5px] text-emerald-700 font-semibold block">{col.sim.discountPercentage}% Discount App</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-[10px] font-sans pt-1">
                        <div className="flex justify-between text-slate-550">
                          <span className="flex items-center gap-1">⚡ Daily Grid Charge Demand</span>
                          <span className="font-mono font-bold text-slate-900">{col.sim.totalDailyKwh.toFixed(1)} kWh/day</span>
                        </div>
                        <div className="flex justify-between text-slate-550">
                          <span className="flex items-center gap-1">💰 Daily Energy Cost</span>
                          <span className="font-mono font-bold text-slate-900">${col.sim.evDailyChargeCost.toFixed(2)}/day</span>
                        </div>
                        <div className="flex justify-between text-slate-550">
                          <span className="flex items-center gap-1 text-emerald-700 font-bold">🌳 Net Annual Carbon Avoiding</span>
                          <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-1 rounded">~{col.sim.netAvertedCO2Tonnes.toFixed(1)} t CO2/yr</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Set Active Model CTA button */}
              {onSelectActiveFleetModel && (
                <button
                  type="button"
                  onClick={() => onSelectActiveFleetModel(col.ev.id, col.sim.resolvedClass)}
                  className="mt-4 px-3 py-2 border border-slate-350 hover:border-slate-900 bg-white hover:bg-slate-50 text-[10px] font-sans font-extrabold uppercase tracking-widest text-[#1a1a1a] transition-all flex items-center justify-center gap-1.5 rounded-xl cursor-pointer"
                  title="Make this the baseline model in Step 2, 3, and 4 and general stats"
                >
                  <Check size={11} className="text-emerald-700" />
                  <span>Sync as Active Fleet Unit</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* COMBINED FLEET MIX REPORT SHEET (only displayed if Compare Mode is FLEET MIX) */}
      {compareMode === "fleet-mix" && combinedMixStats && (
        <div className="bg-[#faf6eb] border-2 border-slate-950 p-5 rounded-none mt-6 text-left space-y-4 shadow-[4px_4px_0px_#111]">
          <div className="flex justify-between items-center border-b border-slate-950/20 pb-3">
            <h4 className="text-xs font-mono uppercase tracking-wider font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingUp size={14} className="text-[#d97706]" />
              ⚙️ Combined Weighted Fleet Mix Projections
            </h4>
            <span className="px-2.5 py-0.5 bg-[#112F20] text-emerald-300 font-mono text-[9px] font-bold rounded">
              {totalAllocated} Units Combined
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            <div className="md:border-r border-slate-950/10 py-1 space-y-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-450 block font-mono font-bold">Total Bulk Capital Outlay</span>
              <span className="text-2xl font-display font-black text-slate-950">${Math.round(combinedMixStats.driveawaySum).toLocaleString()}</span>
              <span className="text-[9px] text-slate-450 block font-mono leading-tight">Post-bulk volume discount applied</span>
            </div>

            <div className="md:border-r border-slate-950/10 py-1 space-y-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-450 block font-mono font-bold">Composite Fleet Power demand</span>
              <span className="text-2xl font-display font-black text-emerald-800">{combinedMixStats.dailyKwhSum.toFixed(1)} kWh</span>
              <span className="text-[9px] text-[#4f46e5]/80 block font-serif italic">Weighted efficiency: ~{Math.round(combinedMixStats.avgWhKm)} Wh/km</span>
            </div>

            <div className="md:border-r border-slate-950/10 py-1 space-y-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-450 block font-mono font-bold">Composite Operating Savings</span>
              <span className="text-2xl font-display font-black text-emerald-800">${Math.round(combinedMixStats.annualSavingsSum).toLocaleString()} / yr</span>
              <span className="text-[9px] text-emerald-700 block font-serif italic">vs. traditional equivalent ICE fleet</span>
            </div>

            <div className="py-1 space-y-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-450 block font-mono font-bold">Combined Scope 1 CO2 avoidances</span>
              <span className="text-2xl font-display font-black text-[#d97706]">~{combinedMixStats.co2TonnesSum.toFixed(1)} t</span>
              <span className="text-[9px] text-[#995100] block font-mono font-semibold">Estimated carbon offsets value: ${Math.round(combinedMixStats.accuSum).toLocaleString()} AUD</span>
            </div>
          </div>

          {/* Superintendent feedback banner on grid reliability */}
          <div className="pt-2 border-t border-[#1a1a1a]/10 text-xs font-sans text-slate-650 flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
            <p className="leading-snug">
              ☝️ <strong>Depot Substation Note:</strong> A mixed fleet with a total of <strong className="font-extrabold text-slate-800">{combinedMixStats.dailyKwhSum.toFixed(0)} kWh daily power draw</strong> can benefit from smart load management software. This allows staggered staging, lowering the coincident peak charger substations requirement.
            </p>
            {!isAllocationMatch && (
              <div className="text-xs bg-red-100 text-red-900 p-2 border border-red-350 font-bold shrink-0 flex items-center gap-1">
                <AlertTriangle size={12} />
                <span>Allocation count must sum to {fleetSize}!</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
