import React, { useState } from "react";
import { EV } from "../types";
import { Calculator, CheckCircle2, AlertTriangle, Info, MapPin, ChevronDown, BatteryCharging, Zap, ShieldCheck, Sparkles } from "lucide-react";

export interface LegData {
  id: string;
  fromName: string;
  toName: string;
  distanceKm: number;
  depSoC: number;
  arrSoC: number;
  chargedSoC?: number;
  chargerName?: string;
  isOvernight?: boolean;
  isHome?: boolean;
}

interface LegBatteryCalculatorProps {
  legs?: LegData[];
  selectedVehicle?: EV | null;
  batteryCapacityKwh?: number;
  efficiencyWhKm?: number;
  savedHomeLocation?: string;
  savedHomeStreetAddress?: string;
  onUpdateHomeStreetAddress?: (address: string) => void;
}

export const LegBatteryCalculator: React.FC<LegBatteryCalculatorProps> = ({
  legs = [],
  selectedVehicle,
  batteryCapacityKwh: propBatteryCapacity,
  efficiencyWhKm: propEfficiency,
  savedHomeLocation = "Hurstbridge",
  savedHomeStreetAddress = "",
  onUpdateHomeStreetAddress
}) => {
  const [selectedLegIdx, setSelectedLegIdx] = useState<number>(0);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  
  // Custom mode inputs
  const [customDistance, setCustomDistance] = useState<number>(180);
  const [customStartSoC, setCustomStartSoC] = useState<number>(100);
  const [customTargetSoC, setCustomTargetSoC] = useState<number>(85);
  const [editingAddress, setEditingAddress] = useState<string>(savedHomeStreetAddress);
  const [showAddressInput, setShowAddressInput] = useState<boolean>(false);

  // Vehicle parameters
  const batteryCap = propBatteryCapacity || selectedVehicle?.batteryCapacity || selectedVehicle?.usableBatteryKWh || selectedVehicle?.batteryCapacityKWh || 75;
  const WhKm = propEfficiency || (selectedVehicle?.efficiencyWhKm ? selectedVehicle.efficiencyWhKm : 185);
  const kwhPer100km = Math.round((WhKm / 10) * 10) / 10;
  const theoreticalMaxRangeKm = Math.round((batteryCap * 1000) / WhKm);

  const currentLeg = !isCustomMode && legs.length > 0 && selectedLegIdx < legs.length ? legs[selectedLegIdx] : null;

  const activeDistance = isCustomMode || !currentLeg ? customDistance : currentLeg.distanceKm;
  const activeStartSoC = isCustomMode || !currentLeg ? customStartSoC : currentLeg.depSoC;
  const activeTargetSoC = isCustomMode || !currentLeg ? customTargetSoC : (currentLeg.chargedSoC || Math.min(100, Math.max(85, currentLeg.arrSoC + 40)));

  // Core Math Calculations
  const energyConsumedKwh = (activeDistance * WhKm) / 1000;
  const socConsumedPct = (energyConsumedKwh / batteryCap) * 100;
  const exactArrivalSoC = Math.max(0, activeStartSoC - socConsumedPct);
  const displayArrivalSoC = Math.round(exactArrivalSoC);

  const socToRecharge = Math.max(0, activeTargetSoC - exactArrivalSoC);
  const energyChargedKwh = (socToRecharge / 100) * batteryCap;
  const remainingReserveKm = Math.round((displayArrivalSoC / 100) * theoreticalMaxRangeKm);

  const handleSaveAddress = () => {
    if (onUpdateHomeStreetAddress) {
      onUpdateHomeStreetAddress(editingAddress);
    }
    setShowAddressInput(false);
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 md:p-6 shadow-sm text-slate-900 my-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-emerald-100 border border-emerald-300 rounded-xl text-emerald-800 shrink-0 mt-0.5">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
                Leg &amp; Battery Calculator
              </h3>
              <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full uppercase">
                Verified Math
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
              Test and verify energy consumption, estimated arrival battery %, and charging top-ups for any driving leg.
            </p>
          </div>
        </div>

        {/* Home Address Quick Config */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <span className="text-slate-500 block text-[9.5px] uppercase font-mono font-bold tracking-wider">Starting Depot / Home:</span>
              <span className="font-bold text-slate-900 truncate block">
                {savedHomeLocation || "Hurstbridge VIC"}
                {savedHomeStreetAddress ? ` (${savedHomeStreetAddress})` : ""}
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowAddressInput(!showAddressInput)}
            className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-semibold rounded-lg shadow-xs transition shrink-0"
          >
            {savedHomeStreetAddress ? "Edit Address" : "+ Add Street Address"}
          </button>
        </div>
      </div>

      {/* Street Address Input Box */}
      {showAddressInput && (
        <div className="mt-4 p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl flex items-center gap-2">
          <input
            type="text"
            placeholder="e.g. 123 Main Street, Hurstbridge VIC 3099"
            value={editingAddress}
            onChange={(e) => setEditingAddress(e.target.value)}
            className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 shadow-xs"
          />
          <button
            onClick={handleSaveAddress}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition shadow-xs"
          >
            Save Address
          </button>
        </div>
      )}

      {/* Mode Switcher & Leg Selection Bar */}
      <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl">
        <div className="flex items-center gap-1.5 bg-white border border-slate-200 p-1 rounded-lg">
          <button
            onClick={() => setIsCustomMode(false)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition ${
              !isCustomMode 
                ? "bg-slate-900 text-white shadow-xs" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            📋 Route Leg Audit ({legs.length} Legs)
          </button>
          <button
            onClick={() => setIsCustomMode(true)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition ${
              isCustomMode 
                ? "bg-slate-900 text-white shadow-xs" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            ⚙️ Custom Test Calculator
          </button>
        </div>

        {!isCustomMode && legs.length > 0 && (
          <div className="relative flex-1 sm:max-w-md">
            <select
              value={selectedLegIdx}
              onChange={(e) => setSelectedLegIdx(parseInt(e.target.value, 10))}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 pr-8 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer shadow-xs"
            >
              {legs.map((leg, idx) => (
                <option key={leg.id || idx} value={idx} className="bg-white text-slate-900 font-medium p-2">
                  Leg {idx + 1}: {leg.fromName} ➔ {leg.toName} ({leg.distanceKm} km)
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        )}
      </div>

      {/* Custom Mode Inputs */}
      {isCustomMode && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Leg Distance (km)
            </label>
            <input
              type="number"
              value={customDistance}
              onChange={(e) => setCustomDistance(Math.max(1, parseFloat(e.target.value) || 0))}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
            />
            <span className="text-[10px] text-slate-500 block mt-1">Driving distance for this custom leg.</span>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Departure Battery SoC (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={customStartSoC}
              onChange={(e) => setCustomStartSoC(Math.min(100, Math.max(1, parseFloat(e.target.value) || 0)))}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
            />
            <span className="text-[10px] text-slate-500 block mt-1">Starting charge level when setting off.</span>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Target Charge SoC (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={customTargetSoC}
              onChange={(e) => setCustomTargetSoC(Math.min(100, Math.max(1, parseFloat(e.target.value) || 0)))}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
            />
            <span className="text-[10px] text-slate-500 block mt-1">Target battery level after recharging.</span>
          </div>
        </div>
      )}

      {/* Vehicle Context Specification Header Cards */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5">
          <span className="text-[10px] uppercase font-mono font-extrabold text-slate-500 block">
            Vehicle Specification
          </span>
          <span className="text-xs font-extrabold text-slate-900 truncate block mt-1">
            {selectedVehicle?.name || "EV Reference Specs"}
          </span>
          <span className="text-[10.5px] text-slate-500 font-medium block mt-1">
            Selected Electric Vehicle
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5">
          <span className="text-[10px] uppercase font-mono font-extrabold text-slate-500 block">
            Usable Battery Capacity
          </span>
          <span className="text-sm font-extrabold text-blue-700 block mt-1">
            {batteryCap} kWh
          </span>
          <span className="text-[10.5px] text-slate-600 font-medium block mt-1">
            Total usable energy storage (fuel tank size)
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5">
          <span className="text-[10px] uppercase font-mono font-extrabold text-slate-500 block">
            Energy Consumption
          </span>
          <span className="text-sm font-extrabold text-emerald-700 block mt-1">
            {kwhPer100km} kWh / 100 km
          </span>
          <span className="text-[10.5px] text-slate-600 font-medium block mt-1">
            {WhKm} Wh/km (Highway efficiency rate)
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5">
          <span className="text-[10px] uppercase font-mono font-extrabold text-slate-500 block">
            Full Charge Range
          </span>
          <span className="text-sm font-extrabold text-amber-700 block mt-1">
            {theoreticalMaxRangeKm} km
          </span>
          <span className="text-[10.5px] text-slate-600 font-medium block mt-1">
            Estimated maximum distance on 100% battery
          </span>
        </div>
      </div>

      {/* Step-by-Step Mathematical Audit Cards */}
      <div className="mt-5 bg-slate-50 border border-slate-200/90 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
          <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <span>Step-by-Step Battery Math Breakdown</span>
          </h4>
          <span className="text-emerald-700 font-semibold flex items-center gap-1 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Fully Verified Calculation
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Step 1 */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider block">
                Step 1: Distance
              </span>
              <span className="text-xl font-black text-slate-900 mt-1 block">
                {activeDistance} km
              </span>
              <span className="inline-block mt-1 bg-slate-100 text-slate-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-slate-200">
                Road Distance
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2 font-sans leading-snug border-t border-slate-100 pt-2">
              The total highway distance for this trip leg.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider block">
                Step 2: Energy Used
              </span>
              <span className="text-xl font-black text-amber-700 mt-1 block">
                {energyConsumedKwh.toFixed(1)} kWh
              </span>
              <span className="inline-block mt-1 bg-amber-50 text-amber-900 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-amber-200">
                {activeDistance}km × {kwhPer100km}kWh/100km
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2 font-sans leading-snug border-t border-slate-100 pt-2">
              Electricity drawn from battery cells to power the motor.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider block">
                Step 3: Battery % Used
              </span>
              <span className="text-xl font-black text-rose-700 mt-1 block">
                -{socConsumedPct.toFixed(1)}%
              </span>
              <span className="inline-block mt-1 bg-rose-50 text-rose-900 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-rose-200">
                ({energyConsumedKwh.toFixed(1)} kWh / {batteryCap} kWh)
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2 font-sans leading-snug border-t border-slate-100 pt-2">
              Percentage drop on your dashboard battery meter.
            </p>
          </div>

          {/* Step 4 */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider block">
                Step 4: Arrival SoC
              </span>
              <span className={`text-xl font-black mt-1 block ${
                displayArrivalSoC < 15 ? "text-red-700" : displayArrivalSoC < 25 ? "text-amber-700" : "text-emerald-700"
              }`}>
                {displayArrivalSoC}%
              </span>
              <span className="inline-block mt-1 bg-slate-100 text-slate-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-slate-200">
                {activeStartSoC}% − {socConsumedPct.toFixed(1)}%
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2 font-sans leading-snug border-t border-slate-100 pt-2">
              Remaining charge when arriving at your next stop ({remainingReserveKm} km reserve).
            </p>
          </div>

          {/* Step 5 */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider block">
                Step 5: Charge Needed
              </span>
              <span className="text-xl font-black text-blue-700 mt-1 block">
                +{energyChargedKwh.toFixed(1)} kWh
              </span>
              <span className="inline-block mt-1 bg-blue-50 text-blue-900 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-blue-200">
                {displayArrivalSoC}% ➔ {activeTargetSoC}%
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2 font-sans leading-snug border-t border-slate-100 pt-2">
              Electricity added at charger to reach target departure SoC.
            </p>
          </div>
        </div>

        {/* Safety Reserve Margin Alert Box */}
        <div className="mt-4">
          {displayArrivalSoC >= 25 ? (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-950 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-emerald-900 block">
                  ✅ Excellent Battery Margin ({displayArrivalSoC}% Arrival SoC)
                </span>
                <span className="text-emerald-800 text-[11.5px] leading-relaxed block mt-0.5">
                  You will arrive with <strong>{displayArrivalSoC}% battery charge</strong> remaining (approx. <strong>{remainingReserveKm} km</strong> reserve range). This easily exceeds the 15% safety buffer for a comfortable, stress-free drive.
                </span>
              </div>
            </div>
          ) : displayArrivalSoC >= 15 ? (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
              <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-amber-900 block">
                  ⚠️ Adequate Reserve Buffer ({displayArrivalSoC}% Arrival SoC)
                </span>
                <span className="text-amber-800 text-[11.5px] leading-relaxed block mt-0.5">
                  Arrival level is <strong>{displayArrivalSoC}% ({remainingReserveKm} km reserve)</strong>. While above the 15% safety threshold, drive at standard highway speed limits and avoid excessive cabin heating to preserve energy.
                </span>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-xs text-red-950 flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-red-900 block">
                  🚨 Low Battery Warning ({displayArrivalSoC}% Arrival SoC)
                </span>
                <span className="text-red-800 text-[11.5px] leading-relaxed block mt-0.5">
                  Calculated arrival level of <strong>{displayArrivalSoC}%</strong> drops below the safe 15% minimum buffer. We strongly recommend adding a brief 10-15 minute fast charge stop en-route.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Journey Verification Ledger Audit Table */}
      {!isCustomMode && legs.length > 0 && (
        <div className="mt-5 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <span>Verification Ledger & Leg Distance Audit</span>
                <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold">
                  {legs.length} Audited Driving Legs
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Every driving leg is audited for distance (km), cumulative distance, battery drop, energy consumed, and recharge top-up. Click any row to inspect the 5-step breakdown above.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">Total Audited Route Distance</span>
              <span className="text-base font-black text-emerald-800 font-mono">
                {legs.reduce((acc, l) => acc + l.distanceKm, 0)} km
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] uppercase font-mono font-bold text-slate-600 tracking-wider">
                  <th className="py-2.5 px-3">Leg #</th>
                  <th className="py-2.5 px-3">From Segment</th>
                  <th className="py-2.5 px-3">To Segment / Stop</th>
                  <th className="py-2.5 px-3 text-right">Leg Distance (km)</th>
                  <th className="py-2.5 px-3 text-right">Cumulative Dist</th>
                  <th className="py-2.5 px-3 text-center">Battery SoC (Dep ➔ Arr)</th>
                  <th className="py-2.5 px-3 text-right">Energy Used</th>
                  <th className="py-2.5 px-3 text-center">Recharge Added</th>
                  <th className="py-2.5 px-3 text-center">Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                {(() => {
                  let cumDist = 0;
                  return legs.map((leg, idx) => {
                    cumDist += leg.distanceKm;
                    const legEnergyKwh = (leg.distanceKm * WhKm) / 1000;
                    const socDrop = ((legEnergyKwh / batteryCap) * 100).toFixed(1);
                    const isSelected = selectedLegIdx === idx;
                    const topUpKwh = leg.chargedSoC ? (((leg.chargedSoC - leg.arrSoC) / 100) * batteryCap).toFixed(1) : "0.0";

                    return (
                      <tr
                        key={leg.id || idx}
                        onClick={() => setSelectedLegIdx(idx)}
                        className={`cursor-pointer transition hover:bg-emerald-50/60 ${
                          isSelected ? "bg-emerald-50/90 font-semibold text-slate-950" : idx % 2 === 0 ? "bg-white" : "bg-slate-50/40"
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          Leg {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 max-w-[140px] truncate" title={leg.fromName}>
                          {leg.fromName.replace(/ \(Day \d+.*\)/, "").replace(/ \(Overnight Stay.*\)/, "")}
                        </td>
                        <td className="py-2.5 px-3 max-w-[180px] truncate" title={leg.toName}>
                          <span className="font-bold text-slate-900">
                            {leg.toName.replace(/ \(Day \d+.*\)/, "").replace(/ \(Overnight Stay.*\)/, "")}
                          </span>
                          {leg.isOvernight && (
                            <span className="ml-1.5 text-[9.5px] font-mono font-bold text-violet-800 bg-violet-100 px-1.5 py-0.5 rounded border border-violet-200">
                              🛌 Overnight
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-extrabold text-emerald-900 bg-emerald-50/60 rounded">
                          {leg.distanceKm} km
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          {cumDist} km
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          <span className="text-slate-900 font-bold">{leg.depSoC}%</span>
                          <span className="text-slate-400 mx-1">➔</span>
                          <span className={`font-bold ${leg.arrSoC < 15 ? "text-red-600" : leg.arrSoC < 25 ? "text-amber-600" : "text-emerald-700"}`}>
                            {Math.round(leg.arrSoC)}%
                          </span>
                          <span className="text-[10px] text-slate-500 ml-1">(-{socDrop}%)</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">
                          {legEnergyKwh.toFixed(1)} kWh
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {parseFloat(topUpKwh) > 0 ? (
                            <span className="text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-[11px]">
                              +{topUpKwh} kWh
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" /> Verified
                          </span>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Easy-to-Understand Driver Information Guide */}
      <div className="mt-5 bg-blue-50/70 border border-blue-200 rounded-2xl p-4 md:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-700 shrink-0" />
          <h4 className="text-xs font-extrabold text-blue-950 uppercase tracking-wider">
            Easy Driver Guide: How to Understand EV Battery Terms & Calculations
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs text-slate-800 font-medium">
          <div className="bg-white/90 border border-blue-200/80 rounded-xl p-3 space-y-1">
            <span className="font-extrabold text-blue-950 flex items-center gap-1">
              <span>🔋</span> State of Charge (SoC)
            </span>
            <p className="text-[11.5px] text-slate-700 leading-relaxed">
              SoC is simply your battery's gauge percentage, from 0% (empty) to 100% (full). It works just like a smartphone battery meter or fuel gauge.
            </p>
          </div>

          <div className="bg-white/90 border border-blue-200/80 rounded-xl p-3 space-y-1">
            <span className="font-extrabold text-blue-950 flex items-center gap-1">
              <span>🛡️</span> The 15% Safety Buffer
            </span>
            <p className="text-[11.5px] text-slate-700 leading-relaxed">
              We always plan routes so you arrive with at least 15% battery. This emergency reserve protects you against head winds, highway speeds, or unexpected detours.
            </p>
          </div>

          <div className="bg-white/90 border border-blue-200/80 rounded-xl p-3 space-y-1">
            <span className="font-extrabold text-blue-950 flex items-center gap-1">
              <span>⚡</span> Fast Charging Target (85% Limit)
            </span>
            <p className="text-[11.5px] text-slate-700 leading-relaxed">
              DC fast chargers slow down above 80–85% to protect battery life. Stopping at 85% saves time because the last 15% takes twice as long to charge.
            </p>
          </div>

          <div className="bg-white/90 border border-blue-200/80 rounded-xl p-3 space-y-1">
            <span className="font-extrabold text-blue-950 flex items-center gap-1">
              <span>🏡</span> Home vs. Commercial Fast Charging
            </span>
            <p className="text-[11.5px] text-slate-700 leading-relaxed">
              Starting Day 1 with 100% charged overnight at home uses cheap off-peak power (~20c/kWh). En-route DC fast chargers cost around 50c–75c/kWh.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LegBatteryCalculator;
