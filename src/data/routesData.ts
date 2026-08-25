export interface RouteDetail {
  id: string;
  name: string;
  distance: number; // in km one-way
  description: string;
  destinations: string[];
  chargerStops: { name: string; chargerType: string; operator: string; location: string }[];
  scenery: string;
}

export const STATE_ROUTES: Record<string, RouteDetail[]> = {
  VIC: [
    {
      id: "great-ocean-road",
      name: "Great Ocean Road Coastal Cruise",
      distance: 197,
      description: "Melbourne to Apollo Bay via Torquay and Lorne. Dramatic ocean views, winding cliffs, and abundant charging.",
      destinations: ["Melbourne", "Geelong", "Torquay", "Lorne", "Apollo Bay"],
      scenery: "Ocean cliffs, rainforests, beach towns",
      chargerStops: [
        { name: "Geelong Fast Charge", chargerType: "350kW DC Ultra-Rapid", operator: "Chargefox", location: "Geelong Port" },
        { name: "Lorne Community Charger", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Mountjoy Parade" },
        { name: "Apollo Bay Leisure Hub", chargerType: "22kW AC Destination", operator: "VIC Council", location: "Visitor Center" }
      ]
    },
    {
      id: "melbourne-deniliquin",
      name: "Melbourne to Deniliquin Riverina Escape",
      distance: 290,
      description: "Melbourne to Deniliquin via Seymour, Rochester, and Echuca. A classic historic drive crossing into the Murray Riverina plains.",
      destinations: ["Melbourne", "Seymour", "Rochester", "Echuca", "Deniliquin"],
      scenery: "Goulburn Valley farmland, river gums, Murray plains",
      chargerStops: [
        { name: "Seymour Fast Charging Hub", chargerType: "150kW DC Dual Rapid", operator: "Evie Networks", location: "Anzac Avenue, Seymour" },
        { name: "Echuca Murray River Supercharger", chargerType: "350kW DC Ultra-Rapid", operator: "Chargefox", location: "High Street, Echuca" },
        { name: "Deniliquin Riverina Stay Charger", chargerType: "22kW AC Destination", operator: "Tesla Destination", location: "Cressy Street, Deniliquin" }
      ]
    },
    {
      id: "mornington-peninsula",
      name: "Mornington Peninsula Getaway",
      distance: 95,
      description: "Melbourne to Portsea via Frankston and Dromana. Scenic bay views, hot springs, and premium boutique wineries.",
      destinations: ["Melbourne", "Frankston", "Dromana", "Rosebud", "Portsea"],
      scenery: "Calm bays, sandy beaches, cliffside mansions",
      chargerStops: [
        { name: "Frankston Gateway", chargerType: "150kW DC Fast", operator: "BP Pulse", location: "Nepean Highway" },
        { name: "Dromana Estate Charger", chargerType: "22kW AC Destination", operator: "Chargefox", location: "Dromana Winery" },
        { name: "Rosebud Plaza Hub", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Shopping Precinct" }
      ]
    },
    {
      id: "yarra-valley",
      name: "Yarra Valley Gourmet Trail",
      distance: 65,
      description: "Melbourne to Healesville via Lilydale. Lush vineyard valleys, local microbreweries, and towering mountain ash forests.",
      destinations: ["Melbourne", "Ringwood", "Lilydale", "Coldstream", "Healesville"],
      scenery: "Vineyards, mountain valleys, state forests",
      chargerStops: [
        { name: "Lilydale South Fastie", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Main Street" },
        { name: "Chateau Yering Vineyard", chargerType: "11kW AC Destination", operator: "Tesla Destination", location: "Guest Parking" },
        { name: "Healesville Sanctuary Hub", chargerType: "22kW AC Community", operator: "RACV/Chargefox", location: "Main Entrance" }
      ]
    },
    {
      id: "phillip-island",
      name: "Phillip Island Penguin Expedition",
      distance: 140,
      description: "Melbourne to Cowes via Cranbourne and San Remo. Home of the world-famous Little Penguins and historic Grand Prix circuit.",
      destinations: ["Melbourne", "Cranbourne", "San Remo", "Newhaven", "Cowes"],
      scenery: "Coastal farmland, wildlife preserves, bridge crossing",
      chargerStops: [
        { name: "Cranbourne Park Central", chargerType: "75kW DC Rapid", operator: "Ampol AmpCharge", location: "High Street" },
        { name: "San Remo Foreshore", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Marine Parade" },
        { name: "Cowes Community Plaza", chargerType: "50kW DC Rapid", operator: "Chargefox/RACV", location: "Thompson Avenue" }
      ]
    }
  ],
  NSW: [
    {
      id: "grand-pacific-drive",
      name: "Grand Pacific Drive & South Coast",
      distance: 140,
      description: "Sydney CBD to Wollongong and Kiama via the Sea Cliff Bridge. Spectacular cantilevered coast bridge and dramatic blowholes.",
      destinations: ["Sydney", "Wollongong", "Kiama"],
      scenery: "Cantilevered ocean road, seaside villages",
      chargerStops: [
        { name: "Wollongong Supercharger", chargerType: "250kW DC Supercharger", operator: "Tesla", location: "Crown St" },
        { name: "Kiama Community Fast", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Terralong St" }
      ]
    },
    {
      id: "blue-mountains",
      name: "Blue Mountains Summit Escape",
      distance: 110,
      description: "Sydney CBD to Katoomba and Lithgow. Towering sandstone cliffs, eucalyptus forests, and deep valley views.",
      destinations: ["Sydney", "Penrith", "Katoomba", "Lithgow"],
      scenery: "Mountain ranges, ancient forests, valleys",
      chargerStops: [
        { name: "Penrith AmpCharge", chargerType: "150kW DC Fast", operator: "Ampol", location: "Great Western Hwy" },
        { name: "Katoomba Charger", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Whitton St" }
      ]
    }
  ],
  QLD: [
    {
      id: "brisbane-to-noosa",
      name: "Sunshine Coast Explorer",
      distance: 140,
      description: "Brisbane CBD to Noosa Heads via Caloundra and Maroochydore. Pristine coastline, biosphere parks, and boutique shopping.",
      destinations: ["Brisbane", "Gympie", "Maryborough", "Noosa Heads"],
      scenery: "Subtropical coastline, national parks, river canals",
      chargerStops: [
        { name: "Noosa Heads Hub", chargerType: "150kW DC Fast", operator: "Evie Networks", location: "Mary St" },
        { name: "Maryborough Arena", chargerType: "50kW DC Rapid", operator: "Chargefox", location: "Alice St" }
      ]
    },
    {
      id: "gold-coast-hinterland",
      name: "Gold Coast & Tamborine Mountain",
      distance: 90,
      description: "Brisbane CBD to Gold Coast and Mount Tamborine. Skyline beaches, dense rainforest canopies, and local art trails.",
      destinations: ["Brisbane", "Gold Coast", "Southport", "Toowoomba"],
      scenery: "Rainforest ridges, ocean skylines, mountain pass",
      chargerStops: [
        { name: "Southport Supercharger", chargerType: "250kW DC Supercharger", operator: "Tesla", location: "Ferry Rd" },
        { name: "Toowoomba Plaza", chargerType: "75kW DC Rapid", operator: "AmpCharge", location: "Ruthven St" }
      ]
    }
  ],
  WA: [
    {
      id: "perth-to-margaret-river",
      name: "South West Caves & Vineyards Trail",
      distance: 270,
      description: "Perth CBD to Margaret River via Bunbury and Busselton. Premium wineries, historic wooden jetties, and giant karri forests.",
      destinations: ["Perth", "Bunbury", "Busselton", "Margaret River"],
      scenery: "Vineyards (Chardonnay/Cabernet), rolling hills",
      chargerStops: [
        { name: "Bunbury Fastie", chargerType: "150kW DC", operator: "Synergy/WA EV Network", location: "Sandridge Rd" },
        { name: "Busselton Jetty Hub", chargerType: "50kW DC Rapid", operator: "Evie Networks", location: "Foreshore Parade" }
      ]
    }
  ],
  SA: [
    {
      id: "adelaide-to-barossa",
      name: "Barossa Valley Heritage Loop",
      distance: 75,
      description: "Adelaide to Tanunda and Nuriootpa. Famous stone cottages, world-class Shiraz vines, and historic German bakeries.",
      destinations: ["Adelaide", "Tanunda", "Nuriootpa"],
      scenery: "Rolling vineyard slopes, pine forests, outback fringes",
      chargerStops: [
        { name: "Adelaide Norwood RAA Charge Hub", chargerType: "150kW DC Ultra-Rapid", operator: "RAA Charge", location: "The Parade, Norwood" },
        { name: "Tanunda Barossa RAA Charge Hub", chargerType: "150kW DC Ultra-Rapid", operator: "RAA Charge", location: "Murray Street, Tanunda" }
      ]
    }
  ],
  TAS: [
    {
      id: "hobart-to-launceston",
      name: "Tasmanian Midland Highway Corridor",
      distance: 200,
      description: "Hobart to Launceston via Oatlands and Campbell Town. Historic sandstone bridges and rolling sheep country.",
      destinations: ["Hobart", "Launceston"],
      scenery: "Sandstone historic architecture, wilderness peaks",
      chargerStops: [
        { name: "Campbell Town Super", chargerType: "150kW DC Fast", operator: "Chargefox", location: "High St" }
      ]
    }
  ],
  ACT: [
    {
      id: "canberra-alpine-climb",
      name: "ACT Capital to Snowy Gateway",
      distance: 120,
      description: "Canberra to Cooma and Goulburn under high-altitude electric efficiency parameters.",
      destinations: ["Canberra", "Goulburn", "Yass"],
      scenery: "Eucalyptus mountain ridges, tablelands",
      chargerStops: [
        { name: "Goulburn Tesla Supercharger", chargerType: "250kW DC", operator: "Tesla", location: "Sloane St" }
      ]
    }
  ],
  NT: [
    {
      id: "darwin-litchfield-loop",
      name: "Darwin to Litchfield Waterfall Track",
      distance: 130,
      description: "Darwin CBD to Litchfield National Park cascade pools. Termite mounds, magnetic blocks, and towering rock pools.",
      destinations: ["Darwin", "Alice Springs"],
      scenery: "Savanna woodland, monsoonal rainforest canyons",
      chargerStops: [
        { name: "Alice Springs Civic Fast", chargerType: "50kW DC", operator: "NT Utilities", location: "Gregory Terrace" }
      ]
    }
  ]
};

export const victoriaRoutes: RouteDetail[] = STATE_ROUTES.VIC;
