import React, { useState, useMemo, useCallback } from "react";
import { EV } from "../types";
import InteractiveLeafletMap from "./InteractiveLeafletMap";

export interface AttractionCard {
  name: string;
  category: string;
  imageUrl: string;
  description: string;
  highlight: string;
  websiteUrl?: string;
}

export interface ChargingStopDetail {
  name: string;
  chargerType: string;
  chargeTimeMin: number;
  startBatteryPct: number;
  endBatteryPct: number;
  amenities?: string;
}

export interface ExpressDestination {
  id: string;
  name: string; // e.g. "Parkes NSW"
  shortName: string; // "Parkes"
  state: "ACT" | "NSW" | "VIC" | "QLD" | "SA" | "TAS";
  title: string;
  category: "Culture" | "Coastal" | "Alpine" | "Wine" | "Outback";
  imageUrl: string;
  driveHours: string;
  distanceKm: number;
  chargingStopsCount: number;
  chargingReassurance: string;
  destinationCharging: string;
  attractionPhotos: AttractionCard[];
  chargingPlan: {
    corridorName: string;
    suggestedStops: ChargingStopDetail[];
    destinationPlug: string;
    totalChargeTimeMin: number;
  };
  scenery: string;
  recommendedDays: string;
  recommendedMaxDailyKm: number;
}

