import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { EV, WizardAnswers } from "../types";
import { 
  getWizardRecommendations,
  getCalculatedStateDriveaway,
  getNumericTowingCapacity
} from "../evData";
import CatalogueModule from "./CatalogueModule";
import { 
  ChevronRight, 
  ChevronLeft, 
  RotateCcw, 
  Zap, 
  Battery, 
  Car, 
  Info, 
  Check, 
  Compass, 
  Trash2,
  AlertTriangle,
  ThumbsDown,
  Gift,
  Phone,
  BookmarkPlus
} from "lucide-react";

interface WizardProps {
  key?: any;
  onSelectVehicle: (ev: EV) => void;
  onCompareVehicle: (ev: EV) => void;
  catalog: EV[];
  selectedState?: string;
  onStateChange?: (state: string) => void;
  compareList: EV[];
  onGenerateRecommendations?: (recs: EV[]) => void;
  annualKm?: number;
  onAnnualKmChange?: (km: number) => void;
  onOpenConsultant?: (prompt?: string) => void;
  isOnboarding?: boolean;
  onCompleteOnboarding?: () => void;
  onNavigateToCompare?: () => void;
  onBackToWelcome?: () => void;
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
  activePersona?: "buyer" | "owner" | "fleet";
  setCatalog?: React.Dispatch<React.SetStateAction<EV[]>>;
  selectedVehicle?: EV | null;
  renderCarPattern?: (brand: string, model: string, bodyType?: string, cleanTransparent?: boolean) => React.ReactNode;
  powerTariff?: number;
  petrolPrice?: number;
}

const AUSTRALIAN_STATES = [
  { code: "VIC", name: "Victoria", capital: "Melbourne", averageTariff: 0.24, solarFeedIn: 0.06, petrolPrice: 1.95 },
  { code: "NSW", name: "New South Wales", capital: "Sydney", averageTariff: 0.26, solarFeedIn: 0.07, petrolPrice: 1.98 },
  { code: "QLD", name: "Queensland", capital: "Brisbane", averageTariff: 0.23, solarFeedIn: 0.06, petrolPrice: 1.94 },
  { code: "WA", name: "Western Australia", capital: "Perth", averageTariff: 0.21, solarFeedIn: 0.05, petrolPrice: 1.92 },
  { code: "SA", name: "South Australia", capital: "Adelaide", averageTariff: 0.32, solarFeedIn: 0.08, petrolPrice: 1.99 },
  { code: "TAS", name: "Tasmania", capital: "Hobart", averageTariff: 0.20, solarFeedIn: 0.06, petrolPrice: 1.96 },
  { code: "ACT", name: "Capital Territory", capital: "Canberra", averageTariff: 0.19, solarFeedIn: 0.06, petrolPrice: 1.93 },
  { code: "NT", name: "Northern Territory", capital: "Darwin", averageTariff: 0.22, solarFeedIn: 0.05, petrolPrice: 1.88 }
];

