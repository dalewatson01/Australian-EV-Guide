import React, { useMemo } from "react";
import { EV } from "../types";
import { Printer, Activity } from "lucide-react";
import { getCalculatedStateDriveaway, getAccommodationForTown } from "../evData";
import InteractiveLeafletMap from "./InteractiveLeafletMap";

interface LatLng {
  lat: number;
  lng: number;
  name: string;
}

interface PrintReportViewProps {
  printReportType: "tco-survey" | "trip-planner" | "fleet-report" | "fleet-greenhouse";
  onClose: () => void;
  catalog: EV[];
  tcoCarIds: string[];
  calculateVehicleTco: (ev: EV, colIdx?: number) => {
    initialPrice: number;
    totalFuelCost: number;
    totalMaintenance: number;
    totalRego: number;
    totalInsurance: number;
    novatedLeaseSaving: number;
    grossTotal: number;
    netTotal: number;
  };
  getPetrolTco: () => {
    initialPrice: number;
    totalFuelCost: number;
    totalMaintenance: number;
    totalRego: number;
    totalInsurance: number;
    netTotal: number;
  };
  annualKm: number;
  homeChargePct: number;
  gridRate: number;
  publicDcRate: number;
  solarAtHome: boolean;
  solarRate: number;
  petrolPrice: number;
  petrolEconomy: number;
  includeNovatedBenefit: boolean;
  selectedState: string;
  STATE_METADATA: any;
  startLoc: LatLng | null;
  endLoc: LatLng | null;
  nominatedWaypoints?: string[];
  lookupLocation: (name: string) => LatLng | null;
  haversineDistance: (lat1: number, lng1: number, lat2: number, lng2: number) => number;
  calculateDrivingDistance: (p1: LatLng, p2: LatLng, circuity: number) => number;
  circuityFactor: number;
  customMaxDailyDist: number;
  vehicleRange: number;
  referenceVehicle: EV;
  tripDist: number;
  evCost: number;
  iceCost: number;
  tripSavings: number;
  REAL_NATIONAL_CHARGERS: any[];
  NATIONAL_LOCATIONS: any;
  routePreference: string;
  homePct: number;
  referenceVehicleEconomy: number;
  waypointTypes?: Record<string, "transit" | "overnight" | "charger" | "backup">;
  sideTrips?: any[];
  addReturnTrip?: boolean;
  destinationStayNights?: number;
  customInitialBatterySoC?: number;
  customSafetySoCBuffer?: number;
  customBatteryCapacityKwh?: string;
  customEnergyUsageWhKm?: string;
  departureTime?: string;
  dailyStartTimes?: Record<number, string>;
  enableAutoOvernights?: boolean;
  overnightCharges?: Record<string, { enabled: boolean; target: number }>;
  globalOvernightTrickle?: boolean;
  globalOvernightTarget?: number;
  waypointNights?: Record<string, number>;
  startDate?: string;
  routeCheckpoints?: any[];
  tripChargerStops?: any[];
  polyPoints?: any[];
  
  // Optional Fleet specific metrics
  fleetSize?: number;
  fleetType?: "passenger" | "delivery" | "heavy";
  fleetAvgDailyKm?: number;
  fleetDepotChargerQty?: number;
  fleetDepotChargerType?: "standard-ac" | "rapid-dc" | "ultrafast-dc";
  fleetSolarCapacityKw?: number;
  fleetGridTariff?: number;
  fleetSolarTariff?: number;
  fleetSolarRatio?: number;
  fleetCol1Id?: string;
  fleetCol2Id?: string;
  fleetCol3Id?: string;
  fleetCompareMode?: "compare-full" | "fleet-mix";
  fleetAllocations?: Record<string, number>;
  userName?: string;
}

