import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { EV } from "../types";
import { 
  Check, 
  Zap, 
  Battery, 
  Sun, 
  Car, 
  Sliders, 
  Gauge, 
  TrendingUp, 
  MapPin,
  RotateCcw,
  Info,
  Sparkles,
  DollarSign,
  Clock,
  Briefcase,
  ChevronRight,
  ChevronLeft
} from "lucide-react";

interface OwnerQuizProps {
  catalog: EV[];
  selectedVehicle: EV | null;
  onSelectVehicle: (ev: EV) => void;
  solarAtHome: boolean;
  onSolarAtHomeChange: (solar: boolean) => void;
  solarRate: number;
  onSolarRateChange: (rate: number) => void;
  gridRate: number;
  onGridRateChange: (rate: number) => void;
  annualKm: number;
  onAnnualKmChange: (km: number) => void;
  powerCompany: string;
  onPowerCompanyChange: (companyId: string) => void;
  powerTariff: number;
  onPowerTariffChange: (tariff: number) => void;
  onComplete: (goToTripPlanner: boolean) => void;
}

export default function OwnerQuiz({
  catalog,
  selectedVehicle,
  onSelectVehicle,
  solarAtHome,
  onSolarAtHomeChange,
  solarRate,
  onSolarRateChange,
  gridRate,
  onGridRateChange,
  annualKm,
  onAnnualKmChange,
  powerCompany,
  onPowerCompanyChange,
  powerTariff,
  onPowerTariffChange,
  onComplete
}: OwnerQuizProps) {
  const [step, setStep] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [chargerType, setChargerType] = useState<"standard" | "wallbox" | "threephase">("wallbox");
  const [targetDailyLimit, setTargetDailyLimit] = useState<number>(80);

  // Filter EVs in search
  const filteredCatalog = catalog.filter(ev => 
    `${ev.brand} ${ev.model} ${ev.trim}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Common popular EVs for quick matching selection
  const popularEvIds = [
    "tesla-model-y-rwd",
    "byd-atto-3-extended",
    "mg-mg4-64-essence",
    "hyundai-ioniq-5-58kwh",
    "kia-ev6-air-rwd",
    "byd-dolphin-dynamic"
  ];
  const popularEvs = catalog.filter(ev => popularEvIds.includes(ev.id));

  // Determine battery chemistry and dynamic battery health tips
  const batteryChemistry = 
    (selectedVehicle?.brand === "Tesla" && selectedVehicle?.model === "Model Y" && selectedVehicle.trim === "Single Motor RWD") ? "LFP" 
     : (selectedVehicle?.brand === "BYD" ? "LFP" : "NMC");

  const isLfp = batteryChemistry === "LFP";

  // Calculate charging speeds based on battery capacity
  const batteryCap = selectedVehicle?.batteryCapacity || 60;
  
  // Charging speeds at different grades
  // Standard Wall Socket (10A, 2.3kW) - 2.0 kW real delivery
  const standardRate = 2.0;
  const standardTime = (batteryCap * 0.7) / standardRate; // 10% to 80% is 70% of battery

  // Wallbox (32A, 7.2kW) - 7.0 kW real delivery
  const wallboxRate = 7.0;
  const wallboxTime = (batteryCap * 0.7) / wallboxRate;

  // 3-Phase Commercial Wallbox (32A, 22kW) - 11 kW real delivery on typical AC onboard EV charger
  const threePhaseRate = 11.0;
  const threePhaseTime = (batteryCap * 0.7) / threePhaseRate;

  return (
    <div className="bg-white border border-slate-200 p-4 md:p-8 rounded-3xl shadow-sm text-left font-sans flex flex-col gap-6" id="owner-onboarding-wizard-wrapper">
      
      {/* Header and Step Tracker */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
        <div>
          <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-black">
            STATION SETUP • OWNER ONBOARDING
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">
            EV Smart Configuration Wizard
          </h2>
          <p className="text-xs text-slate-500 font-sans mt-0.5">Customize your workshop experience and profile electricity metrics directly.</p>
        </div>
        <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-150">
          {[1, 2, 3, 4].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                // Allow skipping steps once vehicle is selected for better UX
                if (selectedVehicle || num === 1) {
                  setStep(num);
                }
              }}
              className={`w-7 h-7 rounded-lg text-xs font-bold font-mono flex items-center justify-center transition-all ${
                step === num 
                  ? "bg-slate-800 text-white shadow-xs" 
                  : selectedVehicle 
                    ? "bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer" 
                    : "bg-slate-100 text-slate-400 border border-slate-100 cursor-not-allowed"
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      {/* Main Form Sliders / Choice Panels depending on Step */}
      <div className="flex-1 min-h-[360px]">
        
        {/* Step 1: Vehicle Selection */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">
                Which electric vehicle do you own?
              </label>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                Select your EV model from the Australian catalog. This automatically populates your exact battery capacity (kWh), highway/metro efficiency, real-world AC charger limits, and fast-charge profiles.
              </p>
            </div>

            {/* Quick Select Tiles */}
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold mb-2">Popular EV selections in Australia:</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {popularEvs.map((ev) => {
                  const isSelected = selectedVehicle?.id === ev.id;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectVehicle(ev)}
                      className={`p-3.5 rounded-xl border-2 text-left transition relative cursor-pointer ${
                        isSelected 
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-bold" 
                          : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div className="text-xs font-extrabold uppercase leading-none text-slate-900">{ev.brand}</div>
                      <div className="text-[11px] text-slate-600 font-medium truncate mt-0.5">{ev.model}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1.5 flex items-center gap-1.5">
                        <span>🔋 {ev.batteryCapacity} kWh</span>
                        <span>•</span>
                        <span>{ev.rangeWLTP}km</span>
                      </div>
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-emerald-600 rounded-full flex items-center justify-center text-[8px] text-white font-bold">
                          ✓
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Dropdown / Finder */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Or search full Australian database:</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type brand or model (e.g. Tesla, BYD, Hyundai, Nissan, Cupra...)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 text-xs border border-slate-200 rounded-xl px-4 py-2.5 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-xs text-slate-400 hover:text-slate-600 px-2 cursor-pointer font-bold"
                  >
                    Clear
                  </button>
                )}
              </div>

              {searchQuery && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl max-h-52 overflow-y-auto p-1 text-xs divide-y divide-slate-100 divide-dashed">
                  {filteredCatalog.length > 0 ? (
                    filteredCatalog.map(ev => {
                      const isSelected = selectedVehicle?.id === ev.id;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            onSelectVehicle(ev);
                            setSearchQuery("");
                          }}
                          className={`w-full text-left p-2.5 hover:bg-slate-100 transition rounded-lg flex justify-between items-center ${
                            isSelected ? "bg-emerald-50 font-bold text-emerald-950" : "text-slate-700"
                          }`}
                        >
                          <div>
                            <span className="font-extrabold text-slate-900 uppercase pr-1.5">{ev.brand}</span>
                            <span className="text-slate-600">{ev.model}</span>
                            <span className="text-slate-400 ml-1.5 italic font-sans">({ev.trim})</span>
                          </div>
                          <div className="flex items-center gap-3 text-[10.5px] text-slate-500 font-mono">
                            <span>{ev.bodyType}</span>
                            <span className="bg-slate-200 text-slate-705 px-1.5 py-0.5 rounded font-bold font-mono">{ev.batteryCapacity} kWh</span>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="p-3 text-center text-slate-400 italic">No matches for "{searchQuery}"</div>
                  )}
                </div>
              )}
            </div>

            {/* Selection Confirmation */}
            {selectedVehicle ? (
              <div className="bg-emerald-50 border border-emerald-100 text-emerald-950 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🚗</span>
                  <div className="text-left">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-emerald-400 font-black">Active Matching Car Selected</p>
                    <p className="text-sm font-black text-emerald-950">{selectedVehicle.brand} {selectedVehicle.model}</p>
                    <p className="text-[11px] text-slate-500 font-sans mt-0.5">
                      Spec Sheet Configuration: <strong>{selectedVehicle.batteryCapacity} kWh</strong> battery size, with nominal highway range estimate of <strong>{selectedVehicle.rangeWLTP} km</strong> (WLTP).
                    </p>
                  </div>
                </div>
                <span className="bg-emerald-600 text-white font-mono font-bold text-[10px] px-2.5 py-1 rounded-md uppercase">Matched</span>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-150 p-4 rounded-xl text-xs text-amber-900 leading-relaxed text-left font-sans flex items-start gap-2.5">
                <span className="text-sm">⚠️</span>
                <span>Please configure or select which vehicle you currently park at home first before entering our smart scheduler. Click any tile or use the search field above!</span>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Home Energy Setup */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">
                Configure your home utility & sunshine offsets
              </label>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                Home electricity cost is the largest single factor in your EV savings equation. By pairing home solar panels or setting time-of-use (off-peak) schedules, your price drops close to zero.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Solar Toggle */}
              <div className="p-4 border border-slate-200 bg-white rounded-2xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Sun className="text-amber-500 w-4 h-4 fill-amber-500/10" />
                    <span className="text-xs font-bold text-slate-800">Rooftop Solar Integration</span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                    Let solar-sponge optimization use direct midday excess power to recharge your car for free rather than exporting it back to the grid for minimal feed-in tariffs (usually 4-6c).
                  </p>
                </div>
                <div className="flex gap-2.5 mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      onSolarAtHomeChange(true);
                      // Default cheap solar tariff
                      onSolarRateChange(0.00); 
                    }}
                    className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg border transition cursor-pointer select-none ${
                      solarAtHome 
                        ? "bg-slate-800 border-slate-800 text-white shadow-xs" 
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    ☀️ Yes (Rooftop Panels)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSolarAtHomeChange(false);
                      onSolarRateChange(0.00);
                    }}
                    className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg border transition cursor-pointer select-none ${
                      !solarAtHome 
                        ? "bg-slate-800 border-slate-800 text-white shadow-xs" 
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    🔌 No (Grid Only)
                  </button>
                </div>
              </div>

              {/* Grid Rates Slider */}
              <div className="p-4 border border-slate-200 bg-slate-50/50 rounded-2xl space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-800">Grid Tariff Structure</span>
                  <span className="text-xs bg-slate-200 font-bold font-mono px-2 py-0.5 text-slate-705 rounded-md">
                    {powerCompany === "globird-zero-hero" ? "GloBird Zero Hero Plan" :
                     powerCompany === "amber-smart" || powerCompany === "amber-wholesale" ? "Amber Wholesale Plan" :
                     powerCompany === "origin-ev" || powerCompany === "origin-bright-loop" ? "Origin Loop EV Plan" : "Custom Tariff Rate"}
                  </span>
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">Electricity Off-Peak Cost:</span>
                    <strong className="text-emerald-700 font-mono">{(gridRate * 100).toFixed(1)}¢ per kWh</strong>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.55"
                    step="0.01"
                    value={gridRate}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      onGridRateChange(val);
                      if (!solarAtHome) {
                        onPowerTariffChange(val);
                      }
                    }}
                    className="w-full accent-slate-800 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400">
                    <span>5¢ (Super Off-Peak)</span>
                    <span>19¢ (Average Off-Peak)</span>
                    <span>55¢ (Peak Rates)</span>
                  </div>
                </div>

                {/* Precise Power Plan Rate Breakdowns */}
                {powerCompany === "globird-zero-hero" && (
                  <div className="p-2.5 bg-emerald-50/60 border border-emerald-150 rounded-lg text-[10.5px] leading-relaxed space-y-1">
                    <div className="font-bold flex items-center gap-1 text-emerald-800">
                      <span>🏡 GloBird Zero Hero (Detailed Presets):</span>
                    </div>
                    <p className="text-slate-650 font-medium">
                      • <strong className="text-emerald-800">11:00 AM – 2:00 PM: Free</strong> (0.0¢ / kWh)<br />
                      • <strong className="text-emerald-800">Shoulder hours: 22.0¢ / kWh</strong> (Standard baseline)<br />
                      • <strong className="text-rose-800">Peak hours: 39.0¢ / kWh</strong> (2:00 PM – 8:00 PM)
                    </p>
                  </div>
                )}
                {(powerCompany === "amber-smart" || powerCompany === "amber-wholesale") && (
                  <div className="p-2.5 bg-amber-50/60 border border-amber-150 rounded-lg text-[10.5px] leading-relaxed space-y-1">
                    <div className="font-bold flex items-center gap-1 text-amber-850">
                      <span>⚡ Amber Wholesale (Detailed Presets):</span>
                    </div>
                    <p className="text-slate-650 font-medium">
                      • <strong className="text-emerald-800">11:00 AM – 2:00 PM: Solar abundance</strong> (2.0¢ / kWh)<br />
                      • <strong className="text-emerald-800">Shoulder hours: 24.0¢ / kWh</strong> (Off-peak standard)<br />
                      • <strong className="text-amber-900">Peak hours: 48.0¢ / kWh</strong> (5:00 PM – 9:00 PM)
                    </p>
                  </div>
                )}

                {solarAtHome && (
                  <div className="space-y-1.5 pt-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">Solar Feed-In Tariff (FiT):</span>
                      <strong className="text-emerald-600 font-mono">{(solarRate * 100).toFixed(1)}¢ per kWh</strong>
                    </div>
                    <input
                      type="range"
                      min="0.00"
                      max="0.15"
                      step="0.01"
                      value={solarRate}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        onSolarRateChange(val);
                        onPowerTariffChange(val); // solar is prioritized
                      }}
                      className="w-full accent-emerald-600 h-1.5 bg-emerald-100 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-slate-400">
                      <span>0¢ (Free Solar Excess)</span>
                      <span>6¢ (Standard Solar tariff)</span>
                      <span>15¢ (High Feed-in)</span>
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* Quick pre-sets for Common Utility Plans */}
            <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold mb-2 block">Quick Tariff Presets:</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onPowerCompanyChange("globird-zero-hero");
                    onGridRateChange(0.18);
                    if (solarAtHome) {
                      onSolarRateChange(0.00); // 0c midday solar excess
                      onPowerTariffChange(0.00);
                    } else {
                      onPowerTariffChange(0.18);
                    }
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition select-none ${
                    powerCompany === "globird-zero-hero" 
                      ? "bg-slate-800 text-white border-slate-800" 
                      : "bg-white text-slate-600 hover:bg-slate-100 border-slate-205"
                  }`}
                >
                  🟢 GloBird Zero Hero (18c Grid / 0c midday solar)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPowerCompanyChange("amber-smart");
                    onGridRateChange(0.12);
                    if (solarAtHome) {
                      onSolarRateChange(0.04);
                      onPowerTariffChange(0.04);
                    } else {
                      onPowerTariffChange(0.12);
                    }
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition select-none ${
                    powerCompany === "amber-smart" 
                      ? "bg-slate-800 text-white border-slate-800" 
                      : "bg-white text-slate-600 hover:bg-slate-100 border-slate-205"
                  }`}
                >
                  ⚡ Amber Electric (Wholesale smart tracker)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPowerCompanyChange("origin-ev");
                    onGridRateChange(0.08); // 8c super off-peak EV rate
                    if (solarAtHome) {
                      onSolarRateChange(0.00); 
                      onPowerTariffChange(0.00);
                    } else {
                      onPowerTariffChange(0.08);
                    }
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition select-none ${
                    powerCompany === "origin-ev" 
                      ? "bg-slate-800 text-white border-slate-800" 
                      : "bg-white text-slate-600 hover:bg-slate-100 border-slate-205"
                  }`}
                >
                  🔴 Origin Loop EV Plan (8¢ Super Off-Peak)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Daily Driving Habits, Chargers and Target Limits */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">
                Enter your Commuting Patterns & home charger hardware
              </label>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                We'll combine your driving distance with your home charger specifications to compute precise weekly charging duty cycles and verify grid-drawing metrics.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Slider for Annual Driving */}
              <div className="p-4 border border-slate-200 rounded-2xl bg-white space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Gauge className="w-4 h-4 text-slate-600" />
                      Annual Driving Distance
                    </span>
                    <span className="text-xs font-mono font-black text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded flex items-center gap-1.5 shadow-xs">
                      <input
                        type="number"
                        min="1000"
                        max="150000"
                        value={annualKm}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1000;
                          onAnnualKmChange(val);
                        }}
                        className="w-20 bg-white border border-slate-300 text-slate-900 font-bold px-1.5 py-0.5 rounded text-center text-xs focus:ring-1 focus:ring-slate-950 focus:outline-none font-mono"
                      />
                      km/year
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10.5px]">
                    <span className="text-slate-400 font-sans">
                      (Averages {(annualKm / 365).toFixed(1)} km / day)
                    </span>
                    <button
                      type="button"
                      onClick={() => onAnnualKmChange(3650)}
                      className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 transition cursor-pointer"
                      title="Set precisely to 10 kilometers per day"
                    >
                      📍 Set 10 km/day
                    </button>
                  </div>
                </div>
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAnnualKmChange(Math.max(1000, annualKm - 500))}
                      className="w-7 h-7 rounded-full bg-slate-105 hover:bg-slate-200 border border-slate-250 font-bold flex items-center justify-center cursor-pointer select-none text-xs transition active:scale-95"
                    >
                      -
                    </button>
                    
                    <input
                      type="range"
                      min="1000"
                      max="45000"
                      step="500"
                      value={annualKm}
                      onChange={(e) => onAnnualKmChange(parseInt(e.target.value))}
                      className="flex-1 accent-slate-850 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />

                    <button
                      type="button"
                      onClick={() => onAnnualKmChange(Math.min(45000, annualKm + 500))}
                      className="w-7 h-7 rounded-full bg-slate-105 hover:bg-slate-200 border border-slate-250 font-bold flex items-center justify-center cursor-pointer select-none text-xs transition active:scale-95"
                    >
                      +
                    </button>
                  </div>
                  
                  <div className="flex justify-between text-[9px] font-mono text-slate-400">
                    <span>1,000 km</span>
                    <span>15,000 km</span>
                    <span>45,000 km</span>
                  </div>
                </div>
              </div>

              {/* Charger hardware selection */}
              <div className="p-4 border border-slate-200 rounded-2xl bg-white space-y-3">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  Home Charger Hardware
                </span>
                
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setChargerType("standard")}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-between h-20 ${
                      chargerType === "standard" 
                        ? "border-slate-800 bg-slate-50 text-slate-900 font-bold" 
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-mono tracking-wider">Level 1</span>
                    <span className="text-xs font-extrabold font-sans">2.3 kW</span>
                    <span className="text-[9px] text-slate-400 leading-none">Standard Wall Outlet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChargerType("wallbox")}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-between h-20 ${
                      chargerType === "wallbox" 
                        ? "border-slate-800 bg-slate-50 text-slate-900 font-bold" 
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-mono tracking-wider">Level 2</span>
                    <span className="text-xs font-extrabold font-sans">7.2 kW</span>
                    <span className="text-[9px] text-slate-400 leading-none">Single-Phase Wallbox</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChargerType("threephase")}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-between h-20 ${
                      chargerType === "threephase" 
                        ? "border-slate-800 bg-slate-50 text-slate-900 font-bold" 
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-mono tracking-wider">Level 3 AC</span>
                    <span className="text-xs font-extrabold font-sans">22 kW</span>
                    <span className="text-[9px] text-slate-400 leading-none">Three-Phase Grid Terminal</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Added Value Feature: Payback and Charging Speed Analysis */}
            {selectedVehicle && (
              <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-start gap-4">
                <Clock className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold text-slate-805">Charging Speed Evaluation for Owned {selectedVehicle.brand} {selectedVehicle.model}:</h4>
                  <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                    Estimated 10% to 80% recharge time (adding approximately <strong>{Math.ceil(selectedVehicle.rangeWLTP * 0.7)} km</strong> of daily highway range):
                  </p>
                  <div className="grid grid-cols-3 gap-3 pt-1.5">
                    <div className="text-left">
                      <p className="text-[9px] font-mono text-slate-400 uppercase leading-none">Standard Plug</p>
                      <p className="text-xs font-mono font-black text-slate-700 mt-1">{standardTime.toFixed(1)} hours</p>
                      <p className="text-[9px] text-slate-400 font-sans">Requires overnight slow fill</p>
                    </div>
                    <div className="text-left">
                      <p className="text-[9px] font-mono text-slate-400 uppercase leading-none">7kW Wallbox</p>
                      <p className="text-xs font-mono font-black text-emerald-650 font-bold mt-1">{wallboxTime.toFixed(1)} hours</p>
                      <p className="text-[9px] text-emerald-505 font-sans">Optimal home choice (recommended)</p>
                    </div>
                    <div className="text-left">
                      <p className="text-[9px] font-mono text-slate-400 uppercase leading-none">3-Phase Line</p>
                      <p className="text-xs font-mono font-black text-slate-700 mt-1">{threePhaseTime.toFixed(1)} hours</p>
                      <p className="text-[9px] text-slate-400 font-sans font-sans">Limited by vehicle's 11kW limit</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Completion & Optional Trip Planner Step-out */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">
                Verify setup summary & explore added value dashboard
              </label>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                Ready to enter your workspace! We've saved your custom configuration profile. Review your personalized savings and chemistry diagnostics below.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Profile Config Card */}
              <div className="p-4 border border-slate-150 bg-white rounded-2xl flex flex-col justify-between text-left">
                <div>
                  <span className="text-[9px] font-mono uppercase bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-black">CAR & USAGE</span>
                  <h4 className="text-sm font-black text-slate-805 mt-1.5">{selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model}` : "Generic EV"}</h4>
                  <ul className="space-y-1.5 text-xs text-slate-500 font-sans mt-2">
                    <li>🚙 Battery: {selectedVehicle?.batteryCapacity || 60} kWh</li>
                    <li>🏁 Distance: {annualKm.toLocaleString()} km/year</li>
                    <li>🔌 Charger: {chargerType === "standard" ? "Level 1" : chargerType === "wallbox" ? "Level 2 (7.2kW)" : "Level 3 AC (22kW)"}</li>
                  </ul>
                </div>
              </div>

              {/* Energy Arrangements */}
              <div className="p-4 border border-slate-150 bg-white rounded-2xl flex flex-col justify-between text-left">
                <div>
                  <span className="text-[9px] font-mono uppercase bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded font-black">HOME UTILITY</span>
                  <h4 className="text-sm font-black text-slate-805 mt-1.5">{solarAtHome ? "☀️ Rooftop Solar Setup" : "🔌 Standard Grid Power"}</h4>
                  <ul className="space-y-1.5 text-xs text-slate-500 font-sans mt-2">
                    <li>Panel Solar: {solarAtHome ? "Rooftop Active" : "No Solar Installed"}</li>
                    <li>Grid offpeak: {(gridRate * 100).toFixed(0)}¢/kWh</li>
                    {solarAtHome && <li>Solar Feed-in: {(solarRate * 100).toFixed(0)}¢/kWh</li>}
                  </ul>
                </div>
              </div>

              {/* Added Value Premium Guide (Battery advice NMC vs LFP) */}
              <div className="p-4 border border-emerald-150 bg-emerald-50/50 rounded-2xl flex flex-col justify-between text-left">
                <div>
                  <span className="text-[9px] font-mono uppercase bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-black flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-500" />
                    HEALTH DIAGNOSTIC ({batteryChemistry})
                  </span>
                  
                  <div className="space-y-1 mt-1.5">
                    <p className="text-xs font-bold text-emerald-900">{isLfp ? "LFP LFP (Lithium Iron Phosphate)" : "NMC NMC (Nickel Manganese Cobalt)"}</p>
                    <p className="text-[10.5px] text-emerald-950 font-sans leading-relaxed">
                      {isLfp 
                        ? "Cells calibrated perfectly at high volumes. Keep your daily charging limit set to 100% to maximize active battery balance without cell decline."
                        : "High nickel cathode has state-of-charge stress at high levels. Set daily limit bounds to 80% for local commuting to heavily protect cell health!"
                      }
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Selection/Optional Trip Planner Step-out Panel */}
            <div className="mt-4 p-5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-150 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 text-left">
              <div className="space-y-1">
                <span className="text-[9px] font-mono uppercase bg-emerald-500/10 text-emerald-850 px-2 py-0.5 rounded font-black">OPTIONAL ROAD TRIP STEP-OUT</span>
                <h4 className="text-sm font-extrabold text-slate-900">Are you planning an upcoming long-distance road trip?</h4>
                <p className="text-xs text-slate-500 font-sans leading-relaxed">
                  The Trip Planner lets you map out rapid DC charging loops on the open highway. If you are just focusing on daily charging tariffs and home solar savings, you can bypass this now.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onComplete(true)} // COMPLETE & GO TO TRIP PLANNER
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer shadow-xs active:scale-98 transition flex items-center justify-center gap-1.5 border border-emerald-700"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Map upcoming road-trip</span>
                </button>
                <button
                  type="button"
                  onClick={() => onComplete(false)} // COMPLETE & GO TO COMPASS WORKSPACE
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-850 text-white text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer shadow-xs active:scale-98 transition flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Go directly to dashboard</span>
                </button>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Footer Navigation Buttons */}
      <div className="pt-4 border-t border-slate-150 flex justify-between items-center">
        <button
          type="button"
          onClick={() => {
            if (step > 1) {
              setStep(step - 1);
            }
          }}
          disabled={step === 1}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase transition flex items-center gap-1 select-none cursor-pointer ${
            step === 1 
              ? "text-slate-300 pointer-events-none" 
              : "text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white"
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Step</span>
        </button>

        <div className="text-[11px] font-mono font-medium text-slate-400">
          Page {step} of 4
        </div>

        {step < 4 ? (
          <button
            type="button"
            onClick={() => {
              if (selectedVehicle) {
                setStep(step + 1);
              }
            }}
            disabled={!selectedVehicle}
            className={`px-5 py-2 rounded-xl text-xs font-bold uppercase transition flex items-center gap-1 select-none cursor-pointer ${
              selectedVehicle 
                ? "bg-[#3F5E4D] text-white hover:bg-[#4E735F]" 
                : "bg-slate-100 text-slate-400 pointer-events-none border border-slate-100"
            }`}
          >
            <span>Next Step</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="px-5 py-2 bg-[#3F5E4D] text-white hover:bg-[#4E735F] text-xs font-bold uppercase rounded-xl transition cursor-pointer select-none"
          >
            Finish Setup
          </button>
        )}
      </div>

    </div>
  );
}
