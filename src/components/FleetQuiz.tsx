import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Building, 
  Zap, 
  Truck, 
  Car, 
  Battery, 
  Sun, 
  ArrowLeft, 
  ArrowRight, 
  Info, 
  Check, 
  TrendingUp, 
  DollarSign, 
  Gauge, 
  ShieldAlert 
} from "lucide-react";

interface FleetQuizProps {
  fleetSize: number;
  onFleetSizeChange: (size: number) => void;
  fleetType: "passenger" | "delivery" | "heavy";
  onFleetTypeChange: (type: "passenger" | "delivery" | "heavy") => void;
  fleetAvgDailyKmPassenger: number;
  onFleetAvgDailyKmPassengerChange: (km: number) => void;
  fleetAvgDailyKmDelivery: number;
  onFleetAvgDailyKmDeliveryChange: (km: number) => void;
  fleetAvgDailyKmHeavy: number;
  onFleetAvgDailyKmHeavyChange: (km: number) => void;
  fleetDepotChargerQty: number;
  onFleetDepotChargerQtyChange: (qty: number) => void;
  fleetDepotChargerType: "standard-ac" | "rapid-dc" | "ultrafast-dc";
  onFleetDepotChargerTypeChange: (type: "standard-ac" | "rapid-dc" | "ultrafast-dc") => void;
  fleetSolarCapacityKw: number;
  onFleetSolarCapacityKwChange: (kw: number) => void;
  fleetGridTariff: number;
  onFleetGridTariffChange: (tariff: number) => void;
  fleetSolarRatio: number;
  onFleetSolarRatioChange: (ratio: number) => void;
  onComplete: () => void;
}

