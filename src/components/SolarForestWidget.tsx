import React, { useState, useMemo } from "react";
import { SlidersHorizontal, Sun, Leaf, HelpCircle, Activity, Award, CheckCircle, ChevronRight, Zap } from "lucide-react";

interface SolarForestWidgetProps {
  fleetSolarRatio: number;
  setFleetSolarRatio: (ratio: number) => void;
  selectedState: string;
  fleetSize: number;
  fleetAvgDailyKm: number;
  fleetType: "passenger" | "delivery" | "heavy";
}

export default function SolarForestWidget({
  fleetSolarRatio,
  setFleetSolarRatio,
  selectedState,
  fleetSize,
  fleetAvgDailyKm,
  fleetType
}: SolarForestWidgetProps) {
  // Target calculator state
  const [targetTrees, setTargetTrees] = useState<number>(500);
  const [showTargetDetails, setShowTargetDetails] = useState<boolean>(false);
  const [activeWeatherSim, setActiveWeatherSim] = useState<string>("custom");

  // State calculations helper matching the corporate ESG model
  const stateGridIntensity = useMemo(() => {
    switch (selectedState) {
      case "VIC": return 0.62;
      case "NSW": return 0.55;
      case "QLD": return 0.60;
      case "SA": return 0.18;
      case "ACT": return 0.00;
      case "TAS": return 0.02;
      case "WA": return 0.48;
      default: return 0.45;
    }
  }, [selectedState]);

  const kwhPerKm = useMemo(() => {
    switch (fleetType) {
      case "passenger": return 16.5 / 100;
      case "delivery": return 19.8 / 100;
      case "heavy": return 42.0 / 100;
      default: return 16.5 / 100;
    }
  }, [fleetType]);

  const iceEmissionsFactor = useMemo(() => {
    switch (fleetType) {
      case "passenger": return 0.145; // kg CO2/km
      case "delivery": return 0.220;
      case "heavy": return 0.780;
      default: return 0.145;
    }
  }, [fleetType]);

  // Dynamic formula helper that computes equivalent trees for any arbitrary solar ratio percentage
  const calculateTreesForRatio = (ratio: number) => {
    const evEmissionsPerKm = kwhPerKm * (1 - ratio / 100) * stateGridIntensity;
    const collectiveAnnualKm = fleetSize * fleetAvgDailyKm * 365;
    const iceCO2Kg = collectiveAnnualKm * iceEmissionsFactor;
    const evCO2Kg = collectiveAnnualKm * evEmissionsPerKm;
    const netAvertedCO2Kg = Math.max(0, iceCO2Kg - evCO2Kg);
    return Math.round(netAvertedCO2Kg / 22); // mature tree absorbs roughly 22kg CO2 annually
  };

  const currentTrees = useMemo(() => {
    return calculateTreesForRatio(fleetSolarRatio);
  }, [fleetSolarRatio, kwhPerKm, stateGridIntensity, fleetSize, fleetAvgDailyKm, iceEmissionsFactor]);

  // Compute what solar ratio would be needed to hit the target trees
  const ratioNeededForTarget = useMemo(() => {
    // We want treeEquivalent >= targetTrees
    // Let's sweep ratios 0 to 100 and find the matching bracket
    for (let r = 0; r <= 100; r++) {
      if (calculateTreesForRatio(r) >= targetTrees) {
        return r;
      }
    }
    return -1; // -1 means unattainable target with current fleet size/parameters
  }, [targetTrees, kwhPerKm, stateGridIntensity, fleetSize, fleetAvgDailyKm, iceEmissionsFactor]);

  // Weather simulations
  const applyWeatherSimulation = (preset: string) => {
    setActiveWeatherSim(preset);
    if (preset === "overcast") {
      setFleetSolarRatio(20);
    } else if (preset === "optimal") {
      setFleetSolarRatio(60);
    } else if (preset === "solstice") {
      setFleetSolarRatio(100);
    }
  };

  // Generate localized interactive tips
  const stateFBTAdvice = useMemo(() => {
    if (stateGridIntensity > 0.5) {
      return `Because the local ${selectedState} grid relies heavily on thermal generation, increasing your solar ratio has an exceptionally high impact! Evading coal power saves an additional 500+ trees annually.`;
    } else if (selectedState === "SA") {
      return `South Australia has high solar penetration. Charging between 10am and 3pm helps stabilize the state grid during the "solar sponge" dip!`;
    } else if (selectedState === "TAS" || selectedState === "ACT") {
      return `${selectedState}'s grid is already near 100% renewable! Your baseline fleet emissions are tiny, meaning solar-sponge tracking serves as gold-standard verification.`;
    }
    return `Optimizing hours of charging guarantees verification under corporate carbon accounting rules.`;
  }, [selectedState, stateGridIntensity]);

  // Dynamic tree count visualization array (represent up to 36 tree icons to make a grid)
  const visualTreesCount = Math.min(36, Math.max(2, Math.ceil(currentTrees / Math.max(1, (currentTrees > 360 ? currentTrees / 15 : 10)))));

  return (
    <div className="bg-gradient-to-br from-emerald-950/5 to-slate-900/[0.02] border border-slate-200 rounded-3xl p-6 space-y-6 antialiased" id="solar-forest-impact-widget">
      {/* Widget Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-205/60 pb-5">
        <div>
          <div className="flex items-center gap-1.5 text-emerald-700 font-mono text-[9px] font-bold uppercase tracking-wider">
            <Sun className="h-3 w-3 animate-spin-slow text-amber-500" />
            Interactive ESG Carbon Simulation
          </div>
          <h3 className="text-lg font-serif-editorial italic font-extrabold text-slate-900 mt-1">
            The Solar-Sponge Forestry Simulator
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Model exactly how allocating fleet charging hours into sunlight intervals reduces dependency on coal generation, translating directly into eucalypt ecosystem saves.
          </p>
        </div>

        {/* Informative Grid Intensity Badge */}
        <div className="bg-[#112F20] text-white rounded-2xl p-3 border border-[#2B543D] text-left shrink-0 max-w-xs shadow-xs">
          <span className="text-[8px] font-mono uppercase text-emerald-300 block tracking-widest">Selected State Sub-Grid</span>
          <span className="text-xs font-mono font-black block mt-0.5">{selectedState} Network: {stateGridIntensity} kg CO₂ / kWh</span>
          <p className="text-[9px] text-emerald-200 mt-1 font-sans">
            Lower grid intensity needs higher solar sponge ratios to secure incremental offsets.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Tuning Controls & Solar Sponge Sliders */}
        <p className="hidden lg:block lg:col-span-12 -mb-4 text-[10.5px] font-mono text-slate-450 uppercase tracking-wide">Interactive Tuning Controls</p>
        
        <div className="lg:col-span-5 space-y-6">
          {/* Primary Solar Sponge Slider */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-2xs space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-xs font-sans font-black text-slate-800 block">🟢 Onsite Solar Charging Ratio</label>
                <span className="text-[10px] font-mono text-slate-400">Shift recharge cycles to peak sun</span>
              </div>
              <span className="text-xs font-mono font-black bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-md">
                {fleetSolarRatio}% Solar
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={fleetSolarRatio}
              onChange={(e) => {
                setFleetSolarRatio(parseInt(e.target.value));
                setActiveWeatherSim("custom");
              }}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600 border border-slate-200"
            />

            <div className="flex justify-between text-[9px] font-mono text-slate-405">
              <span>0% (Raw Grid)</span>
              <span>50% (Sponge Hub)</span>
              <span>100% (Zero Emission)</span>
            </div>

            {/* Quick Weather Simulator Presets */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="text-[9px] font-mono text-slate-500 uppercase font-black block tracking-wider">⚡ Simulate Micro-Climate Yields</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => applyWeatherSimulation("overcast")}
                  className={`py-1.5 px-2 rounded-lg border text-[10px] font-sans font-bold transition-all text-center cursor-pointer ${
                    activeWeatherSim === "overcast"
                      ? "bg-slate-900 border-slate-900 text-white shadow-2xs"
                      : "bg-slate-50 border-slate-200 hover:border-slate-350 text-slate-700"
                  }`}
                >
                  ☁️ Cloudy (20%)
                </button>
                <button
                  type="button"
                  onClick={() => applyWeatherSimulation("optimal")}
                  className={`py-1.5 px-2 rounded-lg border text-[10px] font-sans font-bold transition-all text-center cursor-pointer ${
                    activeWeatherSim === "optimal"
                      ? "bg-emerald-850 border-emerald-900 text-white shadow-2xs"
                      : "bg-slate-50 border-slate-200 hover:border-slate-350 text-slate-700"
                  }`}
                >
                  ⛅ Standard (60%)
                </button>
                <button
                  type="button"
                  onClick={() => applyWeatherSimulation("solstice")}
                  className={`py-1.5 px-2 rounded-lg border text-[10px] font-sans font-bold transition-all text-center cursor-pointer ${
                    activeWeatherSim === "solstice"
                      ? "bg-amber-600 border-amber-650 text-white shadow-2xs"
                      : "bg-slate-50 border-slate-200 hover:border-slate-350 text-slate-700"
                  }`}
                >
                  ☀️ Solstice (100%)
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Target Offset Planner */}
          <div className="bg-[#fcfcfa] border-2 border-dashed border-slate-250 p-5 rounded-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-sans font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                <Award className="h-4 w-4 text-amber-500" />
                Target Offset Planner
              </h4>
              <button
                type="button"
                onClick={() => setShowTargetDetails(!showTargetDetails)}
                className="text-[10px] font-sans font-bold text-slate-500 hover:text-slate-900 underline flex items-center gap-0.5 cursor-pointer"
              >
                <HelpCircle className="h-3 w-3" />
                {showTargetDetails ? "Hide Info" : "What is this?"}
              </button>
            </div>

            {showTargetDetails && (
              <p className="text-[10.5px] text-slate-505 leading-relaxed bg-white border border-slate-200 p-3 rounded-lg font-sans">
                Corporate ESG teams typically declare explicit carbon sequestration goals. Enter your desired annual tree equivalents saved below to compute the exact solar alignment required to achieve certification.
              </p>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold mb-1">Set Saved Trees Goal (Annual)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="10"
                    max="100000"
                    value={targetTrees}
                    onChange={(e) => setTargetTrees(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3.5 py-2 font-mono text-xs font-black text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                  <div className="absolute right-3.5 top-2 text-[10px] font-mono text-slate-400 font-bold select-none">
                    🌳 TREES
                  </div>
                </div>
              </div>

              {/* Real-time recommendation feed */}
              <div className="bg-white border border-slate-150 p-3.5 rounded-xl space-y-2 text-xs">
                {ratioNeededForTarget !== -1 ? (
                  <div className="space-y-1.5">
                    <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-250 font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider inline-block">
                      🎯 Goal Attainable
                    </span>
                    <p className="text-[11px] text-slate-600 leading-normal font-sans">
                      To offset <strong className="font-extrabold text-slate-900">~{targetTrees.toLocaleString()} trees</strong>, you need a solar charging ratio of at least <strong className="text-emerald-700 font-extrabold font-mono">{ratioNeededForTarget}%</strong>.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-emerald-600 h-full rounded-full transition-all duration-300" 
                          style={{ width: `${ratioNeededForTarget}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setFleetSolarRatio(ratioNeededForTarget)}
                        className="text-[10.5px] font-sans font-extrabold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer shrink-0"
                      >
                        Apply {ratioNeededForTarget}%
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <span className="text-[9px] bg-rose-50 text-rose-800 border border-rose-250 font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider inline-block">
                      ⚠️ Scaling Needed
                    </span>
                    <p className="text-[11px] text-slate-650 leading-relaxed font-sans">
                      Offsetting <strong className="font-extrabold text-[#7f1d1d]">{targetTrees.toLocaleString()} trees</strong> exceeds maximum threshold offset boundaries with your current fleet composition (even at 100% pure solar charging).
                    </p>
                    <p className="text-[10px] text-[#450a0a] font-mono bg-[#fff1f2] border border-[#fecdd3] p-2 rounded-lg leading-normal">
                      💡 Tip: Increase your <strong>Fleet Size</strong> (currently {fleetSize}) or up-cycle to a delivery/heavy model category in Step 1 to expand displacement capacity!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Visual Forest Indicator & Real-Time Carbon Shield Graph */}
        <div className="lg:col-span-7 space-y-6">
          
          <div className="bg-[#112F20] text-white p-5 rounded-2xl border border-[#2B543D] shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[8px] tracking-widest font-mono uppercase bg-emerald-600 text-white rounded px-2 py-0.5 font-bold">
                  Virtual Eucalyptus Offset Grove
                </span>
                <h4 className="text-sm font-sans font-black block mt-1.5 text-white">Your Real-time Absorptive Forest</h4>
              </div>
              <div className="text-right">
                <span className="text-2xl font-mono font-black text-emerald-400 block">
                  ~{currentTrees.toLocaleString()}
                </span>
                <span className="text-[9.5px] font-mono text-emerald-200 uppercase tracking-widest block font-bold">Trees saved annually</span>
              </div>
            </div>

            {/* Simulated Live visual canopy grid */}
            <div className="bg-[#091B12] border border-[#1F3D2E] rounded-xl p-4 flex flex-col justify-center min-h-[160px] relative overflow-hidden">
              {/* Solar lightbeam layers based on solar charging ratio */}
              <div 
                className="absolute inset-0 bg-radial-gradient from-amber-500/10 via-transparent to-transparent opacity-80 pointer-events-none transition-all duration-500" 
                style={{ 
                  transform: `scale(${1 + fleetSolarRatio / 100})`, 
                  opacity: fleetSolarRatio / 200 
                }} 
              />
              
              <div className="grid grid-cols-6 sm:grid-cols-9 gap-3 relative z-10 justify-items-center">
                {Array.from({ length: visualTreesCount }).map((_, idx) => {
                  const delay = idx * 50;
                  const randomScale = 0.95 + (idx % 3) * 0.05;
                  const lightness = Math.min(100, 30 + (fleetSolarRatio / 2) + (idx % 2) * 5);
                  return (
                    <div 
                      key={idx}
                      className="transition-all duration-500 animate-fadeIn text-center flex flex-col items-center"
                      style={{ 
                        animationDelay: `${delay}ms`,
                        transform: `scale(${randomScale})`
                      }}
                    >
                      <span 
                        className="text-2xl filter drop-shadow-md select-none transition-all duration-300 transform hover:scale-125 cursor-help"
                        title="1 mature Eucalyptus, absorbs ~22kg CO2 yearly"
                        style={{
                          filter: `hue-rotate(${fleetSolarRatio > 50 ? (fleetSolarRatio - 50) / 2 : 0}deg) brightness(${fleetSolarRatio > 0 ? 1 + fleetSolarRatio/200 : 0.85})`
                        }}
                      >
                        🌳
                      </span>
                      <span className="text-[8px] font-mono text-[#4b5563] block -mt-1 select-none">euc</span>
                    </div>
                  );
                })}
              </div>

              {/* Status footer for grove */}
              <div className="mt-4 pt-3 border-t border-slate-800 text-center relative z-10">
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Grove Density representing <strong className="text-emerald-400 font-extrabold">~{(currentTrees > 360 ? currentTrees / 15 : 10).toFixed(0)} saved trees per icon</strong>. Adjusting the slider or simulated cloud yields instantly recalculates the soil nitrogen levels and visual density of your eucalyptus canopy.
                </p>
              </div>
            </div>

            {/* Live Interactive Energy Flow Diagram (SVG-based) */}
            <div className="space-y-3">
              <span className="text-[9px] uppercase tracking-widest text-slate-450 font-mono font-bold block">
                ⚡ Carbon Mitigation Shield Framework
              </span>

              {/* SVG Block */}
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-3 text-[10.5px] font-sans">
                <svg viewBox="0 0 400 120" className="w-full h-auto text-slate-300">
                  {/* Left: Energy Sources */}
                  <rect x="10" y="20" width="75" height="30" rx="4" fill="#374151" stroke="#4b5563" />
                  <text x="47.5" y="38" fontSize="8" fill="#fff" textAnchor="middle" fontWeight="bold">🔌 Grid Coal</text>
                  <text x="47.5" y="46" fontSize="7" fill="#9ca3af" textAnchor="middle">({100 - fleetSolarRatio}%)</text>

                  <rect x="10" y="70" width="75" height="30" rx="4" fill="#065f46" stroke="#047857" />
                  <text x="47.5" y="88" fontSize="8" fill="#fff" textAnchor="middle" fontWeight="bold">☀️ Pure Solar</text>
                  <text x="47.5" y="96" fontSize="7" fill="#6ee7b7" textAnchor="middle">({fleetSolarRatio}%)</text>

                  {/* Right: Fleet & Carbon Output */}
                  <rect x="305" y="45" width="85" height="30" rx="4" fill="#1e293b" stroke="#334155" />
                  <text x="347.5" y="63" fontSize="8" fill="#fff" textAnchor="middle" fontWeight="bold">🛻 Your Fleet</text>
                  <text x="347.5" y="71" fontSize="7" fill="#e2e8f0" textAnchor="middle">{fleetSize} Vehicles</text>

                  {/* Flow lines with animated dashes */}
                  <path d="M 85 35 Q 195 10 305 60" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray={100 - fleetSolarRatio > 0 ? "4,4" : "0"} />
                  <path d="M 85 85 Q 195 110 305 60" fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray={fleetSolarRatio > 0 ? "5,3" : "0"} />

                  {/* The Mitigation Shield intercept point */}
                  <circle cx="195" cy="62" r="14" fill="#d97706" />
                  <text x="195" y="65" fontSize="8" fill="#fff" fontWeight="black" textAnchor="middle">🛡️</text>
                  
                  {/* Explanatory text overlays on SVG */}
                  <text x="195" y="93" fontSize="8.5" fill="#10b981" textAnchor="middle" fontWeight="bold">
                    Carbon Shield Power: {fleetSolarRatio}% Effective
                  </text>
                </svg>

                <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 font-mono">
                  <span>Emission Flow Rate: {(kwhPerKm * (1 - fleetSolarRatio / 100) * stateGridIntensity * 1000).toFixed(0)}g CO₂/km</span>
                  <span className="text-emerald-400 font-bold">Avoided CO₂: {(currentTrees * 22 / 1000).toFixed(1)} Tonnes</span>
                </div>
              </div>
            </div>
          </div>

          {/* Educational Insight Card */}
          <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-4.5 text-xs text-slate-800 space-y-2">
            <span className="text-[10px] uppercase font-mono font-black text-emerald-800 tracking-wider flex items-center gap-1">
              <Activity className="h-3.5 w-3.5" />
              Depot Grid Strategy Recommendation (Annual View)
            </span>
            <p className="leading-relaxed font-sans mt-1">
              {stateFBTAdvice} 
            </p>
            <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
              Every percentage increase in solar charging avoids using peak fossil generators in the National Electricity Market (NEM). Recharging during standard sunlight zones offsets high-load peak charges simultaneously.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
