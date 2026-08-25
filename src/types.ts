export interface RealCharger {
  name: string;
  chargerType: string;
  operator: string;
  location: string;
  lat: number;
  lng: number;
  powerKw?: number;
  isLiveNational?: boolean;
}

export interface EV {
  id: string;
  brand: string;
  model: string;
  trim: string;
  priceMSRP: number; // in AUD
  driveawayEst: number; // in AUD, typical VIC driveaway
  driveawayVIC?: number;
  driveawayNSW?: number;
  driveawayQLD?: number;
  driveawayWA?: number;
  driveawaySA?: number;
  driveawayTAS?: number;
  driveawayACT?: number;
  driveawayNT?: number;
  rangeWLTP: number; // in km
  batteryCapacity: number; // in kWh
  bodyType: "Hatchback" | "Sedan" | "Compact SUV" | "Medium SUV" | "Large SUV" | "Performance" | "Van" | "Ute / Truck";
  fastChargeTimeMins: number; // 10% to 80% on DC charger
  isLCTExempt: boolean; // Exempt from Luxury Car Tax (under LCT fuel-efficient limit)
  isFBTExempt: boolean; // Exempt from Fringe Benefits Tax for Novated Lease (must be < LCT and EV)
  features: string[];
  pros: string[];
  cons: string[];
  imageUrl: string;
  // Extended fields for editable table comparison
  discountFinance?: string;
  freeCharger?: boolean;
  sunroof?: string;
  rearCompartmentSize?: string;
  drivetrain?: "FWD" | "RWD" | "AWD" | string;
  electricFoldingMirrors?: boolean;
  heatedVentedSeats?: string;
  automatedSeats?: string;
  screenSize?: string;
  hotLink?: string;
  warrantyVehicle?: string;
  warrantyBattery?: string;
  roadsideAssist?: string;
  facebookGroup?: string;
  efficiencyWhKm?: number;
  seats?: number;
  marketStatus?: string;
  towingCapacity?: string;
  affiliateLink?: string;
  commissionRate?: string;
  leadGenPartner?: string;
  testDriveCtaUrl?: string;
  financeCtaUrl?: string;
  insurancePartner?: string;
  chargingPartner?: string;
  evScore?: number;
  valueScore?: number;
  rangeScore?: number;
  chargingScore?: number;
  comfortScore?: number;
  lastVerified?: string;
  v2l?: string;
  appleCarPlay?: string;
  commentary?: string;
}

export interface WizardAnswers {
  budget: 'budget' | 'mid' | 'premium' | 'unlimited';
  budgetType: 'outright' | 'finance' | 'sacrifice';
  layout: string[]; // ['Small Hatch', 'SUV', 'Family Wagon', 'Ute/Pickup']
  carRole: 'primary' | 'second';
  towNeed: 'none' | 'light' | 'heavy';
  priorities: string[]; // top 3 priorities
  parking: 'garage' | 'street' | 'shared';
  dailyKm: number;
  trips: string[]; // ['local', 'highway', 'alpine']
  hasSolar: boolean;
  solarRate: number; // in cents/kWh e.g. 6
  gridRate: number; // in cents/kWh e.g. 24
  homeChargePct: number; // e.g. 80
  publicChargeCost: number; // in cents/kWh e.g. 65
  petrolPrice: number; // in AUD/L e.g. 1.95
  insuranceCost: number; // in AUD/yr e.g. 1400
  salarySacrifice: boolean;
  maxPriceOverride?: number;
  minRangeOverride?: number;
  safetyWeight?: number;
  rangeWeight?: number;
  priceWeight?: number;
  chargingWeight?: number;
  spaceWeight?: number;
  reputationWeight?: number;
  esgWeight?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface AccommodationSuggestion {
  name: string;
  type: string;
  chargerType: string;
  benefits: string;
}

export interface SideTrip {
  id: string;
  fromWaypoint: string;
  toDestination: string;
  purpose: "short" | "overnight";
  nights?: number;
  departureDay?: number;
  isCustom?: boolean;
  customDistance?: number;
}
