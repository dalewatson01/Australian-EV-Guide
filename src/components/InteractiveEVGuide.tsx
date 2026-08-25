import React, { useState } from "react";
import { EV } from "../types";
import { 
  Compass, 
  MapPin, 
  Gauge, 
  Sun, 
  Sparkles, 
  Edit, 
  ChevronDown, 
  ChevronUp, 
  Sliders, 
  CircleDollarSign,
  Car,
  Truck,
  Zap,
  Users
} from "lucide-react";
import KandinskyGraphic from "./KandinskyGraphic";

interface InteractiveEVGuideProps {
  activePersona: "buyer" | "owner" | "fleet";
  setActivePersona: (p: "buyer" | "owner" | "fleet") => void;
  activeChapter: string;
  setActiveChapter: (c: string) => void;
  catalog: EV[];
  tcoCarIds: string[];
  setTcoCarIds: (ids: string[]) => void;
  selectedVehicle: EV | null;
  setSelectedVehicle: (ev: EV) => void;
  gridRate: number;
  setGridRate: (r: number) => void;
  powerTariff: number;
  setPowerTariff: (r: number) => void;
  solarAtHome: boolean;
  setSolarAtHome: (s: boolean) => void;
  solarRate: number;
  setSolarRate: (r: number) => void;
  homeChargePct: number;
  setHomeChargePct: (p: number) => void;
  publicDcRate: number;
  setPublicDcRate: (r: number) => void;
  petrolPrice: number;
  setPetrolPrice: (p: number) => void;
  customEvInsuranceAnnual: number;
  setCustomEvInsuranceAnnual: (v: number) => void;
  customPetrolInsuranceAnnual: number;
  setCustomPetrolInsuranceAnnual: (v: number) => void;
  includeNovatedBenefit: boolean;
  setIncludeNovatedBenefit: (n: boolean) => void;
  modelAnnualKm: number;
  setModelAnnualKm: (km: number) => void;
  
  // Weights State
  safetyWeight: number;
  setSafetyWeight: (w: number) => void;
  rangeWeight: number;
  setRangeWeight: (w: number) => void;
  priceWeight: number;
  setPriceWeight: (w: number) => void;
  chargingWeight: number;
  setChargingWeight: (w: number) => void;
  spaceWeight: number;
  setSpaceWeight: (w: number) => void;
  reputationWeight: number;
  setReputationWeight: (w: number) => void;
  esgWeight: number;
  setEsgWeight: (w: number) => void;
  selectedState?: string;
  onStateChange?: (state: string) => void;

  // Fleet configuration optional props for calibration
  fleetSize?: number;
  setFleetSize?: (v: number) => void;
  fleetType?: "passenger" | "delivery" | "heavy";
  setFleetType?: (v: "passenger" | "delivery" | "heavy") => void;
  fleetAvgDailyKm?: number;
  setFleetAvgDailyKm?: (v: number) => void;
  fleetDepotChargerQty?: number;
  setFleetDepotChargerQty?: (v: number) => void;
  fleetDepotChargerType?: "standard-ac" | "rapid-dc" | "ultrafast-dc";
  setFleetDepotChargerType?: (v: "standard-ac" | "rapid-dc" | "ultrafast-dc") => void;
  fleetSolarCapacityKw?: number;
  setFleetSolarCapacityKw?: (v: number) => void;
  fleetGridTariff?: number;
  setFleetGridTariff?: (v: number) => void;
  fleetSolarRatio?: number;
  setFleetSolarRatio?: (v: number) => void;
}

