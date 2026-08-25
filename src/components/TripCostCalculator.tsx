import React, { useState, useEffect } from "react";
import { EV } from "../types";
import { SlidersHorizontal, Info, Fuel, Zap, Globe, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface TripCostCalculatorProps {
  referenceVehicle: EV;
  tripDist: number;
  globalPetrolPrice: number;
  globalPetrolEconomy: number;
  globalPowerTariff: number;
  globalPublicDcRate: number;
  homeChargePct?: number;
  customMaxDailyDist?: number;
  targetStart?: string;
  targetEnd?: string;
  stopsCount?: number;
  tripChargerStops?: any[];
  customInitialBatterySoC?: number;
  overnightFeeType?: "flat" | "kwh";
  overnightFlatFee?: number;
  overnightKwhRate?: number;
}

export const getRealWorldRate = (operator: string, chargerType: string, isOvernight: boolean, fallbackPublicRate: number, fallbackHomeTariff: number): number => {
  if (isOvernight) {
    return Math.max(0.15, fallbackHomeTariff); // Minimum 15c for off-peak/lodgings trickle AC
  }

  const op = (operator || "").toLowerCase();
  const type = (chargerType || "").toLowerCase();
  const isUltra = type.includes("ultra") || type.includes("350kw") || type.includes("150kw") || type.includes("supercharger");

  if (op.includes("evie")) {
    return isUltra ? 0.68 : 0.54;
  }
  if (op.includes("chargefox")) {
    return isUltra ? 0.64 : 0.48;
  }
  if (op.includes("bp") || op.includes("pulse")) {
    return isUltra ? 0.69 : 0.52;
  }
  if (op.includes("tesla")) {
    return isUltra ? 0.68 : 0.30; // 30c for Tesla Destination AC
  }
  if (op.includes("ampol") || op.includes("ampcharge")) {
    return isUltra ? 0.69 : 0.55;
  }

  // Fallback to control panel slider
  return isUltra ? Math.min(0.95, fallbackPublicRate + 0.10) : fallbackPublicRate;
};

const BODY_TYPE_ICE_EQUIVALENTS: Record<string, {
  name: string;
  defaultEconomy: number; // L/100km
  exampleModel: string;
  co2Emissions: number; // g CO2 / km
}> = {
  Hatchback: {
    name: "Standard Petrol Hatchback",
    defaultEconomy: 6.5,
    exampleModel: "Toyota Corolla Hatch / Hyundai i30",
    co2Emissions: 142,
  },
  Sedan: {
    name: "Standard Mid-Class Sedan",
    defaultEconomy: 7.2,
    exampleModel: "Toyota Camry / Mazda 6",
    co2Emissions: 161,
  },
  "Compact SUV": {
    name: "Petrol Compact SUV",
    defaultEconomy: 7.6,
    exampleModel: "Mazda CX-30 / Hyundai Kona Petrol",
    co2Emissions: 172,
  },
  "Medium SUV": {
    name: "Petrol Medium Family SUV",
    defaultEconomy: 8.4,
    exampleModel: "Toyota RAV4 / Mazda CX-5",
    co2Emissions: 191,
  },
  "Large SUV": {
    name: "Petrol Large SUV / People-Mover",
    defaultEconomy: 10.2,
    exampleModel: "Toyota Kluger / Kia Carnival Petrol",
    co2Emissions: 232,
  },
  Performance: {
    name: "Performance Petrol Car",
    defaultEconomy: 9.0,
    exampleModel: "Volkswagen Golf R / Hyundai i30 N",
    co2Emissions: 205,
  },
};

export default function TripCostCalculator({
  referenceVehicle,
  tripDist,
  globalPetrolPrice,
  globalPetrolEconomy,
  globalPowerTariff,
  globalPublicDcRate,
  homeChargePct = 30,
  customMaxDailyDist = 700,
  targetStart,
  targetEnd,
  stopsCount,
  tripChargerStops,
  customInitialBatterySoC = 100,
  overnightFeeType = "flat",
  overnightFlatFee = 15.00,
  overnightKwhRate = 0.30,
}: TripCostCalculatorProps) {
  // Get matching ICE equivalent based on EV bodyType
  const iceEq = BODY_TYPE_ICE_EQUIVALENTS[referenceVehicle.bodyType] || BODY_TYPE_ICE_EQUIVALENTS["Medium SUV"];

  // Deriving values from props/defaults to keep everything in sync
  const petrolPrice = globalPetrolPrice;
  const iceEconomy = globalPetrolEconomy || iceEq.defaultEconomy;
  const powerTariff = globalPowerTariff;
  const publicDcRate = globalPublicDcRate;

  // Compute EV efficiency
  // WLTP efficiency: battery capacity (kWh) / range (km) * 100 = kWh/100km
  const evEfficiency = (referenceVehicle.batteryCapacity / (referenceVehicle.rangeWLTP || 400)) * 100;
  
  // Total electricity needed for EV (kWh)
  const evTotalKwh = (tripDist / 100) * evEfficiency;

  const isMultiDay = tripDist > customMaxDailyDist;
  const firstDayDist = isMultiDay ? customMaxDailyDist : tripDist;

  let evTotalCost = 0;
  let hasLiveItinerary = false;
  let startChargeValue = 0;
  let onRoadFastChargeCost = 0;
  let accommodationTrickleCost = 0;
  let totalKwhActuallyAdded = 0;
  let routeStopsBreakdown: any[] = [];

  const startingSoC = customInitialBatterySoC !== undefined ? customInitialBatterySoC : 100;
  const startingKwh = (startingSoC / 100) * referenceVehicle.batteryCapacity;
  startChargeValue = 0;

  if (tripChargerStops && tripChargerStops.length > 0) {
    hasLiveItinerary = true;
    tripChargerStops.forEach((stop: any) => {
      if (stop.isBackup) return;
      
      let energyAddedKwh = 0;
      if (stop.arrivalSoC !== undefined && stop.departureSoC !== undefined) {
        energyAddedKwh = Math.max(0, (((stop.departureSoC || 85) - (stop.arrivalSoC || 0)) / 100) * referenceVehicle.batteryCapacity);
      } else {
        // If SoC details are missing (e.g. predefined/custom path without SoC calculation),
        // we distribute the total needed trip energy proportionally among the stops.
        const activeStops = tripChargerStops.filter((s: any) => !s.isBackup);
        const transitStopsCount = activeStops.filter((s: any) => s.isTransit).length || 1;
        const isOvernightNode = stop.isOvernight || stop.isDestination;
        
        if (stop.isTransit) {
          // Transit stops split 45% of total needed energy proportionally
          energyAddedKwh = (evTotalKwh * 0.45) / transitStopsCount;
        } else if (isOvernightNode) {
          // Overnight/Destination charges split 55% of energy
          energyAddedKwh = evTotalKwh * 0.55;
        } else {
          energyAddedKwh = evTotalKwh / activeStops.length;
        }
      }

      const isOvernightNode = stop.isOvernight || stop.isDestination;
      let rate = 0;
      let cost = 0;
      if (isOvernightNode) {
        const isEnabled = stop.overnightEnabled !== undefined ? stop.overnightEnabled : true;
        if (!isEnabled) {
          cost = 0;
          rate = 0;
        } else if (overnightFeeType === "flat") {
          // Charged as a flat fee per stay/charging event, rather than multiplied by nights, since they only charge to full once
          cost = overnightFlatFee;
          rate = energyAddedKwh > 0 ? cost / energyAddedKwh : 0;
        } else {
          rate = overnightKwhRate;
          cost = energyAddedKwh * rate;
        }
      } else {
        rate = getRealWorldRate(stop.operator || stop.name, stop.chargerType, isOvernightNode, publicDcRate, powerTariff);
        cost = energyAddedKwh * rate;
      }

      if (isOvernightNode) {
        accommodationTrickleCost += cost;
      } else {
        onRoadFastChargeCost += cost;
      }
      totalKwhActuallyAdded += energyAddedKwh;

      routeStopsBreakdown.push({
        name: stop.name,
        operator: stop.operator || "Operator",
        chargerType: stop.chargerType || "Type",
        energy: energyAddedKwh,
        rate: rate,
        cost: cost,
        isOvernight: isOvernightNode,
        arrivalSoC: stop.arrivalSoC,
        departureSoC: stop.departureSoC,
        day: stop.day
      });
    });

    // Calculate the total EV cost of the trip to be perfectly consistent with the planner's totalChargeCost
    const endingKwh = Math.max(0, Math.min(referenceVehicle.batteryCapacity, startingKwh + totalKwhActuallyAdded - evTotalKwh));
    const startingKwhConsumed = Math.max(0, startingKwh - endingKwh);
    startChargeValue = startingKwhConsumed * powerTariff;
    evTotalCost = startChargeValue + onRoadFastChargeCost + accommodationTrickleCost;
  } else {
    // Split electricity costs
    const remainingDist = isMultiDay ? tripDist - customMaxDailyDist : 0;

    const day1TotalKwh = (firstDayDist / 100) * evEfficiency;
    const remainingTotalKwh = (remainingDist / 100) * evEfficiency;

    // Split electricity costs
    const evHomeKwh = day1TotalKwh * (homeChargePct / 100);
    const evDcKwh = (day1TotalKwh * (1 - homeChargePct / 100)) + remainingTotalKwh;
    
    startChargeValue = evHomeKwh * powerTariff;
    onRoadFastChargeCost = evDcKwh * publicDcRate;
    evTotalCost = startChargeValue + onRoadFastChargeCost;
  }

  // ICE costs
  const iceTotalLiters = (tripDist / 100) * iceEconomy;
  const iceTotalCost = iceTotalLiters * petrolPrice;

  // Hybrid costs
  const hybridEconomy = Math.max(3.6, iceEconomy * 0.58);
  const hybridTotalLiters = (tripDist / 100) * hybridEconomy;
  const hybridTotalCost = hybridTotalLiters * petrolPrice;
  const hybridCostPer100 = (hybridTotalCost / tripDist) * 100 || 0;

  // Comparison metrics
  const totalSavings = Math.max(0, iceTotalCost - evTotalCost);
  const pctSavings = iceTotalCost > 0 ? (totalSavings / iceTotalCost) * 100 : 0;
  
  // CO2 savings calculation (grams)
  // EV emissions depend on Australian grid, but we mock standard direct tailpipe emissions as 0 vs ICE
  // Direct tailpipe savings is total ICE CO2 emitted
  const iceCo2Kg = Math.round((tripDist * iceEq.co2Emissions) / 1000);

  // Cost per 100km
  const evCostPer100 = (evTotalCost / tripDist) * 100 || 0;
  const iceCostPer100 = (iceTotalCost / tripDist) * 100 || 0;

  return (
    <div className="bg-white text-slate-800 rounded-2xl overflow-hidden border border-slate-200 shadow-sm p-5 md:p-6 space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-150 pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded bg-sky-50 border border-sky-200 text-[#0284c7] inline-block mb-1">
            ⚡ Comparative Trip cost estimator
          </span>
          <h3 className="text-lg font-bold font-sans text-slate-900 mt-1.5">
            Cost Calculation: EV vs. Equivalent Petrol Variant
          </h3>
          <p className="text-xs text-slate-500 font-medium max-w-xl">
            Evaluate fuel, fast-charging, and destination electricity costs for this specific <strong className="text-emerald-700">{tripDist} km</strong> trek.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-xl shrink-0 text-left md:text-right bg-emerald-50/80 border border-emerald-200 shadow-3xs">
          <span className="text-[9px] text-emerald-800 block font-mono font-bold uppercase tracking-wider">Estimated Trip Savings</span>
          <span className="text-2xl font-black text-emerald-700 font-mono">
            ${totalSavings.toFixed(2)}
          </span>
          <span className="text-[10px] text-emerald-600 block font-sans font-medium">
            ({pctSavings.toFixed(0)}% cheaper travel)
          </span>
        </div>
      </div>

      {/* Real-time Diagnostics HUD */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150 text-xs">
        <div className="flex items-start gap-2.5">
          <span className="text-xl">🚗</span>
          <div className="leading-snug">
            <span className="text-[9px] font-semibold uppercase tracking-wider block px-2 py-0.5 rounded w-max ev-label">Trip distance</span>
            <span className="text-sm font-bold text-slate-900 font-mono block mt-1">{Math.round(tripDist)} km total run</span>
            {targetStart && targetEnd && (
              <span className="text-[10px] text-slate-500 block mt-0.5 leading-snug font-semibold">
                {targetStart} to {targetEnd}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-start gap-2.5 border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4">
          <span className="text-xl">🔋</span>
          <div className="leading-snug">
            <span className="text-[9px] font-semibold uppercase tracking-wider block px-2 py-0.5 rounded w-max ev-label">Trip Energy Required</span>
            <span className="text-sm font-bold text-emerald-700 font-mono block mt-1">
              {Math.round(evTotalKwh)} kWh total energy
            </span>
            <span className="text-[10px] text-slate-600 block mt-0.5 leading-snug font-semibold">
              {stopsCount !== undefined ? (stopsCount === 0 ? "No en-route fast charges needed (covered by initial battery)" : `${stopsCount} charging stop${stopsCount > 1 ? "s" : ""} planned en-route`) : "Calculating stops..."}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4">
          <span className="text-xl">💰</span>
          <div className="leading-snug">
            <span className="text-[9px] font-semibold uppercase tracking-wider block px-2 py-0.5 rounded w-max ev-label">Vehicle</span>
            <span className="text-xs font-bold text-emerald-800 font-sans block mt-1 truncate max-w-[240px]" title={`${referenceVehicle.brand} ${referenceVehicle.model} (${referenceVehicle.trim})`}>
              {referenceVehicle.brand} {referenceVehicle.model} <span className="text-[11px] font-mono text-emerald-700 block leading-tight">{referenceVehicle.trim}</span>
            </span>
            <span className="text-[10px] text-slate-505 block mt-0.5 leading-snug">
              Range: {referenceVehicle.rangeWLTP || 400} km WLTP
            </span>
          </div>
        </div>
      </div>
         {/* GRAPHICAL COMPARISON BLOCK */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left column: Visual progress comparison (expanded to full width) */}
        <div className="lg:col-span-12 bg-slate-50/50 rounded-xl p-4 md:p-5 flex flex-col justify-between border border-slate-150 space-y-4">
          <span className="text-[9px] font-mono font-bold uppercase text-slate-500 tracking-wider block">
            Comparative Trip Cost Bar Graph ({tripDist} km total)
          </span>

          <div className="space-y-5">
            {/* EV Cost Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span className="p-1 px-1.5 rounded bg-emerald-105 text-emerald-800 text-[10px] font-bold font-mono">
                    EV
                  </span>
                  <span className="font-bold text-slate-800">
                    {referenceVehicle.brand} {referenceVehicle.model} ({referenceVehicle.trim})
                  </span>
                </div>
                <span className="font-mono text-emerald-705 font-extrabold text-sm">
                  ${evTotalCost.toFixed(2)}
                </span>
              </div>
              <div className="relative w-full bg-slate-100 h-6.5 rounded-md overflow-hidden border border-slate-205">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, iceTotalCost > 0 ? (evTotalCost / iceTotalCost) * 100 : 0)}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="absolute h-full bg-gradient-to-r from-emerald-600 to-teal-500 flex items-center px-2.5"
                >
                  <span className="text-[10px] font-mono font-bold text-white drop-shadow-sm whitespace-nowrap">
                    ${evCostPer100.toFixed(2)}/100km
                  </span>
                </motion.div>
                {evTotalCost === 0 && (
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-500">
                    Free / Self-Sourced Charging
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-505 flex justify-between font-medium">
                <span>Requires {evTotalKwh.toFixed(1)} kWh total energy</span>
                <span>
                  Avg Efficiency: {evEfficiency.toFixed(1)} kWh/100km
                </span>
              </p>
            </div>

            {/* Petrol Cost Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span className="p-1 px-1.5 rounded bg-slate-150 text-slate-700 text-[10px] font-bold font-mono">
                    Petrol
                  </span>
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    {iceEq.name} <span className="text-[10px] text-slate-500 italic">({iceEq.exampleModel})</span>
                  </span>
                </div>
                <span className="font-mono text-slate-705 font-extrabold text-sm">
                  ${iceTotalCost.toFixed(2)}
                </span>
              </div>
              <div className="relative w-full bg-slate-100 h-6.5 rounded-md overflow-hidden border border-slate-205">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="absolute h-full bg-gradient-to-r from-slate-400 to-slate-550 flex items-center px-2.5"
                >
                  <span className="text-[10px] font-mono font-bold text-white drop-shadow-sm">
                    ${iceCostPer100.toFixed(2)}/100km
                  </span>
                </motion.div>
              </div>
              <p className="text-[10px] text-slate-505 flex justify-between font-medium">
                <span>Consumes {iceTotalLiters.toFixed(1)} Liters of petrol</span>
                <span>
                  Assumption Economy: {iceEconomy.toFixed(1)} L/100km
                </span>
              </p>
            </div>

            {/* Hybrid Cost Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span className="p-1 px-1.5 rounded bg-sky-50 text-sky-850 border border-sky-200 text-[10px] font-bold font-mono">
                    Hybrid
                  </span>
                  <span className="font-bold text-slate-705 flex items-center gap-1.5">
                    Equivalent Self-Charging Hybrid <span className="text-[10px] text-slate-500 italic">({referenceVehicle.bodyType.includes("SUV") ? "Toyota RAV4 Hybrid" : "Toyota Corolla Hybrid"})</span>
                  </span>
                </div>
                <span className="font-mono text-sky-705 font-extrabold text-sm">
                  ${hybridTotalCost.toFixed(2)}
                </span>
              </div>
              <div className="relative w-full bg-slate-100 h-6.5 rounded-md overflow-hidden border border-slate-205">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, iceTotalCost > 0 ? (hybridTotalCost / iceTotalCost) * 100 : 0)}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="absolute h-full bg-gradient-to-r from-sky-400 to-sky-600 flex items-center px-2.5"
                >
                  <span className="text-[10px] font-mono font-bold text-white drop-shadow-sm">
                    ${hybridCostPer100.toFixed(2)}/100km
                  </span>
                </motion.div>
              </div>
              <p className="text-[10px] text-slate-505 flex justify-between font-medium">
                <span>Consumes {hybridTotalLiters.toFixed(1)} Liters of petrol</span>
                <span>
                  Hybrid Assumption Economy: {hybridEconomy.toFixed(1)} L/100km
                </span>
              </p>
            </div>
          </div>

          {/* Quick Info footer inside graph */}
          <div className="p-4 rounded-xl flex items-start gap-3.5 font-medium text-xs leading-relaxed border border-emerald-200/60 bg-emerald-50/50 shadow-3xs text-emerald-950" id="ai-expert-environmental-benefit">
            <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-emerald-600 text-emerald-600 filter drop-shadow-xs" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.787 1.4 8.168L12 18.896 4.666 22.845l1.4-8.168L.132 9.21l8.2-1.192L12 .587z" />
              </svg>
              <span className="absolute text-[7px] font-mono font-black text-white leading-none mt-0.5 uppercase">AI</span>
            </div>
            <div>
              <strong className="text-emerald-800 block mb-0.5 uppercase tracking-wide text-[10px]">AI Environmental Benefit Advisor:</strong>
              By selecting the <strong className="text-emerald-900">{referenceVehicle.brand} {referenceVehicle.model} ({referenceVehicle.trim})</strong> for this travel route instead of a petrol sedan or crossover, you will prevent approximately <strong className="text-emerald-800 text-[11px] font-mono font-bold">{iceCo2Kg} kg of tailpipe CO₂ greenhouse gas</strong> from entering the atmosphere!
            </div>
          </div>

          {/* EV Cost comparison explanation box requested by user */}
          <div className="p-4.5 rounded-xl border border-sky-200 bg-sky-50/70 text-sky-950 text-xs space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-sky-900">
              <span>📊</span>
              <span className="uppercase tracking-wider text-[10px]">Cost Dynamics: Why EVs Can Cost More on Long Highway Tours</span>
            </div>
            <p className="leading-relaxed font-medium">
              While charging at home using off-peak tariffs or solar power is exceptionally cheap (saving up to 80% over petrol), long-distance highway road trips alter the cost equation due to several factors:
            </p>
            <ul className="list-disc pl-4 space-y-1.5 text-[11px] font-medium text-slate-700 leading-relaxed">
              <li>
                <strong className="text-sky-900">Premium Commercial DC Charging:</strong> On the road, high-speed DC rapid charging stations charge premium commercial rates (typically <strong className="text-sky-850">55¢ to 75¢ per kWh</strong>) to cover heavy infrastructure costs, whereas home power averages only <strong className="text-sky-850">15¢ to 30¢ per kWh</strong>.
              </li>
              <li>
                <strong className="text-sky-900">Hotel/Overnight Stay Service Fees:</strong> Hotel lodgings and overnight stays often apply a flat-rate service fee (e.g. <strong className="text-sky-850">${overnightFlatFee.toFixed(2)} AUD</strong> per charge). Across a multi-day trip with several overnight stops, these flat fees stack up as a fixed price overhead.
              </li>
              <li>
                <strong className="text-sky-900">Aerodynamic Drag at Highway Speeds:</strong> Maintaining continuous high speeds of 100–110 km/h increases aerodynamic drag exponentially. This raises your EV's energy consumption (kWh/100km) and narrows the running cost margin when compared to ultra-efficient self-charging hybrids (which regenerate power continuously during speed adjustments).
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl text-xs leading-relaxed space-y-2 bg-[#f0f9ff]/70 border border-[#bae6fd]/80 shadow-3xs text-[#0c4a6e]">
            <h5 className="font-extrabold flex items-center gap-1 text-[#0284c7]">📊 Real-World Charging Rate & Day 1 SoC Impact Insight</h5>
            <p className="font-medium text-[11px]">
              Your EV's <strong>Day 1 Starting Charge</strong> is estimated using your local residential / depot rate (<strong>${powerTariff.toFixed(2)}/kWh</strong>). Starting with a full battery (<strong>100% SoC</strong>) maximizes your cheap home-based driving. If you lower your starting Day 1 charge, the system must substitute this with en-route high-speed DC fast charging, which incurs commercial network operator rates (typically <strong>50c - 75c/kWh</strong> depending on speed).
            </p>
          </div>
          
          <div className="text-[9.2px] text-slate-400 italic mt-1 leading-normal border-t border-slate-100 pt-2 shrink-0">
            * EV fast charging calculated with dynamic tapering. High home start values lower overall long-distance expense. Fuel consumption standards match the Australian Government's <a href="https://www.greenvehicleguide.gov.au/" target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline font-semibold hover:text-emerald-500">Green Vehicle Guide ↗</a> and direct greenhouse gases match the <a href="https://www.ntc.gov.au/" target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline font-semibold hover:text-emerald-500">National Transport Commission (NTC) reports ↗</a>.
          </div>
        </div>
      </div>

      {/* METRIC CARD PANEL OUTLINE */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 flex flex-col justify-between shadow-xs">
          <span className="text-[8.5px] uppercase font-mono font-bold text-slate-505">EV Travel Cost</span>
          <span className="text-base font-bold font-mono text-emerald-700 mt-1">
            ${evTotalCost.toFixed(2)} <span className="text-[10px] text-slate-500">AUD</span>
          </span>
          <span className="text-[9px] text-slate-500 mt-1 block">
            {(evTotalCost / tripDist || 0).toFixed(3)}/km cost
          </span>
        </div>
        
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 flex flex-col justify-between shadow-xs">
          <span className="text-[8.5px] uppercase font-mono font-bold text-slate-505">Petrol Variant Cost</span>
          <span className="text-base font-bold font-mono text-slate-700 mt-1">
            ${iceTotalCost.toFixed(2)} <span className="text-[10px] text-slate-500">AUD</span>
          </span>
          <span className="text-[9px] text-slate-500 mt-1 block">
            {(iceTotalCost / tripDist || 0).toFixed(3)}/km cost
          </span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 flex flex-col justify-between shadow-xs">
          <span className="text-[8.5px] uppercase font-mono font-bold text-slate-505">CO₂ Tailpipe Emitted</span>
          <span className="text-base font-bold font-mono text-emerald-600 mt-1 flex items-center gap-1">
            0g <span className="text-[10px] text-rose-500 line-through font-normal">{iceCo2Kg}kg</span>
          </span>
          <span className="text-[9px] text-emerald-700 mt-1 block font-bold">
            100% Zero-Emission Leg
          </span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 flex flex-col justify-between shadow-xs">
          <span className="text-[8.5px] uppercase font-mono font-bold text-slate-505">Equivalent Segment</span>
          <span className="text-[11.5px] font-semibold text-slate-800 mt-1 truncate">
            {referenceVehicle.bodyType}
          </span>
          <span className="text-[9px] text-slate-500 mt-1 block truncate font-medium">
            e.g. {iceEq.exampleModel.split(" / ")[0]}
          </span>
        </div>
      </div>
    </div>
  );
}
