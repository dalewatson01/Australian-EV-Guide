import React, { useState } from "react";
import { 
  Building2, 
  Check, 
  Coins, 
  FileText, 
  HelpCircle, 
  Info, 
  Percent, 
  Sparkles, 
  TrendingUp, 
  Zap,
  MapPin,
  X,
  CreditCard,
  Briefcase
} from "lucide-react";
import { EV } from "../types";
import { STATE_METADATA } from "../App";
import BuyerCalculatorHub from "./BuyerCalculatorHub";

interface NationalIncentivesMatrixProps {
  selectedState: string;
  onStateChange: (state: string) => void;
  selectedVehicle?: EV | null;
  catalog: EV[];
}

interface StateIncentiveData {
  regoDiscount: string;
  regoDiscountValue: number; // estimated annual saving in $
  stampDutyRule: string;
  stampDutyValue: string;
  fbtConcession: string;
  rebatesOrSubsidies: string;
  hotScore: number; // 1-5 rating of EV friendliness
  pros: string[];
  cons: string[];
}

export const STATE_INCENTIVES: Record<string, StateIncentiveData> = {
  VIC: {
    regoDiscount: "VIC offers a $100 flat annual registration discount on non-commercial zero-emission passenger vehicles.",
    regoDiscountValue: 100,
    stampDutyRule: "Standard Victoria passenger motor vehicle stamp duty rates apply based on price tiers. No discount.",
    stampDutyValue: "4.2% (under $76,950 MSRP) to 9.2% (above $76,950)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "The $3,000 ZEV subsidy program has concluded. No direct buying cash rebates are active in VIC.",
    hotScore: 3,
    pros: [
      "Guaranteed $100 off VicRoads registration annually",
      "Robust state public transit fast charger funding programs",
      "Highly competitive energy market with super off-peak zones"
    ],
    cons: [
      "No stamp duty concessions",
      "Historical high active grid carbon intensity due to brown coal load"
    ]
  },
  NSW: {
    regoDiscount: "Transitional EV registration fee exemptions and support programs are provided under the state plan.",
    regoDiscountValue: 80,
    stampDutyRule: "EVs priced under $78,000 MSRP are entirely exempt from motor vehicle stamp duty. Over $78,000 pays standard rate.",
    stampDutyValue: "Save up to $3,120 CAD ($0 Stamp Duty up to $78k MSRP)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "Previous $3k active rebates replaced by major state fast charging network development funds.",
    hotScore: 4,
    pros: [
      "Massive stamp duty exemption saving up to $3,120 under $78,000",
      "Excellently funded commuter charging corridors across major regional highways",
      "Transitional rego benefits"
    ],
    cons: [
      "Standard registration rates resume after transitional period",
      "Premium pricing penalty above the $78k exemption hard ceiling"
    ]
  },
  QLD: {
    regoDiscount: "Queensland offers a substantial direct EV registration fee discount on standard utility tariffs.",
    regoDiscountValue: 120,
    stampDutyRule: "EVs pay a reduced 2.0% flat stamp duty rating tier. Standard ICE vehicles pay up to 4.5%.",
    stampDutyValue: "2.0% flat rate (saves up to $1,800 on a $60k vehicle)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "QLD features high-income indexed rebates ($3,000 to $6,000) for qualifying households (conditions apply).",
    hotScore: 5,
    pros: [
      "Reduced 2.0% Flat Stamp Duty (safely beats ICE pricing)",
      "High household income eligible rebates up to $6,000 for verified buyers",
      "Cheapest direct EV registration charges nationwide"
    ],
    cons: [
      "Strict MSRP price limits ($68k) apply on household cash rebate eligibility",
      "Queensland Solar Sponge rates require careful smart charging set up"
    ]
  },
  WA: {
    regoDiscount: "WA includes regional EV infrastructure support under the WA EV Network, but no upfront rego discount.",
    regoDiscountValue: 0,
    stampDutyRule: "Standard WA motor vehicle license duty applies based on vehicle value. No active concession.",
    stampDutyValue: "2.75% to 6.5% of value based on weight/price dynamics",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "The Zero Emission Vehicle Rebate Scheme offers a $3,500 rebate for qualifying vehicles under $70,000.",
    hotScore: 4,
    pros: [
      "Generous $3,500 active state direct purchase rebate under $70k MSRP",
      "Rapidly scaling WA EV Network bridging regional Outback drives",
      "Super off-peak Syndery Synergy electricity charging blocks"
    ],
    cons: [
      "Zero registration discount on annual renewals",
      "No stamp duty concession"
    ]
  },
  SA: {
    regoDiscount: "SA offers a transitional registration incentive for brand-new zero-emission passenger vehicles.",
    regoDiscountValue: 90,
    stampDutyRule: "Standard SA stamp duty registration rates apply to passenger electric vehicles.",
    stampDutyValue: "3.0% to 4.0% flat (no EV concession active)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "The previous $3,000 SA state direct buying rebate program has concluded.",
    hotScore: 3,
    pros: [
      "Extreme solar surge charging windows via South Australia wind/solar surplus",
      "SA Power Networks home Virtual Power Plant battery trial funds",
      "Active state charging hub expansion"
    ],
    cons: [
      "No stamp duty relief on upfront purchases",
      "Direct buying cash incentives have completely expired"
    ]
  },
  TAS: {
    regoDiscount: "Tasmania provides direct rego discounts of $100/year for all newly purchased private battery EVs.",
    regoDiscountValue: 100,
    stampDutyRule: "Tasmanian EV buyers save on stamp duty via a flat rate concession for zero-emission clean drives.",
    stampDutyValue: "2.0% Flat Rate (Half standard ICE duty rate)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "Tasmanian Climate Change office supports fleet transitions and infrastructure expansion.",
    hotScore: 4,
    pros: [
      "99%+ Pure Hydro renewable electricity grid makes charging virtually carbon-free",
      "50% Stamp Duty concession (Saves roughly $1,200 on average)",
      "Dedicated $100 annual Transport Tasmania rego fee discount"
    ],
    cons: [
      "Limited local DC ultra-rapid charger density outside major highways",
      "Small domestic local market supply limits physical variant selection"
    ]
  },
  ACT: {
    regoDiscount: "ACT offers two full years of 100% free registration fees for newly purchased zero-emission vehicles.",
    regoDiscountValue: 450,
    stampDutyRule: "Zero stamp duty payable on all newly purchased battery electric vehicles in Canberra. Entirely exempt.",
    stampDutyValue: "100% Free Exemption ($0 Stamp Duty - Saves up to $4,500)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "Major interest-free loans of up to $15,000 under the Sustainable Household Scheme for home EV batteries/charging installs.",
    hotScore: 5,
    pros: [
      "Absolute gold standard for EV policy support",
      "100% exempt from upfront stamp duty, saving up to $4,500",
      "2 Years of entirely free vehicle registration on any model",
      "Incredible interest-free $15k Sustainable capital loan program"
    ],
    cons: [
      "Small geographic border results in NSW highway transit reliance",
      "Higher average state charging grid tariffs if opting for peak hours"
    ]
  },
  NT: {
    regoDiscount: "NT Department of Transport provides full registration fee exemptions for EV vehicles for five full years.",
    regoDiscountValue: 400,
    stampDutyRule: "A direct upfront stamp duty concession of up to $1,500 is applied during registration of eligible battery EVs.",
    stampDutyValue: "$0 Stamp duty up to $50,000 vehicle value (saves up to $1,500)",
    fbtConcession: "Eligible for 100% Federal FBT exemption on Novated Leases below the Luxury Car Tax threshold.",
    rebatesOrSubsidies: "NT Electric Vehicle Charger Grants program offsets home charging installations with $1,000 vouchers.",
    hotScore: 4,
    pros: [
      "Five full years of completely free vehicle registration ($2,000+ total)",
      "Upfront $1,500 stamp duty discount at NT DMV",
      "NT charger grants of up to $1,000 for secure home smart chargers"
    ],
    cons: [
      "Huge transcontinental highway distances require careful high-country transit mapping",
      "Very low DC charging station coverage on minor tourist itineraries"
    ]
  }
};