export default function Wizard({ 
  onSelectVehicle, 
  onCompareVehicle, 
  catalog, 
  selectedState = "VIC", 
  onStateChange,
  compareList, 
  onGenerateRecommendations,
  annualKm,
  onAnnualKmChange,
  onOpenConsultant,
  isOnboarding = false,
  onCompleteOnboarding,
  onNavigateToCompare,
  onBackToWelcome,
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
  activePersona = "buyer",
  setCatalog = () => {},
  selectedVehicle = null,
  renderCarPattern = () => null,
  powerTariff = 0.30,
  petrolPrice = 1.85
}: WizardProps) {
  
  // Quiz states
  const [step, setStep] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("DECIDER_SURVEY_STEP");
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 0 && val <= 6) {
          return val;
        }
      }
    } catch (e) {
      // safe fallback
    }
    return 0; // Starts at 0 (welcome introduction)
  });

  useEffect(() => {
    try {
      localStorage.setItem("DECIDER_SURVEY_STEP", String(step));
    } catch (e) {}
  }, [step]);
  const [blockedIds, setBlockedIds] = useState<string[]>(() => {
    const saved = localStorage.getItem("DECIDER_BLOCKED_EV_IDS");
    return saved ? JSON.parse(saved) : [];
  });
  const [diversifyBrands, setDiversifyBrands] = useState<boolean>(() => {
    const saved = localStorage.getItem("DECIDER_DIVERSIFY_BRANDS");
    return saved === null ? true : saved === "true";
  });

  const [promotedVehicleId, setPromotedVehicleId] = useState<string | null>(() => {
    return localStorage.getItem("WIZARD_PROMOTED_VEHICLE_ID");
  });

  const [manualScoreBoosts, setManualScoreBoosts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("WIZARD_MANUAL_SCORE_BOOST_MAP");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [overrideSearchQuery, setOverrideSearchQuery] = useState<string>("");
  const [showAllRankings, setShowAllRankings] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem("WIZARD_MANUAL_SCORE_BOOST_MAP", JSON.stringify(manualScoreBoosts));
    } catch (e) {}
  }, [manualScoreBoosts]);

  useEffect(() => {
    if (promotedVehicleId) {
      localStorage.setItem("WIZARD_PROMOTED_VEHICLE_ID", promotedVehicleId);
    } else {
      localStorage.removeItem("WIZARD_PROMOTED_VEHICLE_ID");
    }
  }, [promotedVehicleId]);

  useEffect(() => {
    localStorage.setItem("DECIDER_DIVERSIFY_BRANDS", String(diversifyBrands));
  }, [diversifyBrands]);

  const [answers, setAnswers] = useState<WizardAnswers>({
    budget: 'mid',
    budgetType: 'outright',
    layout: [],
    carRole: 'primary',
    towNeed: 'none',
    priorities: [],
    parking: 'garage',
    dailyKm: annualKm ? Math.min(200, Math.max(5, Math.round(annualKm / 300))) : 40,
    trips: [],
    hasSolar: false,
    solarRate: 6,
    gridRate: 24,
    homeChargePct: 80,
    publicChargeCost: 65,
    petrolPrice: 1.95,
    insuranceCost: 1400,
    salarySacrifice: false
  });

  // Persist blocklist
  useEffect(() => {
    localStorage.setItem("DECIDER_BLOCKED_EV_IDS", JSON.stringify(blockedIds));
  }, [blockedIds]);

  // Sync state tariff changes on load or when state changes
  useEffect(() => {
    const currentStateData = AUSTRALIAN_STATES.find(s => s.code === selectedState);
    if (currentStateData) {
      setAnswers(prev => ({
        ...prev,
        gridRate: currentStateData.averageTariff,
        solarRate: currentStateData.solarFeedIn,
        petrolPrice: currentStateData.petrolPrice
      }));
    }
  }, [selectedState]);

  // Sync annualKm updates
  useEffect(() => {
    if (annualKm !== undefined) {
      const computedDaily = Math.min(200, Math.max(5, Math.round(annualKm / 300)));
      if (computedDaily !== answers.dailyKm) {
        setAnswers(prev => ({ ...prev, dailyKm: computedDaily }));
      }
    }
  }, [annualKm]);

  // Filter out any models placed in the subjective blacklist (blockedIds) and override inputs
  const filteredCatalog = useMemo(() => {
    return catalog.filter(ev => {
      // 1. Check subjective blocklist
      if (blockedIds.includes(ev.id)) return false;

      // 2. Custom max price override slider (using state driveaway)
      if (answers.maxPriceOverride !== undefined && answers.maxPriceOverride < 160000) {
        const dway = getCalculatedStateDriveaway(ev, selectedState);
        if (dway > answers.maxPriceOverride) return false;
      }

      // 3. Custom min range override slider (WLTP)
      if (answers.minRangeOverride !== undefined && answers.minRangeOverride > 150) {
        if (ev.rangeWLTP < answers.minRangeOverride) return false;
      }

      // 4. Hard towing capacity filter
      if (answers.towNeed === 'light' || answers.towNeed === 'heavy') {
        const towVal = getNumericTowingCapacity(ev.towingCapacity);
        if (answers.towNeed === 'light' && towVal < 500) return false;
        if (answers.towNeed === 'heavy' && towVal < 1500) return false;
      }

      return true;
    });
  }, [catalog, blockedIds, answers.maxPriceOverride, answers.minRangeOverride, answers.towNeed, selectedState]);

  // Calculate live matched results on the fly
  const matches = useMemo(() => {
    const scored = getWizardRecommendations({
      ...answers,
      safetyWeight,
      rangeWeight,
      priceWeight,
      chargingWeight,
      spaceWeight,
      reputationWeight,
      esgWeight
    }, filteredCatalog);
    
    // Boost score dynamically with manual score elevations
    const boosted = scored.map(item => ({
      ...item,
      score: item.score + (manualScoreBoosts[item.ev.id] || 0)
    }));

    // Sort descending by match score
    return boosted.sort((a, b) => b.score - a.score);
  }, [answers, filteredCatalog, safetyWeight, rangeWeight, priceWeight, chargingWeight, spaceWeight, reputationWeight, esgWeight, manualScoreBoosts]);

  // Optionally balance matches to avoid brand crowding in top slots
  const processedMatches = useMemo(() => {
    let list = [...matches];
    if (diversifyBrands) {
      const seenBrands = new Set<string>();
      const result: typeof matches = [];
      for (const m of matches) {
        const b = m.ev.brand.trim().toLowerCase();
        if (!seenBrands.has(b)) {
          seenBrands.add(b);
          result.push(m);
        }
      }
      list = result;
    }

    // Elevate the user's chosen vehicle to the top if specified!
    if (promotedVehicleId && list.length > 0) {
      const index = list.findIndex(m => m.ev.id === promotedVehicleId);
      if (index > -1) {
        const [promoted] = list.splice(index, 1);
        list.unshift(promoted);
      } else {
        // If it's blocked or not currently matching, retrieve it anyway!
        const fullEv = catalog.find(x => x.id === promotedVehicleId);
        if (fullEv) {
          list.unshift({
            ev: fullEv,
            score: 100,
            matchReasons: ["Selected by user request as the top comparison reference."]
          });
        }
      }
    }

    return list;
  }, [matches, diversifyBrands, promotedVehicleId, catalog]);

  // Sync generated recommendations up to parent whenever matches change on step 6
  useEffect(() => {
    if (step === 6 && onGenerateRecommendations) {
      const parentIds = (compareList || []).map(c => c.id).join(",");
      const currentIds = processedMatches.map(s => s.ev.id).join(",");
      if (parentIds !== currentIds) {
        onGenerateRecommendations(processedMatches.map(s => s.ev));
      }
    }
  }, [processedMatches, step, onGenerateRecommendations, compareList]);

  const topMatch = processedMatches[0] || null;
  const runnerUps = processedMatches.slice(1, 4);

  const toggleBlockCarId = (id: string) => {
    setBlockedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(x => x !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleElevateInRankings = (evId: string) => {
    const idx = processedMatches.findIndex(item => item.ev.id === evId);
    if (idx > 0) {
      const aboveItem = processedMatches[idx - 1];
      const currentItem = processedMatches[idx];
      const scoreAbove = aboveItem.score;
      const currentBoost = manualScoreBoosts[evId] || 0;
      const originalScore = currentItem.score - currentBoost;
      const finalBoost = Math.max(currentBoost + 1, scoreAbove - originalScore + 1);
      setManualScoreBoosts(prev => ({
        ...prev,
        [evId]: finalBoost
      }));
    }
  };

  const handleNext = () => {
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    if (step === 1) {
      setStep(0);
    } else if (step === 0 && onBackToWelcome) {
      onBackToWelcome();
    } else {
      setStep(prev => Math.max(0, prev - 1));
    }
  };

  const handleReset = () => {
    setBlockedIds([]);
    setStep(0);
    setAnswers({
      budget: 'mid',
      budgetType: 'outright',
      layout: [],
      carRole: 'primary',
      towNeed: 'none',
      priorities: [],
      parking: 'garage',
      dailyKm: 40,
      trips: [],
      hasSolar: false,
      solarRate: 6,
      gridRate: 24,
      homeChargePct: 80,
      publicChargeCost: 19,
      petrolPrice: 1.95,
      insuranceCost: 1400,
      salarySacrifice: false,
      maxPriceOverride: undefined,
      minRangeOverride: undefined
    });
  };

  return (
    <div className="w-full bg-slate-50 border border-slate-200/80 rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-sm text-slate-800">
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-550/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-96 h-96 bg-emerald-550/5 rounded-full blur-3xl pointer-events-none" />

      <AnimatePresence mode="wait">

        {/* STEP 0: WELCOME & STEP GUIDE (ELEVATED FROM LOST WELCOME PANEL) */}
        {step === 0 && (
          <motion.div
            key="step-0-welcome"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6 max-w-3xl mx-auto text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-[11px] bg-[#478fa8]/10 border border-[#478fa8]/20 text-[#285d70] font-mono font-bold tracking-widest uppercase px-3 py-1 rounded-full">
                Welcome & Step Guide
              </span>
            </div>

            <div className="space-y-2 pr-4">
              <h2 className="text-2xl sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight">
                {activePersona === "owner" 
                  ? "Welcome to the Electric Vehicle Owner Guide" 
                  : activePersona === "fleet" 
                    ? "Welcome to the Electric Vehicle Fleet Guide" 
                    : "Welcome to the Electric Vehicle Buyer Guide"}
              </h2>
              <p className="text-sm text-slate-505 leading-relaxed font-sans font-medium">
                {activePersona === "owner"
                  ? "Maximize the long-term efficiency and performance of your electric vehicle. Fine-tune your household electricity tariffs, optimize high-voltage charging slots, check real-world tyre/brake wear profiles, and plan regional routes."
                  : activePersona === "fleet"
                    ? "Configure multi-vehicle carbon displacement and group financial savings. Balance capital allocation structures, configure depot infrastructure grids, evaluate bulk FBT write-offs, and generate certifiable ESG-aligned emission reduction summaries."
                    : "Transitioning from petrol to electric is a major milestone. We provide a 100% independent, buyer-centric advisory platform to evaluate your real-world savings, compare EV catalog specs, and identify the perfect car for your budget and lifestyle."}
              </p>
            </div>

            <div className="my-4 border-t border-slate-200"></div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                ✨ Your 4-Step Decision & Action Plan:
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(activePersona === "owner" ? [
                  { step: "1. Profile Your Setup", desc: "Define battery chemistry, charging power levels, and solar feedback." },
                  { step: "2. Battery Chemistries", desc: "Deep-dive into physical battery types (LFP vs. NMC) and degradation profiles." },
                  { step: "3. Cut Charging Bills", desc: "Check solar-sponge profiles and peak electricity grids in your home state." },
                  { step: "4. Travel Itinerary", desc: "Plan long-distance regional highway road voyages with OSRM routing." }
                ] : activePersona === "fleet" ? [
                  { step: "1. Fleet Setup", desc: "Map weekly pool mileage for sedans, delivery vans, and work utilities." },
                  { step: "2. Depot Chargers", desc: "Size transformer loads, charging guns, and localized roof solar arrays." },
                  { step: "3. Fleet Group TCO", desc: "Factor in bulk discounts, pooled depreciation, and commercial FBT relief." },
                  { step: "4. Carbon Offsets", desc: "Translate tailpipe emissions into certified annual ESG greenhouses savings." }
                ] : [
                  { step: "1. Take the Quiz", desc: "Filter down the entire Australian EV market based on budget and daily drive habits." },
                  { step: "2. Compare your chosen favourites", desc: "Inspect real range, cargo dimensions, towing capacities, and charging speed." },
                  { step: "3. Five-Year TCO", desc: "Compare fuel savings vs premium petrol on state-by-state electricity rates." },
                  { step: "4. Concession Grid", desc: "Audit Stamp Duty discounts, luxury car tax caps, and salary packages." }
                ]).map((s, idx) => (
                  <div key={idx} className="bg-white border border-[#e5e0d5] p-4 rounded-2xl flex flex-col justify-between shadow-xs">
                    <div>
                      <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-550 mb-2">
                        {idx + 1}
                      </span>
                      <strong className="text-xs text-[#1a2c3a] font-bold block leading-snug mb-1">
                        {s.step}
                      </strong>
                      <p className="text-[10px] text-slate-500 leading-normal font-sans font-medium">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-slate-500 font-medium">
                All algorithms, concessions, and specs are customized to your Australian territory.
              </p>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full sm:w-auto px-5 py-3 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] font-sans font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm border border-[#2C3C31]"
              >
                <span>🚀 Begin Matchmaking Quiz ➔</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 1: INVESTMENT POWER */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6 max-w-xl mx-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-widest text-[#5D8B9B] bg-[#5D8B9B]/5 px-3.5 py-1.5 rounded-xl border border-[#5D8B9B]/20">
                Chapter 1 // Choosing our coins
              </span>
              <button 
                onClick={handleBack} 
                className="ev-btn-ghost py-1.5 px-3.5 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" /> Back
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight text-left">
                Where do we draw the investment line?
              </h3>
              <p className="text-sm text-slate-500 font-medium text-left">
                All price calculations are automatically customized to dynamic {selectedState} driveaway and luxury car tax limits.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 text-left">
              {[
                { key: "budget", title: "Humility First (Under $45k AUD)", desc: "Super-wallet-friendly commuter hatchbacks, perfect for city squeezes." },
                { key: "mid", title: "Middle-Class Comfort ($45k–$75k AUD)", desc: "The sweet spot standard. Includes family-sized SUVs & long-range distance cruisers." },
                { key: "premium", title: "Upper Executive ($75k–$100k AUD)", desc: "Premium luxury status, futuristic HUDs, and long-range high voltage." },
                { key: "unlimited", title: "Space Yacht Status ($100k+ AUD)", desc: "No limits. Top speed, executive luxury, premium towing capacities." }
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => {
                    setAnswers(prev => ({ ...prev, budget: opt.key as any }));
                    handleNext();
                  }}
                  className={`text-left p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                    answers.budget === opt.key 
                      ? "border-[#dca243] bg-[#fcf9f2] text-[#1a2c3a] shadow-sm" 
                      : "border-[#e5e0d5] bg-white text-slate-800 hover:bg-[#fcfbfa]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm sm:text-base text-[#1a2c3a]">{opt.title}</span>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${answers.budget === opt.key ? "bg-[#dca243] border-[#dca243]" : "border-[#e5e0d5] bg-white"}`}>
                      {answers.budget === opt.key && <Check className="w-3 h-3 text-white stroke-[4]" />}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-snug font-medium">{opt.desc}</p>
                </button>
              ))}
            </div>

            {/* Advanced Price Slider Override on Step 1 */}
            <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] shadow-xs space-y-4 text-left">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-mono font-bold uppercase text-[#478fa8]">Optional Precise Budget Slider Override</h4>
                  <p className="text-xs text-slate-500 font-medium font-sans">Fine-tune your maximum driveaway price limit precisely.</p>
                </div>
                {answers.maxPriceOverride !== undefined && answers.maxPriceOverride < 160000 ? (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider text-[#478fa8] bg-[#478fa8]/10">
                    Under ${answers.maxPriceOverride.toLocaleString()} AUD
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
                    No Limit
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <input
                  type="range"
                  min={30000}
                  max={160000}
                  step={5000}
                  value={answers.maxPriceOverride ?? 160000}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setAnswers(prev => ({
                      ...prev,
                      maxPriceOverride: val >= 160000 ? undefined : val
                    }));
                  }}
                  className="w-full h-1.5 bg-slate-150 rounded-lg appearance-none cursor-pointer accent-[#1a2c3a] focus:outline-none"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 font-bold">
                  <span>$30k</span>
                  <span>$60k</span>
                  <span>$90k</span>
                  <span>$120k</span>
                  <span>Unlimited</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold mr-1">PRESETS:</span>
                {[
                  { label: "Under 35K", val: 35000 },
                  { label: "Under 45K", val: 45000 },
                  { label: "Under 60K", val: 60000 },
                  { label: "Under 80K", val: 80000 }
                ].map(pre => (
                  <button
                    key={pre.label}
                    type="button"
                    onClick={() => {
                      setAnswers(prev => ({
                        ...prev,
                        maxPriceOverride: pre.val
                      }));
                    }}
                    className={`px-3 py-1.5 text-xs font-bold font-mono rounded-lg border cursor-pointer transition ${
                      answers.maxPriceOverride === pre.val
                        ? "bg-[#1a2c3a] border-[#1a2c3a] text-white"
                        : "bg-[#fcfbfa] border-[#eae5db] text-slate-605 hover:bg-slate-100"
                    }`}
                  >
                    {pre.label}
                  </button>
                ))}
                {(answers.maxPriceOverride !== undefined) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnswers(prev => ({
                        ...prev,
                        maxPriceOverride: undefined
                      }));
                    }}
                    className="px-3 py-1.5 text-xs font-bold font-mono rounded border border-[#cc6167]/30 bg-[#cc6167]/5 text-[#cc6167] hover:bg-[#cc6167]/10 cursor-pointer transition"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  handleNext();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[#FAF5E8] text-xs px-6 py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 font-semibold ev-btn-primary animate-bounce-subtle"
              >
                Let's save my budget and move ahead ➔
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: BODY SPACE & TOWING */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6 max-w-xl mx-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-widest text-[#5D8B9B] bg-[#5D8B9B]/5 px-3.5 py-1.5 rounded-xl border border-[#5D8B9B]/20">
                Chapter 2 // Big trunks & friendly wagons
              </span>
              <button 
                onClick={handleBack} 
                className="ev-btn-ghost py-1.5 px-3.5 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" /> Back
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight text-left">
                How much metal do you actually want to haul?
              </h3>
              <p className="text-sm text-slate-500 font-medium text-left">
                Choose the silhouette that matches your weekend habits or narrow garage spaces.
              </p>
            </div>

            {/* Layout preference selection (allows choosing multiple or unique values) */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                {[
                  { key: "Small Hatch", label: "Agi Hatchback", desc: "Zippy, fits in any tight alley." },
                  { key: "SUV", label: "Family SUV", desc: "Elevated view, tons of load capacity." },
                  { key: "Family Wagon", label: "Sleek Sedan / Wagon", desc: "Slices through wind, quiet highway cruise." }
                ].map((item) => {
                  const selected = answers.layout.includes(item.key);
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        setAnswers(prev => ({
                          ...prev,
                          layout: selected ? prev.layout.filter(l => l !== item.key) : [...prev.layout, item.key]
                        }));
                      }}
                      className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        selected 
                          ? "border-[#dca243] bg-[#fcf9f2] text-[#1a2c3a] shadow-sm" 
                          : "border-[#e5e0d5] bg-white text-slate-700 hover:bg-[#fcfbfa]"
                      }`}
                    >
                      <span className="block font-bold text-xs uppercase text-[#478fa8] font-mono">SPECIFICATION STYLE</span>
                      <span className="block font-display font-bold text-sm sm:text-base text-[#1a2c3a] mt-1">{item.label}</span>
                      <span className="block text-xs text-slate-505 leading-tight mt-1 font-medium font-sans">{item.desc}</span>
                    </button>
                  );
                })}
              </div>

              {/* Towing Needs box */}
              <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] space-y-3 shadow-xs">
                <label className="text-xs font-mono font-bold uppercase tracking-widest text-[#478fa8] flex items-center gap-1.5">
                  🚜 DO YOU EVER TOW TRIPS OR TRAILERS?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: "none", label: "Zero Towing", desc: "Just standard luggage." },
                    { key: "light", label: "Light Trailer (<1t)", desc: "A couple of bikes." },
                    { key: "heavy", label: "Heavy Tow (>1.5t)", desc: "Boats, dual-axles." }
                  ].map((tow) => (
                    <button
                      key={tow.key}
                      onClick={() => setAnswers(prev => ({ ...prev, towNeed: tow.key as any }))}
                      className={`p-3.5 rounded-xl text-center text-xs font-bold transition border-2 cursor-pointer ${
                        answers.towNeed === tow.key
                          ? "border-[#dca243] bg-[#fcf9f2] text-slate-905 shadow-sm"
                          : "border-[#e5e0d5] bg-white text-slate-600 hover:border-[#478fa8] hover:bg-[#fcfbfa]"
                      }`}
                    >
                      <span className="block font-bold">{tow.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  handleNext();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full text-[#FAF5E8] font-bold py-3.5 rounded-2xl transition cursor-pointer ev-btn-primary"
              >
                Let's save my preferred body style ➔
              </button>
            </div>
          </motion.div>
        )}
             {/* STEP 3: MILEAGE & SOLAR JUICE (Refining typical commuter style) */}
        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6 max-w-xl mx-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-widest text-[#5D8B9B] bg-[#5D8B9B]/5 px-3.5 py-1.5 rounded-xl border border-[#5D8B9B]/20">
                Chapter 3 // How far shall we wander?
              </span>
              <button 
                onClick={handleBack} 
                className="ev-btn-ghost py-1.5 px-3.5 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" /> Back
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight text-left">
                Tell us about your daily driving path.
              </h3>
              <p className="text-sm text-slate-500 font-medium text-left">
                Average Australian urban commuters cover about 38 kilometres back and forth.
              </p>
            </div>

            <div className="space-y-5">
              
              {/* Daily Distance Slider (Slate-Teal - elegant and matches palette) */}
              <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] space-y-4 shadow-xs">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-mono text-xs font-bold text-[#478fa8]">ESTIMATED DAILY DRIVING</span>
                  <div className="flex items-center gap-1.5">
                    {/* Instant 10km Preset */}
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers(prev => ({ ...prev, dailyKm: 10 }));
                        if (onAnnualKmChange) onAnnualKmChange(10 * 300);
                      }}
                      className="text-[10px] font-bold px-2 py-1 rounded bg-[#cc6167]/15 hover:bg-[#cc6167]/25 text-[#1a2c3a] border border-[#cc6167]/20 transition cursor-pointer"
                      title="Set to precisely 10 km"
                    >
                      📍 Reset to 10 km
                    </button>
                    <span className="text-[#1a2c3a] font-mono font-bold text-sm bg-[#478fa8]/10 px-3 py-1 rounded-xl border border-[#478fa8]/20 shadow-xs flex items-center gap-1.5">
                      <input
                        type="number"
                        min="2"
                        max="500"
                        value={answers.dailyKm}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 2;
                          setAnswers(prev => ({ ...prev, dailyKm: val }));
                          if (onAnnualKmChange) onAnnualKmChange(val * 300);
                        }}
                        className="w-16 bg-white border border-[#478fa8]/40 text-[#1a2c3a] font-semibold px-2 py-0.5 rounded text-center text-xs focus:ring-1 focus:ring-[#478fa8] focus:outline-none"
                      />
                      km / day
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const val = Math.max(2, answers.dailyKm - 1);
                      setAnswers(prev => ({ ...prev, dailyKm: val }));
                      if (onAnnualKmChange) onAnnualKmChange(val * 300);
                    }}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold flex items-center justify-center cursor-pointer select-none transition text-sm"
                  >
                    -
                  </button>

                  <input
                    type="range"
                    min="2"
                    max="180"
                    step="1"
                    value={answers.dailyKm}
                    onChange={(e) => {
                      const kmVal = parseInt(e.target.value);
                      setAnswers(prev => ({ ...prev, dailyKm: kmVal }));
                      if (onAnnualKmChange) onAnnualKmChange(kmVal * 300); // Sync global annual parameter
                    }}
                    className="flex-1 h-2 bg-slate-205 rounded-lg appearance-none cursor-pointer accent-[#1a2c3a] focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      const val = Math.min(180, answers.dailyKm + 1);
                      setAnswers(prev => ({ ...prev, dailyKm: val }));
                      if (onAnnualKmChange) onAnnualKmChange(val * 300);
                    }}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold flex items-center justify-center cursor-pointer select-none transition text-sm"
                  >
                    +
                  </button>
                </div>

                <div className="flex justify-between text-[11px] text-slate-400 font-semibold uppercase pt-1 font-mono">
                  <span>School run (10km)</span>
                  <span>Average commute (38km)</span>
                  <span>State pilot (180km)</span>
                </div>
              </div>

              {/* Home Power Setup */}
              <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] space-y-3 shadow-xs">
                <div className="flex justify-between items-center font-sans">
                  <div>
                    <span className="block text-xs font-mono font-bold uppercase tracking-widest text-[#478fa8]">☀️ ROOFTOP SOLAR SYSTEM</span>
                    <span className="block text-xs text-slate-600 leading-tight mt-0.5">Sync charging when panels actively convert daylight sunshine.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={answers.hasSolar}
                    onChange={(e) => setAnswers(prev => ({ ...prev, hasSolar: e.target.checked }))}
                    className="w-5 h-5 rounded border border-[#e5e0d5] text-[#478fa8] focus:ring-[#478fa8] cursor-pointer accent-[#1a2c3a]"
                  />
                </div>
                {answers.hasSolar && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="p-4 rounded-xl text-xs font-semibold leading-relaxed bg-[#fcf9f2]/70 border border-[#dca243]/60 text-amber-800 shadow-3xs"
                  >
                    🎉 High efficiency! Your solar fuel cost drops to an estimated 6c per kWh feed-in value instead of grid averages.
                  </motion.div>
                )}
              </div>

              {/* Parking Spot */}
              <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] space-y-2 shadow-xs">
                <label className="text-xs font-mono font-bold uppercase tracking-widest text-[#478fa8]">🅿️ TYPICAL DAILY PARKING ARRANGEMENTS</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: "garage", label: "Private Garage", desc: "Easy wall charger" },
                    { key: "street", label: "Street Lane", desc: "Public cables" },
                    { key: "shared", label: "Office Carpark", desc: "Workplace plug" }
                  ].map((parking) => (
                    <button
                      key={parking.key}
                      onClick={() => setAnswers(prev => ({ ...prev, parking: parking.key as any }))}
                      className={`p-3 rounded-xl text-center text-xs font-bold transition border-2 cursor-pointer ${
                        answers.parking === parking.key
                          ? "border-[#dca243] bg-[#fcf9f2] text-slate-905 shadow-sm"
                          : "border-[#e5e0d5] bg-white text-slate-600 hover:border-[#478fa8] hover:bg-[#fcfbfa]"
                      }`}
                    >
                      {parking.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  handleNext();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full text-[#FAF5E8] font-bold py-3.5 rounded-2xl transition cursor-pointer ev-btn-primary"
              >
                Let's choose our favorite brands ➔
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 4: INTRODUCING SUBJECTIVE EXCLUSIONS */}
        {step === 4 && (
          <motion.div
            key="step-4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6 max-w-xl mx-auto text-left"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-widest text-[#5D8B9B] bg-[#5D8B9B]/5 px-3.5 py-1.5 rounded-xl border border-[#5D8B9B]/20">
                Chapter 4 // Vehicles we’d rather skip
              </span>
              <button 
                onClick={handleBack} 
                className="ev-btn-ghost py-1.5 px-3.5 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" /> Back
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight">
                Have any models or brands you'd prefer to avoid?
              </h3>
              <p className="text-sm text-slate-500 font-medium font-sans">
                Whether it is styling preferences, brand experiences, or specific layout choices, subjective preferences are completely valid. Check any models or brands to exclude them, and we won't let them crawl into your recommended matches.
              </p>
            </div>

            {/* Quick action buttons for common exclusions */}
            <div className="space-y-4 font-sans">
              <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] space-y-3 shadow-xs">
                <span className="block text-xs font-mono font-bold text-[#478fa8] uppercase tracking-widest">
                  🚫 QUICK BRAND-LEVEL EXCLUSIONS
                </span>
                
                <div className="flex flex-wrap gap-2">
                  {["BYD", "Tesla", "MG", "Zeekr", "Kia", "Hyundai", "GAC"].map(b => {
                    const linkedCars = catalog.filter(c => {
                      const brandLow = c.brand.toLowerCase();
                      const bLow = b.toLowerCase();
                      return brandLow === bLow || brandLow.includes(bLow) || (bLow === "gac" && brandLow.includes("aion"));
                    });
                    const allBlocked = linkedCars.every(c => blockedIds.includes(c.id)) && linkedCars.length > 0;
                    return (
                      <button
                        key={b}
                        onClick={() => {
                          const carIds = linkedCars.map(c => c.id);
                          if (allBlocked) {
                            // Unblock all representing this brand
                            setBlockedIds(prev => prev.filter(id => !carIds.includes(id)));
                          } else {
                            // Block all representing this brand
                            setBlockedIds(prev => Array.from(new Set([...prev, ...carIds])));
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-mono font-bold border-2 transition cursor-pointer ${
                          allBlocked 
                            ? "bg-[#cc6167]/10 text-[#cc6167] border-[#cc6167]/30 shadow-xs" 
                            : "bg-white text-slate-800 border-[#e5e0d5] hover:border-[#1a2c3a] hover:bg-slate-50"
                        }`}
                      >
                        {allBlocked ? `✕ Excluded ${b}` : `Exclude ${b}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact model fine-tuning */}
              <div className="bg-white p-5 rounded-2xl border border-[#e5e0d5] space-y-3 shadow-xs">
                <span className="block text-xs font-mono font-bold text-[#478fa8] uppercase tracking-widest">
                  🎯 INDIVIDUAL MODEL SELECTION
                </span>
                <div className="max-h-48 overflow-y-auto w-full scrollbar-none space-y-1.5 pr-2 font-mono">
                  {catalog.map(ev => {
                    const isBanned = blockedIds.includes(ev.id);
                    return (
                      <div
                        key={ev.id}
                        onClick={() => toggleBlockCarId(ev.id)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer select-none transition ${
                          isBanned 
                            ? "bg-[#cc6167]/5 border-[#cc6167]/20 text-slate-800 shadow-xs" 
                            : "bg-[#fcfbfa] border-[#eae5db] hover:border-[#478fa8] text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        <div className="font-sans text-left">
                          <span className="font-bold text-xs">{ev.brand} {ev.model}</span>
                          <span className="text-xs text-slate-500 block font-bold leading-tight">{ev.trim} Edition ({ev.bodyType})</span>
                        </div>
                        <div className={`px-2.5 py-1 rounded text-xs font-bold uppercase text-center ml-2 border transition ${
                          isBanned ? "bg-[#cc6167]/10 text-[#cc6167] border-[#cc6167]/30" : "bg-white text-slate-500 border-[#eae5db]"
                        }`}>
                          {isBanned ? "EXCLUDED" : "AVAILABLE"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {blockedIds.length > 0 && (
                <div className="text-center text-xs text-[#cc6167] font-bold bg-[#cc6167]/5 p-3 rounded-xl border border-[#cc6167]/25 shadow-xs">
                  ⚠️ Currently filtering out {blockedIds.length} custom excluded vehicles from recommendations.
                </div>
              )}
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  handleNext();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full text-[#FAF5E8] font-sans font-bold text-base py-4 rounded-2xl shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5 ev-btn-primary"
              >
                Tweak my preferences next ➔
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 5: DECISION SYSTEM BIAS WEIGHTS */}
        {step === 5 && (
          <motion.div
            key="step-5-bias"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6 max-w-xl mx-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-widest text-[#5D8B9B] bg-[#5D8B9B]/5 px-3.5 py-1.5 rounded-xl border border-[#5D8B9B]/20">
                Chapter 5 // What matters most to you?
              </span>
              <button 
                onClick={handleBack} 
                className="ev-btn-ghost py-1.5 px-3.5 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" /> Back
              </button>
            </div>

            <div className="space-y-2 text-left">
              <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight">
                Set your preferences
              </h3>
              <p className="text-sm text-slate-500 font-medium font-sans">
                Simply wiggle the sliders up or down to tell us what matters most to you, and watch the list update!
              </p>
            </div>

            <div className="bg-[#fcfbfa] border border-[#e5e0d5] shadow-xs rounded-3xl p-5 md:p-6 space-y-4 text-left">
              {[
                { label: "🛡️ Safety System Weight", val: safetyWeight, set: setSafetyWeight, desc: "Values active system support, ANCAP crash testing, and collision-avoidance." },
                { label: "🔋 Cruising Range Weight", val: rangeWeight, set: setRangeWeight, desc: "Favors long WLTP-rated battery capacities & extended country driving bounds." },
                { label: "🏷️ Affordability & Price Weight", val: priceWeight, set: setPriceWeight, desc: "Focuses on lower capital layout, cheaper driveaway lids, & exemptions." },
                { label: "⚡ DC Highway Charge Speed Weight", val: chargingWeight, set: setChargingWeight, desc: "Favors faster peak DC profiles (max power and lower 10-80% times)." },
                { label: "📦 Cargo & Passenger Room Weight", val: spaceWeight, set: setSpaceWeight, desc: "Prioritizes high-utility SUV body builds, row seats, and luggage space." },
                { label: "🌟 Long-Term Brand Reputation", val: reputationWeight, set: setReputationWeight, desc: "Emphasizes historic build-quality indexes, warranty backing, and reliability." },
                { label: "🌱 ESG & Energy Efficiency Weight", val: esgWeight, set: setEsgWeight, desc: "Favors low Wh/km power utilization stats & low manufacturing carbon foot." }
              ].map((p, idx) => (
                <div key={idx} className="space-y-2 pb-3.5 border-b border-[#e5e0d5] last:border-0 last:pb-0">
                  <div className="flex justify-between items-center text-xs">
                    <div className="space-y-0.5 pr-2">
                      <span className="font-bold text-[#1a2c3a]">{p.label}</span>
                      <p className="text-[10px] text-slate-400 font-medium font-sans leading-tight">{p.desc}</p>
                    </div>
                    <span className="bg-[#1a2c3a]/10 text-[#1a2c3a] text-xs font-mono font-bold px-2 py-0.5 rounded-lg select-none shrink-0">
                      {p.val} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={p.val}
                    onChange={(e) => {
                      if (p.set) p.set(parseInt(e.target.value));
                    }}
                    className="w-full h-1.5 bg-slate-200 rounded appearance-none cursor-pointer accent-[#1a2c3a]"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  const scored = getWizardRecommendations({
                    ...answers,
                    safetyWeight,
                    rangeWeight,
                    priceWeight,
                    chargingWeight,
                    spaceWeight,
                    reputationWeight,
                    esgWeight
                  }, filteredCatalog);
                  if (onGenerateRecommendations) {
                    onGenerateRecommendations(scored.map(s => s.ev));
                  }
                  handleNext();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full text-base py-4 rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5 font-bold ev-btn-accent shadow-lg"
              >
                Match my favorites now! ➔
              </button>
            </div>
          </motion.div>
        )}

             {/* STEP 6: MATCHED RECOMMENDATIONS DESK VIEW */}
        {step === 6 && (
          <motion.div
            key="step-5"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6 text-left"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#e5e0d5] pb-5">
              <div>
                <span className="text-xs font-mono font-bold tracking-widest text-[#478fa8] bg-[#478fa8]/5 px-3.5 py-1.5 rounded-xl border border-[#478fa8]/20">
                  RECOMMENDATIONS SUMMARY
                </span>
                <h3 className="text-2xl mt-2 sm:text-3xl font-display font-medium text-[#1a2c3a] tracking-tight">Tweak your selection</h3>
                <p className="text-sm text-slate-500 font-medium">
                  Here are your matched cards! Tap the cross next to any vehicle to hide it, and the next best option will instantly hop into its place.
                </p>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {/* Diversify Brands Toggle */}
                <label className="inline-flex items-center gap-2 bg-white border border-[#e5e0d5] hover:border-[#1a2c3a] px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-705 cursor-pointer select-none transition shadow-xs">
                  <input
                    type="checkbox"
                    checked={diversifyBrands}
                    onChange={(e) => setDiversifyBrands(e.target.checked)}
                    className="rounded border-[#e5e0d5] text-[#1a2c3a] focus:ring-[#1a2c3a] w-4 h-4 cursor-pointer accent-[#1a2c3a]"
                  />
                  <span>Diverse Brands (Max 1 per brand)</span>
                </label>

                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 bg-white border border-[#e5e0d5] hover:bg-[#fcfbfa] text-slate-755 px-4 py-2.5 rounded-xl text-xs font-bold font-mono transition cursor-pointer shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#cc6167]" />
                  START FRESH
                </button>
              </div>
            </div>

            {/* ADVANCED RECOMMENDATION OVERRIDE SLIDERS */}
            <div className="bg-[#fcfbfa] border border-[#e5e0d5] shadow-xs rounded-3xl p-5 md:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-left relative overflow-hidden" id="wizard-desk-override-filters">
              
              {/* Max Budget Limit Slider with Preset Controls */}
              <div className="space-y-3.5">
                <div className="flex justify-between items-center gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono tracking-wider font-extrabold uppercase text-[#478fa8] flex items-center gap-1.5">
                      💵 STEP-BY-STEP BUDGET OVERRIDE
                    </span>
                    <h4 className="text-sm font-sans font-bold text-[#1a2c3a] tracking-tight">Set how much you want to spend</h4>
                    <p className="text-xs text-slate-500 font-medium font-sans">
                      Hides all cars exceeding this driveaway price limit.
                    </p>
                  </div>
                  {answers.maxPriceOverride !== undefined && answers.maxPriceOverride < 160000 ? (
                    <span className="bg-[#dca243]/10 text-[#cb9234] text-xs font-bold font-mono px-3 py-1 rounded-full border border-[#dca243]/20 shadow-xs shrink-0 self-start">
                      &lt; ${answers.maxPriceOverride.toLocaleString()} AUD
                    </span>
                  ) : (
                    <span className="bg-slate-100 text-slate-500 text-xs font-bold font-mono px-3 py-1 rounded-full border border-slate-200/60 shadow-xs shrink-0 self-start">
                      unrestricted
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min={30000}
                    max={160000}
                    step={2500}
                    value={answers.maxPriceOverride ?? 160000}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setAnswers(prev => ({
                        ...prev,
                        maxPriceOverride: val >= 160000 ? undefined : val
                      }));
                    }}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#1a2c3a] focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold select-none font-sans">
                    <span>$30k driveaway</span>
                    <span>$60k</span>
                    <span>$90k</span>
                    <span>$120k</span>
                    <span>No Limit</span>
                  </div>
                </div>

                {/* Preset badges for super fast click overrides */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold font-mono uppercase tracking-wider text-slate-400">Presets:</span>
                  {[
                    { label: "Under 35K", val: 35000 },
                    { label: "Under 45K", val: 45000 },
                    { label: "Under 60K", val: 60000 },
                    { label: "Under 85K", val: 85000 }
                  ].map(pre => (
                    <button
                      key={pre.label}
                      type="button"
                      onClick={() => {
                        setAnswers(prev => ({ ...prev, maxPriceOverride: pre.val }));
                      }}
                      className={`px-3 py-1.5 text-xs font-bold font-mono rounded-lg border-2 transition-all cursor-pointer ${
                        answers.maxPriceOverride === pre.val
                          ? "bg-[#1a2c3a] border-[#1a2c3a] text-white shadow-xs font-black"
                          : "bg-white border-[#e5e0d5] text-slate-650 hover:bg-[#fcfbfa] hover:border-[#1a2c3a]"
                      }`}
                    >
                      {pre.label}
                    </button>
                  ))}
                  {answers.maxPriceOverride !== undefined && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers(prev => ({ ...prev, maxPriceOverride: undefined }));
                      }}
                      className="px-2 py-0.5 text-xs font-bold font-mono rounded bg-red-100/10 border border-[#cc6167]/30 text-[#cc6167] hover:bg-[#cc6167]/10 cursor-pointer transition"
                    >
                      reset
                    </button>
                  )}
                </div>
              </div>

              {/* Min Driving Range Limit Slider with presets */}
              <div className="space-y-3.5 md:border-l md:border-[#e5e0d5] md:pl-6">
                <div className="flex justify-between items-center gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono tracking-wider font-extrabold uppercase text-[#478fa8] flex items-center gap-1.5">
                      ⚡ MINIMUM WLTP ELECTROMOTIVE RANGE
                    </span>
                    <h4 className="text-sm font-sans font-bold text-[#1a2c3a] tracking-tight">Set the minimum driving range I need</h4>
                    <p className="text-xs text-slate-500 font-medium font-sans">
                      Hides all models below this lab-certified km limit.
                    </p>
                  </div>
                  {answers.minRangeOverride !== undefined && answers.minRangeOverride > 150 ? (
                    <span className="bg-[#478fa8]/10 text-[#2f6376] text-xs font-bold font-mono px-3 py-1 rounded-full border border-[#478fa8]/20 shadow-xs shrink-0 self-start">
                      &gt;= {answers.minRangeOverride} km
                    </span>
                  ) : (
                    <span className="bg-slate-100 text-slate-500 text-xs font-bold font-mono px-3 py-1 rounded-full border border-slate-200/60 shadow-xs shrink-0 self-start">
                      unrestricted
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min={150}
                    max={650}
                    step={10}
                    value={answers.minRangeOverride ?? 150}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setAnswers(prev => ({
                        ...prev,
                        minRangeOverride: val <= 150 ? undefined : val
                      }));
                    }}
                    className="w-full h-1.5 bg-slate-205 rounded-lg appearance-none cursor-pointer accent-[#1a2c3a] focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold select-none font-sans">
                    <span>Any (150km)</span>
                    <span>300 km</span>
                    <span>450 km</span>
                    <span>550 km</span>
                    <span>650 km</span>
                  </div>
                </div>

                {/* Preset badges for super fast click overrides */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold font-mono uppercase tracking-wider text-slate-400">Presets:</span>
                  {[
                    { label: "Any Range", val: 150 },
                    { label: "300+ km", val: 300 },
                    { label: "400+ km", val: 400 },
                    { label: "500+ km", val: 500 }
                  ].map(pre => (
                    <button
                      key={pre.label}
                      type="button"
                      onClick={() => {
                        setAnswers(prev => ({ ...prev, minRangeOverride: pre.val <= 150 ? undefined : pre.val }));
                      }}
                      className={`px-3 py-1.5 text-xs font-bold font-mono rounded-lg border-2 transition-all cursor-pointer ${
                        (pre.val <= 150 && answers.minRangeOverride === undefined) || answers.minRangeOverride === pre.val
                          ? "bg-[#1a2c3a] border-[#1a2c3a] text-white shadow-xs font-black"
                          : "bg-white border-[#e5e0d5] text-slate-655 hover:bg-[#fcfbfa] hover:border-[#1a2c3a]"
                      }`}
                    >
                      {pre.label}
                    </button>
                  ))}
                  {answers.minRangeOverride !== undefined && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers(prev => ({ ...prev, minRangeOverride: undefined }));
                      }}
                      className="px-2 py-0.5 text-xs font-bold font-mono rounded bg-red-105 border border-red-200 text-red-650 hover:bg-red-100 cursor-pointer transition"
                    >
                      reset
                    </button>
                  )}
                </div>
              </div>
            </div>
                 {/* If zero matches exist due to excessive blocklist */}
            {matches.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-[#e5e0d5] space-y-6 shadow-xs font-sans">
                <AlertTriangle className="w-16 h-16 text-[#dca243] mx-auto" />
                <div className="space-y-2">
                  <h4 className="text-xl font-bold text-[#1a2c3a]">Oops, total blockout active!</h4>
                  <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed font-semibold">
                    You have subjectively banned all vehicles matching this specific price tier or layout class. Let's restore match potential.
                  </p>
                </div>
                <button
                  onClick={() => setBlockedIds([])}
                  className="bg-[#3F5E4D] hover:bg-[#4E735F] text-white border border-[#2C3C31] font-bold px-6 py-3 rounded-xl text-xs cursor-pointer shadow-xs transition"
                >
                  Clear Subjective Blocklist Purge
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans">
                
                {/* GOLD CHAMPION (MAIN ADVISER CARD) */}
                <div className={`lg:col-span-7 bg-white border-2 ${promotedVehicleId === topMatch.ev.id ? 'border-emerald-500' : 'border-[#3F5E4D]'} rounded-3xl p-6 space-y-6 relative overflow-hidden flex flex-col justify-between shadow-sm`}>
                  <div className={`absolute top-0 right-0 ${promotedVehicleId === topMatch.ev.id ? 'bg-emerald-600 text-white' : 'bg-[#3F5E4D] text-white'} font-display font-bold text-[10px] px-4 py-1.5 uppercase rounded-bl-xl tracking-wider`}>
                    {promotedVehicleId === topMatch.ev.id ? "PROMOTED CHAMPION 👑" : topMatch.score >= 100 ? "Gold Match" : `${Math.max(10, Math.min(99, Math.round(topMatch.score)))}% Match`}
                  </div>

                  <div className="space-y-4 text-left">
                    <div>
                      {promotedVehicleId === topMatch.ev.id ? (
                        <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-emerald-600 flex items-center gap-1">★ CROWN HIGHLIGHTED BY USER</span>
                      ) : (
                        <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-[#478fa8]">★ RECOMMENDED MODEL MATCH</span>
                      )}
                      <h4 className="text-3xl font-display font-medium text-[#1a2c3a] mt-1 leading-none">{topMatch.ev.brand} {topMatch.ev.model}</h4>
                      <p className="text-sm text-slate-400 italic leading-tight mt-1">{topMatch.ev.trim} Edition ({topMatch.ev.bodyType})</p>
                    </div>

                    {promotedVehicleId === topMatch.ev.id && (
                      <div className="bg-emerald-50 text-emerald-850 text-xs font-semibold p-4 rounded-xl border border-emerald-250 flex flex-col gap-1">
                        <div className="font-bold flex items-center gap-1 text-emerald-900">
                          <span>👑 Preferred Vehicle Selection</span>
                        </div>
                        <div>
                          You have designated this electric vehicle as your preferred choice. It is now positioned as your primary vehicle for all cost, range, and subsidy comparisons.
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPromotedVehicleId(null);
                            setManualScoreBoosts({});
                          }}
                          className="text-[10.5px] font-mono text-emerald-700 hover:underline font-bold text-left mt-1 cursor-pointer"
                        >
                          ↩ Reset & Restore original recommended ranking
                        </button>
                      </div>
                    )}

                    {/* Specifications grid mini dials */}
                    <div className="grid grid-cols-3 gap-2 block font-mono text-center bg-[#fcfbfa] p-4 rounded-xl border border-[#e5e0d5]">
                      <div>
                        <span className="block text-[9px] text-[#478fa8] uppercase font-bold">RANGE</span>
                        <span className="block text-base font-bold text-[#1a2c3a]">{topMatch.ev.rangeWLTP} km</span>
                      </div>
                      <div className="border-x border-[#e5e0d5]">
                        <span className="block text-[9px] text-[#478fa8] uppercase font-bold">BATTERY</span>
                        <span className="block text-base font-bold text-[#1a2c3a]">{topMatch.ev.batteryCapacity} kWh</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-[9px] text-[#478fa8] uppercase font-bold">DRIVEAWAY {selectedState}</span>
                        <span className="block text-base font-bold text-[#1a2c3a]">${getCalculatedStateDriveaway(topMatch.ev, selectedState).toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Match Reasons in Plain empathetic prose using a relaxing warm rose-blush nuance */}
                    <div className="bg-[#cc6167]/5 p-5 rounded-2xl border-2 border-[#cc6167]/15 flex items-start gap-3.5 text-slate-850" id="wizard-ai-expert-box">
                      <div className="relative flex items-center justify-center shrink-0 w-8 h-8 select-none">
                        <svg viewBox="0 0 24 24" className="w-8 h-8 fill-[#cc6167] text-[#cc6167] filter drop-shadow-xs" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.787 1.4 8.168L12 18.896 4.666 22.845l1.4-8.168L.132 9.21l8.2-1.192L12 .587z" />
                        </svg>
                        <span className="absolute text-[8px] font-mono font-black text-white leading-none mt-0.5 uppercase">AI</span>
                      </div>
                      <div className="space-y-1 text-left font-sans">
                        <span className="block text-xs font-extrabold text-[#cc6167] uppercase tracking-wide">
                          ★ AI ASSISTANT CONCIERGE - WHY THIS FITS:
                        </span>
                        <ul className="space-y-1 text-xs text-slate-705 font-medium mt-1">
                          {topMatch.matchReasons.map((reason, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-[#cc6167] font-bold shrink-0">✓</span>
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Dynamic customizable action buttons */}
                    <div className="space-y-2 pt-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onSelectVehicle(topMatch.ev);
                          }}
                          className="flex-1 text-white py-3 rounded-xl font-bold cursor-pointer ev-btn-primary"
                        >
                          EXPLORE VEHICLE DETAILS
                        </button>
                        <button
                          onClick={() => toggleBlockCarId(topMatch.ev.id)}
                          title="Discard this option"
                          className="bg-[#cc6167]/10 hover:bg-[#cc6167]/20 border-2 border-[#cc6167]/25 text-[#cc6167] px-4 py-3 rounded-xl transition shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                        <button
                          onClick={() => onOpenConsultant && onOpenConsultant(`Can you review the pros and cons of the ${topMatch.ev.brand} ${topMatch.ev.model} for a commuter driving ${answers.dailyKm}km each day in ${selectedState}?`)}
                          className="p-3 bg-white hover:bg-[#fcfbfa] text-slate-750 rounded-xl border-2 border-[#e5e0d5] text-center cursor-pointer text-xs font-semibold"
                        >
                          💬 Help Me Decide
                        </button>
                        <button
                          onClick={() => onCompareVehicle(topMatch.ev)}
                          className="p-2.5 bg-[#478fa8]/10 hover:bg-[#478fa8]/20 text-[#214c5c] font-black border-2 border-[#478fa8]/15 rounded-xl text-center cursor-pointer text-xs font-semibold"
                        >
                          {compareList.some(v => v.id === topMatch.ev.id) ? "✓ In Compare List" : "➕ Queue for Compare"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* COMPATIBLE ALTERNATIVES */}
                <div className="lg:col-span-5 space-y-4 text-left">
                  <span className="block text-xs font-mono font-bold uppercase tracking-widest text-[#478fa8] pl-1">
                    🥈 COMPATIBLE ALTERNATIVES:
                  </span>
                  
                  {runnerUps.length === 0 ? (
                    <div className="p-8 bg-white rounded-3xl text-center border-2 border-dashed border-[#e5e0d5] text-sm text-slate-505">
                      No matching backup cars in this specific selection pool. Pure focus achieved!
                    </div>
                  ) : (
                    runnerUps.map((runRec) => (
                      <div
                        key={runRec.ev.id}
                        onClick={() => onSelectVehicle(runRec.ev)}
                        className="bg-white border-2 border-[#e5e0d5] rounded-3xl p-5 space-y-3 relative overflow-hidden hover:border-[#478fa8] hover:shadow-md transition cursor-pointer text-left"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <h5 className="font-display font-medium text-[#1a2c3a] text-sm sm:text-base leading-snug">
                              {runRec.ev.brand} {runRec.ev.model}
                            </h5>
                            <span className="text-xs text-slate-405 block italic leading-none">{runRec.ev.trim} ({runRec.ev.bodyType})</span>
                          </div>
                          
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[#478fa8] font-mono text-xs font-bold">
                              ${getCalculatedStateDriveaway(runRec.ev, selectedState).toLocaleString()}
                            </span>
                            
                            {/* Ban button for alternatives */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBlockCarId(runRec.ev.id);
                              }}
                              title="Discard this option"
                              className="text-slate-450 hover:text-[#cc6167] hover:bg-[#cc6167]/10 p-1.5 rounded transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs leading-relaxed text-slate-655 bg-[#fcfbfa] p-3 rounded-xl border border-[#e5e0d5] line-clamp-2 font-medium font-sans">
                          {runRec.matchReasons[0] || "Fits your designated segment and budget criteria beautifully."}
                        </div>

                        <div className="flex flex-wrap gap-2 items-center justify-between pt-2 border-t border-[#e5e0d5]/45 text-xs">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleElevateInRankings(runRec.ev.id);
                            }}
                            className="px-3 py-1.5 bg-[#3F5E4D]/10 hover:bg-[#3F5E4D]/20 text-[#3F5E4D] font-bold rounded-xl cursor-pointer transition flex items-center gap-1.5 select-none font-sans"
                            title="Elevate this model to the next step in the rankings"
                          >
                            <span>👑 Elevate in Rankings</span>
                          </button>

                          <div className="flex gap-2 items-center font-mono font-bold">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onSelectVehicle(runRec.ev);
                              }}
                              className="text-[#478fa8] hover:text-[#1a2c3a] cursor-pointer"
                            >
                              Explore &rarr;
                            </button>
                            <span className="text-slate-250">|</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onCompareVehicle(runRec.ev);
                              }}
                              className="text-[#dca243] hover:text-[#cd9234] cursor-pointer text-xs"
                            >
                              {compareList.some(v => v.id === runRec.ev.id) ? "Queued" : "Add Compare"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}

                  {/* Manually list other vehicles dropdown override */}
                  <div className="bg-[#fcfbfa] border-2 border-dashed border-[#3F5E4D]/30 rounded-3xl p-5 space-y-3.5 mt-2 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] uppercase font-mono font-extrabold text-[#3F5E4D] tracking-wider block">
                        👑 MANUALLY ELEVATE ANY VEHICLE (CROWN SELECTION)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium font-sans">
                      Want to buy a specific model not shown as recommended? Search any vehicle from the entire catalog of over <strong>{catalog.length}</strong> electric vehicles to instantly elevate/crown it to the top:
                    </p>

                    {/* Search filter input */}
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="🔍 Type brand or model to search (e.g. Tesla, BYD, GAC)..."
                        value={overrideSearchQuery}
                        onChange={(e) => setOverrideSearchQuery(e.target.value)}
                        className="w-full bg-white border-2 border-[#D5C2A5]/60 text-xs font-bold px-3 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-[#3F5E4D] font-sans"
                      />
                    </div>

                    {/* Filtered suggestions */}
                    {overrideSearchQuery.trim() !== "" && (
                      <div className="bg-white border border-[#D5C2A5]/45 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto shadow-inner">
                        {(() => {
                          const query = overrideSearchQuery.toLowerCase();
                          const filtered = catalog.filter(v => 
                            v.id !== topMatch?.ev.id && (
                              v.brand.toLowerCase().includes(query) ||
                              v.model.toLowerCase().includes(query) ||
                              (v.trim && v.trim.toLowerCase().includes(query))
                            )
                          );

                          if (filtered.length === 0) {
                            return <div className="p-3 text-xs text-slate-400 font-medium italic">No matching vehicles found. Try another brand or model!</div>;
                          }

                          return filtered.slice(0, 15).map(ev => (
                            <div key={ev.id} className="p-3 flex items-center justify-between hover:bg-slate-50 transition gap-2">
                              <div>
                                <span className="font-bold text-xs text-[#2F241D] block">{ev.brand} {ev.model}</span>
                                <span className="text-[10px] text-slate-400 font-mono block uppercase">{ev.trim} • MSRP: ${Math.round(ev.priceMSRP / 1000)}k</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPromotedVehicleId(ev.id);
                                  onSelectVehicle(ev);
                                  setOverrideSearchQuery(""); // clear search on select
                                }}
                                className="px-2.5 py-1.5 bg-[#3F5E4D] hover:bg-[#4E735F] text-white font-sans text-[10px] font-bold uppercase rounded-lg transition-all shrink-0 cursor-pointer"
                              >
                                Crown Match 👑
                              </button>
                            </div>
                          ));
                        })()}
                      </div>
                    )}

                    {/* Standard select element that responds to search query to stay updated but filters down if they type */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold font-mono text-slate-400 uppercase">Or browse entire alphabetical catalog:</span>
                      <select
                        value={promotedVehicleId || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            setPromotedVehicleId(val);
                            const found = catalog.find(x => x.id === val);
                            if (found) {
                              onSelectVehicle(found);
                            }
                          } else {
                            setPromotedVehicleId(null);
                          }
                        }}
                        className="w-full bg-white border-2 border-slate-200 text-xs font-bold px-3 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-[#3F5E4D] font-sans cursor-pointer"
                      >
                        <option value="">-- Select custom vehicle to lift to top --</option>
                        {catalog
                          .filter(v => v.id !== topMatch?.ev.id)
                          .sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model))
                          .map(ev => (
                            <option key={ev.id} value={ev.id}>
                              {ev.brand} {ev.model} {ev.trim} (MSRP: ${Math.round(ev.priceMSRP / 1000)}k)
                            </option>
                          ))
                        }
                      </select>
                    </div>

                    {promotedVehicleId && (
                      <div className="flex justify-between items-center pt-1.5 border-t border-[#D5C2A5]/25">
                        <span className="text-[10.5px] font-sans text-slate-600 font-bold">
                          👑 Active Crown Override: <strong className="text-[#3F5E4D]">{catalog.find(v => v.id === promotedVehicleId)?.brand} {catalog.find(v => v.id === promotedVehicleId)?.model}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPromotedVehicleId(null);
                            setManualScoreBoosts({});
                          }}
                          className="text-[10.5px] font-mono text-rose-600 hover:underline font-extrabold cursor-pointer"
                        >
                          ↩ Reset to recommended
                        </button>
                      </div>
                    )}
                  </div>

                  {blockedIds.length > 0 && (
                    <div className="bg-white border-2 border-[#e5e0d5] rounded-3xl p-5 space-y-3 mt-2 shadow-sm">
                      <div className="flex justify-between items-center">
                        <span className="block text-xs font-mono font-bold uppercase tracking-widest text-[#1a2c3a]">
                          🚫 DISCARDED OPTIONS ({blockedIds.length})
                        </span>
                        <button
                          onClick={() => setBlockedIds([])}
                          className="text-xs text-[#cc6167] hover:underline font-mono uppercase cursor-pointer font-bold"
                        >
                          Clear All
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 leading-normal font-semibold font-sans">
                        Forgot why you binned one? Click any choice below to put it right back in the running!
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {blockedIds.map(id => {
                          const car = catalog.find(x => x.id === id);
                          if (!car) return null;
                          return (
                            <button
                              key={id}
                              onClick={() => toggleBlockCarId(id)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#cc6167]/5 border border-[#cc6167]/20 hover:border-[#1a2c3a] hover:bg-[#1a2c3a]/5 text-[#cc6167] hover:text-[#1a2c3a] text-xs font-bold transition flex items-center gap-1 cursor-pointer font-sans"
                              title="Click to restore"
                            >
                              <span>＋ Restore {car.brand} {car.model}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* LIVE TOP 4 RANKING SUMMARY & COMPARISON MATRIX */}
                {processedMatches.length > 0 && (
                  <div className="lg:col-span-12 mt-8 bg-white border border-[#e5e0d5] rounded-3xl p-6 shadow-sm font-sans text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
                      <div>
                        <h4 className="text-lg font-extrabold text-[#1a2c3a] tracking-tight flex items-center gap-2">
                          <span>🥇 Top 4 Model Comparison Matrix</span>
                          <span className="text-[10px] bg-amber-100 text-amber-850 font-black px-2 py-0.5 rounded-full border border-amber-200">LIVE RANKING SUMMARY</span>
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 font-medium">
                          Side-by-side technical review of your top matched choices. Click any row to inspect deep specifications and reveal the details spotlight.
                        </p>
                      </div>
                      {Object.keys(manualScoreBoosts).length > 0 && (
                        <button
                          onClick={() => setManualScoreBoosts({})}
                          className="text-xs font-mono font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          ↩ Reset Manual Elevations
                        </button>
                      )}
                    </div>

                    <div className="overflow-x-auto rounded-2xl border border-slate-100 shadow-2xs bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 font-mono text-[10px] font-bold uppercase tracking-wider border-b border-slate-100">
                            <th className="py-3 px-4">Place / Rank</th>
                            <th className="py-3 px-4">Vehicle Model</th>
                            <th className="py-3 px-4">Match Score</th>
                            <th className="py-3 px-4 text-right">Est. Driveaway ({selectedState})</th>
                            <th className="py-3 px-4 text-right">Range (WLTP)</th>
                            <th className="py-3 px-4 text-right">Battery Size</th>
                            <th className="py-3 px-4">Drivetrain</th>
                            <th className="py-3 px-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {processedMatches.slice(0, showAllRankings ? processedMatches.length : 4).map((m, idx) => {
                            const rankLabel = ["1st - Gold", "2nd - Silver", "3rd - Bronze", "4th"][idx] || `${idx + 1}th`;
                            const rankBadgeColor = [
                              "bg-amber-50 text-amber-800 border-amber-200 font-black",
                              "bg-slate-100 text-slate-800 border-slate-300 font-extrabold",
                              "bg-orange-50 text-orange-800 border-orange-200 font-bold",
                              "bg-slate-50 text-slate-600 border-slate-200"
                            ][idx] || "bg-slate-50 text-slate-500";

                            const isCompared = compareList.some(item => item.id === m.ev.id);

                            return (
                              <tr 
                                key={m.ev.id}
                                onClick={() => onSelectVehicle(m.ev)}
                                className="hover:bg-sky-50/40 transition cursor-pointer"
                              >
                                {/* Rank Badge */}
                                <td className="py-3 px-4 font-mono">
                                  <span className={`inline-block px-2.5 py-0.5 rounded-lg border text-[9.5px] tracking-wider uppercase ${rankBadgeColor}`}>
                                    {rankLabel}
                                  </span>
                                </td>
                                {/* Brand + Model */}
                                <td className="py-3 px-4 font-sans font-extrabold text-slate-900">
                                  <div className="flex flex-col">
                                    <span>{m.ev.brand} {m.ev.model}</span>
                                    <span className="text-[10px] text-slate-405 font-normal italic">{m.ev.trim}</span>
                                  </div>
                                </td>
                                {/* Match Score */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-md text-[10px]">
                                      {Math.max(10, Math.min(100, Math.round(m.score)))}% Fit
                                    </span>
                                    {(manualScoreBoosts[m.ev.id] || 0) > 0 && (
                                      <span className="text-[9px] text-amber-600 font-bold uppercase tracking-wider flex items-center" title="User Elevated Rank">
                                        👑 Elevated
                                      </span>
                                    )}
                                  </div>
                                </td>
                                {/* Est Driveaway */}
                                <td className="py-3 px-4 text-right font-mono font-bold text-slate-950">
                                  ${getCalculatedStateDriveaway(m.ev, selectedState).toLocaleString()}
                                </td>
                                {/* Range (WLTP) */}
                                <td className="py-3 px-4 text-right font-mono text-slate-700">
                                  {m.ev.rangeWLTP || m.ev.rangeEst || "N/A"} km
                                </td>
                                {/* Battery size */}
                                <td className="py-3 px-4 text-right font-mono text-slate-700">
                                  {m.ev.batteryCapacity || "N/A"} kWh
                                </td>
                                {/* Drivetrain */}
                                <td className="py-3 px-4 font-sans text-slate-500 uppercase font-bold text-[10px]">
                                  {m.ev.drivetrain || "N/A"}
                                </td>
                                {/* Actions */}
                                <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center justify-center gap-2">
                                    {idx > 0 && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleElevateInRankings(m.ev.id);
                                        }}
                                        className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-[9px] font-bold uppercase tracking-wider cursor-pointer"
                                        title="Elevate this model to the next step"
                                      >
                                        ▲ Elevate
                                      </button>
                                    )}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onCompareVehicle(m.ev);
                                      }}
                                      className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider cursor-pointer border ${
                                        isCompared 
                                          ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200" 
                                          : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                                      }`}
                                    >
                                      {isCompared ? "Remove" : "Add Compare"}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {processedMatches.length > 4 && (
                      <div className="flex justify-center mt-4">
                        <button
                          type="button"
                          onClick={() => setShowAllRankings(!showAllRankings)}
                          className="px-5 py-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-2"
                        >
                          {showAllRankings ? "▲ Collapse Rankings (Show Top 4)" : `▼ Expand Rankings (Show All ${processedMatches.length} Matching Models)`}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* NEXT SECTION NAVIGATION BOX BEFORE CATALOGUE */}
                <div className="lg:col-span-12 mt-8 bg-[#fcf9f2] border border-[#e5dcb8] rounded-3xl p-6 shadow-sm font-sans text-left">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                    <div className="space-y-1.5 max-w-2xl">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#cd9234] flex items-center gap-1.5">
                        👉 SUGGESTED ACTION AFTER THE QUIZ
                      </span>
                      <h4 className="text-base font-extrabold text-[#1a2c3a] tracking-tight">
                        Ready to compare specs, savings, and charging ranges?
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                        You have matched your ideal vehicles! Click below to proceed to the next section to configure side-by-side spec sheets, calculate detailed TCO savings, and explore incentives. Or, browse the <strong>Model Catalogue</strong> below to consider other brands or trims you might want to add to your comparison queue.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (isOnboarding && onCompleteOnboarding) {
                          onCompleteOnboarding();
                        } else if (onNavigateToCompare) {
                          onNavigateToCompare();
                        }
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="w-full md:w-auto px-6 py-3.5 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <span>
                        {activePersona === "owner"
                          ? "Proceed to Extend Battery Lifespan ➔"
                          : activePersona === "fleet"
                          ? "Proceed to Depot Design ➔"
                          : "Proceed to Step 2: Compare Specs ➔"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* UNIFIED FULL-WIDTH CATALOGUE INTEGRATION */}
                <div className="lg:col-span-12 mt-8">
                  <CatalogueModule
                    catalog={catalog}
                    setCatalog={setCatalog}
                    selectedState={selectedState}
                    compareList={compareList}
                    toggleCompare={(ev) => onCompareVehicle(ev)}
                    selectVehicle={(ev) => onSelectVehicle(ev)}
                    selectedVehicle={selectedVehicle}
                    renderCarPattern={renderCarPattern}
                    powerTariff={powerTariff}
                    petrolPrice={petrolPrice}
                    inline={true}
                    readOnly={true}
                  />
                </div>

                {isOnboarding && onCompleteOnboarding && (
                  <div className="lg:col-span-12 mt-6 pt-6 border-t border-[#e5e0d5] text-center font-sans">
                    <div className="max-w-xl mx-auto space-y-4">
                      <p className="text-xs text-slate-500 font-bold leading-relaxed px-4">
                        🎉 Excellent choices! Your personalized match profile is fully compiled. Click below to confirm these preferences and open the finished EV advisory portal.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onCompleteOnboarding();
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full text-[#FAF5E8] font-sans text-xs font-bold uppercase tracking-widest cursor-pointer shadow-md transition duration-155 active:scale-[0.98] flex items-center justify-center gap-2 ev-btn-primary py-4 rounded-xl hover:translate-y-[-1px] hover:shadow-lg"
                        id="onboarding-complete-confirm-btn"
                      >
                        <span>
                          {activePersona === "owner"
                            ? "⚡ Proceed to Step 2: Extend Battery Lifespan ➔"
                            : activePersona === "fleet"
                            ? "⚡ Proceed to Step 2: Depot Design ➔"
                            : "⚡ Proceed to Step 2: Compare Favourites & Specs ➔"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {!isOnboarding && onNavigateToCompare && (
                  <div className="lg:col-span-12 mt-6 pt-6 border-t border-[#e5e0d5] text-center font-sans">
                    <div className="max-w-xl mx-auto space-y-4">
                      <p className="text-xs text-slate-500 font-bold leading-relaxed px-4">
                        🎉 Preferences updated! You are currently in the Interactive Electric Vehicle Guide. Click below to proceed to the comparison sheets and cost estimators.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateToCompare();
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full text-[#FAF5E8] font-sans text-xs font-bold uppercase tracking-widest cursor-pointer shadow-md transition duration-155 active:scale-[0.98] flex items-center justify-center gap-2 bg-[#3F5E4D] hover:bg-[#4E735F] border border-[#2C3C31] py-4 rounded-xl hover:translate-y-[-1px] hover:shadow-lg"
                        id="wizard-complete-compare-btn"
                      >
                        <span>
                          {activePersona === "owner"
                            ? "⚡ Proceed to Step 2: Extend Battery Lifespan ➔"
                            : activePersona === "fleet"
                            ? "⚡ Proceed to Step 2: Depot Design ➔"
                            : "⚡ Proceed to Step 2: Compare Favourites & Specs ➔"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
