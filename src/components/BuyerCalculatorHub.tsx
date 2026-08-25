import React, { useState, useMemo } from "react";
import { 
  Calculator, 
  DollarSign, 
  Sun, 
  Battery, 
  Zap, 
  TrendingUp, 
  HelpCircle, 
  ArrowRight, 
  Check, 
  Activity, 
  Timer,
  ChevronDown,
  Info
} from "lucide-react";
import { EV } from "../types";

interface BuyerCalculatorHubProps {
  catalog: EV[];
  selectedVehicle: EV | null;
  onSelectVehicle?: (ev: EV) => void;
  selectedState: string;
  activePersona?: string;
  onChangePersona?: (persona: "buyer" | "owner" | "fleet") => void;
}

export default function BuyerCalculatorHub({
  catalog,
  selectedVehicle,
  onSelectVehicle,
  selectedState,
  activePersona = "buyer",
  onChangePersona
}: BuyerCalculatorHubProps) {
  const [activeTab, setActiveTab] = useState<"finance" | "solar" | "charging">("finance");

  // Local vehicle state selection
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    selectedVehicle ? selectedVehicle.id : (catalog[0]?.id || "")
  );

  // Sync state vehicle when props change
  React.useEffect(() => {
    if (selectedVehicle) {
      setSelectedVehicleId(selectedVehicle.id);
    }
  }, [selectedVehicle]);

  const activeVehicle = useMemo(() => {
    return catalog.find(v => v.id === selectedVehicleId) || selectedVehicle || catalog[0] || null;
  }, [catalog, selectedVehicleId, selectedVehicle]);

  const currentVehicle = activeVehicle;

  // Group catalog by Brand for neat dropdown grouping
  const groupedVehicles = useMemo(() => {
    const groups: Record<string, EV[]> = {};
    catalog.forEach(car => {
      if (!groups[car.brand]) {
        groups[car.brand] = [];
      }
      groups[car.brand].push(car);
    });
    return groups;
  }, [catalog]);

  // -------------------------------------------------------------
  // TAB 1: FINANCE COMPARATOR STATE
  // -------------------------------------------------------------
  const [financeTermYears, setFinanceTermYears] = useState<number>(5);
  const [loanInterestRate, setLoanInterestRate] = useState<number>(7.49);
  const [incomeBracket, setIncomeBracket] = useState<number>(120000); // annual pre-tax
  const [marginalTaxRate, setMarginalTaxRate] = useState<number>(0.30); // default corresponding to $120,000 (30% bracket)
  const [cashOpportunityRate, setCashOpportunityRate] = useState<number>(4.5); // interest they'd earn keeping cash in offset/bank
  const [customMSRPOverride, setCustomMSRPOverride] = useState<number | null>(null);

  // Australian tax brackets selector
  const AussieTaxBrackets = [
    { label: "16% Bracket ($18,201 – $45,000)", rate: 0.16 },
    { label: "30% Bracket ($45,001 – $135,000)", rate: 0.30 },
    { label: "37% Bracket ($135,001 – $190,000)", rate: 0.37 },
    { label: "45% Bracket ($190,001+)", rate: 0.45 }
  ];

  const getMarginalTaxRate = (income: number): number => {
    if (income <= 18200) return 0;
    if (income <= 45000) return 0.16; // 16%
    if (income <= 135000) return 0.30; // 30%
    if (income <= 190000) return 0.37; // 37%
    return 0.45; // 45%
  };

  // Sync salary slider shifts with marginalTaxRate
  const handleIncomeSliderChange = (val: number) => {
    setIncomeBracket(val);
    setMarginalTaxRate(getMarginalTaxRate(val));
  };

  // Sync dropdown shifts with typical income values
  const handleTaxBracketDropdownChange = (rate: number) => {
    setMarginalTaxRate(rate);
    if (rate === 0.16) setIncomeBracket(35000);
    else if (rate === 0.30) setIncomeBracket(90000);
    else if (rate === 0.37) setIncomeBracket(160000);
    else if (rate === 0.45) setIncomeBracket(220000);
  };

  // Calculations for Finance Comparator
  const financeCalculations = useMemo(() => {
    const baseMSRP = currentVehicle ? currentVehicle.priceMSRP : 55000;
    const purchasePrice = customMSRPOverride !== null ? customMSRPOverride : (currentVehicle?.driveawayEst || baseMSRP);
    
    const lctThreshold = 91387; // Luxury Car Tax EV limit
    const isFbtExempt = purchasePrice <= lctThreshold;

    // 1. CASH PURCHASE
    // Capital outlay up front.
    const cashOutlay = purchasePrice;
    // Lost interest (opportunity cost) on cash over the term (compound interest after tax)
    const afterTaxOpportunityRate = cashOpportunityRate * (1 - marginalTaxRate);
    const lostOpportunityCost = purchasePrice * (Math.pow(1 + afterTaxOpportunityRate / 100, financeTermYears) - 1);
    const totalCashCost5Yr = cashOutlay + lostOpportunityCost;

    // 2. STANDARD SECURED LOAN
    // standard monthly principal & interest payment
    const monthlyRate = (loanInterestRate / 100) / 12;
    const totalMonths = financeTermYears * 12;
    let monthlyPayment = 0;
    if (monthlyRate > 0) {
      monthlyPayment = purchasePrice * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
    } else {
      monthlyPayment = purchasePrice / totalMonths;
    }
    const totalPaymentsStandard = monthlyPayment * totalMonths;
    const totalInterestStandard = totalPaymentsStandard - purchasePrice;
    const totalLoanCost5Yr = totalPaymentsStandard;

    // 3. NOVATED LEASE (Salary Packaging with FBT Exemption)
    // Under Australian FBT guidelines for eligible electric vehicles:
    // All lease payments and vehicle running costs (insurance, maintenance, electricity) are paid pre-tax.
    // This reduces taxable salary, saving income tax equivalent to the marginal tax rate!
    // Typically, leasing companies calculate a packaged lease rate which includes interest, depreciation, and running costs.
    // Let's assume a typical EV leasing factor of ~1.4% of car value per month (inclusive of all running costs pre-tax), 
    // and then apply the heavy tax shield.
    const averageAnnualRunningCosts = 2400; // Insurance (~$1400), Servicing (~$300), electricity/power (~$700)
    const annualLeasePreTaxStandard = (purchasePrice * 0.16) + averageAnnualRunningCosts; // estimate lease amortization + run costs
    
    // If FBT exempt, 100% of the cost is paid pre-tax (no FBT liability).
    // If not FBT exempt, FBT must be paid or offset with post-tax contributions (reducing savings dramatically).
    const leaseTaxShieldEfficiency = isFbtExempt ? marginalTaxRate : marginalTaxRate * 0.35; // FBT exemption heavily amplifies the tax shield
    
    const annualNetCostNovated = annualLeasePreTaxStandard * (1 - leaseTaxShieldEfficiency);
    const totalNovatedCost5Yr = annualNetCostNovated * financeTermYears;
    const monthlyNetNovated = annualNetCostNovated / 12;
    
    // Net savings
    const novatedVsLoanSavings = totalLoanCost5Yr - totalNovatedCost5Yr;
    const novatedVsCashSavings = totalCashCost5Yr - totalNovatedCost5Yr;

    return {
      purchasePrice,
      cashOutlay,
      lostOpportunityCost,
      totalCashCost5Yr,
      monthlyLoanPayment: monthlyPayment,
      totalInterestStandard,
      totalLoanCost5Yr,
      isFbtExempt,
      annualLeasePreTaxStandard,
      monthlyNetNovated,
      totalNovatedCost5Yr,
      novatedVsLoanSavings,
      novatedVsCashSavings,
      averageAnnualRunningCosts
    };
  }, [currentVehicle, financeTermYears, loanInterestRate, marginalTaxRate, cashOpportunityRate, customMSRPOverride]);


  // -------------------------------------------------------------
  // TAB 2: SOLAR MATCH STATE
  // -------------------------------------------------------------
  const [solarCapacityKw, setSolarCapacityKw] = useState<number>(6.6); // typical size in Australia
  const [dailySolarSurplusKwh, setDailySolarSurplusKwh] = useState<number>(18); // typical excess solar exported/day
  const [smartWallboxCost, setSmartWallboxCost] = useState<number>(2400); // Smart solar-aware charger price installed (e.g. Zappi, Fronius)
  const [gridOffpeakRate, setGridOffpeakRate] = useState<number>(0.22); // $/kWh grid price
  const [solarFeedInTariff, setSolarFeedInTariff] = useState<number>(0.06); // $/kWh Feed-in credit lost by not exporting

  // Solar Match Calculations
  const solarCalculations = useMemo(() => {
    // Car efficiency averages around 16.5 kWh per 100 km (or 6.06 km per kWh)
    const efficiencyKwhPerKm = 0.165; 
    
    // Maximum possible home solar charging per day based on daily surplus
    // (Typical home chargers are 7.4 kW, which easily devours up to 18-30 kWh in 3-4 solar peak hours)
    const potentialDailySolarChargedKwh = Math.min(dailySolarSurplusKwh, 32); // capped at maximum single-day commuter requirements
    
    const dailyFreeRangeKm = potentialDailySolarChargedKwh / efficiencyKwhPerKm;
    const annualFreeRangeKm = dailyFreeRangeKm * 300; // Assuming 300 driving/charging days/year
    
    // Financial savings per year:
    // Instead of importing grid power at offpeak rate (e.g., $0.22/kWh), we use solar.
    // However, we lose the Solar Feed-In Tariff credit (e.g., $0.06/kWh) we would have received by exporting.
    // Net arbitrage savings = (Grid Rate - Solar Feed-in) per kWh.
    const netSavingsPerKwh = Math.max(0.01, gridOffpeakRate - solarFeedInTariff);
    const annualElectricityBillSavings = (potentialDailySolarChargedKwh * 300) * netSavingsPerKwh;
    
    // Payback period of installing a solar-tracking smart charger instead of regular wallbox
    // (Assume standard wallbox is $1400, so smart upgrade incremental premium is Smart Charger Cost - $1400, or payback on full cost)
    const smartChargerPaybackYears = smartWallboxCost / annualElectricityBillSavings;

    return {
      potentialDailySolarChargedKwh,
      dailyFreeRangeKm,
      annualFreeRangeKm,
      netSavingsPerKwh,
      annualElectricityBillSavings,
      smartChargerPaybackYears
    };
  }, [solarCapacityKw, dailySolarSurplusKwh, smartWallboxCost, gridOffpeakRate, solarFeedInTariff]);


  // -------------------------------------------------------------
  // TAB 3: CHARGE TIME & TAPER CURVE SIMULATOR STATE
  // -------------------------------------------------------------
  const [chargerSpeedKw, setChargerSpeedKw] = useState<number>(150); // slider from 2.3 to 350
  const [startSoc, setStartSoc] = useState<number>(10);
  const [targetSoc, setTargetSoc] = useState<number>(80);

  // Charging Speed Presets
  const chargerPresets = [
    { name: "Regular Wall Plug (AC)", speed: 2.3, desc: "Standard 10A home socket trickle" },
    { name: "Single-Phase Wallbox (AC)", speed: 7.4, desc: "Dedicated home charger (common)" },
    { name: "Three-Phase Public (AC)", speed: 22, desc: "Destination AC charger" },
    { name: "Local Fast Charger (DC)", speed: 50, desc: "Suburban shopping center rapid DC" },
    { name: "Highway Fast Charger (DC)", speed: 150, desc: "State highway corridor ultra-rapid" },
    { name: "Hyper-Dome DC (DC)", speed: 350, desc: "Maximum corridor ultra-speed DC" }
  ];

  // Charging Simulator Calculations
  const chargingCalculations = useMemo(() => {
    const batterySize = currentVehicle.batteryCapacity || 65;
    const rangeMax = currentVehicle.rangeWLTP || 450;
    
    // Simulate real charging speed curve! 
    // In lithium batteries (especially NMC), fast chargers cannot sustain peak power above 50% SoC due to thermal load.
    // Below 50% SoC: can receive up to Charger Speed (capped at car's maximum speed, say 150 kW for typical EVs).
    // 50% to 80% SoC: drops linearly as battery fills. Average speed is about 75% of charger speed.
    // 80% to 90% SoC: heavy tapering. Average speed drops to 40% of charger speed.
    // 90% to 100% SoC: trickle charge. Average speed drops to 15% of charger speed (usually capped around 11-15 kW max).
    
    const carMaxDcLimit = currentVehicle.priceMSRP > 80000 ? 250 : 150; // high-end premium cars support higher DC speeds
    const effectiveMaxSpeed = Math.min(chargerSpeedKw, carMaxDcLimit);

    // Calculate energy required in kWh
    const targetEnergyKwh = batterySize * (targetSoc - startSoc) / 100;
    
    // Let's compute charge time step-by-step to be high-fidelity (1% increments)
    let totalMinutes = 0;
    const curvePoints: { soc: number; speed: number }[] = [];

    for (let soc = startSoc; soc < targetSoc; soc++) {
      let speedAtSoc = effectiveMaxSpeed;
      if (chargerSpeedKw > 22) { // DC Fast Charger Tapering
        if (soc >= 90) {
          speedAtSoc = Math.min(effectiveMaxSpeed * 0.15, 11); // extreme trickle
        } else if (soc >= 80) {
          // linear scale from 40% speed down to 15% speed
          const ratio = (soc - 80) / 10;
          speedAtSoc = effectiveMaxSpeed * (0.40 - ratio * 0.25);
        } else if (soc >= 50) {
          // linear scale from 100% speed down to 40% speed
          const ratio = (soc - 50) / 30;
          speedAtSoc = effectiveMaxSpeed * (1.0 - ratio * 0.60);
        }
      } else { // AC Chargers have no thermal tapering
        speedAtSoc = chargerSpeedKw;
      }
      
      speedAtSoc = Math.max(speedAtSoc, 1.5); // won't drop below a basic trickle
      
      // energy for 1% of battery
      const onePercentKwh = batterySize / 100;
      // time in hours = energy / speed
      const hoursForOnePercent = onePercentKwh / speedAtSoc;
      totalMinutes += hoursForOnePercent * 60;

      // Save a few sample points for the curve chart
      if (soc % 10 === 0 || soc === startSoc || soc === targetSoc - 1) {
        curvePoints.push({ soc, speed: Math.round(speedAtSoc * 10) / 10 });
      }
    }

    const rangeAddedKm = rangeMax * (targetSoc - startSoc) / 100;
    const averageChargingPower = targetEnergyKwh / (totalMinutes / 60);

    return {
      batterySize,
      targetEnergyKwh,
      totalMinutes: Math.round(totalMinutes),
      rangeAddedKm: Math.round(rangeAddedKm),
      curvePoints,
      averageChargingPower: Math.round(averageChargingPower * 10) / 10,
      carMaxDcLimit
    };
  }, [chargerSpeedKw, startSoc, targetSoc, currentVehicle]);

  return (
    <div className="bg-white border-2 border-slate-900 rounded-none p-4 sm:p-6 space-y-6 text-left" id="buyer-advocacy-calculator-hub">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex-1">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#bd8d3c] font-black block">
            Adviser Tools Panel
          </span>
          <h3 className="text-2xl font-serif italic font-bold text-slate-950 mt-1 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-800" />
            {activePersona === "owner" 
              ? "EV Owner Interactive Calibrator Suite" 
              : activePersona === "fleet" 
              ? "Corporate Fleet Interactive Calibrator Suite" 
              : "EV Buyer Interactive Calibrator Suite"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            {activePersona === "owner"
              ? "Optimized for active electric vehicle owners. Fine-tune your domestic rooftop solar sponge captures, analyze battery health, and run premium tax-offset scenarios to minimize charging expenses."
              : activePersona === "fleet"
              ? "Designed for corporate operations. Model multi-vehicle volume rebates, size commercial depot grid loads, and track ESG carbon offsets for your enterprise fleet."
              : "Adopted from the requirements of astute Australian electric vehicle buyers. Run high-fidelity comparisons on FBT salary packaging shields, domestic rooftop solar sponge captures, and thermal rapid-charger tapering speeds."}
          </p>

          {/* Profile Switcher (Access to other profiles) */}
          <div className="flex flex-wrap items-center gap-2 mt-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl w-full">
            <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-slate-500 mr-2 flex items-center gap-1 shrink-0">
              <span>🎯</span> Active Advisory Profile:
            </span>
            <div className="flex gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onChangePersona?.("buyer")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                  activePersona === "buyer"
                    ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                    : "bg-white border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300"
                }`}
                id="switcher-btn-buyer"
              >
                🚗 Buyer
              </button>
              <button
                type="button"
                onClick={() => onChangePersona?.("owner")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                  activePersona === "owner"
                    ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                    : "bg-white border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300"
                }`}
                id="switcher-btn-owner"
              >
                ⚡ Owner
              </button>
              <button
                type="button"
                onClick={() => onChangePersona?.("fleet")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                  activePersona === "fleet"
                    ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                    : "bg-white border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300"
                }`}
                id="switcher-btn-fleet"
              >
                🏢 Fleet
              </button>
            </div>
            <span className="text-[9.5px] text-slate-400 font-sans italic ml-auto md:block hidden">
              Switching profiles updates default recommendations across the app.
            </span>
          </div>
        </div>
        
        {/* Quick Vehicle Select Sync (Fully Enabled to be Changed with Global Sync) */}
        <div className="bg-[#FAF5E8] border-2 border-amber-300 p-3 rounded-xl flex items-start gap-2.5 text-xs shrink-0 w-full md:max-w-xs shadow-sm">
          <Battery className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <label htmlFor="calibrator-vehicle-select" className="text-[9px] uppercase font-extrabold text-slate-500 block font-mono">
              Calibrator Model (Focus EV):
            </label>
            <div className="relative mt-0.5">
              <select
                id="calibrator-vehicle-select"
                value={selectedVehicleId}
                onChange={(e) => {
                  const targetId = e.target.value;
                  setSelectedVehicleId(targetId);
                  const matching = catalog.find(v => v.id === targetId);
                  if (matching) {
                    onSelectVehicle?.(matching);
                  }
                }}
                className="w-full bg-transparent font-bold text-slate-900 border-b border-amber-200 py-0.5 focus:ring-0 focus:outline-none cursor-pointer text-xs pr-4 appearance-none"
              >
                {catalog.map(car => (
                  <option key={car.id} value={car.id} className="text-slate-900 bg-white">
                    {car.brand} {car.model} ({car.batteryCapacity} kWh)
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1 text-slate-500">
                <ChevronDown className="w-3 h-3" />
              </div>
            </div>
            <span className="text-[8px] font-mono text-amber-700/80 block mt-1 uppercase font-bold">
              🔄 Updates focus car globally
            </span>
          </div>
        </div>
      </div>

      {/* Tab Selectors */}
      <div className="flex flex-col space-y-2 mb-1" id="buyer-calculator-hub-selectors">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-emerald-800 flex items-center gap-1.5 bg-emerald-50 border border-emerald-150 px-2.5 py-1 rounded-md">
            <span className="inline-block w-1.5 h-1.5 bg-emerald-600 rounded-full animate-pulse" />
            Interactive Calculator Modules (Click any tab to switch simulator)
          </span>
          <span className="text-[10px] text-slate-400 italic hidden sm:inline">
            * Fully integrated with your currently selected EV
          </span>
        </div>
        
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-250" id="calculator-hub-tab-strip">
          <button
            type="button"
            onClick={() => setActiveTab("finance")}
            className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer flex items-center justify-center gap-2 shadow-xs ${
              activeTab === "finance"
                ? "bg-[#3F5E4D] text-white font-extrabold border-2 border-emerald-900 shadow-sm"
                : "bg-white border-2 border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:border-slate-400"
            }`}
            id="tab-btn-finance"
          >
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            1. Tax Shield & Lease
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("solar")}
            className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer flex items-center justify-center gap-2 shadow-xs ${
              activeTab === "solar"
                ? "bg-[#3F5E4D] text-white font-extrabold border-2 border-emerald-900 shadow-sm"
                : "bg-white border-2 border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:border-slate-400"
            }`}
            id="tab-btn-solar"
          >
            <Sun className="w-3.5 h-3.5 text-amber-600" />
            2. Solar & Charger Match
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("charging")}
            className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer flex items-center justify-center gap-2 shadow-xs ${
              activeTab === "charging"
                ? "bg-[#3F5E4D] text-white font-extrabold border-2 border-emerald-900 shadow-sm"
                : "bg-white border-2 border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:border-slate-400"
            }`}
            id="tab-btn-charging"
          >
            <Timer className="w-3.5 h-3.5 text-emerald-600" />
            3. Fast Charge Speed Sim
          </button>
        </div>
      </div>

      {/* TAB 1 CONTENT: FINANCIAL TAX SHIELD & LEASE COMPARATOR */}
      {activeTab === "finance" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="finance-tab-pane">
          {/* Inputs Column */}
          <div className="lg:col-span-4 space-y-4 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
            <h4 className="text-xs uppercase font-bold text-slate-700 tracking-wider font-mono">
              Configure Acquisition Settings
            </h4>

            {/* Interactive Vehicle Selector */}
            <div className="space-y-1">
              <label className="block text-[10px] uppercase tracking-wide font-bold text-slate-500">
                Select Vehicle for Simulation
              </label>
              <select
                value={selectedVehicleId}
                onChange={(e) => {
                  setSelectedVehicleId(e.target.value);
                  setCustomMSRPOverride(null); // Reset override when switching cars
                }}
                className="w-full bg-white border border-slate-200 text-xs p-2 focus:outline-none focus:border-slate-500 rounded-lg cursor-pointer text-slate-850"
              >
                {(Object.entries(groupedVehicles) as Array<[string, EV[]]>).map(([brand, cars]) => (
                  <optgroup key={brand} label={brand}>
                    {cars.map((car) => (
                      <option key={car.id} value={car.id}>
                        {car.brand} {car.model} (${(car.driveawayEst || car.priceMSRP).toLocaleString()} AUD)
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Custom MSRP / Purchase Price Override */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Purchase Cost Override</span>
                <strong className="font-mono">${financeCalculations.purchasePrice.toLocaleString()}</strong>
              </div>
              <input
                type="range"
                min="25000"
                max="140000"
                step="1000"
                value={financeCalculations.purchasePrice}
                onChange={(e) => setCustomMSRPOverride(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <div className="flex justify-between items-center text-[9px] text-slate-500 mt-1">
                <span>Min: $25k</span>
                {customMSRPOverride !== null && (
                  <button
                    type="button"
                    onClick={() => setCustomMSRPOverride(null)}
                    className="text-emerald-600 hover:underline font-bold"
                  >
                    Reset to Default
                  </button>
                )}
                <span>Max: $140k</span>
              </div>
            </div>

            {/* Annual Pre-Tax Salary (Income Bracket) */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Annual Pre-Tax Salary</span>
                <strong className="font-mono">${incomeBracket.toLocaleString()} AUD</strong>
              </div>
              <input
                type="range"
                min="45000"
                max="250000"
                step="5000"
                value={incomeBracket}
                onChange={(e) => handleIncomeSliderChange(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <p className="text-[9.5px] text-slate-500 leading-snug">
                Drag to match your yearly income. Higher brackets save significantly more on pre-tax package benefits.
              </p>
            </div>

            {/* Tax Bracket */}
            <div className="space-y-1">
              <label className="block text-[10px] uppercase tracking-wide font-bold text-slate-500">
                Your Marginal Tax Bracket
              </label>
              <select
                value={marginalTaxRate}
                onChange={(e) => handleTaxBracketDropdownChange(parseFloat(e.target.value))}
                className="w-full bg-white border border-slate-200 text-xs p-2 focus:outline-none focus:border-slate-500 rounded-lg cursor-pointer text-slate-850"
              >
                {AussieTaxBrackets.map((b, idx) => (
                  <option key={idx} value={b.rate}>{b.label}</option>
                ))}
              </select>
              <p className="text-[9.5px] text-slate-500 leading-snug">
                Automatically calculated based on your pre-tax salary, or manually overridden here.
              </p>
            </div>

            {/* FBT eligibility status badge in settings */}
            <div className={`p-3 rounded-xl border text-xs flex flex-col gap-1 ${
              financeCalculations.isFbtExempt 
                ? "bg-emerald-50/50 border-emerald-200 text-emerald-850" 
                : "bg-amber-50/50 border-amber-200 text-amber-850"
            }`}>
              <div className="flex items-center gap-1.5 font-bold uppercase text-[9px] tracking-wider">
                <span className={`w-2 h-2 rounded-full ${financeCalculations.isFbtExempt ? "bg-emerald-600" : "bg-amber-500"}`} />
                {financeCalculations.isFbtExempt ? "✓ FBT EXEMPT STATUS APPROVED" : "✕ EXCEEDS FBT EXEMPT LIMIT"}
              </div>
              <p className="text-[10px] leading-relaxed">
                {financeCalculations.isFbtExempt 
                  ? "Approved: Full pre-tax FBT exemption applies up to $91,387 threshold." 
                  : "FBT applies: MSRP exceeds the $91,387 statutory cap, restricting novated savings."}
              </p>
            </div>

            {/* Interest Rate */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Finance Interest Rate</span>
                <strong className="font-mono">{loanInterestRate.toFixed(2)}% p.a.</strong>
              </div>
              <input
                type="range"
                min="4.49"
                max="12.99"
                step="0.25"
                value={loanInterestRate}
                onChange={(e) => setLoanInterestRate(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            {/* Ownership Term */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Acquisition Horizon Term</span>
                <strong className="font-mono">{financeTermYears} Years</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={financeTermYears}
                onChange={(e) => setFinanceTermYears(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            {/* Cash Opportunity Cost Rate */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Cash Opportunity Yield</span>
                <strong className="font-mono">{cashOpportunityRate.toFixed(1)}% p.a.</strong>
              </div>
              <input
                type="range"
                min="2.0"
                max="7.0"
                step="0.5"
                value={cashOpportunityRate}
                onChange={(e) => setCashOpportunityRate(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
            </div>
          </div>

          {/* Outputs Column */}
          <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
            {/* Headline Banner */}
            <div className="p-4 rounded-xl flex items-start gap-3 text-xs" style={{ background: financeCalculations.isFbtExempt ? "#edfbf3" : "#fbf5ed", border: financeCalculations.isFbtExempt ? "1px solid #c2ecd0" : "1px solid #eed6bd" }}>
              <Zap className={`w-5 h-5 shrink-0 mt-0.5 ${financeCalculations.isFbtExempt ? "text-emerald-700" : "text-amber-700"}`} />
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${financeCalculations.isFbtExempt ? "text-emerald-800" : "text-amber-800"}`}>
                  {financeCalculations.isFbtExempt ? "✓ FBT Exemption Eligible (Luxury Car Tax Exempt)" : "✖ Exceeds Luxury Car Tax Limit"}
                </span>
                <h5 className="font-serif italic text-sm font-bold text-slate-950 mt-1">
                  {financeCalculations.isFbtExempt 
                    ? `Pure EV Novated Lease unlocks extreme pre-tax savings under Federal FBT guidelines.` 
                    : `This vehicle costs $${financeCalculations.purchasePrice.toLocaleString()} driveaway, exceeding the current $91,387 Luxury Car Tax limit for fuel-efficient vehicles. Novated savings are restricted.`}
                </h5>
                <p className="text-slate-600 mt-1 text-[11px] leading-relaxed">
                  Australian guidelines allow employees to finance and run eligible zero-emission vehicles entirely out of pre-tax salary. No Fringe Benefits Tax is levied on the employer or employee, bypassing the standard 20% flat car-FBT rate.
                </p>
              </div>
            </div>

            {/* Three-Way Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Cash Card */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col justify-between relative">
                <div>
                  <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block">Horizon Path I</span>
                  <strong className="text-sm text-slate-900 block mt-1">Outright Cash Purchase</strong>
                  <p className="text-[10px] text-slate-500 leading-relaxed mt-1">
                    Paying cash avoids interest charges entirely, but ties up valuable capital that could offset home loan interest.
                  </p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-200/60">
                  <span className="text-[9px] uppercase text-slate-400 block font-mono">Total 5-Yr Real Cost:</span>
                  <span className="text-lg font-extrabold text-slate-900 block mt-0.5">
                    ${Math.round(financeCalculations.totalCashCost5Yr).toLocaleString()}
                  </span>
                  <span className="text-[9.5px] text-slate-500 block leading-snug mt-1">
                    (Includes ${Math.round(financeCalculations.lostOpportunityCost).toLocaleString()} lost savings yields)
                  </span>
                </div>
              </div>

              {/* Loan Card */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col justify-between relative">
                <div>
                  <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block">Horizon Path II</span>
                  <strong className="text-sm text-slate-900 block mt-1">Dealer or Bank Finance</strong>
                  <p className="text-[10px] text-slate-500 leading-relaxed mt-1">
                    Secured car loan with monthly principal and interest payments from your standard after-tax income.
                  </p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-200/60">
                  <span className="text-[9px] uppercase text-slate-400 block font-mono">Monthly P&amp;I Repayment:</span>
                  <span className="text-sm font-bold text-slate-900 block">
                    ${Math.round(financeCalculations.monthlyLoanPayment).toLocaleString()} / month
                  </span>
                  <span className="text-[9px] uppercase text-slate-400 block font-mono mt-2">Total 5-Yr Cost:</span>
                  <span className="text-lg font-extrabold text-slate-900 block mt-0.5">
                    ${Math.round(financeCalculations.totalLoanCost5Yr).toLocaleString()}
                  </span>
                  <span className="text-[9.5px] text-slate-500 block leading-snug mt-1">
                    (Includes ${Math.round(financeCalculations.totalInterestStandard).toLocaleString()} total interest paid)
                  </span>
                </div>
              </div>

              {/* Novated Lease Card */}
              <div className="bg-emerald-50 border-2 border-emerald-500/40 p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-emerald-600 text-white font-mono font-bold text-[8px] uppercase tracking-widest px-2 py-0.5 rounded-bl-lg">
                  RECOMMENDED
                </div>
                <div>
                  <span className="text-[9px] uppercase font-mono font-bold text-emerald-700 block">Horizon Path III</span>
                  <strong className="text-sm text-emerald-950 block mt-1 flex items-center gap-1">
                    Novated Lease (FBT-Ex)
                  </strong>
                  <p className="text-[10px] text-emerald-900/80 leading-relaxed mt-1">
                    Pay both lease finance AND all driving costs (power, tyres, comprehensive insurance) from pre-tax income!
                  </p>
                </div>
                <div className="pt-4 mt-4 border-t border-emerald-200">
                  <span className="text-[9px] uppercase text-emerald-700 block font-mono">Net Monthly Cost:</span>
                  <span className="text-sm font-bold text-emerald-950 block">
                    ${Math.round(financeCalculations.monthlyNetNovated).toLocaleString()} / month
                  </span>
                  <span className="text-[9px] uppercase text-emerald-700 block font-mono mt-2">Total 5-Yr Cost:</span>
                  <span className="text-xl font-extrabold text-emerald-800 block mt-0.5">
                    ${Math.round(financeCalculations.totalNovatedCost5Yr).toLocaleString()}
                  </span>
                  <span className="text-[9.5px] text-emerald-700 block mt-1">
                    100% of running costs bundled in pre-tax payroll!
                  </span>
                </div>
              </div>
            </div>

            {/* Total Savings Breakdown */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-[#bd8d3c] uppercase font-extrabold tracking-widest block">Comparative Savings Review</span>
                <h6 className="text-base font-serif font-bold text-slate-900 italic">
                  Potential Package Advantages
                </h6>
                <p className="text-[11px] text-slate-500 max-w-xl leading-relaxed">
                  By salary packaging this {currentVehicle.brand} {currentVehicle.model}, you substitute standard income tax payments for car payments. This generates a direct shield of up to <strong>30% to 45%</strong> depending on your income tier.
                </p>
              </div>
              <div className="space-y-2 text-right shrink-0">
                {financeCalculations.novatedVsLoanSavings > 0 && (
                  <div className="bg-white border border-emerald-100 p-2.5 rounded-lg">
                    <span className="text-[8.5px] font-mono uppercase text-emerald-700 block font-semibold">Lease vs. Bank Finance Savings:</span>
                    <strong className="text-lg font-black text-emerald-600 block leading-none">
                      +${Math.round(financeCalculations.novatedVsLoanSavings).toLocaleString()} AUD
                    </strong>
                  </div>
                )}
                {financeCalculations.novatedVsCashSavings > 0 && (
                  <div className="bg-white border border-emerald-100 p-2.5 rounded-lg">
                    <span className="text-[8.5px] font-mono uppercase text-emerald-700 block font-semibold">Lease vs. Cash Real Savings:</span>
                    <strong className="text-sm font-bold text-emerald-600 block leading-none">
                      +${Math.round(financeCalculations.novatedVsCashSavings).toLocaleString()} AUD
                    </strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2 CONTENT: SOLAR MATCH & SMART CHARGER OPTIMIZER */}
      {activeTab === "solar" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="solar-tab-pane">
          {/* Inputs Column */}
          <div className="lg:col-span-4 space-y-4 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
            <h4 className="text-xs uppercase font-bold text-slate-700 tracking-wider font-mono">
              Rooftop Solar & Charging Rates
            </h4>

            {/* Solar system size */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Rooftop Solar Array Capacity</span>
                <strong className="font-mono">{solarCapacityKw} kW</strong>
              </div>
              <input
                type="range"
                min="3.0"
                max="15.0"
                step="0.5"
                value={solarCapacityKw}
                onChange={(e) => setSolarCapacityKw(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            {/* Excess Solar surplus */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Average Daily Export/Surplus</span>
                <strong className="font-mono">{dailySolarSurplusKwh} kWh</strong>
              </div>
              <input
                type="range"
                min="5"
                max="50"
                step="1"
                value={dailySolarSurplusKwh}
                onChange={(e) => setDailySolarSurplusKwh(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <p className="text-[9.5px] text-slate-500 leading-snug">
                The average excess solar energy generated by your panels during mid-day that is exported back to the grid.
              </p>
            </div>

            {/* Solar Feed in tariff */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Solar Feed-In Credit Rate</span>
                <strong className="font-mono">${solarFeedInTariff.toFixed(2)}/kWh</strong>
              </div>
              <input
                type="range"
                min="0.03"
                max="0.15"
                step="0.01"
                value={solarFeedInTariff}
                onChange={(e) => setSolarFeedInTariff(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <p className="text-[9.5px] text-slate-500">
                The credit you receive on your bill for exporting power (typically 5c to 10c in Australia).
              </p>
            </div>

            {/* Standard grid offpeak */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Standard Grid Charging Cost</span>
                <strong className="font-mono">${gridOffpeakRate.toFixed(2)}/kWh</strong>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.45"
                step="0.01"
                value={gridOffpeakRate}
                onChange={(e) => setGridOffpeakRate(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <p className="text-[9.5px] text-slate-500">
                Your household tariff rate for electricity imported during overnight offpeak periods.
              </p>
            </div>

            {/* Smart Wallbox upgrade price */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Smart Solar Wallbox Cost (Hardware + Install)</span>
                <strong className="font-mono">${smartWallboxCost.toLocaleString()}</strong>
              </div>
              <input
                type="range"
                min="600"
                max="3500"
                step="100"
                value={smartWallboxCost}
                onChange={(e) => setSmartWallboxCost(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <p className="text-[9.5px] text-slate-500 leading-snug">
                Hardware ranges from under $1,000 to $2,500. Standard Australian single-phase home installation or switchboard wiring adds $600 to $2,000+ depending on complexity.
              </p>
            </div>
          </div>

          {/* Outputs Column */}
          <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
            {/* Solar Visual Match Graph */}
            <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl text-xs space-y-4">
              <h5 className="font-serif italic text-base font-bold text-slate-900">
                Rooftop Solar Sponge Energy Capture Simulator
              </h5>
              <div className="w-full bg-slate-100 p-4 border border-slate-200 rounded-xl relative flex flex-col justify-between gap-4">
                {/* 24-hr visual timeline of solar generation vs car charging */}
                <div className="space-y-1">
                  <span className="text-[9px] uppercase font-mono text-slate-400 block font-bold">Rooftop Solar Matching curve (10:00 AM - 3:00 PM)</span>
                  <div className="h-20 flex items-end gap-1.5 pt-4">
                    {Array.from({ length: 24 }).map((_, hour) => {
                      // draw generation curve peak at 12pm-1pm (hour 12, 13)
                      const isSolarPeak = hour >= 9 && hour <= 15;
                      const solarGenHeight = isSolarPeak ? Math.sin((hour - 9) / 6 * Math.PI) * 100 : 0;
                      
                      return (
                        <div key={hour} className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-help">
                          {/* Solar bar */}
                          {solarGenHeight > 0 && (
                            <div 
                              className="w-full bg-amber-400/80 rounded-t-xs transition-all group-hover:bg-amber-400" 
                              style={{ height: `${solarGenHeight}%` }} 
                            />
                          )}
                          {/* Car charge box inside solar peak */}
                          {hour >= 10 && hour <= 14 && (
                            <div className="w-full bg-emerald-600 rounded-t-xs absolute bottom-0 h-[40%]" title="Solar Divert Smart Charge" />
                          )}
                          {/* bottom hours labels */}
                          <span className="text-[7px] text-slate-400 mt-1 font-mono">{hour}h</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between items-center text-[9px] text-slate-500 uppercase font-mono pt-2 border-t border-dashed border-slate-200">
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 bg-amber-400 inline-block" /> Solar Panel Yield
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 bg-emerald-600 inline-block" /> Smart Charging (FREE Solar Capture)
                    </span>
                    <span>12:00 PM Peak Solar Sponge</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Smart-Charger Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#FAF5E8] border border-[#dca243]/20 p-4 rounded-xl text-center">
                <span className="text-[8px] uppercase tracking-wider text-[#bd8d3c] font-mono block">FREE DAILY Commute Distance</span>
                <span className="text-xl font-extrabold text-[#bd8d3c] block py-1 font-mono">
                  {solarCalculations.dailyFreeRangeKm.toFixed(0)} km
                </span>
                <p className="text-[9.5px] text-slate-500 leading-snug">
                  Added per day using only {solarCalculations.potentialDailySolarChargedKwh} kWh of surplus rooftop solar generation.
                </p>
              </div>

              <div className="bg-emerald-50 border border-emerald-500/25 p-4 rounded-xl text-center">
                <span className="text-[8px] uppercase tracking-wider text-emerald-800 font-mono block">ANNUAL FUEL COST SAVINGS</span>
                <span className="text-xl font-extrabold text-emerald-800 block py-1 font-mono">
                  ${Math.round(solarCalculations.annualElectricityBillSavings).toLocaleString()} / yr
                </span>
                <p className="text-[9.5px] text-emerald-700 leading-snug">
                  Saved by diverting free excess solar instead of importing from standard grid overnight.
                </p>
              </div>

              <div className="bg-sky-50 border border-sky-500/25 p-4 rounded-xl text-center">
                <span className="text-[8px] uppercase tracking-wider text-sky-800 font-mono block">SMART CHARGER PAYBACK</span>
                <span className="text-xl font-extrabold text-sky-800 block py-1 font-mono">
                  {solarCalculations.smartChargerPaybackYears.toFixed(1)} Years
                </span>
                <p className="text-[9.5px] text-sky-700 leading-snug">
                  Amortized payback period for a smart solar wallbox setup against charging bill reductions.
                </p>
              </div>
            </div>

            {/* Solar Sponge advice card */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-start gap-3 text-xs leading-relaxed">
              <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-800 font-semibold block">Smart Chargers, Wallboxes & Installation Realities:</strong>
                <p className="text-slate-500 mt-1">
                  <strong>What is a Smart Charger?</strong> Unlike a basic wallbox, a "smart charger" (e.g., Myenergi Zappi, Fronius Wattpilot, or Wallbox Pulsar) communicates with your solar system. When it detects excess rooftop solar exported to the grid, it dynamically routes that power into the vehicle. This converts your EV into a physical solar battery block!
                </p>
                <p className="text-slate-500 mt-1">
                  <strong>The 22 kW vs 7 kW Reality:</strong> While many three-phase premium wallboxes support up to 22 kW charging speeds, average residential grid connections in Australia are single-phase and physically limit output to <strong>7.4 kW</strong>.
                </p>
                <p className="text-slate-500 mt-1">
                  <strong>Hardware vs. Installation Costs:</strong> A decent charger unit itself is often priced under $1,000. However, standard professional electrical installation, cabling, safety circuit breakers, and current transformer (CT) sensor clamps usually add $600 to $1,500+ (or more if you need switchboard upgrades or trenching), bringing the total investment to $1,500 – $3,000+.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3 CONTENT: CHARGE TIME & TAPER CURVE SIMULATOR */}
      {activeTab === "charging" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="charging-tab-pane">
          {/* Inputs Column */}
          <div className="lg:col-span-4 space-y-4 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
            <h4 className="text-xs uppercase font-bold text-slate-700 tracking-wider font-mono">
              Charging Speed Parameters
            </h4>

            {/* Start SoC */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Start State of Charge</span>
                <strong className="font-mono text-emerald-800">{startSoc}% SoC</strong>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="5"
                value={startSoc}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setStartSoc(val);
                  if (val >= targetSoc) {
                    setTargetSoc(Math.min(100, val + 10));
                  }
                }}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            {/* Target SoC */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Target State of Charge</span>
                <strong className="font-mono text-emerald-800">{targetSoc}% SoC</strong>
              </div>
              <input
                type="range"
                min={startSoc + 5}
                max="100"
                step="5"
                value={targetSoc}
                onChange={(e) => setTargetSoc(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
              <p className="text-[9.5px] text-slate-500">
                *Charging above 80% on rapid DC chargers experiences heavy speed tapering to protect cell longevity.
              </p>
            </div>

            {/* Custom Charger speed slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-700">
                <span className="font-bold text-[10px] uppercase text-slate-500">Charger Output Power</span>
                <strong className="font-mono text-slate-900">{chargerSpeedKw} kW</strong>
              </div>
              <input
                type="range"
                min="2"
                max="350"
                step="1"
                value={chargerSpeedKw}
                onChange={(e) => setChargerSpeedKw(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            {/* Charger Presets list */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-mono">Or pick standard charger:</span>
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                {chargerPresets.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setChargerSpeedKw(p.speed)}
                    className={`p-2 rounded-lg border text-left transition select-none cursor-pointer flex flex-col justify-between ${
                      Math.abs(chargerSpeedKw - p.speed) < 0.5
                        ? "bg-slate-900 border-slate-900 text-white font-semibold"
                        : "bg-white border-slate-200 hover:border-slate-400 text-slate-700"
                    }`}
                  >
                    <span className="font-bold truncate leading-snug">{p.name}</span>
                    <span className={`text-[9px] block mt-1 ${Math.abs(chargerSpeedKw - p.speed) < 0.5 ? "text-amber-400" : "text-slate-500"}`}>
                      {p.speed} kW max
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Outputs Column */}
          <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
            {/* Visual Charging Taper Curve Chart */}
            <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl text-xs space-y-4">
              <div className="flex justify-between items-center">
                <h5 className="font-serif italic text-base font-bold text-slate-900">
                  Thermal Charging Speed Taper Curve ({chargerSpeedKw > 22 ? "DC Rapid" : "AC Standard"})
                </h5>
                <span className="text-[10px] font-mono text-slate-400">
                  Max vehicle intake: {chargingCalculations.carMaxDcLimit} kW
                </span>
              </div>

              {chargerSpeedKw > 22 ? (
                <div className="w-full bg-slate-100 p-4 border border-slate-200 rounded-xl relative">
                  <span className="text-[9.5px] text-slate-400 font-mono block mb-2 text-center uppercase tracking-wider font-bold">Actual charging power accepted as SoC % increases</span>
                  
                  {/* Draw curve graph using simple flex heights */}
                  <div className="h-28 flex items-end justify-between gap-1 border-b border-dashed border-slate-300 pb-1 pt-4">
                    {Array.from({ length: 11 }).map((_, idx) => {
                      const soc = idx * 10;
                      let speedAtSoc = Math.min(chargerSpeedKw, chargingCalculations.carMaxDcLimit);
                      
                      // degradation tapering formula
                      if (soc >= 90) {
                        speedAtSoc = Math.min(speedAtSoc * 0.15, 11);
                      } else if (soc >= 80) {
                        const ratio = (soc - 80) / 10;
                        speedAtSoc = speedAtSoc * (0.40 - ratio * 0.25);
                      } else if (soc >= 50) {
                        const ratio = (soc - 50) / 30;
                        speedAtSoc = speedAtSoc * (1.0 - ratio * 0.60);
                      }
                      
                      speedAtSoc = Math.max(speedAtSoc, 2);
                      const heightPct = Math.min(100, (speedAtSoc / 350) * 100);
                      
                      // is this inside start-target range?
                      const isChargingScope = soc >= startSoc && soc <= targetSoc;

                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group cursor-help relative">
                          <div 
                            className={`w-full text-center transition-all duration-150 rounded-t-xs text-[8px] font-mono font-bold py-0.5 ${
                              isChargingScope 
                                ? "bg-emerald-600 text-white" 
                                : "bg-slate-400/30 text-slate-500"
                            }`}
                            style={{ height: `${heightPct}%` }}
                            title={`${speedAtSoc.toFixed(1)} kW power intake`}
                          >
                            <span className="hidden group-hover:inline absolute top-0 bg-slate-900 text-white p-1 rounded font-mono text-[9px] pointer-events-none z-10 shrink-0">
                              {speedAtSoc.toFixed(0)} kW
                            </span>
                          </div>
                          <span className="text-[9px] text-slate-500 font-mono mt-1.5">{soc}%</span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal mt-2.5 text-center">
                    Notice how charging speeds drop dramatically after 80% to protect battery longevity. A DC fast charger takes roughly the same time to go from <strong>10% to 80%</strong> as it does from <strong>80% to 100%</strong>!
                  </p>
                </div>
              ) : (
                <div className="bg-slate-100 p-4 border border-slate-200 rounded-xl text-center py-8">
                  <span className="text-3xl">🔌⚡</span>
                  <strong className="text-slate-800 block text-sm font-semibold mt-2">Steady AC Trickle Stream</strong>
                  <p className="text-slate-500 text-xs max-w-md mx-auto mt-1 leading-relaxed">
                    AC charging transfers low power overnight without heating the pack. It maintains a flat, highly efficient <strong>{chargerSpeedKw} kW</strong> flow without any thermal tapering curves, all the way to 100% SoC.
                  </p>
                </div>
              )}
            </div>

            {/* Time required metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-emerald-50 border border-emerald-500/25 p-4 rounded-xl text-center">
                <span className="text-[8px] uppercase tracking-wider text-emerald-800 font-mono block">CHARGE DURATION</span>
                <span className="text-xl font-extrabold text-emerald-800 block py-1 font-mono">
                  {chargingCalculations.totalMinutes >= 60 
                    ? `${Math.floor(chargingCalculations.totalMinutes / 60)}h ${chargingCalculations.totalMinutes % 60}m`
                    : `${chargingCalculations.totalMinutes} mins`
                  }
                </span>
                <p className="text-[9.5px] text-emerald-700 leading-snug">
                  To charge from {startSoc}% to {targetSoc}% ({Math.round(chargingCalculations.targetEnergyKwh)} kWh transferred).
                </p>
              </div>

              <div className="bg-[#FAF5E8] border border-[#dca243]/20 p-4 rounded-xl text-center">
                <span className="text-[8px] uppercase tracking-wider text-[#bd8d3c] font-mono block">COMMUTING RANGE ADDED</span>
                <span className="text-xl font-extrabold text-[#bd8d3c] block py-1 font-mono">
                  +{chargingCalculations.rangeAddedKm} km
                </span>
                <p className="text-[9.5px] text-slate-500 leading-snug">
                  Added range based on {currentVehicle.brand} {currentVehicle.model}'s real-world efficiency profiles.
                </p>
              </div>

              <div className="bg-emerald-50 border border-emerald-500/25 p-4 rounded-xl text-center">
                <span className="text-[8px] uppercase tracking-wider text-emerald-800 font-mono block">AVERAGE EFFECTIVE RATE</span>
                <span className="text-xl font-extrabold text-emerald-800 block py-1 font-mono">
                  {chargingCalculations.averageChargingPower} kW
                </span>
                <p className="text-[9.5px] text-emerald-700 leading-snug">
                  Average power rate accepted during the session after adjusting for thermal chemical curve tapering.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
