import React, { useState } from "react";
import { EV } from "../types";

interface EVSimulationSandboxProps {
  referenceVehicle?: EV | null;
  className?: string;
}

export const EVSimulationSandbox: React.FC<EVSimulationSandboxProps> = ({
  referenceVehicle,
  className = "",
}) => {
  const [sandboxSpeed, setSandboxSpeed] = useState<number>(100);
  const [sandboxHeadwind, setSandboxHeadwind] = useState<number>(10);
  const [sandboxBuffer, setSandboxBuffer] = useState<number>(15);

  // Calculations
  const baseWh = referenceVehicle?.efficiencyWhKm || referenceVehicle?.energyWhKm || 165;
  const speedMult = Math.pow(sandboxSpeed / 90, 1.8);
  const windMult = 1 + (sandboxHeadwind / 30) * 0.18;
  const effectiveWhKm = Math.round(baseWh * speedMult * windMult);
  const totalCap = referenceVehicle?.batteryCapacity || 75;
  const usableKwh = totalCap * ((100 - sandboxBuffer) / 100);
  const maxSafeLegKm = Math.round((usableKwh * 1000) / effectiveWhKm);
  const estimatedStopsFor1000km = Math.ceil(1000 / maxSafeLegKm) - 1;

  // Cost estimates per 100km
  const offpeakRateKwh = 0.15; // $0.15 / kWh offpeak home
  const evCostPer100km = ((effectiveWhKm * 100) / 1000) * offpeakRateKwh;
  const hybridCostPer100km = 4.5 * 2.15; // 4.5L/100km * $2.15/L = ~$9.68
  const petrolCostPer100km = 8.5 * 2.15; // 8.5L/100km * $2.15/L = ~$18.28

  return (
    <div className={`bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 text-emerald-950 font-sans ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-200 pb-3">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-emerald-200/80 text-emerald-900 border border-emerald-400 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider mb-1">
            <span>⚡ Interactive Performance Simulator</span>
          </div>
          <h3 className="font-black text-base sm:text-lg text-emerald-950 flex items-center gap-2">
            <span>🧪</span> Live EV Efficiency & Range Simulation
          </h3>
          <p className="text-xs text-emerald-800 font-medium">
            Simulate how driving speed, headwinds, and safety reserve impact real-world electric car consumption, driving range, and cost vs ICE/Hybrid.
          </p>
        </div>

        <span className="text-xs font-mono font-black bg-emerald-600 text-white px-3 py-1 rounded-full shadow-xs self-start sm:self-auto shrink-0">
          Live Interactive
        </span>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Speed */}
        <div className="bg-white border border-emerald-200 p-4 rounded-xl space-y-2 shadow-2xs">
          <div className="flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900">Cruising Speed</span>
            <span className="font-mono font-black text-emerald-700 text-sm">{sandboxSpeed} km/h</span>
          </div>
          <input
            type="range"
            min={80}
            max={130}
            step={5}
            value={sandboxSpeed}
            onChange={(e) => setSandboxSpeed(parseInt(e.target.value))}
            className="w-full accent-emerald-600 cursor-pointer"
          />
          <span className="text-[10.5px] text-slate-600 font-semibold block">
            Aero drag load: +{Math.round(Math.pow(sandboxSpeed / 90, 1.8) * 100 - 100)}% vs 90km/h baseline
          </span>
        </div>

        {/* Headwind */}
        <div className="bg-white border border-emerald-200 p-4 rounded-xl space-y-2 shadow-2xs">
          <div className="flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900">Headwind / Wind Load</span>
            <span className="font-mono font-black text-amber-700 text-sm">{sandboxHeadwind} km/h</span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            step={5}
            value={sandboxHeadwind}
            onChange={(e) => setSandboxHeadwind(parseInt(e.target.value))}
            className="w-full accent-amber-600 cursor-pointer"
          />
          <span className="text-[10.5px] text-slate-600 font-semibold block">
            Wind penalty: +{Math.round((sandboxHeadwind / 30) * 18)}% extra drag
          </span>
        </div>

        {/* Safety Reserve */}
        <div className="bg-white border border-emerald-200 p-4 rounded-xl space-y-2 shadow-2xs">
          <div className="flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900">Safety Reserve Floor</span>
            <span className="font-mono font-black text-teal-700 text-sm">{sandboxBuffer}% SoC</span>
          </div>
          <input
            type="range"
            min={10}
            max={30}
            step={5}
            value={sandboxBuffer}
            onChange={(e) => setSandboxBuffer(parseInt(e.target.value))}
            className="w-full accent-teal-600 cursor-pointer"
          />
          <span className="text-[10.5px] text-slate-600 font-semibold block">
            Emergency reserve: {Math.round((totalCap * sandboxBuffer) / 100)} kWh unallocated
          </span>
        </div>
      </div>

      {/* Calculated Results Cards */}
      <div className="bg-emerald-100/80 border border-emerald-300 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="bg-white p-3 rounded-lg border border-emerald-200">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Effective Consumption</span>
          <span className="text-base sm:text-lg font-black text-emerald-800 font-mono block mt-0.5">
            {effectiveWhKm} Wh/km
          </span>
          <span className="text-[10px] text-slate-500 block">{(effectiveWhKm / 10).toFixed(1)} kWh/100km</span>
        </div>

        <div className="bg-white p-3 rounded-lg border border-emerald-200">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Usable Safe Driving Leg</span>
          <span className="text-base sm:text-lg font-black text-teal-800 font-mono block mt-0.5">
            {maxSafeLegKm} km
          </span>
          <span className="text-[10px] text-slate-500 block">100% ➔ {sandboxBuffer}% reserve</span>
        </div>

        <div className="bg-white p-3 rounded-lg border border-emerald-200">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Required Stops / 1,000km</span>
          <span className="text-base sm:text-lg font-black text-amber-800 font-mono block mt-0.5">
            {estimatedStopsFor1000km > 0 ? `${estimatedStopsFor1000km} stop${estimatedStopsFor1000km > 1 ? "s" : ""}` : "0 stops"}
          </span>
          <span className="text-[10px] text-slate-500 block">Avg ~22 min per stop</span>
        </div>

        <div className="bg-white p-3 rounded-lg border border-emerald-200">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">EV Running Cost</span>
          <span className="text-base sm:text-lg font-black text-emerald-700 font-mono block mt-0.5">
            ${evCostPer100km.toFixed(2)} <span className="text-[10px] font-normal">/ 100km</span>
          </span>
          <span className="text-[10px] text-emerald-700 font-bold block">Home Off-Peak Tariff</span>
        </div>
      </div>

      {/* Comparison against Hybrid & ICE */}
      <div className="bg-white border border-emerald-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <div>
            <span className="font-extrabold text-slate-900 block">Cost per 100 km Comparison at current speed ({sandboxSpeed} km/h):</span>
            <span className="text-slate-600 text-[11px]">
              Pure EV: <strong className="text-emerald-700">${evCostPer100km.toFixed(2)}</strong> | Efficient Hybrid: <strong className="text-amber-700">${hybridCostPer100km.toFixed(2)}</strong> | Petrol ICE: <strong className="text-red-700">${petrolCostPer100km.toFixed(2)}</strong>
            </span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="bg-emerald-100 text-emerald-900 font-black text-[11px] px-3 py-1.5 rounded-lg border border-emerald-300 block">
            EV saves ~${(petrolCostPer100km - evCostPer100km).toFixed(2)} / 100km vs Petrol
          </span>
        </div>
      </div>
    </div>
  );
};
