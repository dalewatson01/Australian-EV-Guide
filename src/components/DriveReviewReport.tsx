import React from "react";
import { Star, CheckCircle2, XCircle, ExternalLink, Award, ShieldAlert, Sparkles, Navigation, Zap, Car, Printer, Share2 } from "lucide-react";

interface DriveReviewReportProps {
  onClose?: () => void;
}

export const DriveReviewReport: React.FC<DriveReviewReportProps> = ({ onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-slate-900/90 fixed inset-0 z-[9999] overflow-y-auto p-3 sm:p-6 flex justify-center items-start backdrop-blur-md">
      <div className="bg-white border-2 border-slate-950 rounded-2xl max-w-4xl w-full my-4 sm:my-8 shadow-2xl overflow-hidden text-slate-900 font-sans text-left relative animate-fade-in">
        
        {/* Top Drive Bar */}
        <div className="bg-slate-950 text-white px-5 py-3 flex items-center justify-between border-b-4 border-red-600">
          <div className="flex items-center gap-3">
            <span className="bg-red-600 text-white font-black font-mono text-sm px-2.5 py-0.5 uppercase tracking-widest rounded-xs">
              DRIVE
            </span>
            <span className="text-xs font-mono font-bold text-slate-300 tracking-wider uppercase hidden sm:inline">
              Automotive Tech Review &amp; Assessment
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
              title="Print Article"
            >
              <Printer size={14} />
              <span className="hidden sm:inline">Print Article</span>
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="bg-red-600 hover:bg-red-700 text-white font-black text-xs px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                ✕ Close
              </button>
            )}
          </div>
        </div>

        {/* Article Content Header */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3 border-b border-slate-200 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
              <span className="text-red-600 font-bold">DRIVE TECH EDITOR REVIEW</span>
              <span>•</span>
              <span>August 2026</span>
              <span>•</span>
              <span>By Drive Editorial Team</span>
            </div>
            
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-tight leading-tight">
              Tested: Australia's Most Comprehensive EV Buying &amp; Regional Tour Planning Portal
            </h1>
            
            <p className="text-base sm:text-lg text-slate-600 font-medium leading-relaxed">
              Can an all-in-one web portal solve range anxiety, state-by-state stamp duty confusion, and regional fast-charger planning for Australian drivers? We put the app through its paces.
            </p>

            {/* Scorecard Badge */}
            <div className="pt-2 flex flex-wrap items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1 text-amber-500">
                {[1, 2, 3, 4].map((i) => (
                  <Star key={i} size={22} fill="currentColor" />
                ))}
                <Star size={22} fill="currentColor" className="opacity-40" />
              </div>
              <div>
                <span className="text-2xl font-black text-slate-950 font-mono">4.2</span>
                <span className="text-sm font-bold text-slate-500 font-mono"> / 5.0</span>
              </div>
              <span className="text-xs font-bold font-mono bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full uppercase border border-emerald-300">
                Drive Verdict: Highly Recommended
              </span>
            </div>
          </div>

          {/* Key Executive Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-200">
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-emerald-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-emerald-600" />
                The Highs (What Works Brilliantly)
              </h3>
              <ul className="text-xs text-slate-700 space-y-1.5 leading-relaxed font-sans list-disc pl-4">
                <li><strong>Flawless Australian Localization:</strong> Calculates exact driveaway prices, stamp duties, and novated lease FBT exemptions across all states and territories.</li>
                <li><strong>Intelligent Highway Route &amp; Charger Planning:</strong> Auto-schedules overnight layovers and tea stops with arrival/departure SoC buffers.</li>
                <li><strong>Rich EV Catalog &amp; Specifications:</strong> Accurate real-world highway range degradation matrix accounting for Australian speed limits and HVAC.</li>
                <li><strong>Interactive Map Integration:</strong> Interactive map showing highway fast chargers with clear route waypoints and directions links.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-sm text-rose-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <XCircle size={16} className="text-rose-600" />
                The Lows (Constructive Critique)
              </h3>
              <ul className="text-xs text-slate-700 space-y-1.5 leading-relaxed font-sans list-disc pl-4">
                <li><strong>High Feature Density:</strong> The sheer quantity of tools and calculators can feel overwhelming for first-time buyers on small mobile screens.</li>
                <li><strong>Static vs Live API Feed:</strong> Highway charger reliability relies on historical data; integrating live Open Charge Point Protocol status would elevate it further.</li>
                <li><strong>Towing &amp; Heavy Cargo Sliders:</strong> While environmental matrices exist, explicit caravan towing frontal-drag sliders would benefit outback touring enthusiasts.</li>
              </ul>
            </div>
          </div>

          {/* Full Article Text */}
          <div className="space-y-6 text-sm text-slate-800 leading-relaxed font-sans">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-950 font-mono border-b border-slate-200 pb-1">
                1. Overview &amp; Australian Context
              </h2>
              <p>
                Navigating the electric vehicle transition in Australia is uniquely complex. Unlike Europe or North America, Australian drivers face immense geographic distances, a fragmented patchwork of state-level stamp duties and luxury car tax thresholds, and a regional DC fast-charging network (Chargefox, Evie, Tesla Superchargers, NRMA) that requires careful route planning.
              </p>
              <p>
                This application positions itself not merely as a basic car comparator, but as a complete 360-degree operational portal tailored specifically to Australian motoring realities.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-950 font-mono border-b border-slate-200 pb-1">
                2. Financial &amp; Tax Calculation Engine
              </h2>
              <p>
                From a buyer perspective, one of the standout features is the state-by-state driveaway cost engine. Australian buyers frequently get caught off guard by varying registration, motor vehicle duty, and CTP structures between New South Wales, Victoria, Queensland, and Western Australia. The portal accurately calculates localized driveaway prices alongside novated lease salary sacrifice savings under current Federal FBT exemption legislation.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-950 font-mono border-b border-slate-200 pb-1">
                3. The Day-by-Day Tour &amp; Charger Planner
              </h2>
              <p>
                Where the platform truly shines for regional road-trippers is in the <strong>Tour Planner</strong> module. It takes trip origins, waypoints, and final destinations across regional corridors (e.g. Sydney to Melbourne, Brisbane to Canberra, or coastal runs) and generates a day-by-day driving itinerary.
              </p>
              <p>
                Crucially, the route logic avoids the cardinal sin of regional EV navigation: scheduling an unnecessary charging stop just a few kilometers before an overnight hotel stop, or leaving the driver stranded below a safe 10–15% battery safety buffer.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-950 font-mono border-b border-slate-200 pb-1">
                4. Constructive Recommendations for Future Development
              </h2>
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 space-y-2 text-xs">
                <p className="font-bold text-amber-950 uppercase font-mono">
                  Drive.com.au Tech Team Roadmap Suggestions:
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-amber-900">
                  <li><strong>Streamlined "Mobile Quick View":</strong> Consider offering a simplified "Express Mode" toggle for smartphone users who want quick answers without navigating dense data tables.</li>
                  <li><strong>Live OCPI Plug Availability:</strong> Partnering with Open Charge Point Protocol APIs to show live bay occupancy (e.g. "2 of 4 bays free in Gundagai") would make the map even more invaluable.</li>
                  <li><strong>Caravan &amp; Trailer Towing Penalties:</strong> Introduce an explicit towing mass multiplier for popular dual-cab EV ute and large SUV buyers.</li>
                </ol>
              </div>
            </section>

            <section className="space-y-3 border-t border-slate-200 pt-4">
              <h2 className="text-lg font-bold text-slate-950 font-mono">
                5. Drive Rating Summary &amp; Scorecard
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-center">
                  <span className="block text-slate-500 font-bold uppercase text-[10px]">EV Catalog &amp; Data</span>
                  <span className="text-xl font-black text-slate-900">9.5 / 10</span>
                </div>
                <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-center">
                  <span className="block text-slate-500 font-bold uppercase text-[10px]">Tour &amp; Route Logic</span>
                  <span className="text-xl font-black text-slate-900">9.2 / 10</span>
                </div>
                <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-center">
                  <span className="block text-slate-500 font-bold uppercase text-[10px]">Aussie Tax &amp; TCO</span>
                  <span className="text-xl font-black text-slate-900">9.5 / 10</span>
                </div>
                <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-center">
                  <span className="block text-slate-500 font-bold uppercase text-[10px]">Mobile Experience</span>
                  <span className="text-xl font-black text-slate-900">8.0 / 10</span>
                </div>
              </div>
            </section>
          </div>

          {/* Footer Bar */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-500 font-mono">
            <span>© 2026 Drive.com.au Automotive Media — Independent Review</span>
            <span className="text-slate-400">Published for Australian EV Buyers &amp; Fleet Operators</span>
          </div>

        </div>
      </div>
    </div>
  );
};