export default function FleetQuiz({
  fleetSize,
  onFleetSizeChange,
  fleetType,
  onFleetTypeChange,
  fleetAvgDailyKmPassenger,
  onFleetAvgDailyKmPassengerChange,
  fleetAvgDailyKmDelivery,
  onFleetAvgDailyKmDeliveryChange,
  fleetAvgDailyKmHeavy,
  onFleetAvgDailyKmHeavyChange,
  fleetDepotChargerQty,
  onFleetDepotChargerQtyChange,
  fleetDepotChargerType,
  onFleetDepotChargerTypeChange,
  fleetSolarCapacityKw,
  onFleetSolarCapacityKwChange,
  fleetGridTariff,
  onFleetGridTariffChange,
  fleetSolarRatio,
  onFleetSolarRatioChange,
  onComplete
}: FleetQuizProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 5;

  // Compute active daily KM based on selected core class
  const activeKm = fleetType === "passenger" 
    ? fleetAvgDailyKmPassenger 
    : fleetType === "delivery" 
      ? fleetAvgDailyKmDelivery 
      : fleetAvgDailyKmHeavy;

  const handleActiveKmChange = (val: number) => {
    if (fleetType === "passenger") {
      onFleetAvgDailyKmPassengerChange(val);
    } else if (fleetType === "delivery") {
      onFleetAvgDailyKmDeliveryChange(val);
    } else {
      onFleetAvgDailyKmHeavyChange(val);
    }
  };

  // Automated smart layout suggestions based on inputs
  const recommendedChargerCount = Math.max(1, Math.ceil(fleetSize / (fleetType === "passenger" ? 4 : fleetType === "delivery" ? 3 : 2)));
  const recommendedChargerType = fleetType === "passenger" ? "standard-ac" : (fleetType === "delivery" ? "rapid-dc" : "ultrafast-dc");
  const recommendedSolarKw = fleetSize * (fleetType === "passenger" ? 3 : fleetType === "delivery" ? 5 : 10);

  // Quick auto-caliber sync
  const applyRecommendedInfrastructure = () => {
    onFleetDepotChargerQtyChange(recommendedChargerCount);
    onFleetDepotChargerTypeChange(recommendedChargerType);
    onFleetSolarCapacityKwChange(recommendedSolarKw);
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  return (
    <div className="border border-slate-200 bg-white p-6 md:p-8 rounded-none space-y-6 shadow-sm font-sans max-w-4xl mx-auto text-left">
      {/* Quiz Progress Header */}
      <div className="flex justify-between items-center border-b border-slate-100 pb-4">
        <div>
          <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 font-extrabold uppercase px-2.5 py-1 tracking-wider">
            Enterprise Fleet Transition Quiz
          </span>
          <h2 className="text-xl md:text-2xl font-serif italic text-slate-900 mt-2">
            Formulate Your Decarbonisation Profile
          </h2>
        </div>
        <div className="text-right">
          <span className="text-sm font-bold text-slate-800 font-mono">
            Step {currentStep} of {totalSteps}
          </span>
          <div className="w-24 bg-slate-100 h-1.5 mt-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-600 h-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.18 }}
          className="space-y-6 py-2"
        >
          {/* STEP 1: FLEET SIZE */}
          {currentStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="text-xs font-mono font-bold text-emerald-600 uppercase tracking-widest block">✦ Step 1: Corporate Scaling Scale</span>
                <h3 className="text-lg font-serif italic text-slate-900 leading-tight">
                  How many commercial vehicles does your business currently operate or plan to transition?
                </h3>
                
                <div className="space-y-4 pt-2">
                  <div className="flex justify-between items-center bg-slate-50 p-4 border border-slate-200">
                    <div>
                      <span className="text-3xl font-mono font-black text-slate-950">{fleetSize}</span>
                      <span className="text-xs text-slate-500 font-bold ml-2 font-sans uppercase">Vehicles</span>
                    </div>
                    <div>
                      {fleetSize <= 5 && <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 font-mono">POOL LEVEL: BOUTIQUE</span>}
                      {fleetSize > 5 && fleetSize <= 15 && <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 font-mono">POOL LEVEL: MID-ENTERPRISE (8% Rebate)</span>}
                      {fleetSize > 15 && fleetSize <= 40 && <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 font-mono">POOL LEVEL: HEAVY ENTERPRISE (12% Rebate)</span>}
                      {fleetSize > 40 && <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 font-mono">POOL LEVEL: MEGA-FLEET (15% Max Rebate)</span>}
                    </div>
                  </div>

                  <input 
                    type="range"
                    min="2"
                    max="200"
                    step="1"
                    value={fleetSize}
                    onChange={(e) => onFleetSizeChange(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-100 appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>2 Cars</span>
                    <span>50 Cars</span>
                    <span>100 Cars</span>
                    <span>200+ Cars</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-5 border border-slate-150 space-y-3.5 leading-relaxed">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Info size={16} />
                  <span className="text-xs font-mono font-black uppercase tracking-wider">Why we ask this:</span>
                </div>
                <p className="text-xs text-slate-650">
                  Your collective pool size acts as a direct multiplier across all cost models:
                </p>
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-1.5 font-sans">
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Bulk Buying Discounts:</strong> High fleets qualify for manufacturer direct fleet savings (up to 15% discount for Mega-fleets).
                  </li>
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Depot Electrical Load:</strong> Controls the volume of power supply lines required to charge all units concurrently.
                  </li>
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Scope 1 & 2 Decarbonisation:</strong> Directly scales your annual carbon offsets value ($38.50 per tonne under corporate environmental credits).
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* STEP 2: MISSION PROFILE */}
          {currentStep === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                <span className="text-xs font-mono font-bold text-emerald-600 uppercase tracking-widest block">✦ Step 2: Vehicle Use Category</span>
                <h3 className="text-lg font-serif italic text-slate-900 leading-tight">
                  What is the primary operational category or purpose of this vehicle segment?
                </h3>
                
                <div className="space-y-3 pt-1">
                  {[
                    { id: "passenger" as const, icon: <Car size={16} />, label: "Passenger Pool Cars", desc: "Corporate sedans, hatchbacks & general staff commute cars.", profile: "Avg. cost: ~$52K • Battery: ~16.5 kWh/100km" },
                    { id: "delivery" as const, icon: <Truck size={16} />, label: "Last-Mile Delivery Vans", desc: "Logistics commercial vans, courier transporters & urban parcel freight.", profile: "Avg. cost: ~$68K • Battery: ~19.8 kWh/100km" },
                    { id: "heavy" as const, icon: <Building size={16} />, label: "Heavy Duty Workhorses / Trucks", desc: "Enterprise trays, heavy payload utes, medium/heavy rigids & site site trucks.", profile: "Avg. cost: ~$185K • Battery: ~42.0 kWh/100km" },
                  ].map(op => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => onFleetTypeChange(op.id)}
                      className={`w-full text-left p-4 border block cursor-pointer transition-all ${
                        fleetType === op.id 
                          ? "border-emerald-600 bg-emerald-50/25" 
                          : "border-slate-200 hover:border-slate-350 bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`p-1.5 rounded-full ${fleetType === op.id ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                          {op.icon}
                        </span>
                        <span className="font-bold text-sm text-slate-900 font-sans">{op.label}</span>
                        {fleetType === op.id && (
                          <span className="ml-auto text-emerald-600"><Check size={16} strokeWidth={3} /></span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-slate-500 mt-1.5 pl-8 font-sans">
                        {op.desc}
                      </p>
                      <span className="text-[10px] font-mono block text-slate-400 mt-1 pl-8">
                        {op.profile}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 p-5 border border-slate-150 space-y-3.5 leading-relaxed sticky top-0">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Info size={16} />
                  <span className="text-xs font-mono font-black uppercase tracking-wider">Why we ask this:</span>
                </div>
                <p className="text-xs text-slate-650">
                  Selecting a class establishes the core mathematical baselines for your entire simulation:
                </p>
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-1.5 font-sans">
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Energy Absorption Multipliers:</strong> Passenger cars average 16.5 kWh per 100km, while heavy freighter vehicles consume up to 42.0 kWh per 100km.
                  </li>
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Target Comparison Baselines:</strong> Composing against conventional vehicles requires standard petrol parameters (8.5L/100km for passenger vs 19.5L/100km diesel for heavy freighters).
                  </li>
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Depot Smart Layouts:</strong> Heavy transports require 150 kW DC superguns, whereas passenger fleets can charge overnight with slow, safe 7.4 kW AC smart devices.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* STEP 3: DAILY KILOMETERS */}
          {currentStep === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="text-xs font-mono font-bold text-emerald-600 uppercase tracking-widest block">✦ Step 3: Run-Rate & Mileage</span>
                <h3 className="text-lg font-serif italic text-slate-900 leading-tight">
                  What is the target average daily travel distance driven per vehicle in this segment?
                </h3>
                
                <div className="space-y-4 pt-2">
                  <div className="flex justify-between items-center bg-slate-50 p-4 border border-slate-200">
                    <div>
                      <span className="text-3xl font-mono font-black text-slate-950">{activeKm}</span>
                      <span className="text-xs text-slate-500 font-bold ml-2 font-sans uppercase">km / day</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-mono text-slate-450 block font-semibold">SEGMENT TOTAL</span>
                      <strong className="text-sm font-mono text-emerald-700">{(fleetSize * activeKm * 260).toLocaleString()} km / yr</strong>
                    </div>
                  </div>

                  <input 
                    type="range"
                    min={fleetType === "passenger" ? 10 : fleetType === "delivery" ? 20 : 40}
                    max={fleetType === "passenger" ? 200 : fleetType === "delivery" ? 350 : 500}
                    step="10"
                    value={activeKm}
                    onChange={(e) => handleActiveKmChange(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-100 appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>{fleetType === "passenger" ? "10 km" : fleetType === "delivery" ? "20 km" : "40 km"}</span>
                    <span>Mid-tier</span>
                    <span>{fleetType === "passenger" ? "200 km" : fleetType === "delivery" ? "350 km" : "500 km"}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-5 border border-slate-150 space-y-3.5 leading-relaxed">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Info size={16} />
                  <span className="text-xs font-mono font-black uppercase tracking-wider">Why we ask this:</span>
                </div>
                <p className="text-xs text-slate-650">
                  Your daily transit numbers control the financial payback loop:
                </p>
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-1.5 font-sans">
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Total Power Draw:</strong> Governs exactly how many kWh must be dispatched per vehicle daily, shaping your depot electricity bills.
                  </li>
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Fuel Savings Acceleration:</strong> High km driving yields immediate fuel displacement, accelerating your capital recoupment (TCO payback curve).
                  </li>
                  <li>
                    <strong className="text-slate-900 font-semibold font-sans">Scope 1 Offset Values:</strong> Scales the amount of direct tailpipe carbon (Scope 1) averted through electric transit.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* STEP 4: DEPOT INFRASTRUCTURE */}
          {currentStep === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                <span className="text-xs font-mono font-bold text-emerald-600 uppercase tracking-widest block">✦ Step 4: Depot Charging Strategy</span>
                <h3 className="text-lg font-serif italic text-slate-900 leading-tight">
                  Where and at what speed will these vehicles charge?
                </h3>
                
                <div className="space-y-3 pt-1">
                  {[
                    { id: "standard-ac" as const, icon: <Zap size={15} className="text-sky-600" />, label: "7.4 kW AC Smart charger", desc: "Slow charging during long overnight parking durations (6–8 hrs). Great for battery longevity and standard power grids.", cost: "Cheapest setup (approx. $1,200/gun)" },
                    { id: "rapid-dc" as const, icon: <Zap size={15} className="text-amber-500" />, label: "50 kW DC Rapid gun", desc: "Midday fast dispatch and fast turnarounds (1.5 hrs). Matches express parcel delivery.", cost: "Requires power room upgrade (approx. $22,000/gun)" },
                    { id: "ultrafast-dc" as const, icon: <Zap size={15} className="text-rose-600" />, label: "150 kW DC Ultra charger", desc: "Extreme speed charging (30 mins). Necessary for heavy utility freighters & regional operations.", cost: "High-spec power cabinets (approx. $60,000/gun)" },
                  ].map(op => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => onFleetDepotChargerTypeChange(op.id)}
                      className={`w-full text-left p-3.5 border block cursor-pointer transition-all ${
                        fleetDepotChargerType === op.id 
                          ? "border-emerald-600 bg-emerald-50/25" 
                          : "border-slate-200 hover:border-slate-350 bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {op.icon}
                        <span className="font-bold text-sm text-slate-900 font-sans">{op.label}</span>
                        {fleetDepotChargerType === op.id && (
                          <span className="ml-auto text-emerald-600"><Check size={16} strokeWidth={3} /></span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-slate-500 mt-1 pl-5 font-sans leading-relaxed">
                        {op.desc}
                      </p>
                      <span className="text-[10px] font-mono block text-slate-400 mt-1 pl-5">
                        {op.cost}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600">Quantity of Charging Bays:</span>
                    <strong className="text-slate-900 font-mono text-sm">{fleetDepotChargerQty} Bays</strong>
                  </div>
                  <input 
                    type="range"
                    min="1"
                    max={fleetSize}
                    step="1"
                    value={fleetDepotChargerQty}
                    onChange={(e) => onFleetDepotChargerQtyChange(parseInt(e.target.value))}
                    className="w-full h-1 bg-slate-100 appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-5 border border-slate-150 space-y-3.5 leading-relaxed sticky top-0">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Info size={16} />
                  <span className="text-xs font-mono font-black uppercase tracking-wider">Why we ask this:</span>
                </div>
                <p className="text-xs text-slate-650">
                  Your charger selection profile maps out your upfront Capital Investment:
                </p>
                <div className="bg-amber-100/20 border border-amber-300/30 p-3 rounded-none space-y-1.5 text-xs text-amber-900">
                  <span className="font-mono font-bold uppercase text-[9.5px] block">💡 Smart Allocation Recommendation:</span>
                  <p className="font-sans leading-snug">
                    For your segment of <strong className="font-bold">{fleetSize} {fleetType}s</strong>, we recommend:
                  </p>
                  <ul className="list-disc list-inside space-y-1 font-mono text-[10.5px]">
                    <li>{recommendedChargerCount}x {recommendedChargerType.toUpperCase()} Smart Ports</li>
                    <li>Saves overload peaks with smart sequential schedules</li>
                  </ul>
                  <button
                    type="button"
                    onClick={applyRecommendedInfrastructure}
                    className="mt-1.5 w-full bg-white text-slate-900 border border-slate-300 font-semibold hover:bg-slate-50 px-2 py-1 flex items-center justify-center gap-1 cursor-pointer transition-all uppercase text-[9.5px]"
                  >
                    <span>✓ Apply Suggested Layout Configuration</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: SOLAR / PHOTOVOLTAIC INTENT */}
          {currentStep === 5 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                <span className="text-xs font-mono font-bold text-emerald-600 uppercase tracking-widest block">✦ Step 5: Photovoltaic Canopy Integration</span>
                <h3 className="text-lg font-serif italic text-slate-900 leading-tight">
                  Do you plan to deploy onsite rooftop solar panels at your vehicle charging depot?
                </h3>
                
                <div className="space-y-4 pt-1">
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        onFleetSolarRatioChange(75);
                        onFleetSolarCapacityKwChange(recommendedSolarKw);
                      }}
                      className={`p-4 border text-center transition-all cursor-pointer ${
                        fleetSolarCapacityKw > 0 
                          ? "border-emerald-600 bg-emerald-50/20" 
                          : "border-slate-200 hover:border-slate-350 bg-white"
                      }`}
                    >
                      <Sun className="mx-auto text-emerald-600 mb-2" size={24} />
                      <span className="text-sm font-bold text-slate-900 block font-sans">Active Solar Canopy</span>
                      <span className="text-[10px] text-slate-500 block mt-1">Offset daytime peak draw</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onFleetSolarRatioChange(0);
                        onFleetSolarCapacityKwChange(0);
                      }}
                      className={`p-4 border text-center transition-all cursor-pointer ${
                        fleetSolarCapacityKw === 0 
                          ? "border-slate-700 bg-slate-50" 
                          : "border-slate-200 hover:border-slate-350 bg-white"
                      }`}
                    >
                      <Zap className="mx-auto text-emerald-700 mb-2" size={24} />
                      <span className="text-sm font-bold text-slate-900 block font-sans">Grid Power Only</span>
                      <span className="text-[10px] text-slate-500 block mt-1">Draw 100% utility electricity</span>
                    </button>
                  </div>

                  {fleetSolarCapacityKw > 0 && (
                    <div className="space-y-3 p-4 bg-slate-50 border border-slate-250">
                      <div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-600">Rooftop Photovoltaic Array (kW Peak):</span>
                          <strong className="text-slate-900 font-mono text-sm">{fleetSolarCapacityKw} kW</strong>
                        </div>
                        <input 
                          type="range"
                          min="0"
                          max="250"
                          step="10"
                          value={fleetSolarCapacityKw}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            onFleetSolarCapacityKwChange(val);
                            if (val === 0) onFleetSolarRatioChange(0);
                            else if (fleetSolarRatio === 0) onFleetSolarRatioChange(75);
                          }}
                          className="w-full h-1 bg-slate-100 appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-600">Assumed Depot Daytime Solar Charge Ratio:</span>
                          <strong className="text-slate-900 font-mono text-sm">{fleetSolarRatio}%</strong>
                        </div>
                        <input 
                          type="range"
                          min="10"
                          max="90"
                          step="5"
                          value={fleetSolarRatio}
                          onChange={(e) => onFleetSolarRatioChange(parseInt(e.target.value))}
                          className="w-full h-1 bg-slate-100 appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 p-5 border border-slate-150 space-y-3.5 leading-relaxed">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Info size={16} />
                  <span className="text-xs font-mono font-black uppercase tracking-wider">Why we ask this:</span>
                </div>
                <p className="text-xs text-slate-650">
                  Capturing carbon intensity offset credits scales renewable ROI:
                </p>
                <div className="text-xs text-slate-600 space-y-1.5">
                  <p>
                    Integrating standard <strong className="text-slate-900 font-semibold font-sans">solar buffers</strong> shields your depot during escalating peak hours when commercial grid rates can top $0.35/kWh.
                  </p>
                  <p>
                    A balanced PV canopy of <strong className="text-emerald-800 font-mono">{recommendedSolarKw} kW peak</strong> will daily generate roughly <strong className="text-emerald-800 font-mono">{(recommendedSolarKw * 4.2).toFixed(0)} kWh</strong> of free power, absorbing up to {fleetSolarRatio}% of charging needs.
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation Buttons Row */}
      <div className="flex justify-between items-center pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={prevStep}
          disabled={currentStep === 1}
          className={`flex items-center gap-1.5 px-4 py-2 border font-bold text-xs uppercase cursor-pointer select-none transition-all ${
            currentStep === 1 
              ? "opacity-40 cursor-not-allowed border-slate-200 text-slate-400" 
              : "border-slate-350 bg-white text-slate-800 hover:bg-slate-50"
          }`}
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={nextStep}
          className="flex items-center gap-1.5 bg-[#3F5E4D] hover:bg-[#4E735F] text-white font-bold text-xs uppercase px-5 py-2.5 cursor-pointer select-none border border-[#2C3C31] shadow-3xs transition-all"
        >
          <span>{currentStep === totalSteps ? "Complete Profile & Build Depot ➔" : "Next Step"}</span>
          {currentStep < totalSteps && <ArrowRight size={14} />}
        </button>
      </div>

      {/* Bottom Info Banner */}
      <div className="bg-emerald-50/30 p-4 border border-dashed border-emerald-200 text-xs text-slate-700 flex items-start gap-2.5">
        <TrendingUp className="text-emerald-600 shrink-0 mt-0.5" size={15} />
        <div>
          <span className="font-bold text-slate-900 block">Collective Calculation Synergy</span>
          <span className="text-[10.5px] leading-snug block text-slate-600 mt-1 font-medium">
            Completing this quiz dynamically generates your corporate operational bounds, computes manufacturer discounts, and establishes solar-matching metrics across all subsequent segments including the **Depot Design (Station IV)** and **Corporate TCO Ledger**.
          </span>
        </div>
      </div>
    </div>
  );
}
