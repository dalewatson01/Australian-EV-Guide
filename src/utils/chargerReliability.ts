export interface ChargerReliability {
  score: number; // Reliability score from 0.0 to 10.0
  status: "Operational" | "Degraded" | "Occupied" | "Offline";
  verifiedDate: string; // E.g. "Success 15m ago"
  speedKW: number; // Actual power output in kW
  manufacturer: string; // Maker of the cabinet (ABB, Tritium, Kempower, Tesla)
  recentCheckins: {
    status: "success" | "warning" | "failed";
    user: string;
    text: string;
    date: string;
  }[];
  notes: string;
  reliabilityTier: "Stellar" | "Good" | "Risky";
}

/**
 * Returns premium qualitative assessments and reliability indicators 
 * deterministically calculated based on the charger's name to ensure stable,
 * consistent ratings across map updates.
 */
export function getChargerReliability(name: string): ChargerReliability {
  // Simple stable hash from charger name
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  hash = Math.abs(hash);

  // Derive stable score out of 10.0 (typically healthy, but realistic)
  // Low: 4.8 to High: 9.9
  const baseFraction = (hash % 51) / 50; // 0.0 to 1.0
  const score = parseFloat((5.0 + baseFraction * 4.9).toFixed(1));

  // Determine reliability tier
  let reliabilityTier: "Stellar" | "Good" | "Risky" = "Good";
  if (score >= 8.8) {
    reliabilityTier = "Stellar";
  } else if (score < 7.2) {
    reliabilityTier = "Risky";
  }

  // Derive Status
  let status: "Operational" | "Degraded" | "Occupied" | "Offline" = "Operational";
  if (reliabilityTier === "Risky") {
    status = (hash % 3 === 0) ? "Offline" : ((hash % 3 === 1) ? "Degraded" : "Occupied");
  } else if (reliabilityTier === "Good" && hash % 4 === 0) {
    status = "Occupied";
  } else if (reliabilityTier === "Good" && hash % 7 === 0) {
    status = "Degraded";
  }

  // Speed in kW from name
  let speedKW = 50;
  const nameLower = name.toLowerCase();
  if (nameLower.includes("350kw") || nameLower.includes("ultra-rapid")) {
    speedKW = 350;
  } else if (nameLower.includes("250kw") || nameLower.includes("supercharger")) {
    speedKW = 250;
  } else if (nameLower.includes("150kw") || nameLower.includes("dual rapid") || nameLower.includes("fast")) {
    speedKW = 150;
  } else if (nameLower.includes("100kw")) {
    speedKW = 100;
  } else if (nameLower.includes("75kw") || nameLower.includes("rapid")) {
    speedKW = 75;
  } else if (nameLower.includes("22kw") || nameLower.includes("destination")) {
    speedKW = 22;
  }

  // E.g. "Chargefox" operator -> Triton or ABB cabinets
  let manufacturer = "ABB Terra HP";
  if (name.includes("Tesla") || name.includes("Supercharger")) {
    manufacturer = "Tesla V3 Supercharger";
  } else if (name.includes("Evie")) {
    manufacturer = (hash % 2 === 0) ? "Tritium Veefil-PK350" : "Kempower Satellites";
  } else if (name.includes("RAA")) {
    manufacturer = "Kempower Satellites";
  } else if (hash % 3 === 0) {
    manufacturer = "Tritium Veefil-PK350";
  } else if (hash % 3 === 1) {
    manufacturer = "Delta City Charger";
  }

  // Dynamic verified timeframe relative to user's perspective (stable offset)
  const timeOffsets = [
    "Success - 12 mins ago",
    "Success - 45 mins ago",
    "Success - 2 hours ago",
    "Warning - 4 hours ago",
    "Checked today - Operational",
    "Failed check-in - 1 day ago"
  ];
  let verifiedDate = timeOffsets[hash % timeOffsets.length];
  if (status === "Offline") {
    verifiedDate = "Failed check-in - 3 hours ago";
  } else if (status === "Degraded") {
    verifiedDate = "Warning - 1 hour ago";
  } else if (status === "Occupied") {
    verifiedDate = "Occupied - Active Session";
  }

  // Descriptive Australian localized reviews
  const goodReviews = [
    { text: "Awesome speeds today! Hit a peak of 175kW on my EV6. Seamless plug-and-charge experience.", user: "AussiePlugger" },
    { text: "No wait times, simple tap via the app. Clean under-cover area and great coffee close by.", user: "VoltVenturer" },
    { text: "Consistent Tritium dispenser, cool liquid-cooled cables. Extremely friendly community of drivers.", user: "WATTsub" },
    { text: "Highly dependable transit charger. Charged battery from 18% to 80% while grabbing meat pies.", user: "OutbackElectron" },
    { text: "Well located, well lit, and the billing terminal worked on the first try. Top notch!", user: "SydneySpark" }
  ];

  const warningReviews = [
    { text: "Connector B was a bit finicky and needed me to hold the cable up for the handshake, but eventually initiated.", user: "NMC_Cruiser" },
    { text: "Quiet busy on weekends. Only one active bay is delivering the full 150kW; other bay split power to 45kW.", user: "LeafLife" },
    { text: "The parking bay is a little narrow if towing a small trailer, but charger itself works reliably.", user: "NomadElectric" },
    { text: "Dynamic load-sharing dropped the speed to 35kW when a Tesla plugged in next to me.", user: "AmpsAhoy" },
    { text: "A bit trashy around the bays, but the card-reader beeped and started first time.", user: "PluvialPlug" }
  ];

  const failedReviews = [
    { text: "Unit is completely dark. Handshake timed out repeatedly. Called helpline, tech said mainboard is down.", user: "FlatBatteryBill" },
    { text: "Both CCS2 plugs have safety clip faults and refuse to lock into the vehicle. Avoid unless desperate.", user: "BrokenPlug" },
    { text: "Comms fault on the server side. App spun indefinitely. Had to backtrack to an alternate charger.", user: "GridLocked" },
    { text: "Local maintenance is ongoing for grid enhancement. Station isolated temporarily.", user: "WattNot" }
  ];

  const checkins: { status: "success" | "warning" | "failed"; user: string; text: string; date: string; }[] = [];

  const time1 = "2 hours ago";
  const time2 = "Yesterday";

  if (status === "Offline") {
    const f1 = failedReviews[hash % failedReviews.length];
    const w1 = warningReviews[(hash + 1) % warningReviews.length];
    checkins.push({ status: "failed", user: f1.user, text: f1.text, date: time1 });
    checkins.push({ status: "warning", user: w1.user, text: w1.text, date: time2 });
  } else if (status === "Degraded") {
    const w1 = warningReviews[hash % warningReviews.length];
    const g1 = goodReviews[(hash + 2) % goodReviews.length];
    checkins.push({ status: "warning", user: w1.user, text: w1.text, date: time1 });
    checkins.push({ status: "success", user: g1.user, text: g1.text, date: time2 });
  } else if (status === "Occupied") {
    const w1 = warningReviews[(hash + 3) % warningReviews.length];
    const g1 = goodReviews[hash % goodReviews.length];
    checkins.push({ status: "warning", user: `${w1.user} (Occupied)`, text: "Both bays in use. Wait times are roughly 15-20 mins.", date: "10 mins ago" });
    checkins.push({ status: "success", user: g1.user, text: g1.text, date: time1 });
  } else {
    // Stellar / Operational Good
    const g1 = goodReviews[hash % goodReviews.length];
    const g2 = goodReviews[(hash + 4) % goodReviews.length];
    checkins.push({ status: "success", user: g1.user, text: g1.text, date: time1 });
    checkins.push({ status: "success", user: g2.user, text: g2.text, date: time2 });
  }

  // Formulate a concise summary note
  let notes = "Highly reliable charging station recommended for distance transport.";
  if (status === "Offline") {
    notes = "CRITICAL WARNING: Station reported offline by community. Choose backup station.";
  } else if (status === "Degraded") {
    notes = "ADVISORY: Secondary output is offline. Charge speeds may be restricted to ~40kW.";
  } else if (status === "Occupied") {
    notes = "NOTICE: Bays are currently occupied. Expect minor hold-ups.";
  } else if (reliabilityTier === "Risky") {
    notes = "Slightly older Tritium cabinet with sporadic connection timeouts reported recently.";
  } else if (reliabilityTier === "Stellar") {
    notes = "Stellar 5-star hub! Liquid-cooled ultra-high speed cables fully operational.";
  }

  return {
    score,
    status,
    verifiedDate,
    speedKW,
    manufacturer,
    recentCheckins: checkins,
    notes,
    reliabilityTier
  };
}