export const EXPRESS_DESTINATIONS: ExpressDestination[] = [
  {
    id: "parkes",
    name: "Parkes NSW",
    shortName: "Parkes",
    state: "NSW",
    title: "CSIRO Radio Telescope 'The Dish', Elvis Museum & Peak Hill Mine",
    category: "Outback",
    imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&q=80&w=800",
    driveHours: "4.5 hrs",
    distanceKm: 365,
    chargingStopsCount: 1,
    chargingReassurance: "Newell & Great Western Highway Ultra-Fast Corridor (Bathurst & Orange DC Chargers)",
    destinationCharging: "Parkes Town Center 75kW DC Fast Charger & Station Motel Overnight AC Plugs",
    attractionPhotos: [
      {
        name: "🔭 CSIRO Parkes Radio Telescope ('The Dish')",
        category: "Astronomy & World Science",
        imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&q=80&w=800",
        description: "Iconic 64-metre radio telescope that received Apollo 11 Moon landing signals, featuring a 3D astronomy theatre, interactive science discovery centre & Dish Cafe.",
        highlight: "Apollo 11 historic Moon landing exhibits",
        websiteUrl: "https://www.csiro.au/en/about/facilities-collections/ATNF/Parkes-radio-telescope"
      },
      {
        name: "🎸 Parkes Elvis Festival & Henry Parkes Centre",
        category: "Music & Cultural Heritage",
        imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800",
        description: "Home of Australia's world-famous annual Parkes Elvis Festival, housing the Greg Page Elvis Collection, King's Castle museum & pioneer heritage gallery.",
        highlight: "Official Greg Page Elvis memorabilia collection",
        websiteUrl: "https://www.parkeselvisfestival.com.au"
      },
      {
        name: "⛏️ Peak Hill Open Cut Gold Mine & Memorial Hill",
        category: "Gold Rush Pioneer Heritage",
        imageUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
        description: "Walk above 1890s open cut gold mine pits on elevated boardwalks, followed by 360° sunset views over the Parkes astronomy valley from Memorial Hill.",
        highlight: "Historic 1890s open pit gold mine boardwalks",
        websiteUrl: "https://www.visitparkes.com.au"
      }
    ],
    chargingPlan: {
      corridorName: "Great Western & Newell Highway EV Expressway",
      suggestedStops: [
        {
          name: "Bathurst Evie Hub",
          chargerType: "150kW DC Fast Charger",
          chargeTimeMin: 20,
          startBatteryPct: 25,
          endBatteryPct: 80,
          amenities: "☕ Artisan Bakery, Restrooms, Parks & EV Lounge"
        }
      ],
      destinationPlug: "Parkes CBD 75kW Fast DC Charger & Station Motel Overnight AC Plugs",
      totalChargeTimeMin: 20
    },
    scenery: "Giant radio dish antennas, golden wheat plains, gold rush pioneer heritage, and clear outback night skies.",
    recommendedDays: "2 Days",
    recommendedMaxDailyKm: 350
  },
  {
    id: "moree",
    name: "Moree NSW",
    shortName: "Moree",
    state: "NSW",
    title: "Thermal Artesian Mineral Springs, BAMM Gallery & Gwydir River",
    category: "Outback",
    imageUrl: "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&q=80&w=800",
    driveHours: "6.5 hrs",
    distanceKm: 620,
    chargingStopsCount: 2,
    chargingReassurance: "Newell & Kamilaroi Highway Ultra-Fast Corridor (Tamworth & Narrabri DC Chargers)",
    destinationCharging: "Moree Artesian Aquatic Centre 75kW DC Charger & Motel Overnight AC Plugs",
    attractionPhotos: [
      {
        name: "♨️ Moree Artesian Aquatic Centre (MAAC)",
        category: "Natural Thermal Mineral Springs",
        imageUrl: "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&q=80&w=800",
        description: "World-famous naturally heated artesian mineral thermal baths sourced 800m underground at 41°C.",
        highlight: "Therapeutic mineral bath soak",
        websiteUrl: "https://www.moreeartesianaquaticcentre.com.au"
      },
      {
        name: "🎨 Bank Art Museum Moree (BAMM)",
        category: "Indigenous Art & Heritage",
        imageUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&q=80&w=800",
        description: "Housed in a 1911 heritage building, featuring Australia's premier regional Indigenous art collection.",
        highlight: "Indigenous art exhibitions & workshops",
        websiteUrl: "https://www.bamm.org.au"
      },
      {
        name: "🥜 Trawalla Pecan Nut Farm & Gwydir River",
        category: "Agriculture & Nature Walks",
        imageUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
        description: "Southern Hemisphere's largest pecan nut orchard with 70,000 trees on the banks of Gwydir River.",
        highlight: "Fresh pecan nut tasting & river trails",
        websiteUrl: "https://www.moreetourism.com.au"
      }
    ],
    chargingPlan: {
      corridorName: "Newell Highway EV Corridor",
      suggestedStops: [
        { name: "Tamworth Evie Hub", chargerType: "150kW DC Fast Charger", chargeTimeMin: 22, startBatteryPct: 25, endBatteryPct: 80, amenities: "☕ Coffee, Dining & Restrooms" },
        { name: "Narrabri NRMA Fast Charger", chargerType: "75kW DC Charger", chargeTimeMin: 18, startBatteryPct: 30, endBatteryPct: 75, amenities: "⛽ Restrooms & Cafe" }
      ],
      destinationPlug: "Moree Artesian Aquatic Centre 75kW Fast DC & Artesian Spa Motel AC Plugs",
      totalChargeTimeMin: 40
    },
    scenery: "Artesian thermal springs, black-soil agricultural plains, Gwydir riverbanks, and outback heritage.",
    recommendedDays: "2 Days",
    recommendedMaxDailyKm: 350
  },
  {
    id: "canberra",
    name: "Canberra ACT",
    shortName: "Canberra",
    state: "ACT",
    title: "National Capital, Lake Burley Griffin & Bushland",
    category: "Culture",
    imageUrl: "https://images.unsplash.com/photo-1596701062351-8c2c14d1fdd0?auto=format&fit=crop&q=80&w=800",
    driveHours: "4.5 hrs",
    distanceKm: 460,
    chargingStopsCount: 1,
    chargingReassurance: "Ultra-Fast Hume Highway M31 EV Corridor (Tesla, Evie & Chargefox at Goulburn)",
    destinationCharging: "350kW CBD Superchargers & Hyatt / Meriton Hotel Overnight AC Plugs",
    attractionPhotos: [
      {
        name: "🏛️ Parliament House & Capital Hill",
        category: "Architecture & Power",
        imageUrl: "https://images.unsplash.com/photo-1596701062351-8c2c14d1fdd0?auto=format&fit=crop&q=80&w=800",
        description: "Tour the heart of Australian democracy, iconic marble foyer, and rooftop lawn panoramas.",
        highlight: "Free guided art & heritage tours daily",
        websiteUrl: "https://www.aph.gov.au"
      },
      {
        name: "🎖️ Australian War Memorial & Anzac Parade",
        category: "National History",
        imageUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=800",
        description: "World-class national museum with aircraft exhibits, commemorative courtyard, and Last Post Ceremony.",
        highlight: "Anzac Parade ceremonial avenue walk",
        websiteUrl: "https://www.awm.gov.au"
      },
      {
        name: "🌿 Australian National Botanic Gardens & Black Mt",
        category: "Native Flora & Eucalyptus",
        imageUrl: "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&q=80&w=800",
        description: "Walk under towering eucalyptus gums, native rainforest fern gullies, and lakeside cycling paths.",
        highlight: "Native Australian Flora Walk & Lake Boats",
        websiteUrl: "https://www.parksaustralia.gov.au/botanic-gardens"
      }
    ],
    chargingPlan: {
      corridorName: "Hume Highway M31 Ultra-Fast EV Corridor",
      suggestedStops: [
        { name: "Goulburn Tesla Supercharger & Evie Hub", chargerType: "350kW Ultra-Fast DC", chargeTimeMin: 18, startBatteryPct: 22, endBatteryPct: 80, amenities: "☕ Bakery, Cafe & Restrooms" }
      ],
      destinationPlug: "Hyatt Hotel Canberra 22kW AC Destination Plugs & 350kW Civic Superchargers",
      totalChargeTimeMin: 18
    },
    scenery: "Lakeside parklands, national galleries, native eucalyptus bushland, and autumn foliage.",
    recommendedDays: "2 Days",
    recommendedMaxDailyKm: 350
  },
  {
    id: "sydney",
    name: "Sydney NSW",
    shortName: "Sydney",
    state: "NSW",
    title: "Harbour City, Opera House & World Heritage Peaks",
    category: "Coastal",
    imageUrl: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&q=80&w=800",
    driveHours: "8.5 hrs",
    distanceKm: 880,
    chargingStopsCount: 2,
    chargingReassurance: "Continuous M31 / M1 Charging Corridor with ultra-rapid stations every 80-100km",
    destinationCharging: "150+ DC Fast Chargers & hotel valet EV charging across metro Sydney",
    attractionPhotos: [
      {
        name: "🎭 Sydney Opera House & Harbour Bridge",
        category: "Iconic Landmark",
        imageUrl: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&q=80&w=800",
        description: "Sail past world-famous architectural shells on harbour ferries and walk the bridge pylons.",
        highlight: "Harbour foreshore dining at Circular Quay",
        websiteUrl: "https://www.sydneyoperahouse.com"
      },
      {
        name: "🏖️ Bondi Coastal Walk to Coogee",
        category: "Ocean & Surf",
        imageUrl: "https://images.unsplash.com/photo-1528072164453-f4e8ef0d475a?auto=format&fit=crop&q=80&w=800",
        description: "Clifftop walking trails overlooking Pacific surf breaks, ocean swimming pools, and beach cafes.",
        highlight: "Bondi Icebergs saltwater pool",
        websiteUrl: "https://www.bonditocoogeewalk.com"
      },
      {
        name: "⛰️ Blue Mountains & Eucalyptus Valleys",
        category: "World Heritage Nature",
        imageUrl: "https://images.unsplash.com/photo-1549180030-48bf079fb38a?auto=format&fit=crop&q=80&w=800",
        description: "Eucalyptus haze blue valleys, dramatic sandstone pillars, and steep cableway rail descents.",
        highlight: "Katoomba Echo Point lookout views",
        websiteUrl: "https://www.nationalparks.nsw.gov.au/visit-a-park/parks/blue-mountains-national-park"
      }
    ],
    chargingPlan: {
      corridorName: "M31 Hume & M1 Coastal EV Expressway",
      suggestedStops: [
        { name: "Marulan BP Pulse Hub", chargerType: "150kW DC Fast Charger", chargeTimeMin: 20, startBatteryPct: 20, endBatteryPct: 80, amenities: "☕ Service Plaza, Coffee & Dining" },
        { name: "Campbelltown Evie Ultra-Fast Hub", chargerType: "350kW DC Supercharger", chargeTimeMin: 15, startBatteryPct: 25, endBatteryPct: 80, amenities: "🛒 Shopping Mall & Restrooms" }
      ],
      destinationPlug: "Hotel Valet AC Charging + 150+ Metro Sydney DC Charging Hubs",
      totalChargeTimeMin: 35
    },
    scenery: "Sparkling harbour waters, iconic bridges, sandstone sea cliffs, and golden beaches.",
    recommendedDays: "3 Days",
    recommendedMaxDailyKm: 350
  },
  {
    id: "melbourne",
    name: "Melbourne VIC",
    shortName: "Melbourne",
    state: "VIC",
    title: "Arts, Laneways & Great Ocean Road Coast",
    category: "Coastal",
    imageUrl: "https://images.unsplash.com/photo-1507699622108-4be3aac6900f?auto=format&fit=crop&q=80&w=800",
    driveHours: "4.0 hrs",
    distanceKm: 280,
    chargingStopsCount: 1,
    chargingReassurance: "Coastal Chargefox & Evie network at Torquay, Lorne, Apollo Bay & Warrnambool",
    destinationCharging: "Apollo Bay & Warrnambool DC chargers + seaside resort AC trickle",
    attractionPhotos: [
      {
        name: "🗿 12 Apostles & Southern Ocean Cliffs",
        category: "Coastal Wonder",
        imageUrl: "https://images.unsplash.com/photo-1507699622108-4be3aac6900f?auto=format&fit=crop&q=80&w=800",
        description: "Majestic limestone stacks standing tall in the Southern Ocean along the Great Ocean Road.",
        highlight: "Sunset viewing boardwalks",
        websiteUrl: "https://www.visitgreatoceanroad.org.au"
      },
      {
        name: "☕ Melbourne Arts & Yarra River Promenade",
        category: "Arts & Culture",
        imageUrl: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=800",
        description: "Blossoming street art alleys, world-class espresso bars, and riverside botanical gardens.",
        highlight: "Hosier Lane & Royal Botanic Gardens",
        websiteUrl: "https://www.visitmelbourne.com"
      },
      {
        name: "🌿 Otway Australian Temperate Rainforest",
        category: "Ancient Tree Ferns & Bush",
        imageUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
        description: "Lush ancient Australian tree ferns, cascading forest waterfalls, and mountain ash trees.",
        highlight: "Otway Treetop Fly Canopy Walk",
        websiteUrl: "https://www.visitgreatoceanroad.org.au/places-to-go/the-otways"
      }
    ],
    chargingPlan: {
      corridorName: "Princes Highway & Great Ocean Road EV Network",
      suggestedStops: [
        { name: "Torquay Evie Fast Station", chargerType: "150kW DC Charger", chargeTimeMin: 20, startBatteryPct: 30, endBatteryPct: 80, amenities: "☕ Surf City Cafe & Bakery" }
      ],
      destinationPlug: "Apollo Bay Visitor Center 75kW DC Fast Charger & Seaside Resort AC Plugs",
      totalChargeTimeMin: 20
    },
    scenery: "Rugged ocean cliffs, crashing surf, lush rainforest walks, and iconic coastal bends.",
    recommendedDays: "2 Days",
    recommendedMaxDailyKm: 280
  },
  {
    id: "byron",
    name: "Byron Bay NSW",
    shortName: "Byron Bay",
    state: "NSW",
    title: "Cape Byron Lighthouse, Surf Beaches & Rainforests",
    category: "Coastal",
    imageUrl: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&q=80&w=800",
    driveHours: "8.0 hrs",
    distanceKm: 780,
    chargingStopsCount: 2,
    chargingReassurance: "Pacific Highway M1 Ultra-Fast EV Corridor (BP Pulse, Evie & Tesla)",
    destinationCharging: "High-density DC chargers + luxury resort overnight charging",
    attractionPhotos: [
      {
        name: "💡 Cape Byron Lighthouse & Eastern Point",
        category: "Mainland East Point",
        imageUrl: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&q=80&w=800",
        description: "Australia's easternmost mainland point offering 360-degree ocean whale watching vantage points.",
        highlight: "Sunrise ocean cliff walk",
        websiteUrl: "https://www.nationalparks.nsw.gov.au/visit-a-park/parks/cape-byron-state-conservation-area"
      },
      {
        name: "🏄 Wategos & Main Surf Beaches",
        category: "Turquoise Waves",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=800",
        description: "Crystal clear waters, playful wild dolphins, surf schools, and organic beachside cafes.",
        highlight: "Stand-up paddleboarding with sea turtles",
        websiteUrl: "https://www.visitnsw.com/destinations/north-coast/byron-bay-area/byron-bay"
      },
      {
        name: "🌿 Nightcap Subtropical Rainforest",
        category: "Gondwana Rainforest",
        imageUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
        description: "Minyon Falls 100m plunge pools surrounded by ancient Gondwana rainforest canopies and native palms.",
        highlight: "Hinterland organic coffee plantation tours",
        websiteUrl: "https://www.nationalparks.nsw.gov.au/visit-a-park/parks/nightcap-national-park"
      }
    ],
    chargingPlan: {
      corridorName: "Pacific Highway M1 EV Super-Corridor",
      suggestedStops: [
        { name: "Port Macquarie Evie Hub", chargerType: "350kW Ultra-Fast DC", chargeTimeMin: 18, startBatteryPct: 18, endBatteryPct: 80, amenities: "☕ Service Plaza, Cafe & Playground" },
        { name: "Coffs Harbour Tesla Supercharger", chargerType: "250kW Supercharger", chargeTimeMin: 20, startBatteryPct: 22, endBatteryPct: 80, amenities: "🍌 Big Banana Precinct Dining & Restrooms" }
      ],
      destinationPlug: "Byron Town Center Fast Charger + Luxury Eco-Resort Overnight Plugs",
      totalChargeTimeMin: 38
    },
    scenery: "Golden sand surf beaches, sub-tropical hinterland waterfalls, and ocean whale lookouts.",
    recommendedDays: "3 Days",
    recommendedMaxDailyKm: 300
  },
  {
    id: "snowy",
    name: "Cooma NSW",
    shortName: "Snowy Mountains",
    state: "NSW",
    title: "Alpine Valleys, Mt Kosciuszko & Snow Gums",
    category: "Alpine",
    imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=800",
    driveHours: "5.5 hrs",
    distanceKm: 450,
    chargingStopsCount: 1,
    chargingReassurance: "Cooma 250kW Tesla Supercharger & Jindabyne NRMA/Evie Hub before alpine climb",
    destinationCharging: "Thredbo & Perisher Resort AC Plugs + Cooma Superchargers",
    attractionPhotos: [
      {
        name: "🏔️ Mt Kosciuszko Summit Trail & Snow Gums",
        category: "Australia Highest Peak",
        imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=800",
        description: "Hike or chairlift to Australia's highest summit surrounded by alpine lakes and native snow gum trees.",
        highlight: "Top of Australia 2,228m photo sign",
        websiteUrl: "https://www.nationalparks.nsw.gov.au/things-to-do/walking-tracks/mount-kosciuszko-summit-walk"
      },
      {
        name: "🚣 Lake Jindabyne Mountain Waters",
        category: "Glacial Alpine Lake",
        imageUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=800",
        description: "Pristine mountain waters for trout fishing, paddleboarding, and waterside dining.",
        highlight: "Alpine sunset lakeside promenade walk",
        websiteUrl: "https://www.visitnsw.com/destinations/snowy-mountains/jindabyne-area/jindabyne"
      },
      {
        name: "🌿 Snowy River Bushland & Thredbo Valley",
        category: "Eucalyptus Alpine Forests",
        imageUrl: "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&q=80&w=800",
        description: "Mountain biking trails through wild eucalypt forests along the Snowy River.",
        highlight: "Thredbo Valley Track forest trail",
        websiteUrl: "https://www.thredbo.com.au"
      }
    ],
    chargingPlan: {
      corridorName: "Monaro Highway Alpine EV Corridor",
      suggestedStops: [
        { name: "Cooma Tesla Supercharger & NRMA Hub", chargerType: "250kW Ultra-Fast Charger", chargeTimeMin: 22, startBatteryPct: 25, endBatteryPct: 90, amenities: "☕ Alpine Bakery & Visitor Centre" }
      ],
      destinationPlug: "Thredbo & Perisher Alpine Resort Destination Plugs & Jindabyne Fast Chargers",
      totalChargeTimeMin: 22
    },
    scenery: "Snow-capped alpine peaks, crystal trout streams, wildflower meadows, and eucalypt mountain passes.",
    recommendedDays: "2 Days",
    recommendedMaxDailyKm: 280
  },
  {
    id: "barossa",
    name: "Adelaide SA",
    shortName: "Barossa Valley & SA",
    state: "SA",
    title: "Wine Valleys, Adelaide Oval & River Gums",
    category: "Wine",
    imageUrl: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&q=80&w=800",
    driveHours: "7.5 hrs",
    distanceKm: 730,
    chargingStopsCount: 2,
    chargingReassurance: "RAA Chargefox regional network spanning Dukes Hwy & Barossa cellar door chargers",
    destinationCharging: "Winery EV Chargers & Adelaide Central Market CBD Charging",
    attractionPhotos: [
      {
        name: "🍷 Barossa Valley Wine Estates",
        category: "World Class Viticulture",
        imageUrl: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&q=80&w=800",
        description: "Centuries-old Shiraz vines, stone cellar doors, and vineyard gourmet tasting platters.",
        highlight: "Cellar door EV charging while tasting",
        websiteUrl: "https://www.barossa.com"
      },
      {
        name: "🏟️ Adelaide River Torrens & Botanic Park",
        category: "Heritage & River Gums",
        imageUrl: "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&q=80&w=800",
        description: "Lush botanical parklands shaded by towering red gum trees along the River Torrens.",
        highlight: "Adelaide Central Market gourmet food walk",
        websiteUrl: "https://www.adelaideoval.com.au"
      },
      {
        name: "🍻 Hahndorf & Adelaide Hills Countryside",
        category: "Historic Heritage & Orchards",
        imageUrl: "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&q=80&w=800",
        description: "Historic 1839 stone architecture, traditional bakeries, and rolling green hills.",
        highlight: "Beerenberg Strawberry Farm picking",
        websiteUrl: "https://hahndorfsa.org.au"
      }
    ],
    chargingPlan: {
      corridorName: "Dukes Highway & RAA Chargefox Network",
      suggestedStops: [
        { name: "Keith RAA Fast Charger", chargerType: "150kW DC Fast Charger", chargeTimeMin: 22, startBatteryPct: 20, endBatteryPct: 80, amenities: "☕ Bakery & Restrooms" },
        { name: "Tailem Bend Evie Station", chargerType: "350kW DC Supercharger", chargeTimeMin: 15, startBatteryPct: 25, endBatteryPct: 80, amenities: "🏎️ Motorsport Park Cafe" }
      ],
      destinationPlug: "Winery Cellar Door EV Chargers & Adelaide CBD Central Charging Hub",
      totalChargeTimeMin: 37
    },
    scenery: "Rolling vineyard hills, historic stone cellars, Jacaranda avenues, and gulf waters.",
    recommendedDays: "3 Days",
    recommendedMaxDailyKm: 300
  },
  {
    id: "dubbo",
    name: "Dubbo NSW",
    shortName: "Dubbo Safari Zoo",
    state: "NSW",
    title: "Taronga Safari Zoo, Red Earth & Stargazing",
    category: "Outback",
    imageUrl: "https://images.unsplash.com/photo-1534567153574-2b12153a87f0?auto=format&fit=crop&q=80&w=800",
    driveHours: "5.0 hrs",
    distanceKm: 390,
    chargingStopsCount: 1,
    chargingReassurance: "Dubbo Tesla Supercharger & Evie Mitchell Highway Chargers",
    destinationCharging: "Dubbo Supercharger + Motel AC Trickle Plugs",
    attractionPhotos: [
      {
        name: "🦘 Taronga Safari Zoo & Native Wildlife",
        category: "Australian Open Wildlife",
        imageUrl: "https://images.unsplash.com/photo-1534567153574-2b12153a87f0?auto=format&fit=crop&q=80&w=800",
        description: "Drive or electric cart through 300-hectare open safari plains with kangaroos, rhinos, and giraffes.",
        highlight: "Overnight luxury safari lodge glamping",
        websiteUrl: "https://taronga.org.au/dubbo-zoo"
      },
      {
        name: "🔭 Dubbo Night Sky & Red Outback Plains",
        category: "Outback Stargazing",
        imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&q=80&w=800",
        description: "Clear unpolluted outback skies with high-power telescopes pointing at nebulae and Saturn's rings.",
        highlight: "Guided astronomer night shows",
        websiteUrl: "https://www.tenins.org"
      },
      {
        name: "🌿 Macquarie River Gums & Heritage",
        category: "River Gums & Pioneer History",
        imageUrl: "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&q=80&w=800",
        description: "Giant eucalyptus river red gums along the Macquarie River walking and kayaking trails.",
        highlight: "Macquarie River paddleboard trails",
        websiteUrl: "https://www.dubbo.com.au"
      }
    ],
    chargingPlan: {
      corridorName: "Mitchell Highway Outback EV Network",
      suggestedStops: [
        { name: "Dubbo Tesla Supercharger & Evie Station", chargerType: "250kW Ultra-Fast Charger", chargeTimeMin: 20, startBatteryPct: 25, endBatteryPct: 85, amenities: "☕ Service Plaza & Restrooms" }
      ],
      destinationPlug: "Dubbo CBD Fast Charger & Motel Overnight AC Plugs",
      totalChargeTimeMin: 20
    },
    scenery: "Open plains wildlife safari, clear starry night skies, river gums, and pioneer heritage.",
    recommendedDays: "2 Days",
    recommendedMaxDailyKm: 350
  }
];