export default function InteractiveEVGuide({
  activePersona,
  setActivePersona,
  activeChapter,
  setActiveChapter,
  catalog,
  tcoCarIds,
  setTcoCarIds,
  selectedVehicle,
  setSelectedVehicle,
  gridRate,
  setGridRate,
  powerTariff,
  setPowerTariff,
  solarAtHome,
  setSolarAtHome,
  solarRate,
  setSolarRate,
  homeChargePct,
  setHomeChargePct,
  publicDcRate,
  setPublicDcRate,
  petrolPrice,
  setPetrolPrice,
  customEvInsuranceAnnual,
  setCustomEvInsuranceAnnual,
  customPetrolInsuranceAnnual,
  setCustomPetrolInsuranceAnnual,
  includeNovatedBenefit,
  setIncludeNovatedBenefit,
  modelAnnualKm,
  setModelAnnualKm,
  safetyWeight,
  setSafetyWeight,
  rangeWeight,
  setRangeWeight,
  priceWeight,
  setPriceWeight,
  chargingWeight,
  setChargingWeight,
  spaceWeight,
  setSpaceWeight,
  reputationWeight,
  setReputationWeight,
  esgWeight,
  setEsgWeight,
  selectedState = "VIC",
  onStateChange,

  // Fleet props destructuring with default fallbacks
  fleetSize = 10,
  setFleetSize,
  fleetType = "passenger",
  setFleetType,
  fleetAvgDailyKm = 80,
  setFleetAvgDailyKm,
  fleetDepotChargerQty = 3,
  setFleetDepotChargerQty,
  fleetDepotChargerType = "standard-ac",
  setFleetDepotChargerType,
  fleetSolarCapacityKw = 45,
  setFleetSolarCapacityKw,
  fleetGridTariff = 0.28,
  setFleetGridTariff,
  fleetSolarRatio = 75,
  setFleetSolarRatio
}: InteractiveEVGuideProps) {
  
  const handleRetakeQuiz = () => {
    setActiveChapter("decider");
    // Wait for render, then scroll to the matchmaking quiz stage
    setTimeout(() => {
      const el = document.getElementById("ev-matchmaker-stage") || document.getElementById("main-ev-workspace");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  };

  return (
    <div className="bg-[#fcfbfa] text-[#1a2c3a] rounded-3xl border-2 border-[#e5e0d5] p-5 sm:p-6 relative overflow-hidden shadow-sm" id="interactive-ev-guide-section">
      {/* Decorative Kandinsky accent background shape */}
      <div className="absolute top-[-20px] right-[-20px] pointer-events-none opacity-20 hidden sm:block">
        <KandinskyGraphic variant="circle-accent" size={130} />
      </div>
      
      {/* Header and Core Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
        <div className="flex items-start gap-4">
          <KandinskyGraphic variant="badge" size={48} className="self-center hidden md:flex" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] uppercase font-mono font-bold tracking-wider text-[#bd8d3c]">
                {activePersona === "fleet" ? "ENTERPRISE CAPEX & CO₂ SIMULATOR" : "ACTIVE MATCHMAKER COUPLING"}
              </span>
              <span className="w-2 h-2 rounded-full bg-[#478fa8] animate-pulse" />
              <span className="text-[10px] text-slate-500 font-semibold uppercase">Profile Active</span>
            </div>
            <h3 className="text-xl font-black text-[#1a2c3a] mt-0.5 leading-tight">
              {activePersona === "buyer" 
                ? "Change your mind and see what happens" 
                : activePersona === "owner" 
                  ? "Optimize your driving economics & charging schedules" 
                  : "Calibrate aggregate fleet demand & depot substation grids"}
            </h3>
            <p className="text-sm text-[#55606d] leading-relaxed max-w-2xl mt-1 font-sans">
              <strong>Why this matters:</strong>{' '}
              {activePersona === "buyer" 
                ? "Real-world running costs and shortlisted models update dynamically to your local state concessions, charging source, and driving distance." 
                : activePersona === "owner" 
                  ? "Calibrate travel distances and home solar sponge offsets, and discover immediate cost comparison vectors." 
                  : "Simulate scaling parameters, commercial registered zones, core operational categories, charging capacity, and peak solar reliefs across your fleet setup."}
            </p>
          </div>
        </div>

        {/* Unified standard button row */}
        <div className="flex flex-wrap gap-3 shrink-0 self-start lg:self-center">
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("buyer-advocacy-calculator-hub");
              if (el) {
                el.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="ev-btn-ghost flex items-center gap-2 text-xs uppercase tracking-wider"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Calibrate</span>
            <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
          </button>
          
          <button
            type="button"
            onClick={handleRetakeQuiz}
            className="ev-btn-primary flex items-center gap-2 text-xs uppercase tracking-wider"
            id="retake-onboarding-compass-quiz-btn"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>✍️ Retake Quiz</span>
          </button>
        </div>
      </div>

      {/* Active Badges Grid — No nasty dark block, pleasant matching mid-tones */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-6 pt-6 border-t border-[#e5e0d5] relative z-10 text-xs">
        
        {activePersona === "fleet" ? (
          <>
            {/* Fleet Badge 1: Registered State */}
            <button
              type="button"
              onClick={() => {
                if (onStateChange) {
                  const STATES = ["VIC", "NSW", "QLD", "WA", "SA", "TAS", "ACT", "NT"];
                  const currentIdx = STATES.indexOf(selectedState);
                  const nextState = STATES[(currentIdx + 1) % STATES.length];
                  onStateChange(nextState);
                }
              }}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Fleet Registered State"
            >
              <MapPin className="w-4.5 h-4.5 text-[#478fa8] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Registration Zone</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {selectedState} <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Cycle)</span>
                </span>
              </div>
            </button>

            {/* Fleet Badge 2: Cororporate Fleet Size */}
            <button
              type="button"
              onClick={() => {
                const SIZES = [5, 10, 20, 50, 100, 250, 500];
                const currentIdx = SIZES.indexOf(fleetSize);
                const nextSize = SIZES[currentIdx !== -1 ? (currentIdx + 1) % SIZES.length : 1];
                if (setFleetSize) setFleetSize(nextSize);
              }}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Fleet Size"
            >
              <Users className="w-4.5 h-4.5 text-[#cc6167] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Fleet Pool Size</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {fleetSize} Vehicles <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Cycle)</span>
                </span>
              </div>
            </button>

            {/* Fleet Badge 3: Fleet Vehicle Segment */}
            <button
              type="button"
              onClick={() => {
                const TYPES = ["passenger", "delivery", "heavy"] as const;
                const currentIdx = TYPES.indexOf(fleetType);
                const nextType = TYPES[(currentIdx + 1) % TYPES.length];
                if (setFleetType) setFleetType(nextType);
              }}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Fleet Vehicle Class"
            >
              {fleetType === "heavy" ? (
                <Truck className="w-4.5 h-4.5 text-[#3F5E4D] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              ) : fleetType === "delivery" ? (
                <Truck className="w-4.5 h-4.5 text-[#478fa8] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              ) : (
                <Car className="w-4.5 h-4.5 text-[#dca243] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              )}
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Operational Segment</span>
                <span className="font-bold text-[#1a2c3a] text-xs flex items-center gap-1 truncate font-sans">
                  {fleetType === "heavy" ? "Heavy Trucks" : (fleetType === "delivery" ? "Cargo Vans" : "Passenger EVs")}
                  <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition ml-0.5 shrink-0">(Cycle)</span>
                </span>
              </div>
            </button>

            {/* Fleet Badge 4: Depot Solar Capacity */}
            <button
              type="button"
              onClick={() => {
                const POWERS = [0, 15, 30, 45, 100, 250, 500];
                const currentIdx = POWERS.indexOf(fleetSolarCapacityKw);
                const nextPower = POWERS[currentIdx !== -1 ? (currentIdx + 1) % POWERS.length : 3];
                if (setFleetSolarCapacityKw) setFleetSolarCapacityKw(nextPower);
              }}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Depot Solar Capacity"
            >
              <Sun className="w-4.5 h-4.5 text-[#dca243] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Depot Solar Canopy</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {fleetSolarCapacityKw} kW Peak <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Cycle)</span>
                </span>
              </div>
            </button>

            {/* Fleet Badge 5: Depot Charging Slots */}
            <button
              type="button"
              onClick={() => {
                if (setFleetDepotChargerQty) {
                  const currentQty = fleetDepotChargerQty;
                  const nextQty = currentQty >= 15 ? 1 : (currentQty >= 10 ? 15 : currentQty + 1);
                  setFleetDepotChargerQty(nextQty);
                }
              }}
              className="bg-[#f5f2eb] border border-[#3F5E4D]/25 p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to toggle Charging Type or scale capacity"
            >
              <Zap className="w-4.5 h-4.5 text-[#dca243] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Depot Charger Outlets</span>
                <span className="font-bold text-[#1a2c3a] text-xs flex items-center gap-1 font-sans">
                  {fleetDepotChargerQty}x {fleetDepotChargerType === "standard-ac" ? "7.4kW AC" : "Rapid DC"} <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition shrink-0">(Cycle)</span>
                </span>
              </div>
            </button>
          </>
        ) : (
          <>
            {/* 1. Zone/State */}
            <button
              type="button"
              onClick={() => {
                if (onStateChange) {
                  const STATES = ["VIC", "NSW", "QLD", "WA", "SA", "TAS", "ACT", "NT"];
                  const currentIdx = STATES.indexOf(selectedState);
                  const nextState = STATES[(currentIdx + 1) % STATES.length];
                  onStateChange(nextState);
                }
              }}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Driveaway Zone state"
            >
              <MapPin className="w-4.5 h-4.5 text-[#478fa8] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Driveaway Zone</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {selectedState} <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Cycle)</span>
                </span>
              </div>
            </button>

            {/* 2. Driving travel */}
            <button
              type="button"
              onClick={() => {
                const kms = [5000, 10000, 15000, 20000, 25000, 30000, 40000];
                const currentIdx = kms.indexOf(modelAnnualKm) !== -1 ? kms.indexOf(modelAnnualKm) : 2;
                const nextKm = kms[(currentIdx + 1) % kms.length];
                setModelAnnualKm(nextKm);
              }}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Annual Driving Distance"
            >
              <Gauge className="w-4.5 h-4.5 text-[#cc6167] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Annual Distance</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {(modelAnnualKm || 15000).toLocaleString()} km <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Cycle)</span>
                </span>
              </div>
            </button>

            {/* 3. Solar at home */}
            <button
              type="button"
              onClick={() => setSolarAtHome(!solarAtHome)}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to toggle Charging Source"
            >
              <Sun className="w-4.5 h-4.5 text-[#dca243] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Charging Source</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {solarAtHome ? "☀️ Solar Panels" : "🔌 Off-Peak Grid"} <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Toggle)</span>
                </span>
              </div>
            </button>

            {/* 4. Co-investor benefits */}
            <button
              type="button"
              onClick={() => setIncludeNovatedBenefit(!includeNovatedBenefit)}
              className="bg-[#f5f2eb] border border-[#e5e0d5] p-3.5 rounded-xl flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to toggle Salary Lease mode"
            >
              <CircleDollarSign className="w-4.5 h-4.5 text-[#cc6167] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Salary Package</span>
                <span className="font-bold text-[#1a2c3a] text-sm flex items-center gap-1">
                  {includeNovatedBenefit ? "💼 FBT-Exempt" : "💵 Cash Purchase"} <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition">(Toggle)</span>
                </span>
              </div>
            </button>

            {/* 5. Prime Selected Match */}
            <button
              type="button"
              onClick={() => {
                if (catalog && catalog.length > 0) {
                  const currentId = selectedVehicle?.id || "";
                  const currentIndex = catalog.findIndex(v => v.id === currentId);
                  const nextVehicle = catalog[currentIndex === -1 ? 0 : (currentIndex + 1) % catalog.length];
                  setSelectedVehicle(nextVehicle);
                }
              }}
              className="bg-[#f5f2eb] border border-[#3F5E4D]/25 p-3.5 rounded-xl col-span-2 md:col-span-4 lg:col-span-1 flex items-start gap-3 transition hover:border-[#3F5E4D] hover:bg-[#EDF5F0] text-left cursor-pointer group select-none w-full"
              title="Click to cycle Matched Driver Model"
            >
              <Car className="w-4.5 h-4.5 text-[#dca243] shrink-0 mt-0.5 group-hover:scale-110 transition" />
              <div className="space-y-0.5 max-w-full overflow-hidden">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block leading-none font-bold">Matched Driver</span>
                <span className="font-bold text-[#1a2c3a] text-xs flex items-center gap-1 truncate font-sans">
                  {selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model}` : "Choose Model"} <span className="text-[9px] text-[#3F5E4D] font-normal font-mono opacity-65 group-hover:opacity-100 transition text-right shrink-0">(Cycle)</span>
                </span>
              </div>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

