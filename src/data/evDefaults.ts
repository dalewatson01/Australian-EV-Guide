import { EV } from "../types";
import { evCatalog } from "../evData";

const defaultPlaceholderImage = "https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&auto=format&fit=crop&q=80";

// Real-world Australian market segment configurations map
export const ENRICHED_DATA_DEFAULTS: Record<string, Partial<EV>> = {
  "mg-mg4-excite-51": {
    drivetrain: "RWD",
    screenSize: "10.25-inch Panel",
    sunroof: "None",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "363 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "No",
    automatedSeats: "Manual Adjust",
    hotLink: "https://mgmotor.com.au/models/mg4/"
  },
  "mg-mg4-excite-64": {
    drivetrain: "RWD",
    screenSize: "10.25-inch Panel",
    sunroof: "None",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "363 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "No",
    automatedSeats: "Manual Adjust",
    hotLink: "https://mgmotor.com.au/models/mg4/"
  },
  "mg-mg4-essence-43": {
    drivetrain: "FWD",
    screenSize: "10.25-inch Panel",
    sunroof: "None",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "363 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "No",
    automatedSeats: "Manual Adjust",
    hotLink: "https://mgmotor.com.au/models/mg4/"
  },
  "mg-mg4-essence-54": {
    drivetrain: "FWD",
    screenSize: "10.25-inch Panel",
    sunroof: "None",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "363 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "No",
    automatedSeats: "Manual Adjust",
    hotLink: "https://mgmotor.com.au/models/mg4/"
  },
  "byd-dolphin-dynamic": {
    drivetrain: "FWD",
    screenSize: "12.8-inch Rotating Panel",
    sunroof: "None",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "348 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated Front-row",
    automatedSeats: "Manual Adjust",
    hotLink: "https://bydautomotive.com.au/dolphin"
  },
  "byd-atto-3-extended": {
    drivetrain: "FWD",
    screenSize: "12.8-inch Rotating Panel",
    sunroof: "Panoramic Sunroof",
    discountFinance: "6.9% p.a. Campaign",
    freeCharger: false,
    rearCompartmentSize: "440 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated Front-row",
    automatedSeats: "Power Driver Adjustable",
    hotLink: "https://bydautomotive.com.au/atto-3"
  },
  "tesla-model-3-rwd": {
    drivetrain: "RWD",
    screenSize: "15.4-inch Screen",
    sunroof: "Panoramic Fixed Glass",
    discountFinance: "Promo 5.9% p.a.",
    freeCharger: true,
    rearCompartmentSize: "594 Liters (Large boot)",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated & Vented Front-row",
    automatedSeats: "12-way Power Adjustment",
    hotLink: "https://www.tesla.com/en_au/model3"
  },
  "tesla-model-y-rwd": {
    drivetrain: "RWD",
    screenSize: "15.0-inch Screen",
    sunroof: "Panoramic Fixed Glass",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "854 Liters (Huge cargo format)",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated Seats All Rows",
    automatedSeats: "12-way Power Adjustment",
    hotLink: "https://www.tesla.com/en_au/modely"
  },
  "byd-seal-premium": {
    drivetrain: "RWD",
    screenSize: "15.6-inch Rotating Screen",
    sunroof: "Panoramic Fixed Glass",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "400 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated & Vented Front Seats",
    automatedSeats: "Driver & Passenger Power Chairs",
    hotLink: "https://bydautomotive.com.au/seal"
  },
  "volvo-ex30-single": {
    drivetrain: "RWD",
    screenSize: "12.3-inch Media Screen",
    sunroof: "None (Plus Trim)",
    discountFinance: "Promo Rate 4.9% p.a.",
    freeCharger: false,
    rearCompartmentSize: "318 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated Front-row (Optional)",
    automatedSeats: "Manual Adjust",
    hotLink: "https://www.volvocars.com/au/cars/ex30-electric/"
  },
  "kia-ev6-air": {
    drivetrain: "RWD",
    screenSize: "Dual 12.3-inch Curved Screens",
    sunroof: "None (Air Trim)",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "490 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "No",
    automatedSeats: "Manual Adjust",
    hotLink: "https://www.kia.com/au/cars/ev6/features.html"
  },
  "zeekr-x-rwd": {
    drivetrain: "RWD",
    screenSize: "14.6-inch Central Panel",
    sunroof: "Panoramic Glass Roof",
    discountFinance: "Special Low Rate Promo",
    freeCharger: true,
    rearCompartmentSize: "362 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated, Vented & Massage Front Seats",
    automatedSeats: "14-way Power Chair with memory",
    hotLink: "https://zeekr.com.au/models/zeekr-x/"
  },
  "geely-ex5-premium": {
    drivetrain: "RWD",
    screenSize: "15.4-inch 2.5K High-Res Panel",
    sunroof: "Panoramic Sunshading Roof",
    discountFinance: "Special Pre-order Campaign rate",
    freeCharger: true,
    rearCompartmentSize: "461 Liters (Expandable to 1210L)",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated, Vented & 8-point Massage Chairs",
    automatedSeats: "8-way Power Adaptive Seats",
    hotLink: "https://geely.com.au/ex5"
  },
  "geely-galaxy-e8-flagship": {
    drivetrain: "AWD",
    screenSize: "Ultra-wide 45-inch 8K Panoramic Theatre Screen",
    sunroof: "Panoramic Floating Starry Roof",
    discountFinance: "Promo Finance",
    freeCharger: true,
    rearCompartmentSize: "420 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated & Vented seats",
    automatedSeats: "12-way Dynamic Power Adjust",
    hotLink: "https://geely.com.au/galaxy-e8"
  },
  "gac-aion-y-plus": {
    drivetrain: "FWD",
    screenSize: "14.6-inch LED Center Touchscreen",
    sunroof: "Panoramic Glass Sky Light (Starry)",
    discountFinance: "Promo 3.9% p.a. Comparison Rate",
    freeCharger: true,
    rearCompartmentSize: "405 Liters (Full Bed Lay-flat Cabin)",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Driver Heated & Ventilated Seat",
    automatedSeats: "6-way Power Adjustable Driver",
    hotLink: "https://gacdandenong.com.au/new-cars/aion-y-plus"
  },
  "gac-aion-ut-premium": {
    drivetrain: "FWD",
    screenSize: "14.6-inch Borderless Console Panel",
    sunroof: "None",
    discountFinance: "Factory-backed Low Interest Offer",
    freeCharger: true,
    rearCompartmentSize: "360 Liters Compact Space",
    electricFoldingMirrors: true,
    heatedVentedSeats: "No",
    automatedSeats: "Manual Adjust",
    hotLink: "https://gacpreston.com.au/new-cars/aion-ut"
  },
  "gac-aion-ut-luxury": {
    drivetrain: "FWD",
    screenSize: "14.6-inch Borderless Console Panel",
    sunroof: "Panoramic Glass Sky Light (Starry)",
    discountFinance: "Promo 3.9% p.a. Comparison Rate",
    freeCharger: true,
    rearCompartmentSize: "360 Liters Compact Space",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated Front Chairs",
    automatedSeats: "6-way Power Adjustable Driver",
    hotLink: "https://gacpreston.com.au/new-cars/aion-ut"
  }
};