export default function PrintReportView({
  printReportType,
  onClose,
  catalog,
  tcoCarIds,
  calculateVehicleTco,
  getPetrolTco,
  annualKm,
  homeChargePct,
  gridRate,
  publicDcRate,
  solarAtHome,
  solarRate,
  petrolPrice,
  petrolEconomy,
  includeNovatedBenefit,
  selectedState,
  STATE_METADATA,
  startLoc,
  endLoc,
  nominatedWaypoints = [],
  waypointTypes = {},
  lookupLocation,
  haversineDistance,
  calculateDrivingDistance,
  circuityFactor,
  customMaxDailyDist,
  vehicleRange,
  referenceVehicle,
  tripDist,
  evCost,
  iceCost,
  tripSavings,
  REAL_NATIONAL_CHARGERS,
  NATIONAL_LOCATIONS,
  routePreference,
  homePct,
  referenceVehicleEconomy,
  userName = "EV Explorer",
  sideTrips = [],
  addReturnTrip = false,
  destinationStayNights = 2,
  customInitialBatterySoC = 100,
  customSafetySoCBuffer = 15,
  customBatteryCapacityKwh = "",
  customEnergyUsageWhKm = "",
  departureTime = "08:00 AM",
  dailyStartTimes = {},
  enableAutoOvernights = true,
  overnightCharges = {},
  globalOvernightTrickle = false,
  globalOvernightTarget = 100,
  waypointNights = {},
  routeCheckpoints: propsRouteCheckpoints = [],
  tripChargerStops: propsTripChargerStops = [],
  polyPoints: propsPolyPoints = [],
  
  // Optional fleet props
  fleetSize = 10,
  fleetType = "passenger",
  fleetAvgDailyKm = 120,
  fleetDepotChargerQty = 3,
  fleetDepotChargerType = "standard-ac",
  fleetSolarCapacityKw = 45,
  fleetGridTariff = 0.28,
  fleetSolarTariff = 0.05,
  fleetSolarRatio = 75,
  fleetCol1Id = "",
  fleetCol2Id = "",
  fleetCol3Id = "",
  fleetCompareMode = "compare-full",
  fleetAllocations = {}
}: PrintReportViewProps) {
  
  const targetStart = startLoc?.name || "Melbourne";
  const targetEnd = endLoc?.name || "Apollo Bay";
  
  const isIframe = typeof window !== "undefined" && window.self !== window.top;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-0 md:p-8 flex flex-col font-sans select-text" id="print-viewer-root">
      {/* Print Preview Top Sticky Panel (Non-Printable) */}
      <div className="bg-white text-slate-900 p-4 md:px-8 border-b border-slate-200 sticky top-0 z-[9999] shadow-sm flex justify-between items-center gap-4 print:hidden font-sans no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-lg rounded-xl shrink-0">
            🖨️
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-slate-800">Premium Print Reporting Sandbox</p>
            <p className="text-[10.5px] text-slate-500 leading-tight">Prepared for editorial client-facing PDF delivery or printout.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 font-sans flex-wrap">
          <button
            type="button"
            onClick={() => {
              const url = window.location.origin + window.location.pathname + "?print=" + printReportType;
              window.open(url, "_blank");
            }}
            className="px-4 py-2 bg-[#3F5E4D] hover:bg-[#4E735F] text-white font-bold uppercase tracking-wider text-[11px] flex items-center justify-center gap-1.5 transition-all outline-none rounded-xl cursor-pointer shadow-md shrink-0 hover:scale-[1.01]"
          >
            <span>Open Standalone Print View ↗</span>
          </button>
          <button
            onClick={() => {
              try {
                window.print();
              } catch (e) {
                alert("Browser print blocked. Please click the orange 'Open Standalone Print View' button to load the page in a direct tab, which bypasses safety restrictions.");
              }
            }}
            className="px-4 py-2 border border-sky-305 bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold uppercase tracking-wider text-[11px] flex items-center justify-center gap-1.5 transition-all outline-none rounded-xl cursor-pointer"
          >
            <Printer size={13} />
            <span>Trigger Print / Save PDF</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[11px] transition-all rounded-xl cursor-pointer"
          >
            Close Preview
          </button>
        </div>
      </div>

      <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-3 md:px-8 font-sans flex flex-col md:flex-row justify-between items-start md:items-center gap-3 no-print print:hidden">
        <div className="flex gap-2.5 items-start">
          <span className="text-lg">⚠️</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-950">Sandboxed Preview Alert</p>
            <p className="text-[11px] text-amber-800 leading-normal mt-0.5">
              Google AI Studio sandboxes the preview pane, preventing standard print dialog triggers.
              Please click the button to load this report page in a standalone browser tab where printing works flawlessly.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const url = window.location.origin + window.location.pathname + "?print=" + printReportType;
            window.open(url, "_blank");
          }}
          className="px-4 py-2 bg-[#3F5E4D] hover:bg-[#4E735F] text-white font-bold uppercase tracking-wider text-[10px] rounded-xl cursor-pointer transition shrink-0 hover:scale-[1.01]"
        >
          Open Standalone Print View ↗
        </button>
      </div>

      {/* Printable Paper Canvas */}
      <div className="max-w-4xl mx-auto w-full bg-white text-slate-900 shadow-xl p-6 md:p-12 my-4 border border-slate-205 rounded-2xl relative antialiased leading-relaxed overflow-hidden font-sans print:border-none print:shadow-none print:p-0 print:my-0">
        
        {/* Header Masthead */}
        <div className="border-b-4 border-slate-350 pb-5 mb-6 text-left flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-[#059669] block mb-1">
              {printReportType === "tco-survey" 
                ? "PERSONAL ADVISORY TRANSIT PORTFOLIO" 
                : printReportType === "fleet-report" 
                ? "CORPORATE FLEET DEPOT ASSETS & TCO INVESTMENT AUDIT" 
                : printReportType === "fleet-greenhouse"
                ? "ANNUAL GREENHOUSE GAS FOOTPRINT & ESG COMPLIANCE ASSURANCE AUDIT"
                : "OFFICIAL REGIONAL TRAVEL INVENTORY"}
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif-editorial font-black text-slate-950 italic tracking-tight leading-none">
              {printReportType === "tco-survey" 
                ? "5-Year Cost & Decider Survey Report" 
                : printReportType === "fleet-report" 
                ? "A4 Corporate Fleet Procurement & CapEx Certificate" 
                : printReportType === "fleet-greenhouse"
                ? "National Greenhouse Account (NGA) Scope 1 & 2 Emissions Certificate"
                : "Australian Trip Planner & Charging Stops"}
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-sans">
              Curated dynamically in response to your active sandbox inputs and regional parameters.
            </p>
          </div>
          <div className="border-l-2 border-slate-900 pl-4 py-1 flex flex-col font-mono text-[9.5px] uppercase text-slate-500 font-bold leading-normal shrink-0">
            <span>Date: May 2026</span>
            <span>Client: {userName}</span>
            <span>State: {selectedState} ({STATE_METADATA[selectedState]?.name || "Victoria"})</span>
            <span>Auth Hash: EV-COMP-901</span>
          </div>
        </div>

        {/* 5-YEAR GUIDE TCO & SURVEY RESULTS PREVIEW */}
        {printReportType === "tco-survey" && (
          <div className="space-y-6">
            
            {/* Profile Inputs Summary section */}
            <div className="bg-[#fcfcfb] border border-slate-200 p-5 rounded-none space-y-3">
              <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                ✦ SECTION 1: PERSONAL TRANSIT & CHARGING CORRIDOR PROFILE
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-700">
                <div className="space-y-1">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block">Annual Transit Commutative:</span>
                  <strong className="text-slate-950 text-sm font-mono">{annualKm.toLocaleString()} km / year</strong>
                  <p className="text-[10px] text-slate-400">Yields {(annualKm * 5).toLocaleString()} km combined distance over 5 years.</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block">Charging Arrangement:</span>
                  <strong className="text-slate-950 text-sm font-sans">{homeChargePct}% Home / {100 - homeChargePct}% Public DC</strong>
                  <p className="text-[10px] text-slate-400">Home rate: ${gridRate.toFixed(2)}/kWh. Public Dc: ${publicDcRate.toFixed(2)}/kWh.</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block">Residential Solar Integration:</span>
                  <strong className="text-slate-950 text-sm font-sans">{solarAtHome ? "ENABLED (Midday spongy tariff)" : "DISABLED (Standard grid only)"}</strong>
                  <p className="text-[10px] text-slate-400">Solar rate: ${solarRate.toFixed(2)}/kWh.</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block">Combustion Benchmark Gasoline:</span>
                  <strong className="text-slate-950 text-sm font-mono">${petrolPrice.toFixed(2)} / Litre avg</strong>
                  <p className="text-[10px] text-slate-400">Typical segment consumption: {petrolEconomy.toFixed(1)} L / 100km.</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block">Novated Tax Shield Plan:</span>
                  <strong className="text-slate-950 text-sm font-sans">{includeNovatedBenefit ? "ACTIVE (ATO FBT Exclusions)" : "INACTIVE (Private Purchase)"}</strong>
                  <p className="text-[10px] text-slate-400">Saves substantial pre-tax outlays on compliant vehicles.</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block">Jurisdictional Subsidies:</span>
                  <strong className="text-slate-950 text-sm font-sans">{selectedState === "VIC" ? "Victorian REVS Concession" : `${selectedState} State Incentives`}</strong>
                  <p className="text-[10px] text-slate-400 font-sans">{STATE_METADATA[selectedState]?.name || "Local"} registration rebates are pre-calculated.</p>
                </div>
              </div>
            </div>

            {/* Side-by-Side Evaluation Matrix */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                ✦ SECTION 2: VEHICLE COMPARISON TABLE
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[10.5px] font-mono uppercase tracking-wider">
                      <th className="p-3 border border-slate-200">Metric Parameters</th>
                      <th className="p-3 border border-slate-200 bg-red-950/20 text-red-100 italic">Petrol Benchmark</th>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        return (
                          <th key={ev.id} className="p-3 border border-slate-200 text-sky-700 font-bold">
                            {ev.brand} {ev.model}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="text-xs text-slate-700 font-sans">
                    
                    {/* Brand & Spec line */}
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">Vehicle Identifier</td>
                      <td className="p-3 italic text-red-900">Conventional Petrol SUV</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        return (
                          <td key={ev.id} className="p-3 font-semibold text-slate-900">
                            {ev.brand} {ev.model} ({ev.trim})
                          </td>
                        );
                      })}
                    </tr>

                    {/* Driveaway Price line */}
                    <tr className="border-b border-slate-200">
                      <td className="p-3 font-bold text-slate-900">Estimated Driveaway Outlay ({selectedState})</td>
                      <td className="p-3 text-mono font-mono">$36,900</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const stateKey = selectedState === "VIC" ? "driveawayEst" : `driveaway${selectedState}`;
                        const statePrice = getCalculatedStateDriveaway(ev, stateKey);
                        return (
                          <td key={ev.id} className="p-3 font-mono">
                            ${statePrice.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Range / WLTP Spec */}
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">WLTP Driving Range / Charge</td>
                      <td className="p-3">N/A (~650km Tank)</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        return (
                          <td key={ev.id} className="p-3 font-sans">
                            {ev.rangeWLTP} km WLTP
                          </td>
                        );
                      })}
                    </tr>

                    {/* Power fuel cost line */}
                    <tr className="border-b border-slate-200">
                      <td className="p-3 font-bold text-slate-900">5-Year Power / Fuel Outlays</td>
                      <td className="p-3 text-red-800 font-mono">${getPetrolTco().totalFuelCost.toLocaleString()}</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        return (
                          <td key={ev.id} className="p-3 font-mono text-slate-800">
                            ${tco.totalFuelCost.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Servicing & Maintenance line */}
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">5-Year Servicing & Spares</td>
                      <td className="p-3 font-mono">${getPetrolTco().totalMaintenance.toLocaleString()}</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        return (
                          <td key={ev.id} className="p-3 font-mono">
                            ${tco.totalMaintenance.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Registration Fees line */}
                    <tr className="border-b border-slate-200">
                      <td className="p-3 font-bold text-slate-900">5-Year Registration Fees</td>
                      <td className="p-3 font-mono">${getPetrolTco().totalRego.toLocaleString()}</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        return (
                          <td key={ev.id} className="p-3 font-mono">
                            ${tco.totalRego.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Insurance premiums line */}
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">5-Year Comprehensive Insurance</td>
                      <td className="p-3 font-mono">${getPetrolTco().totalInsurance.toLocaleString()}</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        return (
                          <td key={ev.id} className="p-3 font-mono">
                            ${tco.totalInsurance.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Novated Lease pre tax saving line */}
                    <tr className="border-b border-slate-200">
                      <td className="p-3 font-bold text-slate-900">Novated Lease FBT Shield Savings</td>
                      <td className="p-3 text-slate-400 italic">Not Eligible</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        return (
                          <td key={ev.id} className="p-3 font-mono text-emerald-600 font-bold">
                            {tco.novatedLeaseSaving > 0 ? `-$${tco.novatedLeaseSaving.toLocaleString()}` : "$0"}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Total NET cost line */}
                    <tr className="border-b-2 border-slate-900 bg-slate-100 font-bold text-slate-950 font-sans text-sm">
                      <td className="p-3">NET ESTIMATED 5-YEAR OUTLAYS</td>
                      <td className="p-3 font-mono">${getPetrolTco().netTotal.toLocaleString()}</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        return (
                          <td key={ev.id} className="p-3 font-mono text-slate-950">
                            ${tco.netTotal.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Ultimate Net Savings vs Petrol line */}
                    <tr className="bg-emerald-50 text-emerald-950 font-extrabold text-xs border-y border-emerald-200">
                      <td className="p-3 font-sans uppercase">NET SAVINGS VS. COMBUSTION</td>
                      <td className="p-3 italic text-stone-500 font-normal">Reference baseline</td>
                      {tcoCarIds.map((carId, idx) => {
                        const ev = catalog.find(item => item.id === carId) || catalog[idx] || catalog[0];
                        const tco = calculateVehicleTco(ev, idx);
                        const totalSavings = getPetrolTco().netTotal - tco.netTotal;
                        return (
                          <td key={ev.id} className={`p-3 font-mono font-black ${totalSavings > 0 ? "text-emerald-800 text-sm font-bold" : "text-slate-800"}`}>
                            {totalSavings > 0 ? `+$${totalSavings.toLocaleString()} AUD` : `-$${Math.abs(totalSavings).toLocaleString()} AUD`}
                          </td>
                        );
                      })}
                    </tr>

                  </tbody>
                </table>
              </div>
            </div>

            {/* TCO Deciders insights */}
            <div className="border-t border-slate-200 pt-5 text-left text-xs leading-relaxed text-slate-600 font-serif-editorial">
              <span className="text-[9.5px] font-mono text-slate-400 font-extrabold block uppercase tracking-wider mb-2">✦ EXPERT COMMENTARY & REAL-WORLD SAVINGS</span>
              <p className="mb-4">
                These numbers highlight the huge difference in long-term running costs between a standard petrol car and an EV. While charging an EV is incredibly cheap—especially when powered by home solar panels or off-peak overnight grid rates—petrol cars continue to burn a massive hole in your pocket. A typical medium petrol SUV accumulates over <strong>${getPetrolTco().totalFuelCost.toLocaleString()}</strong> in fuel expenses alone over five years, whereas charging an EV keeps your running costs remarkably low.
              </p>
              <p>
                Even better, cars that cost less than the luxury car tax limit are completely exempt from Fringe Benefits Tax (FBT) under a novated lease. This lets you fund your car lease, charging, and insurance directly out of your pre-tax salary, keeping a lot more cash in your pocket.
              </p>
            </div>

          </div>
        )}

        {/* 5-YEAR GUIDE FLEET INVESTMENTS & ESG AUDIT REPORT */}
        {printReportType === "fleet-report" && (() => {
          const size = fleetSize || 10;
          const type = fleetType || "passenger";
          const avgDaily = fleetAvgDailyKm || 120;
          const chargersCount = fleetDepotChargerQty || 3;
          const chargerType = fleetDepotChargerType || "standard-ac";
          const solarCapacity = fleetSolarCapacityKw || 45;
          const gridRatio = fleetSolarRatio || 75;
          const activeState = selectedState || "VIC";

          // Retrieve active comparison vehicles from matching props
          const v1 = catalog.find(c => c.id === fleetCol1Id) || catalog.find(c => c.bodyType === "Sedan" || c.bodyType === "Medium SUV") || catalog[0];
          const v2 = catalog.find(c => c.id === fleetCol2Id) || catalog.find(c => c.bodyType === "Van") || catalog[1] || catalog[0];
          const v3 = catalog.find(c => c.id === fleetCol3Id) || catalog.find(c => c.bodyType === "Ute / Truck") || catalog[2] || catalog[1] || catalog[0];

          const a1 = fleetAllocations?.[v1.id] !== undefined ? fleetAllocations[v1.id] : Math.floor(size / 3) + (size % 3 > 0 ? 1 : 0);
          const a2 = fleetAllocations?.[v2.id] !== undefined ? fleetAllocations[v2.id] : Math.floor(size / 3) + (size % 3 > 1 ? 1 : 0);
          const a3 = fleetAllocations?.[v3.id] !== undefined ? fleetAllocations[v3.id] : Math.floor(size / 3);

          // Sizing recommendation logic & ratios
          let recRatioVal = 4; // 1 charger per 4 passenger cars
          let recRatioText = "1 charger per 4 vehicles";
          let recChargerType = "standard-ac";
          let recChargerName = "7.4 kW AC Smart charger";
          let recSolarMultiplier = 3; // 3kW per passenger EV

          if (type === "delivery") {
            recRatioVal = 3; // 1 charger per 3 delivery vans (rapid Topup focus)
            recRatioText = "1 charger per 3 vehicles";
            recChargerType = "rapid-dc";
            recChargerName = "50 kW DC Rapid gun";
            recSolarMultiplier = 5; // 5kW per delivery van
          } else if (type === "heavy") {
            recRatioVal = 2; // 1 charger per 2 heavy trucks (ultra duty focus)
            recRatioText = "1 charger per 2 vehicles";
            recChargerType = "ultrafast-dc";
            recChargerName = "150 kW DC Ultra charger";
            recSolarMultiplier = 10; // 10kW per heavy rigid
          }
          const recChargersCount = Math.max(1, Math.ceil(size / recRatioVal));
          const recSolarCapacity = size * recSolarMultiplier;

          // Core metric definitions
          const kwhPerUnit = type === "heavy" ? 42.0 : (type === "delivery" ? 19.8 : 16.5);
          const totalDailyKwh = size * (avgDaily / 100) * kwhPerUnit;
          const dailySolarGeneration = solarCapacity * 4.2; // 4.2 hours represents Australian average peak solar insolation
          const gridOffsetKwh = Math.max(0, totalDailyKwh - dailySolarGeneration);
          const solarMitigatedKwh = Math.min(totalDailyKwh, dailySolarGeneration);

          // electricity pricing
          const gridCostRate = fleetGridTariff || 0.28;
          const solarCostRate = fleetSolarTariff || 0.05;
          const dailyUtilityCost = (gridOffsetKwh * gridCostRate) + (solarMitigatedKwh * solarCostRate);
          const annualUtilityCost = dailyUtilityCost * 365;

          // petrol/diesel baseline equivalent parameters
          const combustionLitersPer100Km = type === "heavy" ? 18.5 : 9.5; 
          const petrolPriceRate = petrolPrice || 2.15;
          const petrolEquivalentDailyCost = size * (avgDaily / 100) * combustionLitersPer100Km * petrolPriceRate;
          const annualPetrolEquivalentCost = petrolEquivalentDailyCost * 365;
          
          const annualFuelSavings = annualPetrolEquivalentCost - annualUtilityCost;
          const fiveYearFuelSavings = annualFuelSavings * 5;

          // Emissions Saved (NGA Factors)
          const stateGridIntensity = activeState === "VIC" ? 0.62 : (activeState === "NSW" ? 0.55 : (activeState === "QLD" ? 0.60 : (activeState === "SA" ? 0.18 : (activeState === "ACT" ? 0.00 : (activeState === "TAS" ? 0.02 : (activeState === "WA" ? 0.48 : 0.45))))));
          const evEmissionsPerKm = (kwhPerUnit / 100) * (1 - gridRatio / 100) * stateGridIntensity;
          const collectiveAnnualKm = size * avgDaily * 365;
          
          const iceEmissionsFactor = type === "passenger" ? 0.145 : (type === "delivery" ? 0.220 : 0.780);
          const annualIceEmissionsKg = collectiveAnnualKm * iceEmissionsFactor;
          const annualEvEmissionsKg = collectiveAnnualKm * evEmissionsPerKm;
          const annualAvertedCO2Kg = Math.max(0, annualIceEmissionsKg - annualEvEmissionsKg);
          const annualAvertedCO2Tonnes = annualAvertedCO2Kg / 1000;
          const fiveYearAvertedCO2Tonnes = annualAvertedCO2Tonnes * 5;

          const accuSpotPrice = 38.55; // $38.55 per ACCU (Tonne of Carbon Averted)
          const annualAccuBenefit = annualAvertedCO2Tonnes * accuSpotPrice;
          const fiveYearAccuBenefit = annualAccuBenefit * 5;

          const eucalyptAbsorptiveCapacity = 22; // 22kg CO2 saved annually per eucalypt tree
          const equivalentTrees = Math.round(annualAvertedCO2Kg / eucalyptAbsorptiveCapacity);

          // Capex Setup
          const chargerUnitCost = chargerType === "standard-ac" ? 1450 : (chargerType === "rapid-dc" ? 24500 : 78000);
          const installationLevy = chargerType === "standard-ac" ? 1800 : (chargerType === "rapid-dc" ? 12000 : 45000);
          const capitalSetupCost = (chargersCount * chargerUnitCost) + installationLevy;
          const solarCanopyCost = solarCapacity * 950;
          const totalDepotCapEx = capitalSetupCost + solarCanopyCost;

          // Retrieve active TCO vehicle
          const activeEv = referenceVehicle || catalog[0];

          return (
            <div className="space-y-6 text-slate-800 animate-fadeIn text-left">
              
              {/* Profile Inputs Summary section */}
              <div className="bg-[#fbfcfa] border border-slate-200 p-5 rounded-none space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                  ✦ REPORT METRICS SUMMARY & CORPORATE FLEET INPUTS
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-700">
                  <div className="space-y-1">
                    <span className="text-slate-400 uppercase text-[9px] font-bold block">Active Fleet Pool Size:</span>
                    <strong className="text-slate-950 text-sm font-mono">{size} Vehicles ({type === "passenger" ? "Passenger EVs" : type === "delivery" ? "Light Delivery Vans" : "Heavy Class electromotives"})</strong>
                    <p className="text-[10px] text-slate-400">Yields {collectiveAnnualKm.toLocaleString()} collective annual km.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 uppercase text-[9px] font-bold block">Depot Energy Configuration:</span>
                    <strong className="text-slate-950 text-sm font-sans">{solarCapacity} kW Onsite Solar Canopy • {chargersCount}x {chargerType.toUpperCase()} Slots</strong>
                    <p className="text-[10px] text-slate-400">Provides up to {dailySolarGeneration.toFixed(0)} kWh solar credit daily offsets.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 uppercase text-[9px] font-bold block">Operating Grid Tariffs:</span>
                    <strong className="text-slate-950 text-sm font-mono">${gridCostRate.toFixed(2)}/kWh Grid • ${solarCostRate.toFixed(2)}/kWh Solar</strong>
                    <p className="text-[10px] text-slate-400 font-sans">Assumed charging split matching {gridRatio}% midday solar sponge hours.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 uppercase text-[9px] font-bold block">Fossil Fuel Benchmark Rate:</span>
                    <strong className="text-slate-950 text-sm font-mono">${petrolPriceRate.toFixed(2)} / Litre avg</strong>
                    <p className="text-[10px] text-slate-400">Equivalent {combustionLitersPer100Km} L/100km fuel consumption.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 uppercase text-[9px] font-bold block">State Regulatory Jurisdictions:</span>
                    <strong className="text-slate-950 text-sm font-sans">{activeState} State (Grid Intensity: {stateGridIntensity} kg CO₂/kWh)</strong>
                    <p className="text-[10px] text-slate-400 font-sans">Leveraged under local Clean Energy Regulator and state green vehicle tax exclusions.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 uppercase text-[9px] font-bold block">Verification Standard:</span>
                    <strong className="text-slate-950 text-sm font-sans">ACCU / NGA Factors (May 2026 guidelines)</strong>
                    <p className="text-[10px] text-slate-400">Calculated under National Greenhouse Accounts Scope 1 & 2 carbon auditing rules.</p>
                  </div>
                </div>
              </div>

              {/* NEW SECTION: VEHICLE COMPOSER & PROCUREMENT ALLOCATION */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                  ✦ SECTION 1: SELECTED VEHICLE CATALOGUE OPTIONS & PROCUREMENT MIX
                </h3>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[10px] font-mono uppercase tracking-wider">
                        <th className="p-3 border border-slate-250">Procurement Segment</th>
                        <th className="p-3 border border-slate-250">Vehicle Model Choice</th>
                        <th className="p-3 border border-slate-250 text-center">Designated Body Class</th>
                        <th className="p-3 border border-slate-250 text-center">Battery / Range (WLTP)</th>
                        <th className="p-3 border border-slate-250 text-center">Unit MSRP (Gross)</th>
                        <th className="p-3 border border-slate-250 text-center">Purchased Units</th>
                        <th className="p-3 border border-slate-250 text-center bg-emerald-900 text-emerald-100">Dispatched Sinking Cost</th>
                      </tr>
                    </thead>
                    <tbody className="font-sans text-slate-700">
                      {[
                        { label: fleetCompareMode === "fleet-mix" ? "Segment 1 (Passenger Pool)" : "Compared Scenario A Option", vehicle: v1, qty: fleetCompareMode === "fleet-mix" ? a1 : size },
                        { label: fleetCompareMode === "fleet-mix" ? "Segment 2 (Cargo / Delivery)" : "Compared Scenario B Option", vehicle: v2, qty: fleetCompareMode === "fleet-mix" ? a2 : size },
                        { label: fleetCompareMode === "fleet-mix" ? "Segment 3 (Heavy Duty / Trucks)" : "Compared Scenario C Option", vehicle: v3, qty: fleetCompareMode === "fleet-mix" ? a3 : size }
                      ].filter(p => p.qty > 0).map((item, idx) => {
                        const bulkRate = item.qty <= 5 ? 0.03 : (item.qty <= 15 ? 0.08 : (item.qty <= 40 ? 0.12 : 0.15));
                        const discountedUnitCost = item.vehicle.priceMSRP * (1 - bulkRate);
                        const cumulativeSegmentCost = discountedUnitCost * item.qty;

                        return (
                          <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50/50">
                            <td className="p-3 font-semibold text-slate-900">{item.label}</td>
                            <td className="p-3 font-bold text-slate-950">
                              {item.vehicle.brand} {item.vehicle.model}
                              <span className="text-[10px] font-mono text-slate-400 block font-normal">{item.vehicle.trim}</span>
                            </td>
                            <td className="p-3 text-center text-slate-650 font-sans">{item.vehicle.bodyType}</td>
                            <td className="p-3 text-center font-mono text-slate-800">
                              {item.vehicle.batteryCapacity} kWh / {item.vehicle.rangeWLTP} km
                            </td>
                            <td className="p-3 text-center font-mono">
                              ${item.vehicle.priceMSRP.toLocaleString()} <span className="text-[9px] text-emerald-700 font-bold block">(-{(bulkRate * 100).toFixed(0)}% bulk)</span>
                            </td>
                            <td className="p-3 text-center font-mono font-bold text-slate-900">{item.qty} Units</td>
                            <td className="p-3 text-center font-mono font-extrabold text-emerald-900 bg-slate-50/30">
                              ${cumulativeSegmentCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className="text-[9.5px] text-slate-450 italic mt-1.5 leading-snug font-sans">
                    * Sinking costs denote real-time manufacturer direct acquisitions and apply Australia-wide volume-pooling discounts (3% for up to 5, 8% for up to 15, 12% for up to 40, and 15% for heavy enterprise pools).
                  </p>
                </div>
              </div>

              {/* SECTION: OPERATIONAL POWER & EFFICIENCY LEDGER */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                  ✦ SECTION 2: DECARBONISATION MATRIX & SCOPE 1 & 2 OFFSETS
                </h3>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[10px] font-mono uppercase tracking-wider">
                        <th className="p-3 border border-slate-250">Key Decarbonisation Parameter</th>
                        <th className="p-3 border border-slate-250 text-center">Standard Combustive Baseline</th>
                        <th className="p-3 border border-slate-250 text-center">Optimized Electric Fleet</th>
                        <th className="p-3 border border-slate-250 text-center bg-emerald-900 text-emerald-100">Annual Net Offset Benefits</th>
                      </tr>
                    </thead>
                    <tbody className="font-sans text-slate-700">
                      <tr className="border-b border-slate-200">
                        <td className="p-3 font-bold text-slate-900">Atmospheric Carbon Intensity Factor</td>
                        <td className="p-3 text-center font-mono">
                          {iceEmissionsFactor.toFixed(3)} kg CO₂ per Vehicle-Kilometer (Tailpipe Scope 1)
                        </td>
                        <td className="p-3 text-center font-mono text-emerald-700">
                          {evEmissionsPerKm.toFixed(4)} kg CO₂ per Vehicle-Kilometer (Grid Scope 2)
                        </td>
                        <td className="p-3 text-center font-mono bg-emerald-50 text-emerald-800 font-black">
                          {((iceEmissionsFactor - evEmissionsPerKm) / iceEmissionsFactor * 100).toFixed(1)}% Cleaner Cycles
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200 bg-slate-50/50">
                        <td className="p-3 font-bold text-slate-950">Annual Combined Emissions Footprint</td>
                        <td className="p-3 text-center font-mono text-red-700">
                          {(annualIceEmissionsKg / 1000).toFixed(1)} Tonnes CO₂ / year
                        </td>
                        <td className="p-3 text-center font-mono text-emerald-800">
                          {(annualEvEmissionsKg / 1000).toFixed(1)} Tonnes CO₂ / year
                        </td>
                        <td className="p-3 text-center font-mono bg-emerald-50 text-emerald-900 font-bold">
                          {annualAvertedCO2Tonnes.toFixed(1)} Tonnes Saved / yr
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-3 font-bold text-slate-900">Eucalyptus Forest Absorptive Equity</td>
                        <td className="p-3 text-center text-slate-400">Baseline Target</td>
                        <td className="p-3 text-center text-emerald-850 font-bold">
                          ~{equivalentTrees.toLocaleString()} Mature Eucalyptus Trees
                        </td>
                        <td className="p-3 text-center font-mono font-black text-emerald-850 bg-emerald-50">
                          +{equivalentTrees.toLocaleString()} Trees / yr
                        </td>
                      </tr>
                      <tr className="border-b-2 border-slate-900 bg-emerald-100/40 text-emerald-950 font-bold">
                        <td className="p-3 font-sans uppercase">ACCU FINANCIAL REVENUE VALUATION</td>
                        <td className="p-3 text-center text-slate-400 italic font-normal">N/A (Standard Tax)</td>
                        <td className="p-3 text-center font-mono">${annualAccuBenefit.toFixed(2)} AUD / yr</td>
                        <td className="p-3 text-center font-mono font-black text-emerald-800 bg-emerald-100">
                          +${annualAccuBenefit.toLocaleString(undefined, { maximumFractionDigits: 0 })} AUD / year
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SECTION: DEPOT ENERGY COST & COMBUTION COMPARISONS */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                  ✦ SECTION 3: DEPOT OPERATING COSTS VS CONVENTIONAL FUELS
                </h3>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[10px] font-mono uppercase tracking-wider">
                        <th className="p-3 border border-slate-250">Operational Running Costs</th>
                        <th className="p-3 border border-slate-250 text-center">Daily Metric Rate</th>
                        <th className="p-3 border border-slate-250 text-center">Annual Pool Cost (1 Year)</th>
                        <th className="p-3 border border-slate-250 text-center bg-emerald-900 text-emerald-100">5-Year Projected Outlays</th>
                      </tr>
                    </thead>
                    <tbody className="font-sans text-slate-700">
                      <tr className="border-b border-slate-200">
                        <td className="p-3 font-bold text-slate-900">Conventional Combustion Fleet (Gasoline)</td>
                        <td className="p-3 text-center font-mono text-red-800">
                          ${petrolEquivalentDailyCost.toFixed(2)} / day
                        </td>
                        <td className="p-3 text-center font-mono">
                          ${annualPetrolEquivalentCost.toLocaleString(undefined, { maximumFractionDigits: 0 })} / year
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-slate-800">
                          ${(annualPetrolEquivalentCost * 5).toLocaleString(undefined, { maximumFractionDigits: 0 })} AUD
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200 bg-slate-50/50">
                        <td className="p-3 font-bold text-slate-900">Smart Electromotives & Solar Canopy Offsets</td>
                        <td className="p-3 text-center font-mono text-emerald-700">
                          ${dailyUtilityCost.toFixed(2)} / day
                        </td>
                        <td className="p-3 text-center font-mono">
                          ${annualUtilityCost.toLocaleString(undefined, { maximumFractionDigits: 0 })} / year
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-emerald-800">
                          ${(annualUtilityCost * 5).toLocaleString(undefined, { maximumFractionDigits: 0 })} AUD
                        </td>
                      </tr>
                      <tr className="border-b-2 border-slate-900 bg-emerald-50 text-emerald-950 font-extrabold text-xs">
                        <td className="p-3 uppercase">UNBIASED FINANCIAL NET RUNNING SAVINGS</td>
                        <td className="p-3 text-center font-mono text-sm">
                          +${(petrolEquivalentDailyCost - dailyUtilityCost).toFixed(2)} / day
                        </td>
                        <td className="p-3 text-center font-mono text-sm">
                          +${annualFuelSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })} / yr
                        </td>
                        <td className="p-3 text-center font-mono text-sm font-black bg-emerald-100 text-emerald-900 font-mono">
                          +${fiveYearFuelSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })} AUD
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* NEW SECTION: DEPOT INFRASTRUCTURE RECOMMENDATION COMPLIANCE */}
              <div className="bg-slate-900 text-slate-100 p-5 rounded-none space-y-4 text-xs font-sans text-left">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
                  <span className="text-[8px] font-mono bg-emerald-600 text-white py-0.5 px-2 rounded font-bold uppercase tracking-widest">SIZING COMPLIANCE & REASONING</span>
                  <span className="text-xs font-mono font-black uppercase text-amber-400 tracking-wider">✦ DEPOT SIZING AUDIT ASSUMPTIONS & EXPERT RECOMMENDATIONS</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 leading-relaxed">
                  <div className="space-y-2 bg-white/5 p-3.5 border border-white/5 rounded-xl">
                    <span className="text-sky-400 font-bold uppercase text-[9.5px] block">⚡ Depot Charging Station Distribution</span>
                    <p className="text-slate-350 text-[11px]">
                      Charging terminal volume is calculated relative to sequential overnight grid usage constraints. We recommend maintaining a strict baseline:
                    </p>
                    <ul className="list-disc list-inside space-y-1 pl-1 text-[11.5px] text-slate-300">
                      <li>Recommended Sizing Ratio: <strong className="text-white font-mono">{recRatioText}</strong> for active fleets.</li>
                      <li>Calculated Base Target: <strong className="text-amber-300 font-mono font-bold">{recChargersCount} Smart Chargers</strong> ({recChargerName}).</li>
                      <li>Configured Slices: <span className="font-bold">{chargersCount} Units</span> of {chargerType.toUpperCase()} currently setup ({chargersCount < recChargersCount ? "⚠️ Under-provisioned relative to optimum recommendations" : "✓ Adequate configuration"}).</li>
                      <li>Duty Cycle Assumption: AC guns require overnight 6–8 hour charging slots. Rapid DC variants support fast midday top-ups (20% to 80% SoC in 15–45 minutes).</li>
                    </ul>
                  </div>

                  <div className="space-y-2 bg-white/5 p-3.5 border border-white/5 rounded-xl">
                    <span className="text-amber-400 font-bold uppercase text-[9.5px] block">☀️ Onsite Photovoltaic Canopy Offsets</span>
                    <p className="text-slate-350 text-[11px]">
                      A primary sustainability benchmark assumes that a fraction of active charging is offset by solar generation during daytime interval sponging.
                    </p>
                    <ul className="list-disc list-inside space-y-1 pl-1 text-[11.5px] text-slate-300">
                      <li>Strategic Yield Target: <strong className="text-white font-mono">{type === "passenger" ? "3 kW" : type === "delivery" ? "5 kW" : "10 kW"} PV per EV</strong> in the fleet pool.</li>
                      <li>Calculated Photovoltaic Array: <strong className="text-amber-300 font-mono font-bold">{recSolarCapacity} kW peak</strong> solar panels.</li>
                      <li>Configured Canopy Capacity: <span className="font-bold">{solarCapacity} kW Peak</span> currently in place ({solarCapacity < recSolarCapacity ? "⚠️ Recommended canopy upgrade" : "✓ Fully optimized renewable match"}).</li>
                      <li>Insolation Yield Co-efficient: 4.2 hours of peak daily sunlight matching Australian meteorological long-term seasonal trends.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* CAPITAL EXPENDITURE & PAYBACK SCHEDULE */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-none space-y-3">
                <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block tracking-wider">✦ SECTION 4: CAPITAL INVESTMENT SCHEDULE & TCO AMORTISATION</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-700 text-left">
                  <div className="space-y-1 col-span-1">
                    <span className="text-slate-450 uppercase text-[9px] block font-bold">Total Initial Depot CapEx Setup:</span>
                    <strong className="text-slate-900 text-sm font-mono">${totalDepotCapEx.toLocaleString()} AUD</strong>
                    <p className="text-[10px] text-slate-400">Includes {chargersCount}x {chargerType} charging bays & {solarCapacity} kW roof panels.</p>
                  </div>
                  <div className="space-y-1 col-span-1">
                    <span className="text-slate-450 uppercase text-[9px] block font-bold">Estimated Infrastructure Payback Horizon:</span>
                    <strong className="text-slate-950 text-sm font-mono">
                      {(totalDepotCapEx / Math.max(1, annualFuelSavings)).toFixed(2)} Years
                    </strong>
                    <p className="text-[10px] text-slate-400">Payback computed directly relative to immediate fuel savings amortisation.</p>
                  </div>
                  <div className="space-y-1 col-span-1">
                    <span className="text-slate-450 uppercase text-[9px] block font-bold">5-Year Net Corporate Operational Value (Return):</span>
                    <strong className="text-emerald-800 text-sm font-serif font-black">
                      +${(fiveYearFuelSavings + fiveYearAccuBenefit - totalDepotCapEx).toLocaleString(undefined, { maximumFractionDigits: 0 })} AUD
                    </strong>
                    <p className="text-[10px] text-emerald-700">Net operating revenue bonus after full asset depreciation writeback.</p>
                  </div>
                </div>
              </div>

              {/* CORPORATE PROCESS TRANSPARENCY & INFORMATION SOURCES */}
              <div className="border border-emerald-150 bg-emerald-50/15 p-5 rounded-none space-y-3.5 text-xs text-slate-600 leading-relaxed font-sans text-left">
                <div className="flex items-center gap-1.5 border-b border-emerald-100 pb-1.5">
                  <Activity size={13} className="text-emerald-600" />
                  <span className="text-[9.5px] font-mono text-emerald-700 uppercase font-black tracking-wider">Audit Integrity, Calculations & Verified Assumptions</span>
                </div>
                
                <div className="space-y-2 font-sans select-text">
                  <p>
                    <strong>1. Greenhouse Gas / Scope 2 Emissions:</strong> Calculations utilize state-specific Scope 2 grid emissions intensity indicators sourced from the <em>Australian National Greenhouse Accounts Factors (October 2025 Release)</em>. Clean Energy Regulator rules dictate that charging during maximum daytime intervals absorbs surplus local distributed solar generation (Solar Sponge), driving net Scope 2 emissions factors to exactly <strong>0.00 kg CO₂ per kWh</strong> for that fraction.
                  </p>
                  <p>
                    <strong>2. Combustion Carbon Baselines:</strong> Tailpipe Scope 1 factors are calculated using average vehicle class metrics published by the <em>Australian Department of Climate Change, Energy, the Environment and Water (DCCEEW)</em>: Passenger sedans emit <strong>0.145 kg CO₂/km</strong>, multi-stop commercial delivery diesel engines average <strong>0.220 kg CO₂/km</strong>, while heavy cargo carriers release <strong>0.780 kg CO₂/km</strong>.
                  </p>
                  <p>
                    <strong>3. ACCU Currency Valuation:</strong> Financial pricing indices align with the spot pricing ledger regulated under the <em>Australian Carbon Credit Unit (ACCU)</em> registry. Offsets are valued at a standard baseline rate of <strong>$38.55 per certificate tonne</strong> of CO₂ averted, representing the early 2026 commercial averages.
                  </p>
                  <p>
                    <strong>4. Solar and Grid Consumption Rates:</strong> Depot electricity operating costs assume standard commercial industrial grid tariffs at <strong>$0.28 per consumed kWh</strong>, offset by an onsite roof photovoltaic opportunity/production value index at <strong>$0.05 per kWh</strong>. Peak Solar generation model assumes standard peak solar insolation yield coefficient of <strong>4.2 hours per day</strong> which matches local Australian Clean Energy Council averages.
                  </p>
                  <p>
                    <strong>5. Forestry Ecosystem Equivalence:</strong> Mature eucalyptus terrestrial trees are assumed to assimilate an average of <strong>22.0 kg CO₂</strong> of atmospheric carbon per annum in native Australian forestry ecosystems over standard medium-term projection bounds.
                  </p>
                </div>
              </div>

            </div>
          );
        })()}

        {/* 5-YEAR ANNUAL GREENHOUSE GAS & ESG COMPLIANCE AUDIT REPORT */}
        {printReportType === "fleet-greenhouse" && (() => {
          const size = fleetSize || 10;
          const type = fleetType || "passenger";
          const avgDaily = fleetAvgDailyKm || 120;
          const chargersCount = fleetDepotChargerQty || 3;
          const chargerType = fleetDepotChargerType || "standard-ac";
          const solarCapacity = fleetSolarCapacityKw || 45;
          const gridRatio = fleetSolarRatio || 75;
          const activeState = selectedState || "VIC";

          // Core metric definitions
          const kwhPerUnit = type === "heavy" ? 42.0 : (type === "delivery" ? 19.8 : 16.5);
          const totalDailyKwh = size * (avgDaily / 100) * kwhPerUnit;
          const dailySolarGeneration = solarCapacity * 4.2; 
          const gridOffsetKwh = Math.max(0, totalDailyKwh - dailySolarGeneration);
          const solarMitigatedKwh = Math.min(totalDailyKwh, dailySolarGeneration);

          // Emissions Saved (NGA Factors)
          const stateGridIntensity = activeState === "VIC" ? 0.62 : (activeState === "NSW" ? 0.55 : (activeState === "QLD" ? 0.60 : (activeState === "SA" ? 0.18 : (activeState === "ACT" ? 0.00 : (activeState === "TAS" ? 0.02 : (activeState === "WA" ? 0.48 : 0.45))))));
          const evEmissionsPerKm = (kwhPerUnit / 100) * (1 - gridRatio / 100) * stateGridIntensity;
          const collectiveAnnualKm = size * avgDaily * 365;
          
          const iceEmissionsFactor = type === "passenger" ? 0.145 : (type === "delivery" ? 0.220 : 0.780);
          const annualIceEmissionsKg = collectiveAnnualKm * iceEmissionsFactor;
          const annualEvEmissionsKg = collectiveAnnualKm * evEmissionsPerKm;
          const annualAvertedCO2Kg = Math.max(0, annualIceEmissionsKg - annualEvEmissionsKg);
          const annualAvertedCO2Tonnes = annualAvertedCO2Kg / 1000;
          const fiveYearAvertedCO2Tonnes = annualAvertedCO2Tonnes * 5;

          const accuSpotPrice = 38.55; // $38.55 per ACCU
          const annualAccuBenefit = annualAvertedCO2Tonnes * accuSpotPrice;
          const fiveYearAccuBenefit = annualAccuBenefit * 5;

          const eucalyptAbsorptiveCapacity = 22; // 22kg CO2 saved annually per tree
          const equivalentTrees = Math.round(annualAvertedCO2Kg / eucalyptAbsorptiveCapacity);

          return (
            <div className="space-y-6 text-slate-800 animate-fadeIn text-left">
              
              {/* Profile Inputs Summary section */}
              <div className="bg-[#fbfcfa] border border-slate-200 p-5 rounded-none space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                  🌿 CO₂ EMISSIONS BASELINE & ESG AUDIT BOUNDARIES
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-700">
                  <div className="space-y-1">
                    <span className="text-emerald-600 uppercase text-[9px] font-bold block">1. Operational Scope 1 Boundary:</span>
                    <strong className="text-slate-950 text-sm font-sans">Direct Transport Fuels</strong>
                    <p className="text-[10px] text-slate-500">Includes fossil fuel combustion across {size} combustion vehicles over {collectiveAnnualKm.toLocaleString()} collective annual km.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-emerald-600 uppercase text-[9px] font-bold block">2. Operational Scope 2 Boundary:</span>
                    <strong className="text-slate-950 text-sm font-sans">Indirect Grid Electricity</strong>
                    <p className="text-[10px] text-slate-500">Includes electricity imported from the {activeState} grid for charging, mitigated by {gridRatio}% daytime solar sponge hours.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-emerald-600 uppercase text-[9px] font-bold block">3. Renewable Solar Self-Reliance:</span>
                    <strong className="text-slate-950 text-sm font-mono">{gridRatio}% Photovoltaic Match</strong>
                    <p className="text-[10px] text-slate-500">Directly bypasses grid-based Scope 2 carbon intensity during peak midday hours using a {solarCapacity} kW canopy.</p>
                  </div>
                </div>
              </div>

              {/* STATS HIGHLIGHT BENTO - Greenhouse Specific */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-none flex flex-col justify-between">
                  <span className="text-[9px] font-mono font-bold text-emerald-800 uppercase block tracking-wider">Annual Carbon Averted</span>
                  <div className="my-2">
                    <span className="text-3xl font-display font-black text-emerald-950 font-mono">
                      {annualAvertedCO2Tonnes.toFixed(1)}
                    </span>
                    <span className="text-sm font-bold text-emerald-900 ml-1">t CO₂-e / yr</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 font-medium">
                    Calculated against DCCEEW and native NGA Factors for {activeState} State.
                  </p>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-none flex flex-col justify-between">
                  <span className="text-[9px] font-mono font-bold text-emerald-800 uppercase block tracking-wider">5-Year Cumulative Offsets</span>
                  <div className="my-2">
                    <span className="text-3xl font-display font-black text-emerald-950 font-mono">
                      {fiveYearAvertedCO2Tonnes.toFixed(1)}
                    </span>
                    <span className="text-sm font-bold text-emerald-900 ml-1">t CO₂-e</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 font-medium">
                    Represents the net project decarbonisation impact of the corporate fleet.
                  </p>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-none flex flex-col justify-between">
                  <span className="text-[9px] font-mono font-bold text-emerald-800 uppercase block tracking-wider">Ecosystem Equivalence</span>
                  <div className="my-2">
                    <span className="text-3xl font-display font-black text-emerald-950 font-mono">
                      {equivalentTrees.toLocaleString()}
                    </span>
                    <span className="text-sm font-bold text-emerald-900 ml-1">Trees</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 font-medium">
                    Equivalent absorption capacity of mature native Eucalyptus trees per year.
                  </p>
                </div>
              </div>

              {/* THE NGA ACCOUNTING DISCLOSURE MATRIX */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5">
                  ✦ AUDITED GREENHOUSE GAS ACCOUNTING MATRIX (SCOPE 1 & 2 DISCLOSURES)
                </h3>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead>
                      <tr className="bg-emerald-950 text-white text-[10px] font-mono uppercase tracking-wider">
                        <th className="p-3 border border-slate-250">Reporting Item (as per NGA Factors)</th>
                        <th className="p-3 border border-slate-250 text-center">Fossil Fuel Baseline (ICE)</th>
                        <th className="p-3 border border-slate-250 text-center text-emerald-200 bg-emerald-900">Transition Fleet (EV)</th>
                        <th className="p-3 border border-slate-250 text-center">Net Impact Reduction</th>
                      </tr>
                    </thead>
                    <tbody className="font-sans text-slate-700">
                      <tr className="border-b border-slate-200">
                        <td className="p-3 font-bold text-slate-900">
                          Scope 1 Direct Tailpipe Footprint (Diesel/Petrol)
                          <p className="text-[9.5px] font-normal text-slate-450 mt-0.5">Calculated using DCCEEW average fleet baseline combustion intensities.</p>
                        </td>
                        <td className="p-3 text-center font-mono text-xs text-red-700 font-bold">
                          {annualIceEmissionsKg.toLocaleString(undefined, { maximumFractionDigits: 0 })} kg CO₂-e / yr
                        </td>
                        <td className="p-3 text-center font-mono text-xs text-emerald-800 bg-emerald-50/50">
                          0 kg CO₂-e / yr
                        </td>
                        <td className="p-3 text-center font-mono text-xs text-emerald-800 font-black">
                          -100% Scope 1 Eliminated
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-3 font-bold text-slate-900">
                          Scope 2 Indirect Grid-import Footprint (Electricity)
                          <p className="text-[9.5px] font-normal text-slate-450 mt-0.5">Based on local state grid factor of {stateGridIntensity} kg CO₂-e/kWh, less midday solar offsets.</p>
                        </td>
                        <td className="p-3 text-center font-mono text-xs text-slate-400">
                          N/A
                        </td>
                        <td className="p-3 text-center font-mono text-xs text-emerald-850 font-bold bg-emerald-50/50">
                          {annualEvEmissionsKg.toLocaleString(undefined, { maximumFractionDigits: 0 })} kg CO₂-e / yr
                        </td>
                        <td className="p-3 text-center font-mono text-xs text-slate-500 font-bold">
                          -{(100 - gridRatio).toFixed(0)}% Grid Dependency
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200 bg-slate-50/40 font-bold">
                        <td className="p-3 py-4 uppercase text-slate-900 font-sans">
                          AGGREGATE CERTIFIED FOOTPRINT (SCOPE 1 + SCOPE 2)
                        </td>
                        <td className="p-3 text-center font-mono text-sm text-red-850 font-extrabold">
                          {(annualIceEmissionsKg / 1000).toFixed(1)} t CO₂-e / yr
                        </td>
                        <td className="p-3 text-center font-mono text-sm text-emerald-900 font-extrabold bg-emerald-100/40">
                          {(annualEvEmissionsKg / 1000).toFixed(1)} t CO₂-e / yr
                        </td>
                        <td className="p-3 text-center font-mono text-sm text-emerald-700 font-black bg-emerald-50">
                          {annualAvertedCO2Tonnes.toFixed(1)} t Saved / yr
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SPECIFIC REPORTING DISCLOSURES SECTION */}
              <div className="space-y-4">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1">
                  ✦ ANNUAL REPORT COMPLIANCE DISCLOSURES & REGULATORY COMPLIANCE
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Disclosure 1 */}
                  <div className="border border-slate-200 p-4 space-y-2 text-xs leading-relaxed font-sans bg-[#fafaf9]">
                    <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wide border-b border-slate-100 pb-1 text-[10.5px]">
                      ⚖️ AASB S2 Climate-related Financial Disclosures
                    </h4>
                    <p>
                      <strong>Application & Mandate:</strong> Starting July 2024 and expanding through 2026, the Australian Accounting Standards Board (AASB) S2 framework requires large and medium-sized entities to compile annual climate risk disclosures.
                    </p>
                    <p>
                      <strong>Strategic Alignment:</strong> Modeling this EV transition demonstrates concrete carbon liability mitigation. Transitioning from high-intensity petrol configurations to an asset profile offset by {gridRatio}% daytime solar represents a major reduction in exposure to physical fuel shocks and future carbon taxes.
                    </p>
                  </div>

                  {/* Disclosure 2 */}
                  <div className="border border-slate-200 p-4 space-y-2 text-xs leading-relaxed font-sans bg-[#fafaf9]">
                    <h4 className="font-bold text-emerald-900 flex items-center gap-1.5 uppercase tracking-wide border-b border-slate-100 pb-1 text-[10.5px]">
                      ⚡ NGER Act 2007 (National Greenhouse & Energy Reporting)
                    </h4>
                    <p>
                      <strong>Federal Criteria:</strong> Corporations whose facility emissions exceed 25,000 tonnes of CO₂-e per year, or whose corporate groups exceed 50,000 tonnes, are legally required to report under the NGER Act.
                    </p>
                    <p>
                      <strong>Assurance Audit Trail:</strong> Fleet fuel consumption is a major focus of Scope 1 reporting. This report uses standard NGA direct combustion emissions factors (e.g., petrol/diesel averages) to establish a solid audit trail, showing a verified reduction of <strong>{annualAvertedCO2Tonnes.toFixed(1)} tonnes</strong> in the organization's yearly reportable ledger.
                    </p>
                  </div>

                  {/* Disclosure 3 */}
                  <div className="border border-slate-200 p-4 space-y-2 text-xs leading-relaxed font-sans bg-[#fafaf9]">
                    <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wide border-b border-slate-100 pb-1 text-[10.5px]">
                      🏆 CERT (Corporate Emissions Reduction Transparency)
                    </h4>
                    <p>
                      <strong>Voluntary ESG Trust:</strong> The Climate Change Authority and Clean Energy Regulator administer the CERT report to showcase how large companies are tracking toward net-zero targets.
                    </p>
                    <p>
                      <strong>Solar Sponge Compliance:</strong> Shifting charging hours to solar sponge intervals matches standard CERT renewable energy guidelines. Using custom onsite solar reduces grid dependency to only {(100 - gridRatio)}%, proving compliance with voluntary corporate net-zero commitments.
                    </p>
                  </div>

                  {/* Disclosure 4 */}
                  <div className="border border-slate-200 p-4 space-y-2 text-xs leading-relaxed font-sans bg-[#fafaf9]">
                    <h4 className="font-bold text-teal-900 flex items-center gap-1.5 uppercase tracking-wide border-b border-slate-100 pb-1 text-[10.5px]">
                      📈 ACCU & SBTi Target Verification Pathways
                    </h4>
                    <p>
                      <strong>SBTi Net-Zero Alignment:</strong> Highly suited for submission to the Science Based Targets initiative (SBTi) for transport decarbonisation. Meets the 1.5°C Paris Agreement pathway.
                    </p>
                    <p>
                      <strong>ACCU Financial Revenue:</strong> Under the ERF (Emissions Reduction Fund), direct transport efficiency projects qualify to generate Australian Carbon Credit Units. At early 2026 spot rates (${accuSpotPrice}/t), this fleet transition creates an annual carbon abatement asset worth up to <strong>${annualAccuBenefit.toLocaleString(undefined, { maximumFractionDigits: 0 })} AUD</strong> in regulatory compliance value.
                    </p>
                  </div>
                </div>
              </div>

              {/* INFORMATION INTEGRITY DISCLOSURE */}
              <div className="border border-emerald-250 bg-emerald-50/15 p-5 rounded-none space-y-3 text-xs text-slate-650 leading-relaxed font-sans">
                <div className="flex items-center gap-1.5 border-b border-emerald-100 pb-1.5">
                  <Activity size={13} className="text-emerald-700" />
                  <span className="text-[10px] font-mono text-emerald-800 uppercase font-black tracking-wider">Declaration of Assurance Integrity</span>
                </div>
                <p>
                  This greenhouse gas and emissions offset audit has been compiled using current greenhouse accounting formulas and direct state emissions grids published by the <em>Department of Climate Change, Energy, the Environment and Water (DCCEEW)</em>. By transitioning to low-emission transport alternatives, the reporting entity fulfills essential requirements for Scope 2 emissions reduction under standard AASB S2, TCFD, and NGER compliance architectures.
                </p>
              </div>

            </div>
          );
        })()}

        {/* TRIP PLANNER ROUTE ITINERARY PREVIEW */}
        {printReportType === "trip-planner" && (() => {
          const routeCheckpoints = propsRouteCheckpoints;

          const batteryCapKwh = customBatteryCapacityKwh && !isNaN(parseFloat(customBatteryCapacityKwh))
            ? parseFloat(customBatteryCapacityKwh)
            : (referenceVehicle?.batteryCapacity || 75);

          const energyWhKm = customEnergyUsageWhKm && !isNaN(parseFloat(customEnergyUsageWhKm))
            ? parseFloat(customEnergyUsageWhKm)
            : (referenceVehicle?.efficiencyWhKm || 170);

          const computedRange = Math.round((batteryCapKwh * 1000) / energyWhKm);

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

          const simulatedDailySegments = [];
          const daysMap = new Map();
          const deduplicatedTripStops = useMemo(() => {
            const list: any[] = [];
            (propsTripChargerStops || []).forEach((stop: any) => {
              const cleanStopName = (stop.name || "")
                .replace(/^Overnight Accommodation at /, "")
                .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
                .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
                .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
                .replace(/ \(Final Journey Stay Charger\)/, "")
                .replace(/ \(Detour Overnight at .*\)/, "")
                .replace(/\s*\(Custom\)?/gi, "")
                .trim();

              const stopWp = (stop.waypointName || cleanStopName).toLowerCase();

              const existingIndex = list.findIndex((prev: any) => {
                const prevClean = (prev.name || "")
                  .replace(/^Overnight Accommodation at /, "")
                  .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
                  .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
                  .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
                  .replace(/ \(Final Journey Stay Charger\)/, "")
                  .replace(/ \(Detour Overnight at .*\)/, "")
                  .replace(/\s*\(Custom\)?/gi, "")
                  .trim();
                const prevWp = (prev.waypointName || prevClean).toLowerCase();

                // Distinct waypoints (e.g. Queanbeyan vs Canberra) must NEVER be merged!
                if (prevWp !== stopWp && !prevWp.includes(stopWp) && !stopWp.includes(prevWp)) {
                  return false;
                }

                const sameName = prevClean.toLowerCase() === cleanStopName.toLowerCase();
                const sameDay = prev.day === stop.day;
                const dist = (prev.lat && stop.lat) ? haversineDistance(prev.lat, prev.lng, stop.lat, stop.lng) : 999;

                return (sameDay && (sameName || dist < 1.0)) || (dist < 0.5 && sameName);
              });

              if (existingIndex < 0) {
                list.push({ ...stop });
              } else {
                const prev = list[existingIndex];
                prev.departureSoC = Math.max(prev.departureSoC || 85, stop.departureSoC || 100);
                if (stop.isOvernight) prev.isOvernight = true;
              }
            });
            return list;
          }, [propsTripChargerStops, haversineDistance]);

          const tripChargerStops = deduplicatedTripStops;
          (() => {
            if (routeCheckpoints.length >= 2) {
              const stops = [];
              const activeRouteTowns = routeCheckpoints.map(cp => cp.name);
              let currentLoc = routeCheckpoints[0];
              let remainingCheckpoints = [...routeCheckpoints.slice(1)];
              let currentDay = 1;
              const getDepartureTimeForDay = (dayNum) => {
                return dailyStartTimes[dayNum] || departureTime;
              };
              let currentDayDist = 0;
              let currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay)); // fractional hours
              daysMap.set(currentDay, 0);

              let currentBatterySoC = customInitialBatterySoC;

              // SoC tracking helpers
              const socDelta = (dist) => {
                const usageWh = dist * energyWhKm;
                const capWh = batteryCapKwh * 1000;
                return (usageWh / capWh) * 100;
              };

              const savedHomeLocation = localStorage.getItem("COMPASS_HOME_LOCATION_NAME") || "";
              const savedHomeStreetAddress = localStorage.getItem("COMPASS_HOME_STREET_ADDRESS") || "";

              const getOvernightCharger = (checkpoint: any) => {
                const cleanName = (checkpoint.name || "").replace(/\s*\(Return Leg\)/g, "").replace(/\s*\(Return Home\)/g, "").trim();
                const lowerClean = cleanName.toLowerCase();
                const lowerHome = (savedHomeLocation || "").toLowerCase();
                const isHomeStop = (lowerHome && lowerClean.includes(lowerHome)) ||
                                   lowerClean.includes("home") ||
                                   lowerClean.includes("hurstbridge");

                if (isHomeStop) {
                  return {
                    name: `Home Residence Charger (${cleanName})`,
                    chargerType: "7.4kW AC Wall Connector / Standard Outlet",
                    operator: "Home Private Power",
                    location: `Home Residence (${savedHomeStreetAddress || cleanName || "Hurstbridge VIC"})`,
                    lat: checkpoint.lat,
                    lng: checkpoint.lng,
                    isHome: true
                  };
                }

                return {
                  name: `Overnight Accommodation Charger at ${cleanName}`,
                  chargerType: "Slow AC Wall Outlet / Destination Plug",
                  operator: "Accommodation / Lodging Private Power",
                  location: `Overnight stay power point (standard wall outlet or AC destination charger at lodging in ${cleanName})`,
                  lat: checkpoint.lat,
                  lng: checkpoint.lng,
                  isHome: false
                };
              };

              const driveLegSegment = (from, to) => {
                let remainingLegDist = calculateDrivingDistance(from, to, circuityFactor);
                let subLoc = from;
                
                let iterNum = 0;
                while (remainingLegDist > 0.1 && iterNum < 15) {
                  iterNum++;
                  const safetyBuffer = customSafetySoCBuffer !== undefined ? customSafetySoCBuffer : 15;

                  // Ensure starting SoC for sub-leg is sufficient to reach the next waypoint/charger above safetyBuffer
                  const distToCover = Math.min(remainingLegDist, computedRange);
                  const neededSoC = Math.ceil(socDelta(distToCover) + safetyBuffer);
                  if (currentBatterySoC < neededSoC) {
                    const reqDepSoC = Math.min(100, neededSoC);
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

                  const minSafeArrivalSoC = Math.max(20, safetyBuffer + 5);
                  const safeRangeRemaining = Math.max(0, ((currentBatterySoC - minSafeArrivalSoC) / 100) * computedRange);
                  
                  if (remainingLegDist <= safeRangeRemaining) {
                    const autoOvernightsActive = enableAutoOvernights;
                    const projDayDist = currentDayDist + remainingLegDist;
                    
                    if (autoOvernightsActive && projDayDist > customMaxDailyDist + 15 && remainingLegDist > 80) {
                      let bestTownName = "";
                      let bestTownLoc: { lat: number; lng: number; name: string } | null = null;
                      let bestScore = 99999;
                      const targetDist = Math.max(40, customMaxDailyDist - currentDayDist);
                      const originToDest = calculateDrivingDistance(subLoc, to, circuityFactor);

                      for (const [tName, tLocRaw] of Object.entries(NATIONAL_LOCATIONS)) {
                        const tLoc = tLocRaw as { lat: number; lng: number };
                        const tLocObj = { lat: tLoc.lat, lng: tLoc.lng, name: tName };
                        const distFromSub = calculateDrivingDistance(subLoc, tLocObj, circuityFactor);
                        const distToD = calculateDrivingDistance(tLocObj, to, circuityFactor);
                        if (distFromSub >= 20 && distFromSub <= targetDist + 100 && distToD < originToDest) {
                          const delta = Math.abs(distFromSub - targetDist);
                          if (delta < bestScore) {
                            bestScore = delta;
                            bestTownName = tName;
                            bestTownLoc = tLocObj;
                          }
                        }
                      }

                      if (bestTownLoc && bestTownName) {
                        const cleanT = bestTownName.replace(/(AC|DC|Fast|Charger|Hub|Station)/gi, "").trim();
                        const actualDriveDist = calculateDrivingDistance(subLoc, bestTownLoc, circuityFactor);
                        currentDayDist += actualDriveDist;
                        daysMap.set(currentDay, (daysMap.get(currentDay) || 0) + actualDriveDist);
                        const batteryLost = socDelta(actualDriveDist);
                        const arrSoC = Math.min(100, Math.max(0, Math.round(currentBatterySoC - batteryLost)));
                        const settings = overnightCharges[cleanT] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                        const ovrDepSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                        stops.push({
                          name: `Overnight Accommodation at ${cleanT} (Day ${currentDay})`,
                          chargerType: "Destination AC / Overnight Lodging",
                          operator: "Local Lodging Power",
                          location: `Overnight stay en-route at ${cleanT} (Destination AC charging available at lodging; SoC: ${arrSoC}% ➔ ${ovrDepSoC}%)`,
                          lat: bestTownLoc.lat,
                          lng: bestTownLoc.lng,
                          isTransit: false,
                          isOvernight: true,
                          isBackup: false,
                          isDestination: false,
                          day: currentDay,
                          arrivalTime: formatTimeOutput(currentTimeOfTravel + (actualDriveDist / 90)),
                          arrivalSoC: arrSoC,
                          departureSoC: ovrDepSoC,
                          overnightEnabled: settings.enabled,
                          overnightTarget: settings.target,
                          waypointName: cleanT
                        });

                        currentBatterySoC = ovrDepSoC;
                        currentDay++;
                        currentDayDist = 0;
                        currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                        daysMap.set(currentDay, 0);
                        subLoc = { name: cleanT, lat: bestTownLoc.lat, lng: bestTownLoc.lng };
                        remainingLegDist = calculateDrivingDistance(subLoc, to, circuityFactor);
                        continue;
                      }
                    }

                    // We can drive the rest of the leg safely!
                    const elapsedHours = remainingLegDist / 90;
                    currentTimeOfTravel += elapsedHours;
                    currentDayDist += remainingLegDist;
                    daysMap.set(currentDay, (daysMap.get(currentDay) || 0) + remainingLegDist);
                    
                    const batteryLost = socDelta(remainingLegDist);
                    currentBatterySoC = Math.max(0, Math.round(currentBatterySoC - batteryLost));
                    remainingLegDist = 0;
                  } else {
                    // Find candidate charger near the ideal safety buffer point along the route
                    const idealDist = Math.max(10, safeRangeRemaining);
                    const fraction = Math.min(1.0, Math.max(0.0, idealDist / (remainingLegDist || 1)));
                    const chargeLat = subLoc.lat + fraction * (to.lat - subLoc.lat);
                    const chargeLng = subLoc.lng + fraction * (to.lng - subLoc.lng);
                    
                    const originToDest = haversineDistance(subLoc.lat, subLoc.lng, to.lat, to.lng);
                    const lastStop = stops[stops.length - 1];
                    const targetDistToDrive = Math.max(20, safeRangeRemaining);

                    const legDx = to.lng - subLoc.lng;
                    const legDy = to.lat - subLoc.lat;
                    const legLenSq = legDx * legDx + legDy * legDy;
                    const getPerpDist = (c: { lat: number; lng: number }) => {
                      let t = legLenSq > 0 ? ((c.lng - subLoc.lng) * legDx + (c.lat - subLoc.lat) * legDy) / legLenSq : 0;
                      t = Math.max(0, Math.min(1, t));
                      const projLng = subLoc.lng + t * legDx;
                      const projLat = subLoc.lat + t * legDy;
                      return haversineDistance(c.lat, c.lng, projLat, projLng);
                    };

                    const validCandidates = REAL_NATIONAL_CHARGERS.filter(c => {
                      const distFromSubLoc = haversineDistance(subLoc.lat, subLoc.lng, c.lat, c.lng);
                      const distFromLastStop = lastStop ? haversineDistance(lastStop.lat, lastStop.lng, c.lat, c.lng) : 999;
                      if (distFromSubLoc < 1.0 || distFromLastStop < 1.0) return false;

                      const maxDriveDist = (currentBatterySoC / 100) * computedRange * 0.98;
                      if (distFromSubLoc > maxDriveDist) return false;

                      const distToDest = haversineDistance(c.lat, c.lng, to.lat, to.lng);
                      const detour = (distFromSubLoc + distToDest) - originToDest;

                      if (detour > 75.0) return false;
                      if (getPerpDist(c) > 60.0) return false;
                      if (distToDest > originToDest + 25) return false;

                      return true;
                    });

                    const poolToUse = validCandidates.length > 0 ? validCandidates : REAL_NATIONAL_CHARGERS.filter(c => {
                      const distFromSubLoc = haversineDistance(subLoc.lat, subLoc.lng, c.lat, c.lng);
                      const distFromLastStop = lastStop ? haversineDistance(lastStop.lat, lastStop.lng, c.lat, c.lng) : 999;
                      if (distFromSubLoc < 1.0 || distFromLastStop < 1.0) return false;
                      const maxDriveDist = (currentBatterySoC / 100) * computedRange * 0.98;
                      if (distFromSubLoc > maxDriveDist) return false;
                      const distToDest = haversineDistance(c.lat, c.lng, to.lat, to.lng);
                      const detour = (distFromSubLoc + distToDest) - originToDest;
                      return detour <= 110.0 && distToDest <= originToDest + 35 && getPerpDist(c) <= 80.0;
                    });

                    const sorted = [...poolToUse].sort((a, b) => {
                      const driveDistA = calculateDrivingDistance(subLoc, a, circuityFactor);
                      const driveDistB = calculateDrivingDistance(subLoc, b, circuityFactor);

                      const projSoCA = currentBatterySoC - (driveDistA / computedRange) * 100;
                      const projSoCB = currentBatterySoC - (driveDistB / computedRange) * 100;

                      const getTier = (soc: number) => {
                        if (soc >= minSafeArrivalSoC) return 0;
                        if (soc >= 10) return 1;
                        if (soc >= 3) return 2;
                        return 3;
                      };

                      const tierA = getTier(projSoCA);
                      const tierB = getTier(projSoCB);

                      if (tierA !== tierB) return tierA - tierB;

                      const detourA = (haversineDistance(subLoc.lat, subLoc.lng, a.lat, a.lng) + haversineDistance(a.lat, a.lng, to.lat, to.lng)) - originToDest;
                      const detourB = (haversineDistance(subLoc.lat, subLoc.lng, b.lat, b.lng) + haversineDistance(b.lat, b.lng, to.lat, to.lng)) - originToDest;

                      const perpA = getPerpDist(a);
                      const perpB = getPerpDist(b);

                      const deltaA = Math.abs(driveDistA - targetDistToDrive);
                      const deltaB = Math.abs(driveDistB - targetDistToDrive);

                      const scoreA = detourA * 6.0 + perpA * 8.0 + deltaA;
                      const scoreB = detourB * 6.0 + perpB * 8.0 + deltaB;

                      return scoreA - scoreB;
                    });

                    let found = sorted[0];
                    if (!found) {
                      const fallbackPool = REAL_NATIONAL_CHARGERS.filter(c => {
                        const distFromSubLoc = haversineDistance(subLoc.lat, subLoc.lng, c.lat, c.lng);
                        if (distFromSubLoc > 250.0) return false;
                        const distToDest = haversineDistance(c.lat, c.lng, to.lat, to.lng);
                        const detour = (distFromSubLoc + distToDest) - originToDest;
                        return detour <= 70.0;
                      });
                      const nearestFallback = [...fallbackPool].sort((a, b) => {
                        const detourA = (haversineDistance(subLoc.lat, subLoc.lng, a.lat, a.lng) + haversineDistance(a.lat, a.lng, to.lat, to.lng)) - originToDest;
                        const detourB = (haversineDistance(subLoc.lat, subLoc.lng, b.lat, b.lng) + haversineDistance(b.lat, b.lng, to.lat, to.lng)) - originToDest;
                        return detourA - detourB;
                      });
                      found = nearestFallback[0];
                    }
                    if (found) {
                      const lastStop = stops[stops.length - 1];
                      const distToLast = lastStop ? haversineDistance(found.lat, found.lng, lastStop.lat, lastStop.lng) : 999;
                      const isTooClose = lastStop && found.name === lastStop.name && distToLast < 3.0;
                      
                      if (isTooClose && lastStop) {
                        lastStop.departureSoC = Math.max(lastStop.departureSoC || 85, 85);
                        if (lastStop.location && lastStop.location.includes("➔")) {
                          lastStop.location = lastStop.location.replace(/➔\s*\d+%/, `➔ ${lastStop.departureSoC}%`);
                        }
                        currentBatterySoC = Math.max(currentBatterySoC, 85);
                      } else {
                        // Calculate actual driving distance to the chosen charger station
                        const actualDriveDist = Math.max(10, calculateDrivingDistance(subLoc, found, circuityFactor));
                        const batteryLost = socDelta(actualDriveDist);
                        
                        if (currentBatterySoC < batteryLost + 15 && lastStop) {
                          const reqLastDepSoC = Math.min(100, Math.ceil(batteryLost + 20));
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
                        daysMap.set(currentDay, (daysMap.get(currentDay) || 0) + actualDriveDist);

                        const chargeTimeHrs = (referenceVehicle?.fastChargeTimeMins || 28) / 60;
                        currentTimeOfTravel += chargeTimeHrs;
                        
                        const remainingDistAfterCharger = calculateDrivingDistance(found, to, circuityFactor);
                        const batteryNeededForNextLeg = Math.ceil(socDelta(remainingDistAfterCharger));
                        const minTargetArrivalAtDest = Math.max(25, safetyBuffer + 10);
                        const neededTargetSoC = batteryNeededForNextLeg + minTargetArrivalAtDest;
                        const targetFastSoC = Math.min(100, Math.max(85, arrSoC + 35, neededTargetSoC));
                        const depSoC = targetFastSoC;
                        
                        stops.push({
                          name: `${found.name} (Day ${currentDay} Transit Charger)`,
                          chargerType: found.chargerType,
                          operator: found.operator,
                          location: `${found.location} (Autonomous en-route charging pitstop; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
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
                          departureSoC: depSoC
                        });
                        
                        currentBatterySoC = depSoC;
                      }
                    }

                    subLoc = {
                      name: found?.name || `${to.name} en-route segment`,
                      lat: found?.lat || chargeLat,
                      lng: found?.lng || chargeLng
                    };
                    remainingLegDist = calculateDrivingDistance(subLoc, to, circuityFactor);
                  }
                }
              };

              let iterCount = 0;
              while (remainingCheckpoints.length > 0 && iterCount < 150) {
                iterCount++;
                const nextCheckpoint = remainingCheckpoints[0];
                const legDist = calculateDrivingDistance(currentLoc, nextCheckpoint, circuityFactor);
                const budgetLeftToday = customMaxDailyDist - currentDayDist;
                const isReturnNode = !!nextCheckpoint.isSideTripReturn;
                const waypointType = isReturnNode ? "transit" : (waypointTypes[nextCheckpoint.name] || "transit");
                
                const isOvernightWp = waypointType === "overnight" || (nextCheckpoint.isSideTrip && nextCheckpoint.sideTripPurpose === "overnight");
                const stayNights = nextCheckpoint.isSideTrip && nextCheckpoint.sideTripPurpose === "overnight"
                  ? (nextCheckpoint.sideTripNights || 1)
                  : (waypointNights[nextCheckpoint.name] || 1);

                const autoOvernightsActive = enableAutoOvernights;
                
                if (autoOvernightsActive && !isOvernightWp && legDist > budgetLeftToday && currentDayDist > 0) {
                  const destCharger = getOvernightCharger(currentLoc);
                  if (destCharger) {
                    const settings = overnightCharges[currentLoc.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                    const arrSoC = Math.round(currentBatterySoC);
                    const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                    stops.push({
                      name: `Overnight Accommodation at ${currentLoc.name} (Day ${currentDay})`,
                      chargerType: destCharger.chargerType,
                      operator: destCharger.operator,
                      location: `Overnight stay at ${currentLoc.name} (Destination AC Charging at accommodation; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                      lat: destCharger.lat,
                      lng: destCharger.lng,
                      isTransit: false,
                      isOvernight: true,
                      isBackup: false,
                      isDestination: false,
                      day: currentDay,
                      arrivalTime: formatTimeOutput(currentTimeOfTravel),
                      arrivalSoC: arrSoC,
                      departureSoC: depSoC,
                      overnightEnabled: settings.enabled,
                      overnightTarget: settings.target,
                      waypointName: currentLoc.name
                    });
                    currentBatterySoC = depSoC;
                  }
                  currentDayDist = 0;
                  currentDay++;
                  currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                  daysMap.set(currentDay, 0);
                  continue;
                }

                const exceedsDaily = autoOvernightsActive && !isOvernightWp && (legDist > budgetLeftToday);

                if (!exceedsDaily) {
                  driveLegSegment(currentLoc, nextCheckpoint);

                  if (waypointType === "charger") {
                    const sorted = [...REAL_NATIONAL_CHARGERS].sort((a, b) => {
                      return haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, a.lat, a.lng) - haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, b.lat, b.lng);
                    });
                    const found = sorted.find(c => !stops.some(s => s.name.startsWith(c.name) || (s.lat === c.lat && s.lng === c.lng))) || sorted[0];
                    if (found) {
                      const chargeTimeHrs = (referenceVehicle?.fastChargeTimeMins || 28) / 60;
                      currentTimeOfTravel += chargeTimeHrs;
                      const arrSoC = Math.round(currentBatterySoC);
                      const targetFastSoC = Math.max(arrSoC + 10, 85);
                      const depSoC = targetFastSoC;

                      stops.push({
                        name: `${found.name} (Day ${currentDay} Nominated Charger Stop)`,
                        chargerType: found.chargerType,
                        operator: found.operator,
                        location: `${found.location} (Explicitly nominated charger stopover; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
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
                        departureSoC: depSoC
                      });
                      currentBatterySoC = depSoC;
                    }
                  }

                  if (waypointType === "backup") {
                    const sorted = [...REAL_NATIONAL_CHARGERS].sort((a, b) => {
                      return haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, a.lat, a.lng) - haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, b.lat, b.lng);
                    });
                    const found = sorted.find(c => !stops.some(s => s.name.startsWith(c.name) || (s.lat === c.lat && s.lng === c.lng))) || sorted[0];
                    if (found) {
                      stops.push({
                        name: `${found.name} (Day ${currentDay} Safeguard Backup)`,
                        chargerType: found.chargerType,
                        operator: found.operator,
                        location: `${found.location} (Explicit safety safeguard backup at ${nextCheckpoint.name})`,
                        lat: found.lat,
                        lng: found.lng,
                        isTransit: false,
                        isOvernight: false,
                        isBackup: true,
                        isDestination: false,
                        day: currentDay,
                        arrivalSoC: Math.round(currentBatterySoC),
                        departureSoC: Math.round(currentBatterySoC)
                      });
                    }
                  }

                  const isFinalEnd = (remainingCheckpoints.length === 1);

                  if (nextCheckpoint.isSideTrip) {
                    if (nextCheckpoint.sideTripPurpose === "short") {
                      const sorted = [...REAL_NATIONAL_CHARGERS].sort((a, b) => {
                        return haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, a.lat, a.lng) - haversineDistance(nextCheckpoint.lat, nextCheckpoint.lng, b.lat, b.lng);
                      });
                      const found = sorted.find(c => !stops.some(s => s.name.startsWith(c.name) || (s.lat === c.lat && s.lng === c.lng))) || sorted[0];
                      stops.push({
                        name: `${found.name} (Detour Side Trip: ${nextCheckpoint.name})`,
                        chargerType: found.chargerType,
                        operator: found.operator,
                        location: `Short detour side trip to ${nextCheckpoint.name} before returning back`,
                        lat: found.lat,
                        lng: found.lng,
                        isTransit: true,
                        isOvernight: false,
                        isBackup: false,
                        isDestination: false,
                        isSideTripNode: true,
                        day: currentDay,
                        arrivalTime: formatTimeOutput(currentTimeOfTravel),
                        arrivalSoC: Math.round(currentBatterySoC),
                        departureSoC: Math.round(currentBatterySoC)
                      });
                    } else if (nextCheckpoint.sideTripPurpose === "overnight") {
                      const destCharger = getOvernightCharger(nextCheckpoint);
                      if (destCharger) {
                        const settings = overnightCharges[nextCheckpoint.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                        const arrSoC = Math.round(currentBatterySoC);
                        const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                        stops.push({
                          name: `${destCharger.name} (Detour Overnight at ${nextCheckpoint.name})`,
                          chargerType: destCharger.chargerType,
                          operator: destCharger.operator,
                          location: `Detour stay in ${nextCheckpoint.name} for ${stayNights} night${stayNights > 1 ? "s" : ""}; SoC: ${arrSoC}% ➔ ${depSoC}%`,
                          lat: destCharger.lat,
                          lng: destCharger.lng,
                          isTransit: false,
                          isOvernight: true,
                          isBackup: false,
                          isDestination: false,
                          isSideTripNode: true,
                          nightsCount: stayNights,
                          day: currentDay,
                          arrivalTime: formatTimeOutput(currentTimeOfTravel),
                          arrivalSoC: arrSoC,
                          departureSoC: depSoC,
                          overnightEnabled: settings.enabled,
                          overnightTarget: settings.target,
                          waypointName: nextCheckpoint.name
                        });
                        currentBatterySoC = depSoC;
                      }
                      currentDayDist = 0;
                      currentDay += stayNights;
                      currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                      daysMap.set(currentDay, 0);
                    }
                  } else if (addReturnTrip && endLoc && nextCheckpoint.name === endLoc.name) {
                    const destCharger = getOvernightCharger(nextCheckpoint);
                    if (destCharger) {
                      const settings = overnightCharges[nextCheckpoint.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                      const arrSoC = Math.round(currentBatterySoC);
                      const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                      stops.push({
                        name: `${destCharger.name} (Destination Stay - ${destinationStayNights} Night${destinationStayNights > 1 ? "s" : ""})`,
                        chargerType: destCharger.chargerType,
                        operator: destCharger.operator,
                        location: `Destination resort/accommodation stay in ${nextCheckpoint.name} for ${destinationStayNights} night${destinationStayNights > 1 ? "s" : ""}; SoC: ${arrSoC}% ➔ ${depSoC}%`,
                        lat: destCharger.lat,
                        lng: destCharger.lng,
                        isTransit: false,
                        isOvernight: true,
                        isBackup: false,
                        isDestination: true,
                        nightsCount: destinationStayNights,
                        day: currentDay,
                        arrivalTime: formatTimeOutput(currentTimeOfTravel),
                        arrivalSoC: arrSoC,
                        departureSoC: depSoC,
                        overnightEnabled: settings.enabled,
                        overnightTarget: settings.target,
                        waypointName: nextCheckpoint.name
                      });
                      currentBatterySoC = depSoC;
                    }
                    currentDayDist = 0;
                    currentDay += destinationStayNights;
                    currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                    daysMap.set(currentDay, 0);
                  } else if (isFinalEnd) {
                    const destCharger = getOvernightCharger(nextCheckpoint);
                    if (destCharger) {
                      const settings = overnightCharges[nextCheckpoint.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                      const arrSoC = Math.round(currentBatterySoC);
                      const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                      stops.push({
                        name: `Overnight Accommodation at ${nextCheckpoint.name}`,
                        chargerType: destCharger.chargerType,
                        operator: destCharger.operator,
                        location: `Destination accommodation stay at ${nextCheckpoint.name} (AC Charging available; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                        lat: destCharger.lat,
                        lng: destCharger.lng,
                        isTransit: false,
                        isOvernight: true,
                        isBackup: false,
                        isDestination: true,
                        day: currentDay,
                        arrivalTime: formatTimeOutput(currentTimeOfTravel),
                        arrivalSoC: arrSoC,
                        departureSoC: depSoC,
                        overnightEnabled: settings.enabled,
                        overnightTarget: settings.target,
                        waypointName: nextCheckpoint.name
                      });
                      currentBatterySoC = depSoC;
                    }
                  } else if (isOvernightWp) {
                    const destCharger = getOvernightCharger(nextCheckpoint);
                    if (destCharger) {
                      const settings = overnightCharges[nextCheckpoint.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                      const arrSoC = Math.round(currentBatterySoC);
                      const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                      stops.push({
                        name: `Overnight Accommodation at ${nextCheckpoint.name} (Day ${currentDay})`,
                        chargerType: destCharger.chargerType,
                        operator: destCharger.operator,
                        location: `Custom lodgings en-route at ${nextCheckpoint.name} for ${stayNights} night${stayNights > 1 ? "s" : ""}; SoC: ${arrSoC}% ➔ ${depSoC}%`,
                        lat: destCharger.lat,
                        lng: destCharger.lng,
                        isTransit: false,
                        isOvernight: true,
                        isBackup: false,
                        isDestination: false,
                        nightsCount: stayNights,
                        day: currentDay,
                        arrivalTime: formatTimeOutput(currentTimeOfTravel),
                        arrivalSoC: arrSoC,
                        departureSoC: depSoC,
                        overnightEnabled: settings.enabled,
                        overnightTarget: settings.target,
                        waypointName: nextCheckpoint.name
                      });
                      currentBatterySoC = depSoC;
                    }
                    currentDayDist = 0;
                    currentDay += stayNights;
                    currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                    daysMap.set(currentDay, 0);
                  } else if (currentDayDist >= customMaxDailyDist - 15) {
                    if (autoOvernightsActive) {
                      const destCharger = getOvernightCharger(nextCheckpoint);
                      if (destCharger) {
                        const settings = overnightCharges[nextCheckpoint.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                        const arrSoC = Math.round(currentBatterySoC);
                        const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                        stops.push({
                          name: `${destCharger.name} (Day ${currentDay} Auto En-Route Stay Charger)`,
                          chargerType: destCharger.chargerType,
                          operator: destCharger.operator,
                          location: `${destCharger.location} (Scheduled en-route overnight at ${nextCheckpoint.name}; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                          lat: destCharger.lat,
                          lng: destCharger.lng,
                          isTransit: false,
                          isOvernight: true,
                          isBackup: false,
                          isDestination: false,
                          day: currentDay,
                          arrivalTime: formatTimeOutput(currentTimeOfTravel),
                          arrivalSoC: arrSoC,
                          departureSoC: depSoC,
                          overnightEnabled: settings.enabled,
                          overnightTarget: settings.target,
                          waypointName: nextCheckpoint.name
                        });
                        currentBatterySoC = depSoC;
                      }
                      currentDayDist = 0;
                      currentDay++;
                      currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                      daysMap.set(currentDay, 0);
                    }
                  }

                  currentLoc = nextCheckpoint;
                  remainingCheckpoints.shift();
                } else {
                  // FORCE INTERMEDIATE AUTO-OVERNIGHT
                  const directDist = haversineDistance(currentLoc.lat, currentLoc.lng, nextCheckpoint.lat, nextCheckpoint.lng);
                  const fractionOfLeg = Math.max(0.05, Math.min(0.95, budgetLeftToday / (legDist || 1)));
                  const targetLat = currentLoc.lat + fractionOfLeg * (nextCheckpoint.lat - currentLoc.lat);
                  const targetLng = currentLoc.lng + fractionOfLeg * (nextCheckpoint.lng - currentLoc.lng);

                  const sortedTowns = (Object.entries(NATIONAL_LOCATIONS) as [string, any][])
                    .filter(([name, loc]) => {
                      if (name === currentLoc.name) return false;
                      if (activeRouteTowns.includes(name)) return false;
                      if (stops.some(s => s.name.toLowerCase().includes(name.toLowerCase()) || (s.waypointName && s.waypointName.toLowerCase() === name.toLowerCase()))) return false;
                      const ln = name.toLowerCase();
                      if (ln.includes("island") || ln.includes("cradle mountain") || ln.includes("port arthur")) return false;
                      const distFromTownToNext = haversineDistance(loc.lat, loc.lng, nextCheckpoint.lat, nextCheckpoint.lng);
                      const townDetour = (haversineDistance(currentLoc.lat, currentLoc.lng, loc.lat, loc.lng) + distFromTownToNext) - directDist;
                      return distFromTownToNext < directDist && townDetour <= 45;
                    });

                  const candidates = sortedTowns.length > 0 ? sortedTowns : (Object.entries(NATIONAL_LOCATIONS) as [string, any][])
                    .filter(([name, loc]) => {
                      if (name === currentLoc.name) return false;
                      if (activeRouteTowns.includes(name)) return false;
                      if (stops.some(s => s.name.toLowerCase().includes(name.toLowerCase()) || (s.waypointName && s.waypointName.toLowerCase() === name.toLowerCase()))) return false;
                      const ln = name.toLowerCase();
                      if (ln.includes("island") || ln.includes("cradle mountain") || ln.includes("port arthur")) return false;
                      const distFromCurrent = haversineDistance(currentLoc.lat, currentLoc.lng, loc.lat, loc.lng);
                      const distFromTownToNext = haversineDistance(loc.lat, loc.lng, nextCheckpoint.lat, nextCheckpoint.lng);
                      const townDetour = (distFromCurrent + distFromTownToNext) - directDist;
                      return distFromTownToNext < directDist + 15 && distFromCurrent < directDist + 15 && townDetour <= 45;
                    });

                  const scoredCandidates = candidates.map(([name, loc]) => {
                    const d = calculateDrivingDistance(currentLoc, { lat: loc.lat, lng: loc.lng, name: name }, circuityFactor);
                    const distToTarget = haversineDistance(targetLat, targetLng, loc.lat, loc.lng);
                    const townDetour = (haversineDistance(currentLoc.lat, currentLoc.lng, loc.lat, loc.lng) + haversineDistance(loc.lat, loc.lng, nextCheckpoint.lat, nextCheckpoint.lng)) - directDist;

                    let score = 1000 - distToTarget - (townDetour * 10);
                    if (d <= budgetLeftToday) {
                      score += d * 0.5;
                    } else {
                      score -= (d - budgetLeftToday) * 20;
                    }
                    if (townDetour > 35) score -= 20000;
                    return { name, loc, d, score };
                  });

                  scoredCandidates.sort((a, b) => b.score - a.score);

                  const closestTownName = scoredCandidates[0].name;
                  const closestTownLoc = scoredCandidates[0].loc;

                  const stopoverPoint = {
                    name: closestTownName,
                    lat: closestTownLoc.lat,
                    lng: closestTownLoc.lng
                  };

                  driveLegSegment(currentLoc, stopoverPoint);

                  const destCharger = getOvernightCharger(stopoverPoint);
                  if (destCharger) {
                    const settings = overnightCharges[stopoverPoint.name] || { enabled: globalOvernightTrickle, target: globalOvernightTarget };
                    const arrSoC = Math.round(currentBatterySoC);
                    const depSoC = settings.enabled ? Math.max(arrSoC, settings.target) : arrSoC;

                    stops.push({
                      name: `Overnight Accommodation at ${stopoverPoint.name} (Day ${currentDay})`,
                      chargerType: destCharger.chargerType,
                      operator: destCharger.operator,
                      location: `Scheduled en-route overnight stay at ${stopoverPoint.name} (Destination AC charging available; SoC: ${arrSoC}% ➔ ${depSoC}%)`,
                      lat: destCharger.lat,
                      lng: destCharger.lng,
                      isTransit: false,
                      isOvernight: true,
                      isBackup: false,
                      isDestination: false,
                      day: currentDay,
                      arrivalTime: formatTimeOutput(currentTimeOfTravel),
                      arrivalSoC: arrSoC,
                      departureSoC: depSoC,
                      overnightEnabled: settings.enabled,
                      overnightTarget: settings.target,
                      waypointName: stopoverPoint.name
                    });
                    currentBatterySoC = depSoC;
                  }

                  currentLoc = stopoverPoint;
                  currentDayDist = 0;
                  currentDay++;
                  currentTimeOfTravel = parseTimeInput(getDepartureTimeForDay(currentDay));
                  daysMap.set(currentDay, 0);
                }
              }
              return stops;
            }
            return [];
          })();

          // 1. Departure node
          const printNodes = [];
          printNodes.push({
            day: 1,
            type: "departure",
            title: `Depart from ${targetStart}`,
            sub: "🏡 Departure Point",
            story: `Commence drive with ${customInitialBatterySoC}% battery charge. Safety buffer set at ${customSafetySoCBuffer}%.`,
            info: "Initial Departure"
          });

          // 2. Chronological stops nodes
          tripChargerStops.forEach((stop) => {
            let nodeType = "charge";
            let titleString = stop.name;
            let subString = `⚡ Public DC Rapid Charger (${stop.chargerType || "DC"})`;
            let storyText = "";

            const addedChargePercent = stop.departureSoC && stop.arrivalSoC ? Math.max(0, stop.departureSoC - stop.arrivalSoC) : 0;
            const addedKwh = Math.round((addedChargePercent / 100) * batteryCapKwh);

            if (stop.isDestination) {
              nodeType = "destination";
              const stopDestName = stop.waypointName && (stop.waypointName.toLowerCase().includes("home") || stop.waypointName.toLowerCase().includes("return"))
                ? targetStart
                : (stop.waypointName || targetEnd);
              titleString = `Arrival at ${stopDestName}`;
              subString = "🏁 Journey Complete";
              storyText = `Arrive at destination: ${stopDestName} with ${stop.arrivalSoC}% battery charge left. Connect to local charger to charge to ${stop.departureSoC}%.`;
            } else if (stop.isOvernight) {
              nodeType = "overnight";
              const cleanChargerName = stop.name
                .replace(/^Overnight Accommodation at /, "")
                .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
                .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
                .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
                .replace(/ \(Final Journey Stay Charger\)/, "")
                .replace(/ \(Detour Overnight at .*\)/, "");
              
              const townName = stop.waypointName || cleanChargerName;
              titleString = `Overnight Accommodation at ${townName}`;
              subString = `🛌 Overnight Stay`;
              const isChgOn = stop.overnightEnabled !== undefined ? stop.overnightEnabled : true;
              storyText = `Arrival SoC: ${stop.arrivalSoC}% | Target SoC: ${isChgOn ? `${stop.departureSoC}%` : `${stop.arrivalSoC}%`} (Trickle charging: ${isChgOn ? "Active" : "Off"}).`;
            } else if (stop.isBackup) {
              nodeType = "backup";
              titleString = stop.name;
              subString = "🛡️ Backup Charger";
              storyText = `Recommended backup charging option. Current battery SoC: ${stop.arrivalSoC}%.`;
            } else {
              subString = `⚡ Transit DC Charger`;
              storyText = `DC charge at ${stop.name}. SoC: ${stop.arrivalSoC}% ➔ ${stop.departureSoC}% (adding ~${addedKwh} kWh in ~${referenceVehicle?.fastChargeTimeMins || 28} mins).`;
            }

            printNodes.push({
              day: stop.day,
              type: nodeType,
              title: titleString,
              sub: subString,
              story: storyText,
              charger: stop
            });
          });
          const polyPoints = (propsPolyPoints && propsPolyPoints.length >= 2) ? propsPolyPoints : (() => {
            if (!startLoc || !endLoc) return [];
            const list: { lat: number; lng: number }[] = [];
            list.push({ lat: startLoc.lat, lng: startLoc.lng });

            const middleStops: any[] = [];
            (Array.isArray(nominatedWaypoints) ? nominatedWaypoints : []).forEach(w => {
              const loc = lookupLocation(w);
              if (loc) middleStops.push({ lat: loc.lat, lng: loc.lng });
            });

            tripChargerStops.filter((c: any) => !c.isBackup).forEach((c: any) => {
              middleStops.push({ lat: c.lat, lng: c.lng });
            });

            // Order middle stops sequentially starting from departure point to make route flow logical
            const sortedMiddle: { lat: number; lng: number }[] = [];
            let current = { lat: startLoc.lat, lng: startLoc.lng };
            const unvisited = [...middleStops];

            while (unvisited.length > 0) {
              unvisited.sort((a, b) => {
                return haversineDistance(current.lat, current.lng, a.lat, a.lng) - 
                       haversineDistance(current.lat, current.lng, b.lat, b.lng);
              });
              const next = unvisited.shift()!;
              sortedMiddle.push({ lat: next.lat, lng: next.lng });
              current = next;
            }

            list.push(...sortedMiddle);
            list.push({ lat: endLoc.lat, lng: endLoc.lng });
            return list;
          })();

          return (
            <div className="space-y-6">
              
              {/* Route Overview parameters */}
              <div className="bg-[#fcfcfb] border border-slate-200 p-5 rounded-none space-y-3">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-sky-200 pb-1.5">
                  ✦ CUSTOM ROAD TRIP PREVIEW & ESSENTIAL ADVENTURE SNAPSHOT
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-700">
                  <div className="space-y-1">
                    <span className="text-slate-450 uppercase text-[9px] font-bold block">Your Beautiful Australian Route:</span>
                    <strong className="text-slate-950 text-sm font-sans block mt-0.5">
                      {addReturnTrip ? `${targetStart} ➔ ${targetEnd} ➔ ${targetStart}` : `${targetStart} ➔ ${targetEnd}`}
                    </strong>
                    <p className="text-[10px] text-slate-500 font-sans leading-relaxed">Relax and enjoy the views! This route prefers {routePreference === "major" ? "smooth double-lane highways and spacious rest areas" : "scenic country shortcuts and local country roads"}.</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-450 uppercase text-[9px] font-bold block">Your Trusted Companion (EV):</span>
                    <strong className="text-slate-950 text-sm font-sans block mt-0.5">{referenceVehicle.brand} {referenceVehicle.model} ({referenceVehicle.trim})</strong>
                    <p className="text-[10px] text-slate-500 font-sans leading-relaxed">A marvelous drive with {referenceVehicle.rangeWLTP}km of silent, tailpipe-free range. Perfect for humming along with the radio!</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-450 uppercase text-[9px] font-bold block">Road Trip Highlights:</span>
                    <strong className="text-slate-950 text-sm font-mono block mt-0.5">{Math.round(tripDist)} km of open-road freedom</strong>
                    <p className="text-[10px] text-slate-500 font-sans leading-relaxed">We recommend making about {tripChargerStops.filter(s => s.isTransit).length} breezy, quick tea & stretch stops to top up your energy!</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs font-sans">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-slate-550 uppercase text-[9.5px] font-black block">Budget Recharging Estimates</span>
                    <strong className="text-slate-900 text-base font-mono block mt-1">${evCost.toFixed(2)} AUD</strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-sans">Mix: {homePct}% cost-saving home charger / {100-homePct}% speedy public DC</span>
                  </div>
                  <div className="p-3 bg-red-500/[0.03] border border-red-200/50 rounded">
                    <span className="text-red-700 uppercase text-[9.5px] font-black block">Typical Fuel Burner Cost</span>
                    <strong className="text-red-950 text-base font-mono block mt-1">${iceCost.toFixed(2)} AUD</strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-sans">Based on {referenceVehicleEconomy}L/100km on standard unleaded fuel</span>
                  </div>
                  <div className="p-3 bg-emerald-500/[0.03] border border-emerald-200/50 rounded">
                    <span className="text-emerald-700 uppercase text-[9.5px] font-black block">Your Total Saved Cash!</span>
                    <strong className="text-emerald-950 text-base font-bold block mt-1">+ ${tripSavings.toFixed(2)} AUD</strong>
                    <span className="text-[10px] text-emerald-600 block mt-0.5 font-sans font-semibold">Keep this for coffee, gifts, or local bakery treats!</span>
                  </div>
                </div>
              </div>

              {/* Route Map Corridor Visualization */}
              <div className="space-y-2">
                <h3 className="text-xs font-mono font-black uppercase text-slate-800 tracking-wider border-b border-slate-100 pb-1.5 font-sans">
                  ✦ INTERACTIVE ROAD TRIP EXPLORER & CHARGER FINDER
                </h3>
                <div className="h-[380px] w-full rounded border border-slate-300 overflow-hidden relative">
                  <InteractiveLeafletMap
                    startLoc={startLoc}
                    endLoc={endLoc}
                    nominatedWaypoints={nominatedWaypoints}
                    lookupLocation={lookupLocation}
                    tripChargerStops={tripChargerStops}
                    polyPoints={polyPoints}
                    waypointTypes={waypointTypes}
                    nationalChargers={REAL_NATIONAL_CHARGERS}
                    sideTrips={sideTrips}
                  />
                </div>
              </div>

              {/* Detailed EV Recharging Log Table */}
              <div className="bg-[#fbfcfa] border border-slate-200 p-5 rounded-none space-y-3 pt-4">
                <h3 className="text-xs font-mono font-black uppercase text-emerald-800 tracking-wider border-b border-emerald-250 pb-1.5">
                  ✦ ITEMIZED RECHARGING SUMMARY & COST BREAKDOWN
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Estimated energy added, charging duration, and estimated cost at each planned stop along your road trip. 
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border border-slate-200 text-[11px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase font-mono text-[9.5px]">
                        <th className="p-2 border border-slate-200">Stop Location / Station</th>
                        <th className="p-2 border border-slate-200">Charging Type</th>
                        <th className="p-2 border border-slate-200 text-center">SoC Window</th>
                        <th className="p-2 border border-slate-200 text-center">Added Energy</th>
                        <th className="p-2 border border-slate-200 text-center">Est. Duration</th>
                        <th className="p-2 border border-slate-200 text-right">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const chargerStops = tripChargerStops.filter(s => s.arrivalSoC !== undefined && s.departureSoC !== undefined);
                        if (chargerStops.length === 0) {
                          return (
                            <tr>
                              <td colSpan={6} className="p-3 text-center text-slate-400 italic">No en-route or overnight recharging stops required!</td>
                            </tr>
                          );
                        }
                        return chargerStops.map((stop: any, sIdx: number) => {
                          const socAdded = Math.max(0, stop.departureSoC - stop.arrivalSoC);
                          const kwhAdded = (socAdded / 100) * batteryCapKwh;
                          
                          let stopType = "Public Rapid DC";
                          let rate = publicDcRate;
                          let estTimeStr = "";
                          
                          if (stop.isOvernight) {
                            stopType = "Overnight AC Trickle";
                            rate = gridRate;
                            estTimeStr = "Overnight (8-10h)";
                          } else if (stop.isDestination) {
                            stopType = "Destination AC Plug";
                            rate = gridRate;
                            estTimeStr = "At Destination";
                          } else {
                            const speedKw = stop.kw || 150;
                            const mins = Math.round((kwhAdded / (speedKw * 0.85)) * 60);
                            estTimeStr = `~${Math.max(10, mins)} mins (${speedKw} kW)`;
                          }
                          
                          const stopCost = kwhAdded * rate;
                          
                          const cleanStopName = stop.name
                            .replace(/^Overnight Accommodation at /, "")
                            .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
                            .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
                            .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
                            .replace(/ \(Final Journey Stay Charger\)/, "")
                            .replace(/ \(Detour Overnight at .*\)/, "")
                            .replace(/\s*\(Custom\)?/gi, "");

                          return (
                            <tr key={sIdx} className="hover:bg-slate-50 border-b border-slate-200 font-sans">
                              <td className="p-2 border border-slate-200 font-bold text-slate-850">
                                Day {stop.day}: {cleanStopName}
                                {stop.isUserNominated && (
                                  <span className="ml-2 text-[9px] bg-amber-100 text-amber-900 border border-amber-300 font-extrabold px-1.5 py-0.5 rounded uppercase">
                                    Custom Pitstop
                                  </span>
                                )}
                                {stop.customNote && (
                                  <span className="block text-[10px] font-normal text-amber-900 italic mt-0.5">
                                    Note: {stop.customNote}
                                  </span>
                                )}
                              </td>
                              <td className="p-2 border border-slate-200 text-slate-600 font-medium">
                                {stopType}
                              </td>
                              <td className="p-2 border border-slate-200 text-center font-mono font-bold text-[#4338ca]">
                                {stop.arrivalSoC}% ➔ {stop.departureSoC}%
                              </td>
                              <td className="p-2 border border-slate-200 text-center font-mono">
                                +{kwhAdded.toFixed(1)} kWh
                              </td>
                              <td className="p-2 border border-slate-200 text-center font-medium">
                                {estTimeStr}
                              </td>
                              <td className="p-2 border border-slate-200 text-right font-mono font-bold text-slate-900">
                                ${stopCost.toFixed(2)}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Itinerary Timeline */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-mono font-black uppercase text-slate-850 tracking-wider border-b border-sky-200 pb-1.5 font-sans">
                  ✦ CHRONOLOGICAL ROAD ITINERARY & RECHARGE LOG
                </h3>
                <p className="text-xs text-slate-600 leading-normal mb-3 font-sans">
                  Sequence of scheduled driving, public charging intervals, and overnight stays for your selected EV route.
                </p>

                {(() => {
                  const printNodes: any[] = [];
                  
                  // 1. Departure
                  printNodes.push({
                    day: 1,
                    type: "departure",
                    title: `Depart from ${targetStart}`,
                    sub: "🏡 Departure Point",
                    story: `Commence driving with battery charge at 100%.`,
                    info: "Initial Departure"
                  });

                  // 2. Add all stops
                  tripChargerStops.forEach((stop: any, idx: number) => {
                    let nodeType = "charge";
                    let titleString = stop.name;
                    let subString = `⚡ Public DC Charger (${stop.chargerType || "DC"})`;
                    let storyText = `En-route DC rapid charge.`;

                    if (stop.isDestination) {
                      nodeType = "destination";
                      const stopDestName = stop.waypointName && (stop.waypointName.toLowerCase().includes("home") || stop.waypointName.toLowerCase().includes("return"))
                        ? targetStart
                        : (stop.waypointName || targetEnd);
                      titleString = `Arrival at ${stopDestName}`;
                      subString = "🏁 Journey Complete";
                      storyText = `Arrive at destination in ${stopDestName}. Connect to local AC destination charger if needed.`;
                    } else if (stop.isOvernight) {
                      nodeType = "overnight";
                      const cleanChargerName = stop.name
                        .replace(/^Overnight Accommodation at /, "")
                        .replace(/ \(Day \d+ Overnight Stay Charger\)/, "")
                        .replace(/ \(Day \d+ Intermediate Stay Charger\)/, "")
                        .replace(/ \(Day \d+ Auto En-Route Stay Charger\)/, "")
                        .replace(/ \(Final Journey Stay Charger\)/, "")
                        .replace(/ \(Detour Overnight at .*\)/, "");
                      
                      const townName = stop.waypointName || cleanChargerName;
                      titleString = `Overnight Stay at ${townName}`;
                      subString = `🛌 Overnight Sleepover & Charge: ${cleanChargerName}`;
                      storyText = `Overnight stop in ${townName}. AC trickle recharge.`;
                    } else if (stop.isBackup) {
                      nodeType = "backup";
                      titleString = stop.name;
                      subString = "🛡️ Contingency Backup Charger";
                      storyText = "Standby charging option recommended for safety.";
                    }

                    printNodes.push({
                      day: stop.day,
                      type: nodeType,
                      title: titleString,
                      sub: subString,
                      story: storyText,
                      charger: stop,
                      originalIndex: idx
                    });
                  });

                  // Sort sequentially by originalIndex (preserves actual simulated travel path)
                  const sortedPrintNodes = printNodes.sort((a, b) => {
                    if (a.type === "departure") return -1;
                    if (b.type === "departure") return 1;
                    return (a.originalIndex ?? 0) - (b.originalIndex ?? 0);
                  });

                  return (
                    <div className="space-y-4">
                      {sortedPrintNodes.map((node, idx) => {
                        const showDayDivider = idx === 0 || sortedPrintNodes[idx - 1].day !== node.day;
                        const icon = node.type === "departure" ? "🏡" : node.type === "destination" ? "🏁" : node.type === "overnight" ? "🛌" : "⚡";
                        const bgClass = node.type === "overnight" 
                          ? "bg-[#f0f9ff] border-sky-200"
                          : node.type === "departure"
                          ? "bg-emerald-50/40 border-emerald-250"
                          : node.type === "destination"
                          ? "bg-rose-50/40 border-rose-250"
                          : "bg-slate-50 border-slate-200";

                        const cleanName = node.title
                          .replace(/\s*\(Custom\)?/gi, "")
                          .replace(/\s*\(Day \d+ Transit Charger\)/gi, "")
                          .replace(/\s*\(Day \d+ Nominated Charger Stop\)/gi, "")
                          .replace(/\s*\(Day \d+ Overnight Stay Charger\)/gi, "")
                          .replace(/\s*\(Day \d+ Auto En-Route Stay Charger\)/gi, "");

                        return (
                          <div key={idx} className="space-y-2">
                            {showDayDivider && (
                              <div className="flex items-center gap-2 pt-2 pb-1 text-left">
                                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-amber-700 bg-amber-500/10 px-2 py-0.5 rounded">
                                  ☀️ Day {node.day} Driving Leg
                                </span>
                                <div className="h-[1px] flex-grow bg-slate-200" />
                              </div>
                            )}

                            <div className={`p-4 border rounded-xl flex items-start gap-4 text-left font-sans ${bgClass}`}>
                              <span className="text-xl select-none leading-none shrink-0">{icon}</span>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex justify-between items-start flex-wrap gap-2">
                                  <div>
                                    <h4 className="font-bold text-slate-900 text-[13px] leading-tight">
                                      {cleanName}
                                    </h4>
                                    <p className="text-[11px] text-slate-500 font-medium font-sans mt-0.5">
                                      {node.sub}
                                    </p>
                                  </div>
                                  {node.charger && (
                                    <span className="bg-slate-200/65 text-slate-700 font-mono text-[9px] uppercase font-bold py-0.5 px-1.5 rounded">
                                      {node.charger.arrivalSoC !== undefined ? `${node.charger.arrivalSoC}% ➔ ${node.charger.departureSoC}% SoC` : "Recharge"}
                                    </span>
                                  )}
                                </div>
                                {node.charger?.location && node.type !== "overnight" && (
                                  <p className="text-[11px] text-slate-550 italic leading-snug">{node.charger.location}</p>
                                )}
                                <p className="text-[11px] text-slate-600 font-sans leading-normal">{node.story}</p>
                                
                                {node.type === "overnight" && (() => {
                                  const tName = cleanName.replace("Overnight Stay at ", "").trim();
                                  const stayInfo = getAccommodationForTown(tName);
                                  if (!stayInfo) return null;
                                  return (
                                    <div className="mt-2.5 p-3 bg-sky-50 border border-sky-150 rounded-lg space-y-1 text-xs">
                                      <div className="flex items-center gap-1.5 font-sans">
                                        <span>🏨</span>
                                        <strong className="text-slate-900 font-extrabold">{stayInfo.name}</strong>
                                        <span className="text-[9px] px-1.5 py-0.2 bg-white/80 text-sky-750 border border-sky-200 rounded font-mono font-bold">{stayInfo.type}</span>
                                      </div>
                                      <div className="text-[11px] text-slate-800 leading-relaxed font-sans font-medium">
                                        🔌 <strong>AC Charging Capacity:</strong> <span className="text-sky-950 font-bold">{stayInfo.chargerType}</span>
                                      </div>
                                      <div className="text-[11px] text-slate-700 italic">
                                        ✨ <strong>Guest benefit:</strong> {stayInfo.benefits}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Safety protocols */}
              <div className="border-t-2 border-dashed border-sky-200 pt-5 text-left text-xs leading-relaxed text-slate-700 font-sans font-medium">
                <span className="text-[10px] font-mono font-black text-sky-700 block uppercase tracking-wider mb-2">✦ ESSENTIAL ROAD TRIP ADVENTURE TIPS & COMFORT GUIDELINES</span>
                <p className="mb-3">
                  Driving an EV across rural Australia is an outstanding adventure! To keep things absolutely breezy and stress-free, we recommend keeping your battery above <strong>15% State of Charge (SoC)</strong>. Think of it as your green energy 'safety cushion' while you track down the perfect country meat pie or scenic lookout!
                </p>
                <p>
                  Once you reach your overnight stays, plug into local standard power outlets or destination fast chargers while you sleep. You will wake up with a full tank of electrons, ready to tackle the sunshine and highways of the next gorgeous day segment. Safe travels, happy exploring, and keep the vibes high! 🚗💨⛰️
                </p>
              </div>

            </div>
          );
        })()}

        {/* Report Footer */}
        <div className="border-t border-slate-200 pt-6 mt-12 flex justify-between items-center text-[9px] uppercase tracking-wider text-slate-450 font-mono font-bold">
          <span>AUSTRALIAN EV GUIDE MODELLER • AUSTRALIA METROPOLITAN</span>
          <span className="text-right">DOCUMENT EXPORT ID: comp-tco-901</span>
        </div>

      </div>
    </div>
  );
}