interface ExpressTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: EV[];
  referenceVehicle: EV;
  onSelectVehicle?: (ev: EV) => void;
  savedHomeLocation?: string;
  customStart?: string;
  customEnd?: string;
  lookupLocation: (query: string) => { lat: number; lng: number; name: string } | null;
  nationalChargers?: any[];
  onGenerateExpressTour: (params: {
    origin: string;
    destination: string;
    vehicle: EV;
    maxDailyDist: number;
    durationLabel: string;
    waypoints?: string[];
  }) => void;
}

export const ExpressTourModal: React.FC<ExpressTourModalProps> = ({
  isOpen,
  onClose,
  catalog,
  referenceVehicle,
  onSelectVehicle,
  savedHomeLocation,
  customStart,
  lookupLocation,
  onGenerateExpressTour,
}) => {
  const [selectedOrigin, setSelectedOrigin] = useState<string>(
    () => customStart || savedHomeLocation || "Sydney NSW"
  );
  const [selectedDest, setSelectedDest] = useState<ExpressDestination>(
    EXPRESS_DESTINATIONS[0]
  );
  const [customDestInput, setCustomDestInput] = useState<string>("");
  const [selectedLayovers, setSelectedLayovers] = useState<string[]>([]);
  const [layoverInput, setLayoverInput] = useState<string>("");

  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [selectedPace, setSelectedPace] = useState<{
    label: string;
    dailyCap: number;
  }>({
    label: "2 Days",
    dailyCap: 350,
  });

  // EV Trip Preference Toggles
  const [preferUltraFast, setPreferUltraFast] = useState<boolean>(true);
  const [includeAmenities, setIncludeAmenities] = useState<boolean>(true);
  const [requireHotelAc, setRequireHotelAc] = useState<boolean>(true);

  const activeDestinationName =
    customDestInput.trim() !== "" ? customDestInput.trim() : selectedDest.name;

  // Add / Remove Layover handlers
  const handleAddLayover = (town: string) => {
    const clean = town.trim();
    const cleanLower = clean.toLowerCase();
    const origLower = selectedOrigin.toLowerCase();
    const destLower = activeDestinationName.toLowerCase();

    if (clean && !selectedLayovers.includes(clean) && !origLower.includes(cleanLower) && !destLower.includes(cleanLower)) {
      setSelectedLayovers([...selectedLayovers, clean]);
    }
    setLayoverInput("");
  };

  const handleRemoveLayover = (index: number) => {
    setSelectedLayovers(selectedLayovers.filter((_, i) => i !== index));
  };

  // Smart Dynamic En-Route Layover Suggestions
  const enRouteChips = useMemo(() => {
    const o = selectedOrigin.toLowerCase();
    const d = activeDestinationName.toLowerCase();

    // Sydney / Penrith / Blue Mts to Central West (Parkes, Orange, Dubbo, Bathurst, Forbes)
    if ((o.includes("sydney") || o.includes("penrith")) && (d.includes("parkes") || d.includes("orange") || d.includes("dubbo") || d.includes("bathurst") || d.includes("forbes") || d.includes("cowra"))) {
      return ["Katoomba", "Lithgow", "Bathurst", "Orange", "Blayney"];
    }
    // Central West to Sydney
    if ((d.includes("sydney") || d.includes("penrith")) && (o.includes("parkes") || o.includes("orange") || o.includes("dubbo") || o.includes("bathurst") || o.includes("forbes") || o.includes("cowra"))) {
      return ["Orange", "Bathurst", "Lithgow", "Katoomba"];
    }
    // Sydney to North West (Moree, Tamworth, Narrabri, Armidale, Gunnedah)
    if ((o.includes("sydney") || o.includes("newcastle")) && (d.includes("moree") || d.includes("tamworth") || d.includes("narrabri") || d.includes("armidale") || d.includes("gunnedah"))) {
      return ["Singleton", "Muswellbrook", "Tamworth", "Narrabri"];
    }
    // Sydney to ACT / South (Canberra, Goulburn, Wagga, Albury, Melbourne)
    if ((o.includes("sydney") || o.includes("wollongong")) && (d.includes("canberra") || d.includes("goulburn") || d.includes("wagga") || d.includes("albury") || d.includes("melbourne"))) {
      return ["Mittagong", "Goulburn", "Yass", "Gundagai", "Albury"];
    }
    // Melbourne to Canberra / Sydney / Goulburn
    if (o.includes("melbourne") && (d.includes("canberra") || d.includes("sydney") || d.includes("goulburn"))) {
      return ["Seymour", "Wangaratta", "Albury", "Gundagai", "Goulburn"];
    }
    // Melbourne to Adelaide
    if (o.includes("melbourne") && (d.includes("adelaide") || d.includes("horsham"))) {
      return ["Ballarat", "Ararat", "Horsham", "Bordertown"];
    }
    // Brisbane to Sydney / North Coast
    if (o.includes("brisbane") && (d.includes("sydney") || d.includes("byron") || d.includes("coffs") || d.includes("port macquarie"))) {
      return ["Gold Coast", "Byron Bay", "Grafton", "Coffs Harbour", "Port Macquarie"];
    }
    // General default en-route hubs
    return ["Bathurst", "Orange", "Goulburn", "Dubbo", "Tamworth", "Albury"];
  }, [selectedOrigin, activeDestinationName]);

  // Smart Dynamic Destination Lookup for Attractions and Layover Charging Plans
  const dynamicTripData = useMemo(() => {
    const inputLower = activeDestinationName.toLowerCase();

    if (inputLower.includes("parkes")) {
      return {
        attractions: [
          {
            name: "🔭 CSIRO Parkes Radio Telescope ('The Dish')",
            category: "Astronomy & World Science",
            imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&q=80&w=800",
            description: "Iconic 64-metre radio telescope that received Apollo 11 Moon landing signals, featuring a 3D astronomy theatre, interactive science discovery centre & Dish Cafe.",
            highlight: "Apollo 11 historic Moon landing exhibits",
            websiteUrl: "https://www.csiro.au/en/about/facilities-collections/ATNF/Parkes-radio-telescope"
          },
          {
            name: "🎸 Parkes Elvis Festival & Henry Parkes Centre",
            category: "Music & Cultural Heritage",
            imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800",
            description: "Home of Australia's world-famous annual Parkes Elvis Festival, housing the Greg Page Elvis Collection, King's Castle museum & pioneer heritage gallery.",
            highlight: "Official Greg Page Elvis memorabilia collection",
            websiteUrl: "https://www.parkeselvisfestival.com.au"
          },
          {
            name: "⛏️ Peak Hill Open Cut Gold Mine & Memorial Hill",
            category: "Gold Rush Pioneer Heritage",
            imageUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
            description: "Walk above 1890s open cut gold mine pits on elevated boardwalks, followed by 360° sunset views over the Parkes astronomy valley from Memorial Hill.",
            highlight: "Historic 1890s open pit gold mine boardwalks",
            websiteUrl: "https://www.visitparkes.com.au"
          }
        ],
        chargingPlan: {
          corridorName: "Great Western & Newell Highway EV Corridor",
          suggestedStops: [
            {
              name: "Bathurst Evie Hub",
              chargerType: "150kW DC Fast Charger",
              chargeTimeMin: 20,
              startBatteryPct: 25,
              endBatteryPct: 80,
              amenities: "☕ Artisan Bakery, Restrooms, Parks & EV Lounge"
            }
          ],
          destinationPlug: "Parkes CBD 75kW Fast DC Charger & Station Motel Overnight AC Plugs",
          totalChargeTimeMin: 20
        },
        distanceKm: 365,
        driveHours: "4.5 hrs"
      };
    } else if (inputLower.includes("moree")) {
      return {
        attractions: [
          {
            name: "♨️ Moree Artesian Aquatic Centre (MAAC)",
            category: "Natural Thermal Mineral Springs",
            imageUrl: "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&q=80&w=800",
            description: "World-famous naturally heated artesian mineral thermal baths sourced 800m underground at 41°C.",
            highlight: "Therapeutic mineral bath soak",
            websiteUrl: "https://www.moreeartesianaquaticcentre.com.au"
          },
          {
            name: "🎨 Bank Art Museum Moree (BAMM)",
            category: "Indigenous Art & Heritage",
            imageUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&q=80&w=800",
            description: "Housed in a 1911 heritage building, featuring Australia's premier regional Indigenous art collection.",
            highlight: "Indigenous art exhibitions & workshops",
            websiteUrl: "https://www.bamm.org.au"
          },
          {
            name: "🥜 Trawalla Pecan Nut Farm & Gwydir River",
            category: "Agriculture & Nature Walks",
            imageUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
            description: "Southern Hemisphere's largest pecan nut orchard with 70,000 trees on the banks of Gwydir River.",
            highlight: "Fresh pecan nut tasting & river trails",
            websiteUrl: "https://www.moreetourism.com.au"
          }
        ],
        chargingPlan: {
          corridorName: "Newell Highway EV Corridor",
          suggestedStops: [
            { name: "Tamworth Evie Hub", chargerType: "150kW DC Fast Charger", chargeTimeMin: 22, startBatteryPct: 25, endBatteryPct: 80, amenities: "☕ Coffee, Dining & Restrooms" },
            { name: "Narrabri NRMA Fast Charger", chargerType: "75kW DC Charger", chargeTimeMin: 18, startBatteryPct: 30, endBatteryPct: 75, amenities: "⛽ Restrooms & Cafe" }
          ],
          destinationPlug: "Moree Artesian Aquatic Centre 75kW Fast DC & Artesian Spa Motel AC Plugs",
          totalChargeTimeMin: 40
        },
        distanceKm: 620,
        driveHours: "6.5 hrs"
      };
    } else if (customDestInput.trim() === "") {
      return {
        attractions: selectedDest.attractionPhotos,
        chargingPlan: selectedDest.chargingPlan,
        distanceKm: selectedDest.distanceKm,
        driveHours: selectedDest.driveHours
      };
    } else {
      // Dynamic fallback for custom town names
      const town = customDestInput.trim();
      return {
        attractions: [
          {
            name: `🏛️ Historic Heritage & Pioneer Architecture in ${town}`,
            category: "Local Heritage & Culture",
            imageUrl: "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&q=80&w=600",
            description: `Explore preserved Victorian heritage streetscapes, local museums, and regional pioneer archives around ${town}.`,
            highlight: "Guided town heritage walk",
            websiteUrl: `https://www.google.com/search?q=${encodeURIComponent(town + " tourism official site attractions")}`
          },
          {
            name: `🌊 Botanic Gardens & Nature Reserves of ${town}`,
            category: "Nature & Parks",
            imageUrl: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&q=80&w=600",
            description: `Lush riverside botanic gardens, scenic lookout peaks, and native flora walking trails in ${town}.`,
            highlight: "Scenic picnic lookout trails",
            websiteUrl: `https://www.google.com/search?q=${encodeURIComponent(town + " national parks lookouts")}`
          },
          {
            name: `🍷 Regional Cellar Doors & Farm Dining in ${town}`,
            category: "Food & Wine",
            imageUrl: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&q=80&w=600",
            description: `Farm-to-table dining precincts, artisanal bakeries, and regional vineyard cellar doors around ${town}.`,
            highlight: "Artisan produce & wine tasting",
            websiteUrl: `https://www.google.com/search?q=${encodeURIComponent(town + " food wine cellar doors")}`
          }
        ],
        chargingPlan: {
          corridorName: `Highway EV Corridor to ${town}`,
          suggestedStops: [
            {
              name: `En-Route DC Fast Charger Hub (${selectedOrigin} ➔ ${town})`,
              chargerType: "150kW Ultra-Fast DC Charger",
              chargeTimeMin: 20,
              startBatteryPct: 22,
              endBatteryPct: 80,
              amenities: "☕ Coffee Shop, Restrooms & Service Plaza"
            }
          ],
          destinationPlug: `Plentiful 7kW - 22kW Hotel AC Destination Plugs in ${town} for 100% overnight charging.`,
          totalChargeTimeMin: 20
        },
        distanceKm: 420,
        driveHours: "4.5 hrs"
      };
    }
  }, [activeDestinationName, customDestInput, selectedDest, selectedOrigin]);

  const activeAttractions = dynamicTripData.attractions;
  const activeChargingPlan = dynamicTripData.chargingPlan;
  const activeDistance = dynamicTripData.distanceKm;
  const activeDriveHours = dynamicTripData.driveHours;

  // Attraction Waypoint names for map rendering
  const attractionWaypointNames = useMemo(() => {
    return activeAttractions.map((a) => a.name);
  }, [activeAttractions]);

  // Resolve start and end locations for map preview
  const startLoc = useMemo(() => {
    const raw = selectedOrigin.trim();
    if (raw.toLowerCase() === "home" || raw.toLowerCase() === "saved home") {
      if (savedHomeLocation) {
        const homeResolved = lookupLocation(savedHomeLocation);
        if (homeResolved) return { ...homeResolved, name: `Home (${savedHomeLocation})` };
      }
    }
    return lookupLocation(raw) || { lat: -33.8688, lng: 151.2093, name: raw || "Sydney NSW" };
  }, [selectedOrigin, lookupLocation, savedHomeLocation]);

  const endLoc = useMemo(() => {
    return lookupLocation(activeDestinationName) || { lat: -35.2809, lng: 149.1300, name: activeDestinationName };
  }, [activeDestinationName, lookupLocation]);

  // Enhanced location lookup to pinpoint attractions and layover chargers on the map
  const enhancedLookupLocation = useCallback(
    (name: string) => {
      if (!name) return null;
      const lower = name.toLowerCase();

      // Known attraction & town coordinates mapping
      if (lower.includes("parkes")) {
        return { lat: -33.1381, lng: 148.1763, name: "Parkes NSW" };
      }
      if (lower.includes("dish") || lower.includes("radio telescope")) {
        return { lat: -32.9983, lng: 148.2635, name: "CSIRO Parkes Radio Telescope ('The Dish')" };
      }
      if (lower.includes("elvis") || lower.includes("henry parkes")) {
        return { lat: -33.1325, lng: 148.1782, name: "Henry Parkes Centre & Elvis Museum" };
      }
      if (lower.includes("peak hill") || lower.includes("gold mine")) {
        return { lat: -32.7241, lng: 148.1885, name: "Peak Hill Open Cut Gold Mine" };
      }
      if (lower.includes("moree artesian") || lower.includes("maac")) {
        return { lat: -29.4678, lng: 149.8415, name: "Moree Artesian Thermal Baths" };
      }
      if (lower.includes("bank art museum") || lower.includes("bamm")) {
        return { lat: -29.4633, lng: 149.8432, name: "Bank Art Museum Moree (BAMM)" };
      }
      if (lower.includes("pecan") || lower.includes("gwydir")) {
        return { lat: -29.4450, lng: 149.8650, name: "Trawalla Pecan Farm & Gwydir River" };
      }
      if (lower.includes("moree")) {
        return { lat: -29.4633, lng: 149.8432, name: "Moree NSW" };
      }
      if (lower.includes("parliament")) {
        return { lat: -35.3082, lng: 149.1244, name: "Parliament House Canberra" };
      }
      if (lower.includes("war memorial")) {
        return { lat: -35.2807, lng: 149.1487, name: "Australian War Memorial" };
      }
      if (lower.includes("botanic gardens")) {
        return { lat: -35.2789, lng: 149.1093, name: "National Botanic Gardens" };
      }
      if (lower.includes("opera house")) {
        return { lat: -33.8568, lng: 151.2153, name: "Sydney Opera House" };
      }
      if (lower.includes("bondi")) {
        return { lat: -33.8915, lng: 151.2767, name: "Bondi Coastal Trail" };
      }
      if (lower.includes("blue mountains") || lower.includes("echo point")) {
        return { lat: -33.7288, lng: 150.3117, name: "Blue Mountains Lookout" };
      }
      if (lower.includes("12 apostles")) {
        return { lat: -38.6621, lng: 143.1051, name: "12 Apostles Rock Stacks" };
      }
      if (lower.includes("hosier") || lower.includes("yarra")) {
        return { lat: -37.8163, lng: 144.9689, name: "Melbourne Yarra Promenade" };
      }
      if (lower.includes("otway")) {
        return { lat: -38.6511, lng: 143.5181, name: "Otway Rainforest Treetop Fly" };
      }
      if (lower.includes("cape byron") || lower.includes("lighthouse")) {
        return { lat: -28.6381, lng: 153.6381, name: "Cape Byron Lighthouse" };
      }
      if (lower.includes("kosciuszko")) {
        return { lat: -36.4559, lng: 148.2636, name: "Mt Kosciuszko Summit" };
      }
      if (lower.includes("barossa") || lower.includes("shiraz")) {
        return { lat: -34.5323, lng: 138.9507, name: "Barossa Valley Vineyards" };
      }
      if (lower.includes("dubbo") || lower.includes("zoo")) {
        return { lat: -32.2569, lng: 148.5772, name: "Taronga Western Plains Zoo" };
      }
      if (lower.includes("bathurst")) {
        return { lat: -33.4194, lng: 149.5778, name: "Bathurst Evie Hub" };
      }
      if (lower.includes("orange")) {
        return { lat: -33.2833, lng: 149.1000, name: "Orange NRMA Station" };
      }

      // Default fallback using passed lookupLocation
      const resolved = lookupLocation(name);
      if (resolved) return resolved;

      // Small offset near end location for unknown attraction names so markers render on map
      if (endLoc) {
        const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const offsetLat = ((hash % 10) - 5) * 0.015;
        const offsetLng = (((hash * 7) % 10) - 5) * 0.015;
        return {
          lat: endLoc.lat + offsetLat,
          lng: endLoc.lng + offsetLng,
          name: name.replace(/[^a-zA-Z0-9\s]/g, ""),
        };
      }

      return null;
    },
    [lookupLocation, endLoc]
  );

  // Calculated Trip Metrics
  const activeStopsCount = activeChargingPlan.suggestedStops.length;
  const activeChargeMin = activeChargingPlan.suggestedStops.reduce((acc, s) => acc + s.chargeTimeMin, 0);

  const vehicleRange = referenceVehicle.rangeWLTP || 450;
  const batteryCap = referenceVehicle.batteryCapacity || 75;
  const efficiency = referenceVehicle.efficiencyKwh100km || 18.5;

  const estKwhUsed = Math.round((activeDistance / vehicleRange) * batteryCap);
  const estChargingCostAud = Math.round((activeDistance / 100) * (efficiency / 10) * 0.52);

  // Derive charger stops & polypoints for map preview
  const { tripChargerStops, polyPoints } = useMemo(() => {
    const stops: any[] = [];
    if (activeChargingPlan.suggestedStops) {
      activeChargingPlan.suggestedStops.forEach((st) => {
        const resolved = enhancedLookupLocation(st.name);
        if (resolved) {
          stops.push({ lat: resolved.lat, lng: resolved.lng, name: resolved.name });
        }
      });
    }

    // Include selected layovers on map route
    const layoverPoints: any[] = [];
    selectedLayovers.forEach((layover) => {
      const resolved = enhancedLookupLocation(layover);
      if (resolved) {
        layoverPoints.push({ lat: resolved.lat, lng: resolved.lng, name: resolved.name });
      }
    });

    // Default midpoint stop if none found
    if (stops.length === 0 && startLoc && endLoc && layoverPoints.length === 0) {
      stops.push({
        lat: (startLoc.lat + endLoc.lat) / 2,
        lng: (startLoc.lng + endLoc.lng) / 2,
        name: "En-Route DC Fast Charger Pitstop"
      });
    }

    const points = [
      { lat: startLoc.lat, lng: startLoc.lng, name: startLoc.name },
      ...layoverPoints,
      ...stops,
      { lat: endLoc.lat, lng: endLoc.lng, name: endLoc.name }
    ];

    return { tripChargerStops: stops, polyPoints: points };
  }, [startLoc, endLoc, activeChargingPlan, enhancedLookupLocation, selectedLayovers]);

  // Calculate distance helper
  const calcDist = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // Smart Dynamic Ranking of Featured Destinations based on Starting Location & Corridor
  const rankedDestinations = useMemo(() => {
    const filtered = EXPRESS_DESTINATIONS.filter((d) => {
      if (categoryFilter === "All") return true;
      return d.category === categoryFilter;
    });

    if (!startLoc) return filtered.map(d => ({ ...d, proximityLabel: `📍 Featured Destination` }));

    const directDist = endLoc ? calcDist(startLoc.lat, startLoc.lng, endLoc.lat, endLoc.lng) : 0;

    return filtered.map((dest) => {
      const loc = enhancedLookupLocation(dest.name) || enhancedLookupLocation(dest.shortName) || enhancedLookupLocation(dest.id);
      const destLat = loc ? loc.lat : startLoc.lat;
      const destLng = loc ? loc.lng : startLoc.lng;

      const distFromStart = calcDist(startLoc.lat, startLoc.lng, destLat, destLng);
      const distFromEnd = endLoc ? calcDist(destLat, destLng, endLoc.lat, endLoc.lng) : 0;
      
      const detourKm = (endLoc && directDist > 30) ? (distFromStart + distFromEnd) - directDist : distFromStart;

      let proximityLabel = "";
      if (endLoc && directDist > 30 && detourKm <= 150) {
        proximityLabel = detourKm <= 20 ? "📍 Directly En-Route" : `📍 En-Route (+${detourKm}km detour)`;
      } else {
        const originShort = selectedOrigin.trim().split(" ")[0] || "Origin";
        proximityLabel = `📍 ${distFromStart}km from ${originShort}`;
      }

      return {
        ...dest,
        distFromStart,
        detourKm,
        proximityLabel,
        rankScore: detourKm
      };
    }).sort((a, b) => a.rankScore - b.rankScore);
  }, [startLoc, endLoc, categoryFilter, selectedOrigin, enhancedLookupLocation]);

  if (!isOpen) return null;

  const handleLaunch = () => {
    // Pass ONLY user-selected layover towns as route waypoints to the main tour planner.
    // Destination attraction names are local sights, not highway route waypoints.
    const waypointsToPass = selectedLayovers;

    onGenerateExpressTour({
      origin: selectedOrigin,
      destination: activeDestinationName,
      vehicle: referenceVehicle,
      maxDailyDist: selectedPace.dailyCap,
      durationLabel: selectedPace.label,
      waypoints: waypointsToPass,
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-0 overflow-hidden animate-fade-in">
      <div className="bg-white border-0 rounded-none w-full h-full shadow-2xl overflow-hidden text-left relative flex flex-col text-slate-900">
        
        {/* Modal Header Bar - High Contrast Pale Green Header */}
        <div className="bg-emerald-50 border-b-2 border-emerald-600 p-4 sm:p-5 flex items-center justify-between shrink-0 shadow-sm text-slate-900">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl bg-emerald-800 text-white rounded-2xl p-2 font-black shrink-0 border-2 border-emerald-950 shadow-xs">
              ⚡
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-black text-xl sm:text-2xl tracking-wide font-mono uppercase text-emerald-950 drop-shadow-xs">
                  Express Tour Planner
                </h2>
                <span className="text-[10px] sm:text-xs font-mono font-black bg-amber-300 text-slate-950 border border-amber-400 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Interactive Tour &amp; EV Route Showcase
                </span>
                <span className="hidden sm:inline-block text-[10px] font-mono font-black bg-emerald-800 text-white px-2.5 py-0.5 rounded-full uppercase border border-emerald-950">
                  ⤢ Maximized Window
                </span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-900 font-extrabold leading-tight mt-0.5">
                1. Set Origin &amp; Destination ➔ 2. Add Layover Stops ➔ 3. Review Map, Chargers &amp; Launch Itinerary
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 bg-emerald-800 hover:bg-emerald-900 text-white rounded-full flex items-center justify-center text-xl font-black transition cursor-pointer border-2 border-emerald-950 shrink-0 shadow-sm"
            title="Close Express Planner"
          >
            ✕
          </button>
        </div>

        {/* Modal Body Scroll Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-6 bg-slate-50">
          
          {/* STEP 1: START LOCATION, VEHICLE SELECTOR & DESTINATION CHOOSER */}
          <div className="bg-white border-2 border-emerald-600 p-4 sm:p-5 rounded-2xl space-y-4 shadow-sm text-slate-900">
            
            {/* Pale Banner with Green Line */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b-2 border-emerald-600 pb-3 bg-emerald-50/90 text-slate-900 p-3.5 rounded-xl border-2 border-emerald-600 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="bg-emerald-800 text-white px-2.5 py-0.5 rounded-md font-black text-xs font-mono">
                  STEP 1
                </span>
                <h3 className="text-sm sm:text-base font-black font-mono uppercase text-slate-900 tracking-wide">
                  Starting Point, Vehicle &amp; Destination Setup
                </h3>
              </div>
              <span className="text-xs font-mono font-black text-emerald-950 bg-emerald-200/80 px-2.5 py-1 rounded-md border border-emerald-400">
                ⚡ Configure Tour Origin &amp; Final Destination
              </span>
            </div>

            {/* TOP CONTROLS ROW: Starting Location, EV Model & Final Destination Search */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              
              {/* 1. Starting Location */}
              <div className="bg-slate-50 p-3 rounded-xl border-2 border-slate-200 space-y-1.5">
                <label className="text-xs font-mono font-black text-slate-900 block">
                  📍 Starting Location (Any Town/City or 'Home'):
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sydney, Home, Orange NSW, Geelong..."
                  value={selectedOrigin}
                  onChange={(e) => setSelectedOrigin(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-emerald-600 shadow-2xs"
                />

                {/* Instant Validation Badge Feedback */}
                {startLoc ? (
                  <div className="text-[10px] font-mono font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs">
                    <span>✓ Confirmed Location:</span>
                    <span className="underline font-bold">{startLoc.name}</span>
                  </div>
                ) : null}

                <div className="flex items-center gap-1 overflow-x-auto pt-1 scrollbar-none">
                  {/* Home Preset Button - appends space for cursor jump */}
                  <button
                    type="button"
                    onClick={() => setSelectedOrigin((savedHomeLocation || "Home") + " ")}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-bold cursor-pointer shrink-0 transition ${
                      selectedOrigin.trim() === (savedHomeLocation || "Home").trim() || selectedOrigin.trim().toLowerCase() === "home"
                        ? "bg-amber-400 text-slate-950 border-amber-500 font-black shadow-2xs"
                        : "bg-amber-100 text-slate-900 border-amber-300 hover:bg-amber-200"
                    }`}
                    title={savedHomeLocation ? `Set to Home (${savedHomeLocation})` : "Set to Home"}
                  >
                    🏠 Home {savedHomeLocation ? `(${savedHomeLocation.split(",")[0].split(" ")[0]})` : ""}
                  </button>

                  {["Sydney NSW", "Melbourne VIC", "Canberra ACT", "Brisbane QLD", "Adelaide SA", "Perth WA"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSelectedOrigin(preset + " ")}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-bold cursor-pointer shrink-0 transition ${
                        selectedOrigin.trim() === preset.trim()
                          ? "bg-emerald-800 text-white border-emerald-950 font-black"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                      }`}
                    >
                      {preset.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. EV Vehicle Selector */}
              <div className="bg-slate-50 p-3 rounded-xl border-2 border-slate-200 space-y-1.5">
                <label className="text-xs font-mono font-black text-slate-900 block">
                  🚗 Electric Vehicle Model:
                </label>
                <select
                  value={referenceVehicle.id}
                  onChange={(e) => {
                    const match = catalog.find((v) => v.id === e.target.value);
                    if (match && onSelectVehicle) {
                      onSelectVehicle(match);
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-emerald-600 shadow-2xs cursor-pointer"
                >
                  {catalog.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.brand} {ev.model} ({ev.rangeWLTP}km WLTP - {ev.batteryCapacity}kWh)
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-800 pt-1">
                  <span>WLTP: <strong className="text-emerald-900">{referenceVehicle.rangeWLTP}km</strong></span>
                  <span>Battery: <strong className="text-emerald-900">{referenceVehicle.batteryCapacity}kWh</strong></span>
                  <span>Max: <strong className="text-emerald-900">{referenceVehicle.maxChargingSpeedKw || 150}kW</strong></span>
                </div>
              </div>

              {/* 3. Final Destination Search */}
              <div className="bg-slate-50 p-3 rounded-xl border-2 border-slate-200 space-y-1.5">
                <label className="text-xs font-mono font-black text-slate-900 block">
                  🎯 Final Destination City / Town:
                </label>
                <input
                  type="text"
                  placeholder="e.g. Parkes, Moree, Orange, Dubbo, Mildura..."
                  value={customDestInput}
                  onChange={(e) => setCustomDestInput(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600 shadow-2xs"
                />

                {/* Instant Validation Badge Feedback */}
                {endLoc ? (
                  <div className="text-[10px] font-mono font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs">
                    <span>✓ Confirmed Destination:</span>
                    <span className="underline font-bold">{endLoc.name}</span>
                  </div>
                ) : null}

                <span className="text-[10px] text-slate-600 font-bold block pt-0.5">
                  {customDestInput.trim() ? `Active Final Destination: "${customDestInput.trim()}"` : "Or click a featured destination card below"}
                </span>
              </div>
            </div>

            {/* MULTI-LAYOVER TOWNS & STOPS SECTION */}
            <div className="bg-emerald-50/70 p-3.5 rounded-xl border-2 border-emerald-300 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-mono font-black text-slate-900 flex items-center gap-1.5">
                  <span>🗺️ Add Layover Towns &amp; Intermediate Stops:</span>
                  <span className="bg-emerald-200 text-emerald-950 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-400">
                    Multi-Stop Support
                  </span>
                </label>
                <span className="text-[11px] font-mono font-bold text-slate-700">
                  Select multiple towns to visit along your route as layovers
                </span>
              </div>

              {/* Add Layover Input Row & Quick Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 flex-1 min-w-[240px]">
                  <input
                    type="text"
                    placeholder="Type town name (e.g. Bathurst, Orange, Dubbo)..."
                    value={layoverInput}
                    onChange={(e) => setLayoverInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLayover(layoverInput);
                      }
                    }}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddLayover(layoverInput)}
                    className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-mono font-black text-xs rounded-lg transition shadow-2xs cursor-pointer shrink-0 border border-emerald-950"
                  >
                    + Add Layover
                  </button>
                </div>

                {/* Dynamic En-Route Layover Quick Chips */}
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
                  <span className="text-[10px] font-mono font-bold text-slate-600 shrink-0">En-Route Quick Add:</span>
                  {enRouteChips.map((town) => {
                    const isAlready = selectedLayovers.includes(town);
                    return (
                      <button
                        key={town}
                        type="button"
                        onClick={() => {
                          if (isAlready) {
                            setSelectedLayovers(selectedLayovers.filter((t) => t !== town));
                          } else {
                            handleAddLayover(town);
                          }
                        }}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-bold cursor-pointer shrink-0 transition ${
                          isAlready
                            ? "bg-amber-300 text-slate-950 border-amber-400 font-black"
                            : "bg-white text-slate-800 border-slate-300 hover:bg-emerald-100 hover:text-emerald-950"
                        }`}
                      >
                        {isAlready ? `✓ ${town}` : `+ ${town}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Route Waypoint Chain Preview */}
              <div className="bg-white p-2.5 rounded-lg border border-emerald-200 flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-slate-900 shadow-2xs">
                <span className="text-slate-500 font-black text-[11px] uppercase">Route Chain:</span>
                <span className="bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-md text-slate-900 font-black">
                  📍 {selectedOrigin} (Start)
                </span>

                {selectedLayovers.map((layover, lIdx) => (
                  <React.Fragment key={lIdx}>
                    <span className="text-emerald-700 font-black">➔</span>
                    <span className="bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-md text-slate-950 font-black flex items-center gap-1.5 shadow-2xs">
                      <span>🏷️ {layover} (Layover)</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveLayover(lIdx)}
                        className="text-red-600 hover:text-red-800 font-black ml-1 text-xs cursor-pointer"
                        title="Remove Layover"
                      >
                        ✕
                      </button>
                    </span>
                  </React.Fragment>
                ))}

                <span className="text-emerald-700 font-black">➔</span>
                <span className="bg-emerald-800 text-white border border-emerald-950 px-2.5 py-1 rounded-md font-black shadow-2xs">
                  🎯 {activeDestinationName} (Final Destination)
                </span>
              </div>
            </div>

            {/* Category Filter Tabs & Proximity Sorting Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t-2 border-slate-200">
              <div>
                <span className="text-xs font-mono font-black text-slate-900 block">
                  🗺️ Featured Express Destinations (Ranked En-Route &amp; Nearby):
                </span>
                <span className="text-[10px] font-mono text-emerald-800 font-bold block">
                  Dynamically sorted by proximity to your departure location ({selectedOrigin.trim().split(" ")[0] || "Origin"}) &amp; corridor route
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {["All", "Outback", "Culture", "Coastal", "Alpine", "Wine"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                      categoryFilter === cat
                        ? "bg-emerald-800 text-white font-black shadow-2xs"
                        : "bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Destination Cards Grid - Dynamically Ranked */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {rankedDestinations.map((dest) => {
                const isSelected = selectedDest.id === dest.id && customDestInput.trim() === "";
                return (
                  <div
                    key={dest.id}
                    onClick={() => {
                      setSelectedDest(dest);
                      // Append trailing space to custom dest input for immediate selection confirmation
                      setCustomDestInput(dest.name + " ");
                    }}
                    className={`group relative rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/40 shadow-md"
                        : "border-slate-200 bg-white hover:border-emerald-400 hover:shadow-sm"
                    }`}
                  >
                    {/* Image Banner */}
                    <div className="h-32 w-full relative overflow-hidden bg-slate-900">
                      <img
                        src={dest.imageUrl}
                        alt={dest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                      
                      {/* Top Left Tags */}
                      <div className="absolute top-2 left-2 flex items-center gap-1 flex-wrap">
                        <span className="bg-emerald-800 text-white font-black text-[10px] px-2 py-0.5 rounded-md uppercase font-mono shadow-xs">
                          {dest.state}
                        </span>
                        <span className="bg-slate-900/90 text-white font-mono text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                          {dest.category}
                        </span>
                      </div>

                      {/* Top Right Proximity Badge */}
                      <div className="absolute top-2 right-2">
                        <span className="bg-amber-300 text-slate-950 font-mono font-black text-[9.5px] px-2 py-0.5 rounded-md border border-amber-400 shadow-xs">
                          {dest.proximityLabel}
                        </span>
                      </div>

                      <div className="absolute bottom-2 left-2 right-2 flex items-end justify-between">
                        <h4 className="font-mono font-black text-white text-base leading-tight drop-shadow-sm">
                          {dest.name}
                        </h4>
                        <span className="bg-slate-950/80 text-amber-300 font-mono font-black text-[10px] px-2 py-0.5 rounded-md shrink-0 border border-slate-700">
                          {dest.driveHours}
                        </span>
                      </div>
                    </div>

                    {/* Card Description */}
                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <p className="text-xs text-slate-800 font-semibold leading-snug line-clamp-2">
                        {dest.title}
                      </p>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-700 font-bold">
                          📍 {dest.distanceKm} km drive
                        </span>
                        <span className="text-emerald-900 font-black">
                          ⚡ {dest.chargingStopsCount} EV stop
                        </span>
                      </div>
                    </div>

                    {/* Selection Indicator */}
                    <div
                      className={`py-2 text-center text-xs font-mono font-black border-t transition ${
                        isSelected
                          ? "bg-emerald-800 text-white border-emerald-950"
                          : "bg-slate-100 text-slate-800 border-slate-200 group-hover:bg-emerald-100 group-hover:text-emerald-950"
                      }`}
                    >
                      {isSelected ? "✓ SELECTED DESTINATION" : "SELECT DESTINATION"}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Travel Pace & EV Preferences Bar */}
            <div className="bg-slate-50 p-3 rounded-xl border-2 border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-slate-900">🗓️ Touring Pace:</span>
                {[
                  { label: "1 Day (Express)", dailyCap: 600 },
                  { label: "2 Days", dailyCap: 350 },
                  { label: "3 Days (Leisure)", dailyCap: 250 },
                ].map((pace) => (
                  <button
                    key={pace.label}
                    type="button"
                    onClick={() => setSelectedPace(pace)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      selectedPace.label === pace.label
                        ? "bg-emerald-800 text-white border-emerald-950 font-black shadow-2xs"
                        : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {pace.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPreferUltraFast(!preferUltraFast)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border ${
                    preferUltraFast
                      ? "bg-emerald-800 text-white border-emerald-950 font-black shadow-2xs"
                      : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span>{preferUltraFast ? "✓" : "○"}</span>
                  <span>⚡ Ultra-Fast DC (&gt;150kW)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIncludeAmenities(!includeAmenities)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border ${
                    includeAmenities
                      ? "bg-emerald-800 text-white border-emerald-950 font-black shadow-2xs"
                      : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span>{includeAmenities ? "✓" : "○"}</span>
                  <span>☕ Coffee &amp; Dining Amenities</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRequireHotelAc(!requireHotelAc)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border ${
                    requireHotelAc
                      ? "bg-amber-400 text-slate-950 border-amber-500 font-black shadow-2xs"
                      : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span>{requireHotelAc ? "✓" : "○"}</span>
                  <span>🏨 Hotel AC Plugs</span>
                </button>
              </div>
            </div>
          </div>

          {/* STEP 2: DYNAMIC RESPONSIVE SHOWCASE FOR ACTIVE DESTINATION */}
          <div className="bg-white border-2 border-emerald-600 p-4 sm:p-5 rounded-2xl space-y-5 shadow-sm text-slate-900">
            
            {/* Step 2 Header Banner - Crisp Pale Contrast with Green Border */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-emerald-600 pb-3 bg-emerald-50/90 text-slate-900 p-3.5 rounded-xl border-2 border-emerald-600 shadow-2xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-800 text-white px-2.5 py-0.5 rounded-md font-black text-[11px] uppercase font-mono">
                    STEP 2
                  </span>
                  <span className="text-xs font-mono font-black uppercase text-emerald-950 tracking-wider">
                    Destination Showcase &amp; Route Preview
                  </span>
                </div>
                <h3 className="text-base sm:text-xl font-black text-slate-900 font-mono mt-1.5 flex items-center gap-2 flex-wrap">
                  <span>📍 {selectedOrigin}</span>
                  {selectedLayovers.map((l, idx) => (
                    <React.Fragment key={idx}>
                      <span className="text-emerald-700">➔</span>
                      <span className="bg-amber-200 text-slate-950 px-2 py-0.5 rounded border border-amber-300 text-xs">🏷️ {l}</span>
                    </React.Fragment>
                  ))}
                  <span className="text-emerald-700">➔</span>
                  <span className="text-emerald-950 font-black">🎯 {activeDestinationName}</span>
                </h3>
              </div>

              <div className="flex items-center gap-2 bg-white border border-emerald-400 px-3 py-1.5 rounded-xl text-xs shrink-0 shadow-2xs">
                <span className="text-slate-700 font-bold">Selected Vehicle:</span>
                <strong className="text-emerald-950 font-black">{referenceVehicle.brand} {referenceVehicle.model}</strong>
              </div>
            </div>

            {/* KEY TRIP METRICS STRIP - Pale Box with Green Border & Dark Text */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-emerald-50/80 text-slate-900 p-4 rounded-xl border-2 border-emerald-600 shadow-2xs">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono font-black text-slate-700 uppercase">Total Distance</span>
                <span className="text-sm sm:text-base font-black font-mono text-emerald-950">{activeDistance} km</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono font-black text-slate-700 uppercase">Est. Drive Time</span>
                <span className="text-sm sm:text-base font-black font-mono text-slate-900">{activeDriveHours}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono font-black text-slate-700 uppercase">Charging Pitstops</span>
                <span className="text-sm sm:text-base font-black font-mono text-slate-900">{activeStopsCount} stop ({activeChargeMin} min)</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono font-black text-slate-700 uppercase">Est. Battery Power</span>
                <span className="text-sm sm:text-base font-black font-mono text-emerald-950">~{estKwhUsed} kWh</span>
              </div>
              <div className="flex flex-col col-span-2 sm:col-span-1">
                <span className="text-[10px] font-mono font-black text-slate-700 uppercase">Est. Charging Cost</span>
                <span className="text-sm sm:text-base font-black font-mono text-emerald-950">~${estChargingCostAud} AUD</span>
              </div>
            </div>

            {/* DESTINATION ATTRACTIONS GALLERY */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-black font-mono uppercase text-slate-900 tracking-wide flex items-center gap-2">
                  <span>📸 Local Tourist Attractions in {activeDestinationName}:</span>
                </h4>
                <span className="text-[11px] text-slate-950 font-mono font-black bg-amber-200 border border-amber-300 px-2.5 py-0.5 rounded-md">
                  Click card or link to visit official site ↗
                </span>
              </div>

              {/* Photo Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {activeAttractions.map((att, idx) => {
                  const targetUrl = att.websiteUrl || `https://www.google.com/search?q=${encodeURIComponent(att.name.replace(/[^a-zA-Z0-9\s]/g, '') + " " + activeDestinationName + " official tourism site")}`;

                  return (
                    <div
                      key={idx}
                      className="bg-white border-2 border-slate-200 hover:border-emerald-500 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                    >
                      <div className="h-44 w-full relative bg-slate-900 overflow-hidden">
                        <img
                          src={att.imageUrl}
                          alt={att.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                        
                        <span className="absolute top-2.5 left-2.5 bg-emerald-800 text-white font-mono font-black text-[10px] px-2.5 py-0.5 rounded-md uppercase shadow-xs">
                          {att.category}
                        </span>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5">
                          <h5 className="font-mono font-black text-white text-sm sm:text-base leading-tight drop-shadow-sm">
                            {att.name}
                          </h5>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-slate-900">
                        <p className="text-xs text-slate-700 font-medium leading-relaxed">
                          {att.description}
                        </p>

                        <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                          <span className="bg-amber-100 text-slate-950 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border border-amber-300 block text-center">
                            ⭐ Highlight: {att.highlight}
                          </span>

                          <a
                            href={targetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-emerald-800 hover:bg-emerald-900 text-white font-mono font-black text-xs py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs"
                          >
                            <span>Visit Official Site</span>
                            <span>↗</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* INTEGRATED INTERACTIVE ROUTE MAP PREVIEW */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-black font-mono uppercase text-slate-900 tracking-wide flex items-center gap-2">
                  <span>🗺️ Interactive Route Map Preview ({selectedOrigin} ➔ {activeDestinationName})</span>
                </h4>
                <span className="text-[11px] text-slate-900 font-mono font-black bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-md">
                  En-Route Charger Pitstops &amp; Sight Markers Map
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden border-2 border-slate-300 shadow-sm relative">
                <InteractiveLeafletMap
                  startLoc={startLoc}
                  endLoc={endLoc}
                  nominatedWaypoints={attractionWaypointNames}
                  lookupLocation={enhancedLookupLocation}
                  tripChargerStops={tripChargerStops}
                  polyPoints={polyPoints}
                  height="h-[280px] sm:h-[320px]"
                />
              </div>
            </div>

            {/* EN-ROUTE LAYOVER & CHARGING PLAN SECTION */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-black font-mono uppercase text-slate-900 tracking-wide flex items-center gap-2">
                  <span>⚡ En-Route Charging Pitstops &amp; Layover Plan</span>
                </h4>
                <span className="text-[11px] text-slate-900 font-mono font-black bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-md">
                  Charging Strategy &amp; Pitstops
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* En-Route Charger Details */}
                <div className="bg-emerald-50/90 p-4 rounded-2xl border-2 border-emerald-200 space-y-3 text-slate-900">
                  <div className="flex items-center justify-between text-xs font-mono border-b border-emerald-200 pb-2">
                    <span className="font-black text-emerald-950 uppercase">
                      1. Highway DC Fast Charger Pitstops:
                    </span>
                    <span className="bg-emerald-800 text-white text-[10px] px-2 py-0.5 rounded-md font-bold">
                      {activeStopsCount} Pitstop Needed
                    </span>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] text-emerald-950 font-black block">
                      {activeChargingPlan.corridorName}
                    </span>
                    {activeChargingPlan.suggestedStops.map((stop, sIdx) => (
                      <div key={sIdx} className="bg-white p-3 rounded-xl border border-emerald-200 text-xs space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span className="text-sm font-black">📍 {stop.name}</span>
                          <span className="text-emerald-900 font-mono text-xs font-black bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md">
                            {stop.chargeTimeMin} min stop
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-700 font-medium">
                          <span>{stop.chargerType}</span>
                          <span className="text-emerald-900 font-mono font-extrabold">Battery: {stop.startBatteryPct}% ➔ {stop.endBatteryPct}%</span>
                        </div>
                        {stop.amenities && (
                          <div className="pt-1 text-[11px] text-slate-600 font-medium flex items-center gap-1 border-t border-slate-100">
                            <span>☕ Layover Amenities:</span>
                            <span className="font-bold text-slate-800">{stop.amenities}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Destination & Accommodation Charging */}
                <div className="bg-amber-50/90 p-4 rounded-2xl border-2 border-amber-200 space-y-3 text-slate-900">
                  <div className="flex items-center justify-between text-xs font-mono border-b border-amber-200 pb-2">
                    <span className="font-black text-amber-950 uppercase">
                      2. Destination &amp; Hotel AC Charging:
                    </span>
                    <span className="bg-amber-300 text-slate-950 text-[10px] px-2 py-0.5 rounded-md font-black">
                      Overnight Top-Up
                    </span>
                  </div>

                  <p className="text-xs text-slate-900 font-semibold leading-relaxed">
                    {activeChargingPlan.destinationPlug}
                  </p>

                  <div className="bg-white p-3 rounded-xl border border-amber-200 text-xs space-y-1.5 shadow-2xs">
                    <span className="font-mono font-black text-emerald-900 block">
                      💡 EV Range Reassurance Summary:
                    </span>
                    <p className="text-slate-800 font-medium leading-relaxed">
                      Your <strong className="text-slate-950">{referenceVehicle.brand} {referenceVehicle.model}</strong> has a <strong className="text-emerald-900">{referenceVehicle.rangeWLTP}km WLTP range</strong> ({referenceVehicle.batteryCapacity} kWh battery). No range anxiety — continuous charger access guaranteed!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Launch CTA */}
        <div className="bg-slate-100 p-4 sm:p-5 border-t-2 border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 shadow-lg">
          <div className="text-xs text-slate-900 font-bold text-center sm:text-left">
            Ready to tour <strong className="text-slate-950">{selectedOrigin}</strong> ➔ <strong className="text-emerald-900">{activeDestinationName}</strong> over <strong className="text-emerald-900">{selectedPace.label}</strong>?
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 bg-white hover:bg-slate-200 text-slate-800 font-extrabold rounded-xl text-xs transition cursor-pointer border border-slate-300 shadow-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleLaunch}
              className="flex-1 sm:flex-none px-6 py-3.5 bg-emerald-800 hover:bg-emerald-900 text-white font-black rounded-xl text-xs sm:text-sm transition shadow-lg flex items-center justify-center gap-2 cursor-pointer border-2 border-emerald-950"
            >
              <span>⚡ GENERATE NEW EXPRESS TOUR &amp; LAUNCH ITINERARY NOW</span>
              <span>➔</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpressTourModal;