export const BRAND_WARRANTIES: Record<string, { vehicle: string; battery: string; roadside: string; fb: string }> = {
  "MG": {
    vehicle: "10 Years / 250,000 km",
    battery: "10 Years / 250,000 km",
    roadside: "10 Years (Renewed at Service)",
    fb: "https://www.facebook.com/groups/mgevaustralia/"
  },
  "BYD": {
    vehicle: "6 Years / 150,000 km",
    battery: "8 Years / 160,000 km",
    roadside: "8 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/bydownersaustralia/"
  },
  "Tesla": {
    vehicle: "4 Years / 80,000 km",
    battery: "8 Years / 160,000 km",
    roadside: "4 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/teslaownersau/"
  },
  "Volvo": {
    vehicle: "5 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "8 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/volvoevowners/"
  },
  "Kia": {
    vehicle: "7 Years / Unlimited km",
    battery: "7 Years / 150,000 km",
    roadside: "7 Years Service Assist",
    fb: "https://www.facebook.com/groups/kiaevownersaustralia/"
  },
  "Hyundai": {
    vehicle: "5 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "Up to 10 Years Service Assist",
    fb: "https://www.facebook.com/groups/hyundaievowners/"
  },
  "Polestar": {
    vehicle: "5 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "5 Years Roadside Service",
    fb: "https://www.facebook.com/groups/polestarau/"
  },
  "Zeekr": {
    vehicle: "7 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "7 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/zeekrownersclub/"
  },
  "Aion": {
    vehicle: "7 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "7 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/aionownersaustralia/"
  },
  "GWM": {
    vehicle: "7 Years / Unlimited km",
    battery: "8 Years / 150,000 km",
    roadside: "7 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/gwmoraaustralia/"
  },
  "Nissan": {
    vehicle: "5 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "5 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/nissanleafownersau/"
  },
  "Cupra": {
    vehicle: "5 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "5 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/cuprabornowners/"
  },
  "Leapmotor": {
    vehicle: "7 Years / Unlimited km",
    battery: "8 Years / 150,000 km",
    roadside: "7 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/leapmotorclub/"
  },
  "Jaecoo": {
    vehicle: "7 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "7 Years Roadside Assist",
    fb: "https://www.facebook.com/groups/jaecooclub/"
  },
  "Geely": {
    vehicle: "7 Years / Unlimited km",
    battery: "8 Years / 160,000 km",
    roadside: "7 Years (Complimentary)",
    fb: "https://www.facebook.com/groups/geelyeview/"
  }
};

