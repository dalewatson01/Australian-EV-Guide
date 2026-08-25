import React, { useState } from "react";
import { ChevronRight, Star, Key, CheckCircle, AlertCircle, ShieldAlert } from "lucide-react";
import { evCatalog } from "../evData";

interface Feedback {
  name: string;
  role: string;
  location: string;
  rating: number;
  comment: string;
  date: string;
}

interface ShopViewProps {
  activeAppLicense: "Free" | "Pro" | "Fleet" | "Planner";
  activeLicenseKey: string;
  onLaunchDecisionSuite: () => void;
  onLaunchTourPlanner?: () => void;
  onViewFeatureGuide: () => void;
  onBuyLicense: (product: any) => void;
  feedbacks: Feedback[];
  onAddFeedback: (name: string, role: string, location: string, rating: number, comment: string) => void;
  onActivateLicenseKey: (key: string) => { success: boolean; message: string };
}

export const SHOP_PRODUCTS = [
  {
    id: "license-sandbox",
    title: "Standard Sandbox Pass",
    type: "accessory" as const,
    price: "Free",
    badge: "Free Starter Tier",
    description: "Access to the National Policy Ledger, the basic Electric vehicle catalogue, and initial Matchmaking Quiz suggestions. Perfect for everyday drivers beginning their electric transition.",
    specs: ["National Policy Ledger Lookup", "Personal Matchmaking Suggestions", "Static Catalogue Comparison", "Access to Community Support"],
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: "license-planner",
    title: "Electric Vehicle Travel Planner License",
    type: "accessory" as const,
    price: "$19",
    badge: "For Roadtrippers & Travelers",
    description: "Unlocks the complete Electric Vehicle Travel Planner. Simulates real-world Australian highway segments, grade topography energy draw, headwinds, cabin AC load, and custom charging stop sequencing.",
    specs: ["Australian Highway Charging Network", "Multi-Stop Waypoint Destination Planner", "Wind, Temperature & Payload Modifiers", "Printable Travel Itinerary Reports"],
    image: "/src/assets/images/australia_ev_map_1783993189273.jpg"
  },
  {
    id: "license-pro",
    title: "Solo Buyer & Owner Pro License",
    type: "accessory" as const,
    price: "$29",
    badge: "Full Access Pass",
    description: "Unlocks the full interactive Electric vehicle catalogue (all premium models), 10-year fuel/FBT tax calculation models, household solar tariff overrides, and offline high-fidelity savings PDF exports.",
    specs: ["Full Interactive Catalogue (All Models)", "10-Year Fuel/FBT Savings Engine", "Offline Savings Audit PDF Exports", "Custom Solar Tariff Overrides"],
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: "license-fleet",
    title: "Enterprise Fleet Master License",
    type: "accessory" as const,
    price: "$119",
    badge: "Lifetime Access",
    description: "Designed for corporate fleets, municipal managers, and dealerships. Includes bulk side-by-side comparison CSV exports, custom depot substation infrastructure sizing, and Priority Regional Support.",
    specs: ["Commercial Fleet Profile Conversions", "Depot Charging Station Sizing", "Priority Dealer Placement Support", "Bespoke Multi-Region CSV Data"],
    image: "/src/assets/images/generic_ev_fleet_1783993843458.jpg"
  }
];