export default function NationalIncentivesMatrix({
  selectedState,
  onStateChange,
  selectedVehicle = null,
  catalog = []
}: NationalIncentivesMatrixProps) {
  // Local active state selection
  const activeIncentive = STATE_INCENTIVES[selectedState] || STATE_INCENTIVES.VIC;

  // Local state for calibrator overlay window/modal
  const [isCalibratorOpen, setIsCalibratorOpen] = useState(false);
  const [localVehicle, setLocalVehicle] = useState<EV | null>(selectedVehicle);

  return (
    <div className="bg-white border-2 border-slate-900 overflow-hidden relative font-sans text-[#1a2c3a] p-6 space-y-8 shadow-[3px_3px_0px_#1a2c3a]" id="national-incentives-dashboard">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1 text-left">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-250 text-[10px] font-mono font-bold text-emerald-800 uppercase">
            <Coins className="w-3 h-3" /> State & Federal EV Savings Finder
          </div>
          <h2 className="text-2xl font-serif italic text-slate-900 font-bold">
            Australian EV Government Subsidies & Tax Savings Calculator
          </h2>
          <p className="text-xs text-slate-500 leading-normal max-w-2xl">
            Real-time state-by-state calculator showing direct cash rebates, upfront stamp duty exemptions, ongoing annual registration discounts, and the 100% Fringe Benefits Tax (FBT) savings on salary packaged novated leases.
          </p>
        </div>

        {/* State Quick Badge Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.keys(STATE_INCENTIVES).map((st) => (
            <button
              key={st}
              onClick={() => onStateChange(st)}
              className={`px-3 py-1.5 rounded text-xs font-bold font-mono transition tracking-wider ${
                selectedState === st
                  ? "bg-emerald-700 text-white shadow-xs border border-emerald-800 hover:bg-[#3F5E4D]"
                  : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* STATE SUMMARY PANEL (VIC/NSW/QLD/etc) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core State Concessions Card */}
        <div className="lg:col-span-2 space-y-6 text-left">
          <div className="bg-slate-50 p-5 border border-slate-200 rounded-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-700" />
                <h3 className="font-bold text-slate-900 text-base">
                  {STATE_METADATA[selectedState]?.name || selectedState} Incentives Overview
                </h3>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">Policy Score:</span>
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span 
                      key={i} 
                      className={`text-sm leading-none ${i < activeIncentive.hotScore ? "text-amber-500" : "text-slate-200"}`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Grid of State Concessions info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-slate-700 leading-relaxed">
              
              {/* Concession 1: Stamp Duty */}
              <div className="space-y-1.5 bg-white p-4 border border-slate-200/80 rounded-lg shadow-2xs">
                <div className="flex items-center gap-1.5 font-bold font-serif italic text-slate-800 text-sm">
                  <Percent className="w-4 h-4 text-[#bd8d3c]" /> Upfront Stamp Duty Savings & Waivers
                </div>
                <div className="text-emerald-700 font-mono font-bold text-xs">
                  {activeIncentive.stampDutyValue}
                </div>
                <p className="text-slate-500 text-[11px] leading-normal">{activeIncentive.stampDutyRule}</p>
              </div>

              {/* Concession 2: Registration Discount */}
              <div className="space-y-1.5 bg-white p-4 border border-slate-200/80 rounded-lg shadow-2xs">
                <div className="flex items-center gap-1.5 font-bold font-serif italic text-slate-800 text-sm">
                  <CreditCard className="w-4 h-4 text-[#cc6167]" /> VicRoads / DOT Rego Discount
                </div>
                <div className="text-[#cc6167] font-mono font-bold text-xs">
                  {activeIncentive.regoDiscountValue > 0 
                    ? `Saves ~$${activeIncentive.regoDiscountValue} per year`
                    : "Standard Rego Fees Apply"}
                </div>
                <p className="text-slate-500 text-[11px] leading-normal">{activeIncentive.regoDiscount}</p>
              </div>

              {/* Concession 3: Buying Subsidy */}
              <div className="space-y-1.5 bg-white p-4 border border-slate-200/80 rounded-lg shadow-2xs">
                <div className="flex items-center gap-1.5 font-bold font-serif italic text-slate-800 text-sm">
                  <Coins className="w-4 h-4 text-emerald-600" /> Active State Buying Subsidy
                </div>
                <p className="text-slate-600 text-[11px] leading-normal font-sans mt-0.5">{activeIncentive.rebatesOrSubsidies}</p>
              </div>

              {/* Concession 4: FBT status code */}
              <div className="space-y-1.5 bg-white p-4 border border-slate-200/80 rounded-lg shadow-2xs">
                <div className="flex items-center gap-1.5 font-bold font-serif italic text-slate-800 text-sm">
                  <Building2 className="w-4 h-4 text-emerald-700" /> Federal Corporate &amp; Salary Packaging Tax Shields
                </div>
                <p className="text-slate-600 text-[11px] leading-normal font-sans mt-0.5">{activeIncentive.fbtConcession}</p>
              </div>

            </div>
          </div>
        </div>

        {/* State Pros & Cons Panel */}
        <div className="space-y-4 text-left">
          <div className="border border-slate-200 p-5 rounded-xl bg-[#fdfaf2] text-xs h-full flex flex-col justify-between">
            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm uppercase font-mono tracking-wider border-b border-slate-200 pb-2">
                ⚖️ Local Market Insights ({selectedState})
              </h4>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono font-bold text-emerald-600 uppercase block tracking-wider">▲ ACTIVE BENEFITS</span>
                  <ul className="space-y-1">
                    {activeIncentive.pros.map((pro, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-slate-700 leading-snug">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono font-bold text-amber-700 uppercase block tracking-wider">▼ PRACTICAL LIMITS</span>
                  <ul className="space-y-1">
                    {activeIncentive.cons.map((con, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-slate-600 leading-snug">
                        <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-white border rounded p-3 text-[10px] text-slate-500 leading-normal font-mono text-center mt-4">
              Tip: State incentives apply based on registration garage address, not point of checkout invoice sale!
            </div>
          </div>
        </div>

      </div> {/* Close State Summary Grid */}

      {/* REFERRAL TO CONSOLIDATED FINANCIAL ACQUISITION COMPARATOR */}
      <div className="border-t border-slate-200 pt-6 space-y-4 text-left">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-mono font-bold text-emerald-850 uppercase">
            <Building2 className="w-3.5 h-3.5 text-emerald-700" /> Federal Salary Package Incentive
          </div>
          <h3 className="text-lg font-serif italic text-slate-900 font-bold flex items-center gap-1.5">
            💼 Novated Lease & Salary Packaging Simulator
          </h3>
          <p className="text-xs text-slate-500 leading-normal max-w-3xl">
            Under current Federal rules, electric vehicles under the Luxury Car Tax threshold of <strong>$91,387 AUD</strong> are completely exempt from Fringe Benefits Tax (FBT). This enables massive tax shields through pre-tax salary packaging.
          </p>
        </div>

        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 text-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h4 className="font-bold text-slate-800 text-sm">Looking for the Interactive FBT & Savings Calculator?</h4>
            <p className="text-slate-650 leading-relaxed text-xs">
              We have integrated this simple calculator into our advanced <strong>EV Buyer Interactive Calibrator Suite</strong> (Tab 1: Tax Shield & Lease Comparator) inside the Total Cost of Ownership section. There, you can dynamically select vehicles from the catalog, drag your pre-tax income slider, override the purchase price, and compare cash vs secured loan vs novated lease in high-fidelity!
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsCalibratorOpen(true);
            }}
            className="px-4 py-2.5 bg-emerald-850 text-white rounded-lg font-bold text-xs hover:bg-emerald-900 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap self-start md:self-center"
            id="go-to-calibrator-btn"
          >
            Go to Calibrator Suite <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          </button>
        </div>
      </div>

      {/* 🔮 GO TO CALIBRATOR POPUP OVERLAY WINDOW */}
      {isCalibratorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto" id="calibrator-modal-container">
          <div className="relative bg-white w-full max-w-5xl rounded-none border-2 border-slate-950 shadow-[6px_6px_0px_rgba(0,0,0,1)] max-h-[90vh] overflow-y-auto flex flex-col">
            
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b-2 border-slate-950 p-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </span>
                <div className="text-left">
                  <h3 className="font-serif italic text-lg font-bold text-slate-900 leading-none">Interactive Calibrator Suite</h3>
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mt-0.5">Dual-Screen Overlay Window</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCalibratorOpen(false)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-red-50 hover:text-red-700 border border-slate-300 hover:border-red-300 rounded-lg text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition cursor-pointer"
                id="close-calibrator-modal-top"
              >
                <X className="w-3.5 h-3.5" /> Close Window
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-6 bg-slate-50 flex-1 overflow-y-auto">
              <BuyerCalculatorHub
                catalog={catalog}
                selectedVehicle={localVehicle || selectedVehicle}
                onSelectVehicle={(ev) => setLocalVehicle(ev)}
                selectedState={selectedState}
              />
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-100 border-t border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-[10.5px] text-slate-500 max-w-xl text-left leading-relaxed">
                Configure FBT salary packages, solar-sponge captures, and rapid-charger curves dynamically. Closing this window returns you to your previous comparative ledger spot without losing any state.
              </p>
              <button
                type="button"
                onClick={() => setIsCalibratorOpen(false)}
                className="px-5 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white font-bold text-xs rounded-lg transition cursor-pointer shrink-0"
                id="close-calibrator-modal-bottom"
              >
                Close & Return to Ledger
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