export const POWER_COMPANIES = [
  { 
    id: "globird-zero-hero", 
    name: "GloBird Energy (Zero Hero Plan)", 
    description: "3 FREE hours of daily charge between 11:00 AM and 2:00 PM ($0.00 / kWh)! General overnight off-peak is $0.28 / kWh.", 
    solar: 0.00, 
    grid: 0.28 
  },
  { 
    id: "amber-wholesale", 
    name: "Amber Electric Smart EV Plan", 
    description: "Wholesale real-time pricing. Midday (11:00 AM – 2:00 PM) averages $0.02 / kWh (highly negative solar interval), standard overnight off-peak is $0.12 / kWh.", 
    solar: 0.02, 
    grid: 0.12 
  },
  { 
    id: "agl-night-saver", 
    name: "AGL EV Night Saver Plan", 
    description: "Overnight charging (12:00 AM - 6:00 AM) at $0.08 / kWh. General standard daytime tariff is $0.22 / kWh.", 
    solar: 0.22, 
    grid: 0.08 
  },
  { 
    id: "origin-bright-loop", 
    name: "Origin EV Bright Loop Plan", 
    description: "Super off-peak nighttime charging (1:00 AM - 6:00 AM) is $0.08 / kWh. General daytime rate is $0.24 / kWh.", 
    solar: 0.24, 
    grid: 0.08 
  },
  { 
    id: "powershop-midnight", 
    name: "Powershop Midnight EV Saver", 
    description: "Midnight EV saver charging rate is $0.10 / kWh (12:00 AM - 4:00 AM). General standard rate is $0.21 / kWh.", 
    solar: 0.21, 
    grid: 0.10 
  },
  { 
    id: "vic-standard", 
    name: "VIC Standard Flexible Plan", 
    description: "Default standard rates. Midday solar credit estimated at $0.08 / kWh, overnight grid off-peak at $0.18 / kWh.", 
    solar: 0.08, 
    grid: 0.18 
  },
  { 
    id: "custom", 
    name: "Custom Utility Rates (Manual Overrides)", 
    description: "Configure custom midday and overnight rates inside the inputs below to match your exact power bill.", 
    solar: 0.08, 
    grid: 0.18 
  }
];

export function sortEvsAlphabetically(evs: EV[]): EV[] {
  return [...evs].sort((a, b) => {
    const brandA = (a.brand || "").toLowerCase();
    const brandB = (b.brand || "").toLowerCase();
    if (brandA !== brandB) {
      return brandA.localeCompare(brandB);
    }
    const modelA = (a.model || "").toLowerCase();
    const modelB = (b.model || "").toLowerCase();
    if (modelA !== modelB) {
      return modelA.localeCompare(modelB);
    }
    const trimA = (a.trim || "").toLowerCase();
    const trimB = (b.trim || "").toLowerCase();
    return trimA.localeCompare(trimB);
  });
}

export function initEnrichedCatalog(): EV[] {
  const list = evCatalog.map(ev => {
    const override = ENRICHED_DATA_DEFAULTS[ev.id] || {
      drivetrain: "RWD",
      screenSize: "12.8-inch Interactive Screen",
      sunroof: "Panoramic Sunroof",
      discountFinance: "No",
      freeCharger: false,
      rearCompartmentSize: "380 Liters",
      electricFoldingMirrors: true,
      heatedVentedSeats: "Heated Front",
      automatedSeats: "Manual Adjust",
      hotLink: "https://geely.com.au/"
    };

    const brandInfo = BRAND_WARRANTIES[ev.brand] || {
      vehicle: "5 Years / Unlimited km",
      battery: "8 Years / 160,000 km",
      roadside: "5 Years Complimentary",
      fb: "https://www.facebook.com/groups/evownersclubau/"
    };

    const resolvedEv = {
      warrantyVehicle: ev.warrantyVehicle || brandInfo.vehicle,
      warrantyBattery: ev.warrantyBattery || brandInfo.battery,
      roadsideAssist: ev.roadsideAssist || brandInfo.roadside,
      facebookGroup: ev.facebookGroup || brandInfo.fb,
      ...override,
      ...ev
    };

    if (!resolvedEv.imageUrl) {
      resolvedEv.imageUrl = defaultPlaceholderImage;
    }

    return resolvedEv;
  });

  return sortEvsAlphabetically(list);
}

export function getBatteryChemistry(ev: EV | null | undefined): "LFP" | "NMC" {
  if (!ev) return "LFP";
  const features = (ev.features || []).map(f => f.toLowerCase());
  
  if (features.some(f => f.includes("lfp") || f.includes("blade") || f.includes("phosphate"))) {
    return "LFP";
  }
  if (features.some(f => f.includes("nmc") || f.includes("nickel") || f.includes("cobalt"))) {
    return "NMC";
  }
  
  const brand = (ev.brand || "").toLowerCase();
  const model = (ev.model || "").toLowerCase();
  
  if (brand.includes("byd") || model.includes("blade") || model.includes("ut") || model.includes("y plus") || model.includes("excite 51")) {
    return "LFP";
  }
  return "NMC";
}