export default function ShopView({
  activeAppLicense,
  activeLicenseKey,
  onLaunchDecisionSuite,
  onLaunchTourPlanner,
  onViewFeatureGuide,
  onBuyLicense,
  feedbacks,
  onAddFeedback,
  onActivateLicenseKey
}: ShopViewProps) {
  const [showFeatureGuidePage, setShowFeatureGuidePage] = useState(false);

  // Manual key activation states
  const [manualKeyInput, setManualKeyInput] = useState("");
  const [activationResult, setActivationResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleManualActivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = manualKeyInput.trim();
    if (!cleanKey) return;

    const result = onActivateLicenseKey(cleanKey);
    setActivationResult(result);
    if (result.success) {
      setManualKeyInput("");
      setTimeout(() => {
        setActivationResult(null);
      }, 7000);
    }
  };

  const renderFeatureGuidePage = () => {
    return (
      <div className="min-h-full bg-[#FAF5E8] text-[#2F241D] flex flex-col font-sans selection:bg-[#3F5E4D] selection:text-[#FAF5E8] py-12 px-6 sm:px-12" id="full-feature-guide-page">
        <div className="max-w-4xl mx-auto space-y-10">
          {/* Back Button */}
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => {
                setShowFeatureGuidePage(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="px-4 py-2 bg-white hover:bg-[#FAF5E8] text-[#2F241D] font-bold uppercase tracking-wider text-xs rounded-xl transition border-2 border-[#D5C2A5] flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              ← Back to Storefront
            </button>
          </div>

          <div className="space-y-4 text-center">
            <span className="text-[10px] uppercase font-mono tracking-widest text-[#3F5E4D] font-bold block">BUYER CONVERSION AUDIT</span>
            <h1 className="text-3xl sm:text-5xl font-black font-display text-[#2F241D] tracking-tight uppercase">
              Why would I buy this guide?
            </h1>
            <p className="text-xs sm:text-sm text-[#554A3E] font-sans leading-relaxed max-w-2xl mx-auto">
              Making the switch to an electric vehicle is one of the largest financial transitions of your life. This guide isn't a collection of static reviews—it is an independent, mathematically validated decision suite designed to protect your investment and save you thousands.
            </p>
            <div className="w-16 h-1 bg-[#3F5E4D] mx-auto rounded" />
          </div>

          {/* Substantive Content */}
          <div className="space-y-8 bg-white border-2 border-dashed border-[#D5C2A5] rounded-3xl p-6 sm:p-10 shadow-sm text-left">
            
            {/* Value Prop 1 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">💰</span>
                <h3 className="text-lg font-bold font-display uppercase tracking-tight text-[#2F241D]">
                  1. Protect Yourself from a $10,000 Battery Degradation Mistake
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#554A3E] leading-relaxed font-sans">
                Understanding battery chemistry (LFP vs. NMC) and proper charge cycle limits can double the lifespan of your vehicle's most expensive component. Generic advice tells you to "just plug it in." Our guide simulates physical battery health curves over 10 years and schedules optimal thermal charging limits to ensure your asset retains maximum resale value.
              </p>
              <div className="bg-[#FAF5E8]/60 rounded-xl p-4.5 border border-[#D5C2A5]/50 text-xs text-[#554A3E] space-y-2">
                <strong className="text-[#3F5E4D] block uppercase font-mono tracking-wider font-extrabold text-[10px]">What you gain:</strong>
                <ul className="list-disc pl-5 space-y-1 text-[11.5px]">
                  <li>Personalized battery state-of-health simulators that model regional Australian climate degradation rates.</li>
                  <li>Clear parameters on charge thresholds (e.g. daily 80% caps for NMC versus weekly 100% calibration for LFP).</li>
                  <li>Thermal safeguards for high-temperature highway fast-charging sessions.</li>
                </ul>
              </div>
            </div>

            <hr className="border-dashed border-[#D5C2A5]/40" />

            {/* Value Prop 2 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">⚡</span>
                <h3 className="text-lg font-bold font-display uppercase tracking-tight text-[#2F241D]">
                  2. Avoid Laboratory range Greenwashing on Australian Roads
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#554A3E] leading-relaxed font-sans">
                Manufacturer WLTP range claims are tested indoors at 22°C with zero headwind. When you drive at 110 km/h on an Australian regional highway with a headwind, a full load, and the AC blasting, your real range can drop by up to 30%. Our **Electric Vehicle Travel Planner** calculates actual energy consumption under these exact conditions so you never get stranded between chargers.
              </p>
              <div className="bg-[#FAF5E8]/60 rounded-xl p-4.5 border border-[#D5C2A5]/50 text-xs text-[#554A3E] space-y-2">
                <strong className="text-[#3F5E4D] block uppercase font-mono tracking-wider font-extrabold text-[10px]">Independent metrics model:</strong>
                <ul className="list-disc pl-5 space-y-1 text-[11.5px]">
                  <li>Realistic highway range modifiers based on tire roll profiles, cargo weight, and passenger loads.</li>
                  <li>Aussie highway wind speed, cabin thermal load, and highway speed-limit drag calculations.</li>
                  <li>Downloadable, printable travel itineraries containing precise charging stops and required reserve margins.</li>
                </ul>
              </div>
            </div>

            <hr className="border-dashed border-[#D5C2A5]/40" />

            {/* Value Prop 3 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">☀️</span>
                <h3 className="text-lg font-bold font-display uppercase tracking-tight text-[#2F241D]">
                  3. Synchronize Charging for $0 fuel Cost via Solar Sponge Tariffs
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#554A3E] leading-relaxed font-sans">
                If you charge your EV blindly using standard peak-hour grid power, your cost-per-kilometer can approach that of a petrol car. By aligning charging cycles with midday solar production peaks or overnight off-peak tariffs, you can drive for practically free. The guide includes a custom solar utility optimizer to map your home electricity contract directly against real EV charging curves.
              </p>
              <div className="bg-[#FAF5E8]/60 rounded-xl p-4.5 border border-[#D5C2A5]/50 text-xs text-[#554A3E] space-y-2">
                <strong className="text-[#3F5E4D] block uppercase font-mono tracking-wider font-extrabold text-[10px]">Interactive savings features:</strong>
                <ul className="list-disc pl-5 space-y-1 text-[11.5px]">
                  <li>Midday "Solar Sponge" tariff overrides to absorb negative wholesale electricity spikes.</li>
                  <li>Multi-rate grid tariff schedulers (peak, shoulder, off-peak) to simulate your absolute lowest power bills.</li>
                  <li>10-year Total Cost of Ownership (TCO) calculator showing exactly when your EV break-even point occurs.</li>
                </ul>
              </div>
            </div>

            <hr className="border-dashed border-[#D5C2A5]/40" />

            {/* Value Prop 4 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">📋</span>
                <h3 className="text-lg font-bold font-display uppercase tracking-tight text-[#2F241D]">
                  4. Unbiased &amp; 100% Independent Data (No Broker or Dealer Commissions)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#554A3E] leading-relaxed font-sans">
                Dealerships want to clear existing stock, and brokers are paid kickbacks to push specific brands. We do not sell cars. We sell unbiased, high-fidelity data. Our extensive electric vehicle database indexes real-world specifications across all current Australian models side-by-side with petrol equivalents.
              </p>
              <div className="bg-[#FAF5E8]/60 rounded-xl p-4.5 border border-[#D5C2A5]/50 text-xs text-[#554A3E] space-y-2">
                <strong className="text-[#3F5E4D] block uppercase font-mono tracking-wider font-extrabold text-[10px]">Indexed technical specs:</strong>
                <ul className="list-disc pl-5 space-y-1 text-[11.5px]">
                  <li>Independent DC fast-charging curve limits and on-board AC phase limits.</li>
                  <li>Utility specifications: Towing capacities, real boot volume, safety ANCAP metrics, and driveaway costs.</li>
                  <li>National Policy Ledger detailing stamp duty exemptions and direct cash rebates across NSW, VIC, QLD, WA, SA, and more.</li>
                </ul>
              </div>
            </div>

          </div>

          {/* Bottom CTA & Return */}
          <div className="text-center pt-4 space-y-4">
            <button
              type="button"
              onClick={onLaunchDecisionSuite}
              className="px-8 py-4 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] font-black uppercase tracking-wider text-sm rounded-xl transition-all shadow-md border-2 border-[#2C3C31] cursor-pointer inline-flex items-center gap-2"
            >
              <span>⚡ LAUNCH THE DECISION SUITE DIRECTLY</span>
              <ChevronRight size={15} />
            </button>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowFeatureGuidePage(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-5 py-2.5 bg-white hover:bg-[#FAF5E8] text-[#2F241D] font-bold uppercase tracking-wider text-xs rounded-xl transition border-2 border-[#D5C2A5] flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                ← Back to Storefront
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (showFeatureGuidePage) {
    return renderFeatureGuidePage();
  }

  return (
    <div className="min-h-full bg-[#FAF5E8] text-[#2F241D] flex flex-col font-sans selection:bg-[#3F5E4D] selection:text-[#FAF5E8]" id="shop-view-container">
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: flex;
          width: max-content;
          animation: marquee 35s linear infinite;
          will-change: transform;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          transform: translate3d(0, 0, 0);
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* EDITORIAL BANNER HEADER */}
      <div className="relative overflow-hidden bg-white border-b-2 border-dashed border-[#2F241D]/25 pt-12 pb-10 px-6 sm:px-12 text-center" id="shop-header-banner">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-[#3F5E4D]/10 to-[#5D8B9B]/15 blur-3xl rounded-full opacity-35 pointer-events-none" />
        
        <div className="max-w-4xl mx-auto relative z-10 space-y-5">
          <div className="inline-flex items-center gap-2 bg-[#FAF5E8] border-2 border-[#D5C2A5] px-3.5 py-1.5 rounded-full text-xs font-mono tracking-wider text-[#3F5E4D] uppercase select-none font-bold shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#3F5E4D] animate-pulse" />
            OFFICIAL APP LICENSE SHOP &bull; PREVIEW ENVIRONMENT
          </div>
          
          <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-[#2F241D] leading-tight" id="shop-title">
            Australian Electric Vehicle Guide
          </h1>
          
          <p className="text-xs sm:text-sm text-[#554A3E] max-w-xl mx-auto font-sans leading-relaxed" id="shop-pithy-description">
            The only independent decision suite for Australian EV buyers that strips away dealer spin—indexing real-world highway range data, active regional subsidies, battery care lifespans, and 10-year total cost comparisons.
          </p>

          {/* Activation Feedback status banner */}
          {activationResult && (
            <div className={`max-w-lg mx-auto p-3 rounded-lg text-left text-xs border flex items-start gap-2.5 animate-fade-in ${
              activationResult.success 
                ? "bg-emerald-50 border-emerald-300 text-emerald-950" 
                : "bg-rose-50 border-rose-300 text-rose-950"
            }`} id="activation-result-banner">
              {activationResult.success ? (
                <CheckCircle className="text-emerald-600 shrink-0 mt-0.5" size={14} />
              ) : (
                <AlertCircle className="text-rose-600 shrink-0 mt-0.5" size={14} />
              )}
              <div>
                <strong className="block font-bold">{activationResult.success ? "License Unlocked!" : "Activation Error"}</strong>
                <span className="text-[11px] leading-relaxed font-sans block mt-0.5">{activationResult.message}</span>
              </div>
            </div>
          )}

          {/* Navigation Options at the top of the shop page */}
          <div className="pt-2 flex flex-col items-center gap-3 max-w-2xl mx-auto">
            <div className="w-full flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onLaunchDecisionSuite}
                className="flex-1 px-6 py-3 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] font-extrabold uppercase tracking-wider text-xs rounded-xl transition duration-155 shadow-md border-2 border-[#2C3C31] cursor-pointer flex items-center justify-center gap-1.5"
                id="shop-top-launch-suite-btn"
              >
                <span>⚡ LAUNCH THE ELECTRIC VEHICLE GUIDE</span>
                <ChevronRight size={13} />
              </button>
              {onLaunchTourPlanner && (
                <button
                  type="button"
                  onClick={onLaunchTourPlanner}
                  className="flex-1 px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-[#FAF5E8] font-extrabold uppercase tracking-wider text-xs rounded-xl transition duration-155 shadow-md border-2 border-emerald-950 cursor-pointer flex items-center justify-center gap-1.5"
                  id="shop-top-launch-route-planner-btn"
                >
                  <span>🗺️ LAUNCH ELECTRIC VEHICLE TRAVEL PLANNER</span>
                  <ChevronRight size={13} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowFeatureGuidePage(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full px-6 py-3 bg-white hover:bg-[#FAF5E8] text-[#2F241D] font-bold uppercase tracking-wider text-xs rounded-xl transition border-2 border-[#D5C2A5] flex items-center justify-center gap-1.5 cursor-pointer"
              id="shop-top-view-guide-btn"
            >
              <span>📖 Why would I buy this guide?</span>
            </button>
          </div>
        </div>
      </div>

      {/* 💳 REPOSITIONED LICENSE TIER GRID FOR THE GUIDE */}
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-8" id="guide-license-plans">
        <div className="text-center space-y-1">
          <span className="text-[9px] uppercase font-mono tracking-wider text-[#3F5E4D] font-bold block">LICENSING PLANS & UPGRADES</span>
          <h3 className="text-xl font-black text-[#2F241D] uppercase">Select Your Guide License Pass</h3>
          <p className="text-xs text-[#554A3E] max-w-md mx-auto">
            Upgrade your active browser session instantly to unlock advanced computational tools, salary packaging templates, and full-fidelity PDF exports.
          </p>
          <div className="w-12 h-1 bg-[#3F5E4D] mx-auto rounded mt-2" />
        </div>

        {/* 🔑 INTEGRATED LICENSE ACTIVATION & CURRENT LICENSE STATUS CARD */}
        <div className="bg-white border-2 border-[#D5C2A5] rounded-2xl p-5 max-w-2xl mx-auto text-xs flex flex-col md:flex-row justify-between items-center gap-4 font-mono text-left shadow-2xs">
          <div className="w-full md:w-auto space-y-0.5">
            <span className="text-slate-500 text-[9px] uppercase font-bold block">Current Active Licence:</span>
            <strong className="text-[#3F5E4D] text-xs font-black block">
              {activeAppLicense === "Pro" ? "💎 Pro Access" : activeAppLicense === "Fleet" ? "👑 Fleet Master" : activeAppLicense === "Planner" ? "🗺️ Travel Planner Active" : "⭐ Free Sandbox Mode"}
            </strong>
            {activeLicenseKey && (
              <div className="pt-1">
                <span className="text-slate-500 text-[9px] uppercase font-bold inline">License Key: </span>
                <code className="text-[#2F241D] font-bold text-[10.5px] bg-slate-50 border px-1.5 py-0.2 rounded">{activeLicenseKey}</code>
              </div>
            )}
          </div>

          <form onSubmit={handleManualActivateSubmit} className="w-full md:w-auto flex items-center gap-1.5 border-t md:border-t-0 md:border-l border-[#D5C2A5] pt-3 md:pt-0 md:pl-4">
            <div className="relative flex-1 md:w-56">
              <input
                type="text"
                required
                value={manualKeyInput}
                onChange={(e) => setManualKeyInput(e.target.value)}
                placeholder="Enter License Key..."
                className="w-full bg-slate-50 border border-[#D5C2A5] rounded px-2.5 py-1.5 text-[10.5px] text-[#2F241D] placeholder-slate-400 focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition uppercase font-mono font-bold"
                id="manual-license-input-box"
              />
              <Key className="absolute right-2.5 top-2 text-slate-400" size={12} />
            </div>
            <button
              type="submit"
              className="bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider rounded-lg transition cursor-pointer border-2 border-[#2C3C31]"
              id="manual-license-submit-btn"
            >
              Activate Key
            </button>
          </form>
        </div>

        {/* 1. Core Buyer & Owner Guides section */}
        <div className="space-y-4 text-center mt-12 mb-6 animate-fadeIn">
          <span className="text-[10px] uppercase font-mono tracking-widest text-[#3F5E4D] font-extrabold block">DECISION ENGINE LICENSES</span>
          <h3 className="text-lg sm:text-xl font-black text-[#2F241D] uppercase">1. Core Buyer &amp; Owner Guides</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">Access our complete vehicle specifications database, local and federal tax concessions, and corporate fleet calculator suites.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2 animate-fadeIn">
          {SHOP_PRODUCTS.filter(p => p.id !== "license-planner").map((prod) => (
            <div key={prod.id} className="bg-white border-2 border-[#D5C2A5] rounded-3xl overflow-hidden flex flex-col justify-between hover:border-[#3F5E4D] hover:shadow-md transition duration-300 text-[#2F241D]" id={`shop-product-${prod.id}`}>
              <div className="relative">
                <img
                  src={prod.image}
                  alt={prod.title}
                  className="w-full h-44 object-cover object-center select-none"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 left-3 bg-[#FAF5E8] border border-[#D5C2A5] px-2.5 py-1 rounded text-[10px] font-bold text-[#3F5E4D] uppercase tracking-wider font-mono">
                  {prod.badge}
                </div>
              </div>

              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2 text-left">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="text-sm font-black text-[#2F241D] font-display tracking-tight uppercase leading-snug">{prod.title}</h4>
                    <span className="text-xs font-black text-[#3F5E4D] font-mono shrink-0 bg-[#EAF2EC] px-2 py-0.5 rounded border border-[#3F5E4D]/20">{prod.price}</span>
                  </div>
                  <p className="text-xs text-[#554A3E] leading-relaxed line-clamp-3 font-sans mt-1">{prod.description}</p>
                </div>

                <div className="space-y-3.5">
                  <div className="border-t-2 border-dashed border-[#D5C2A5]/55 pt-3.5">
                    <span className="text-[10px] uppercase tracking-wider font-mono text-[#3F5E4D] font-bold block mb-1.5 text-left">INCLUDED ACCESS:</span>
                    <ul className="text-xs text-[#554A3E] space-y-1.5 text-left font-medium">
                      {prod.specs.map((spec, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="text-[#3F5E4D] font-bold">✓</span>
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBuyLicense(prod)}
                    className="w-full py-3 bg-[#3F5E4D] hover:bg-[#4E735F] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition duration-155 cursor-pointer flex items-center justify-center gap-1.5 border-2 border-[#2C3C31] shadow-2xs hover:scale-[1.01]"
                    id={`btn-buy-license-${prod.id}`}
                  >
                    Buy License Pass
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 2. Standalone Travel Planner Section */}
        {(() => {
          const plannerProd = SHOP_PRODUCTS.find(p => p.id === "license-planner");
          if (!plannerProd) return null;
          return (
            <div className="border-t border-dashed border-[#D5C2A5] pt-12 mt-12 space-y-6 animate-fadeIn">
              <div className="space-y-4 text-center max-w-xl mx-auto">
                <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-800 font-extrabold block">HIGH-FIDELITY NAVIGATION SUITE</span>
                <h3 className="text-lg sm:text-xl font-black text-[#2F241D] uppercase">2. Companion Travel Planner License</h3>
                <p className="text-xs text-slate-500 leading-relaxed mx-auto max-w-md">
                  A standalone digital road-trip companion license pass dedicated to modeling long-distance Australian highway routes, battery drain curves, temperature parameters, and charger placement optimization.
                </p>
              </div>

              <div className="max-w-4xl mx-auto bg-white border-2 border-[#D5C2A5] rounded-3xl overflow-hidden shadow-xs hover:border-[#3F5E4D] hover:shadow-md transition duration-300 text-[#2F241D] flex flex-col md:flex-row" id={`shop-product-${plannerProd.id}`}>
                <div className="relative md:w-2/5 shrink-0 min-h-[220px]">
                  <img
                    src={plannerProd.image}
                    alt={plannerProd.title}
                    className="w-full h-full object-cover object-center select-none"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 left-3 bg-[#FAF5E8] border border-[#D5C2A5] px-2.5 py-1 rounded text-[10px] font-bold text-[#3F5E4D] uppercase tracking-wider font-mono">
                    {plannerProd.badge}
                  </div>
                </div>

                <div className="p-6 md:p-8 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-3 text-left">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-base sm:text-lg font-black text-[#2F241D] font-display tracking-tight uppercase leading-snug">{plannerProd.title}</h4>
                      <span className="text-xs sm:text-sm font-black text-[#3F5E4D] font-mono shrink-0 bg-[#EAF2EC] px-3 py-1 rounded border border-[#3F5E4D]/20">{plannerProd.price}</span>
                    </div>
                    <p className="text-xs text-[#554A3E] leading-relaxed font-sans">{plannerProd.description}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-dashed border-[#D5C2A5]/55 pt-5">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider font-mono text-[#3F5E4D] font-bold block mb-2 text-left">INCLUDED ACCESS:</span>
                      <ul className="text-xs text-[#554A3E] space-y-1.5 text-left font-medium">
                        {plannerProd.specs.map((spec, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <span className="text-[#3F5E4D] font-bold">✓</span>
                            <span>{spec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-end gap-2">
                      {onLaunchTourPlanner && (
                        <button
                          type="button"
                          onClick={onLaunchTourPlanner}
                          className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition duration-155 cursor-pointer flex items-center justify-center gap-1.5 border-2 border-emerald-950 shadow-2xs hover:scale-[1.01]"
                          id="btn-launch-planner-card"
                        >
                          <span>🗺️ Launch Tour Planner</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onBuyLicense(plannerProd)}
                        className="w-full py-2.5 bg-[#3F5E4D] hover:bg-[#4E735F] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition duration-155 cursor-pointer flex items-center justify-center gap-1.5 border-2 border-[#2C3C31] shadow-2xs hover:scale-[1.01]"
                        id={`btn-buy-license-${plannerProd.id}`}
                      >
                        Buy License Pass
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* FEEDBACK TICKER SECTION (REAL-TIME COMMUNITY LOG) */}
      <div className="bg-white border-y-2 border-dashed border-[#2F241D]/25 py-12 px-6 sm:px-12 text-center" id="shop-ticker-section">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-mono tracking-widest text-[#3F5E4D] font-bold block">COMMUNITY REVIEW LEDGER</span>
            <h2 className="text-xl sm:text-2xl font-black font-display text-[#2F241D] uppercase">WHAT AUSTRALIAN DRIVERS SAY</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              A live stream of genuine feedback from regional purchasers, fleet operators, and daily commuters using the Electric Vehicle Guide.
            </p>
            <div className="w-12 h-0.5 bg-[#3F5E4D] mx-auto rounded" />
          </div>

          {/* TICKER INNER ROW WITH CSS MARQUEE */}
          <div className="relative w-full overflow-hidden bg-[#FAF5E8]/30 border-2 border-dashed border-[#D5C2A5] rounded-2xl py-6 px-1">
            <div className="animate-marquee">
              {[...feedbacks, ...feedbacks].map((fb, idx) => (
                <div 
                  key={idx} 
                  className="inline-block bg-white border border-[#D5C2A5] rounded-xl p-4.5 min-w-[320px] max-w-[320px] mx-3 whitespace-normal text-left shadow-2xs border-b-2 border-b-[#3F5E4D]/25"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-xs text-[#2F241D]">{fb.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded uppercase">{fb.location}</span>
                  </div>
                  <div className="text-[9px] text-[#3F5E4D] font-mono uppercase font-bold mb-2 flex justify-between items-center">
                    <span>{fb.role}</span>
                    <span className="text-amber-500 text-xs font-black">{"★".repeat(fb.rating)}</span>
                  </div>
                  <p className="text-xs text-[#554A3E] leading-relaxed italic">
                    "{fb.comment}"
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* DYNAMIC FEEDBACK CAPTURE FORM SECTION */}
      <FeedbackForm onAddFeedback={onAddFeedback} />

      {/* VERY BOTTOM OF SHOP PAGE BUTTONS */}
      <div className="bg-white border-t-2 border-dashed border-[#2F241D]/25 py-12 px-6 text-center" id="shop-bottom-navigation-footer">
        <div className="max-w-md mx-auto space-y-4">
          <span className="text-[10px] uppercase font-mono tracking-wider text-[#3F5E4D] font-bold block">License Store Active</span>
          <p className="text-xs text-slate-500">You are currently on the Shopfront page. Ready to check out the interactive EV Guide suite, or jump directly into the Electric Vehicle Travel Planner?</p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onLaunchDecisionSuite}
              className="w-full py-3 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] text-xs font-bold uppercase tracking-wider rounded-xl border-2 border-[#2C3C31] cursor-pointer transition shadow-md"
              id="bottom-shop-enter-suite-btn"
            >
              ⚡ Enter the Guide (Decision Suite)
            </button>
            {onLaunchTourPlanner && (
              <button
                type="button"
                onClick={onLaunchTourPlanner}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-[#FAF5E8] text-xs font-bold uppercase tracking-wider rounded-xl border-2 border-emerald-950 cursor-pointer transition shadow-md"
                id="bottom-shop-launch-route-planner-btn"
              >
                🗺️ Go to Electric Vehicle Travel Planner
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowFeatureGuidePage(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full py-2.5 bg-white border-2 border-[#D5C2A5] text-[#2F241D] text-xs font-semibold uppercase tracking-wider rounded-xl transition hover:bg-[#FAF5E8] cursor-pointer"
              id="bottom-shop-learn-more-btn"
            >
              📖 Why would I buy this guide?
            </button>
          </div>
        </div>
      </div>

      <footer className="mt-8 pt-4 text-center text-xs text-[#554A3E]" style={{borderTop:"1px solid #D5C2A5"}}>
        Independent EV guide for Australia &bull; 2026 data &bull; Verify all prices before purchasing
      </footer>
    </div>
  );
}

interface FeedbackFormProps {
  onAddFeedback: (name: string, role: string, location: string, rating: number, comment: string) => void;
}

function FeedbackForm({ onAddFeedback }: FeedbackFormProps) {
  const [newFeedbackName, setNewFeedbackName] = useState("");
  const [newFeedbackRole, setNewFeedbackRole] = useState("");
  const [newFeedbackLocation, setNewFeedbackLocation] = useState("");
  const [newFeedbackRating, setNewFeedbackRating] = useState(5);
  const [newFeedbackComment, setNewFeedbackComment] = useState("");
  const [feedbackSuccessMessage, setFeedbackSuccessMessage] = useState("");

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeedbackName.trim() || !newFeedbackComment.trim()) {
      return;
    }
    
    onAddFeedback(
      newFeedbackName,
      newFeedbackRole || "EV Enthusiast",
      newFeedbackLocation || "Australia",
      newFeedbackRating,
      newFeedbackComment
    );

    setNewFeedbackName("");
    setNewFeedbackRole("");
    setNewFeedbackLocation("");
    setNewFeedbackRating(5);
    setNewFeedbackComment("");
    setFeedbackSuccessMessage("Thank you! Your feedback has been published to our real-time community ticker below.");
    
    setTimeout(() => {
      setFeedbackSuccessMessage("");
    }, 5000);
  };

  return (
    <div className="bg-[#FAF5E8] py-14 px-6 sm:px-12" id="shop-feedback-form-section">
      <div className="max-w-2xl mx-auto space-y-8 bg-white border-2 border-dashed border-[#D5C2A5] rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="text-center space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-widest text-[#3F5E4D] font-bold block">SUBMIT FEEDBACK</span>
          <h3 className="text-xl font-bold font-display tracking-tight text-[#2F241D] uppercase">SHARE YOUR EXPERIENCE WITH THE GUIDE</h3>
          <p className="text-xs text-[#554A3E] max-w-md mx-auto leading-relaxed">
            Have we saved you money, or helped optimize your regional route planning? Let us know what you think to improve the decision tools.
          </p>
          <div className="w-12 h-0.5 bg-[#3F5E4D] mx-auto rounded" />
        </div>

        {feedbackSuccessMessage ? (
          <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 text-xs text-emerald-900 leading-relaxed text-left font-sans flex items-start gap-3 animate-pulse" id="feedback-success-banner">
            <span className="text-lg">🎉</span>
            <div>
              <strong className="block mb-0.5 font-bold">Feedback Received!</strong>
              {feedbackSuccessMessage}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitFeedback} className="space-y-4 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={newFeedbackName}
                  onChange={(e) => setNewFeedbackName(e.target.value)}
                  placeholder="e.g. first_name Last_name"
                  className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] placeholder-slate-400 focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition"
                  id="input-feedback-name"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Region / Location (e.g. Melbourne, VIC) *</label>
                <input
                  type="text"
                  required
                  value={newFeedbackLocation}
                  onChange={(e) => setNewFeedbackLocation(e.target.value)}
                  placeholder="e.g. Melbourne, VIC"
                  className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] placeholder-slate-400 focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition"
                  id="input-feedback-location"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Your Role / Vehicle Type</label>
                <input
                  type="text"
                  value={newFeedbackRole}
                  onChange={(e) => setNewFeedbackRole(e.target.value)}
                  placeholder="e.g. MG4 Owner, Fleet Admin"
                  className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] placeholder-slate-400 focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition"
                  id="input-feedback-role"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Score Rating</label>
                <div className="flex items-center gap-1.5 h-9" id="input-feedback-stars-container">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewFeedbackRating(star)}
                      className="text-xl focus:outline-none transition-transform hover:scale-110"
                      title={`${star} Stars`}
                    >
                      <span className={star <= newFeedbackRating ? "text-amber-500" : "text-slate-300"}>★</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Your Review Comment *</label>
              <textarea
                required
                value={newFeedbackComment}
                onChange={(e) => setNewFeedbackComment(e.target.value)}
                placeholder="Type your feedback here..."
                className="w-full h-24 bg-slate-50 border border-[#D5C2A5] rounded-lg p-3 text-xs text-[#2F241D] placeholder-slate-400 focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition resize-none"
                id="input-feedback-comment"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer border-2 border-[#2C3C31]"
              id="btn-submit-feedback"
            >
              Submit Positive Feedback
            </button>
          </form>
        )}
      </div>

      {/* FOOTER DISCLAIMERS & LEGAL COMPLIANCE FOOTNOTE */}
      <div className="bg-[#FAF5E8] border-t-2 border-[#D5C2A5]/30 py-10 px-6 sm:px-12 text-center max-w-7xl mx-auto space-y-4 text-slate-500 text-xs">
        <div className="max-w-3xl mx-auto space-y-3">
          <p className="text-[10px] uppercase font-mono tracking-wider text-[#3F5E4D] font-extrabold">Trademark &amp; Nominative Fair Use Statement</p>
          <p className="text-[10.5px] leading-relaxed text-[#554A3E] font-sans">
            This Electric Vehicle Decision Guide operates strictly as an independent consumer research tool. All brand names, vehicle model names, manufacturer logos, trade names, and charging station operator service marks (including but not limited to <strong>Tesla, BYD, MG, Volvo, Zeekr, Polestar, Hyundai, Kia, BMW</strong>, as well as <strong>Chargefox, BP Pulse, and Evie Network</strong>) represented herein are the intellectual property of their respective trademark holders. Their inclusion on this digital catalog is solely for descriptive, nominative identification and comparative consumer comparison under fair use guidelines, and does not constitute or imply commercial partnership, sponsorship, endorsement, or approval of this platform by any respective automaker.
          </p>
        </div>
      </div>
    </div>
  );
}
