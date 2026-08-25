import React from "react";

export function renderCarPattern(
  brand: string,
  model: string,
  bodyType?: string,
  cleanTransparent?: boolean
): React.ReactNode {
  const normType = bodyType || "Medium SUV";
  
  // Deterministic color seeding based on car details
  const seed = (brand + " " + model).split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  const greens = [
    { main: "#1E3F20", light: "#3D7A42", dark: "#0B1A0C", neon: "#82E0AA", metallic: "#2D5A27" }, // Deep Forest Pine
    { main: "#0B5345", light: "#16A085", dark: "#041F1A", neon: "#48C9B0", metallic: "#0E6251" }, // Emerald Jade
    { main: "#34495E", light: "#5DADE2", dark: "#1B2631", neon: "#AED6F1", metallic: "#2C3E50" }, // Slate Teal-Blue
    { main: "#145A32", light: "#27AE60", dark: "#082F14", neon: "#2ECC71", metallic: "#196F3D" }, // British Racing Sage
    { main: "#4D7C0F", light: "#84CC16", dark: "#1A2E05", neon: "#A3E635", metallic: "#3F6212" }, // Lime Sport Green
    { main: "#273746", light: "#566573", dark: "#1C2833", neon: "#85929E", metallic: "#2E4053" }, // Gunmetal Moss
    { main: "#1E4620", light: "#2E7D32", dark: "#0C230E", neon: "#A5D6A7", metallic: "#1B5E20" }  // Metallic Jungle
  ];
  
  const yellows = [
    { accent: "#FAF5E8", soft: "#FFFDD0", bright: "#FFF9A6", shadow: "#D5D0C0" }, // Buttercream Cream
    { accent: "#FEF9E7", soft: "#FCF3CF", bright: "#F4D03F", shadow: "#DDD8C4" }, // Lemon Soufflé
    { accent: "#E6D7AD", soft: "#F5F2D0", bright: "#F39C12", shadow: "#C5B892" }, // Aussie Sand Gold
    { accent: "#FFFFF0", soft: "#FFFEE0", bright: "#FFF59D", shadow: "#EBE6D5" }, // Radiant Ivory
    { accent: "#F3E5AB", soft: "#FDF5E6", bright: "#FFE082", shadow: "#DCCBA0" }  // Custard Yellow
  ];
  
  const green = greens[seed % greens.length];
  const yellow = yellows[(seed >> 1) % yellows.length];

  // Configure high-fidelity aerodynamic profiles for different body types
  let bodyPath = "";
  let windowPath = "";
  let panelLines: React.ReactNode = null;
  let accessories: React.ReactNode = null;
  let headlightY = 88;
  let headlightX = 26;
  let headlightWidth = 14;
  let headlightHeight = 8;
  let lightBeamWidth = 65;

  if (normType.includes("Hatchback") || normType.includes("Hatch")) {
    // Elegant sporty Hatchback profile
    bodyPath = "M 25,110 C 25,92 38,84 62,82 C 85,80 102,48 140,48 L 202,48 C 228,48 245,68 254,84 L 272,92 C 278,95 281,102 281,110 Z";
    windowPath = "M 105,53 L 142,53 L 142,80 L 82,80 Z M 148,53 L 195,53 C 208,53 218,62 222,74 L 226,80 L 148,80 Z";
    headlightY = 90;
    headlightX = 32;
    panelLines = (
      <g stroke={green.dark} strokeWidth="1" strokeLinecap="round" opacity="0.6">
        {/* Door seam */}
        <path d="M 144,53 L 144,108" />
        {/* Front fender seam */}
        <path d="M 90,81 C 82,90 82,108 82,108" />
        {/* Charger port door */}
        <rect x="52" y="86" width="12" height="10" rx="1.5" fill="none" />
        {/* Door handle */}
        <rect x="156" y="85" width="14" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
      </g>
    );
  } else if (normType.includes("Sedan")) {
    // Sleek premium executive Sedan profile
    bodyPath = "M 18,110 C 18,92 32,86 58,84 L 92,84 C 112,84 122,52 152,52 L 208,52 C 228,52 238,78 248,82 L 274,82 C 280,82 284,98 284,110 Z";
    windowPath = "M 108,57 L 152,57 L 152,82 L 85,82 Z M 158,57 L 204,57 C 218,57 224,68 228,82 L 158,82 Z";
    headlightY = 89;
    headlightX = 22;
    panelLines = (
      <g stroke={green.dark} strokeWidth="1" strokeLinecap="round" opacity="0.6">
        {/* Front door seam */}
        <path d="M 152,52 L 152,108" />
        {/* Rear door seam */}
        <path d="M 210,54 L 210,108" />
        {/* Charger port */}
        <rect x="42" y="87" width="12" height="9" rx="1.5" fill="none" />
        {/* Handles */}
        <rect x="162" y="86" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
        <rect x="220" y="86" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
      </g>
    );
  } else if (normType.includes("Performance") || normType.includes("Coupe") || normType.includes("Sport")) {
    // Low-slung super sports car profile
    bodyPath = "M 12,112 C 12,94 28,80 58,78 C 82,76 110,45 148,45 L 198,45 C 228,45 248,68 262,72 L 276,72 C 282,72 288,96 288,112 Z";
    windowPath = "M 110,50 L 150,50 L 150,75 L 78,75 Z M 156,50 L 194,50 C 208,50 220,62 224,75 L 156,75 Z";
    headlightY = 82;
    headlightX = 18;
    lightBeamWidth = 75;
    accessories = (
      <g>
        {/* Carbon fiber sport rear spoiler */}
        <path d="M 255,72 L 274,62 L 276,72 Z" fill="#1C2833" stroke="#566573" strokeWidth="1" />
        {/* Lower aggressive splitter */}
        <path d="M 10,111 L 35,111 L 30,113 L 8,113 Z" fill="#111111" />
      </g>
    );
    panelLines = (
      <g stroke={green.dark} strokeWidth="1" strokeLinecap="round" opacity="0.6">
        <path d="M 150,45 L 150,110" />
        <rect x="160" y="80" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
        <path d="M 68,79 C 55,85 52,108 52,108" />
      </g>
    );
  } else if (normType.includes("Van") || normType.includes("People Mover") || normType.includes("Commercial")) {
    // Boxy, spacious luxury MPV/Commercial Van profile
    bodyPath = "M 22,110 C 22,78 32,54 58,54 L 264,54 C 272,54 276,68 276,110 Z";
    windowPath = "M 58,60 L 110,60 L 110,84 L 44,84 C 44,84 48,68 58,60 Z M 116,60 L 188,60 L 188,84 L 116,84 Z M 194,60 L 262,60 C 266,60 268,66 268,84 L 194,84 Z";
    headlightY = 94;
    headlightX = 26;
    panelLines = (
      <g stroke={green.dark} strokeWidth="1" strokeLinecap="round" opacity="0.6">
        {/* Sliding door seams */}
        <path d="M 112,54 L 112,108" />
        {/* Rear cargo seam */}
        <path d="M 190,54 L 190,108" />
        {/* Handles */}
        <rect x="122" y="88" width="14" height="4" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
        <rect x="200" y="88" width="14" height="4" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
      </g>
    );
  } else if (normType.includes("Ute") || normType.includes("Truck") || normType.includes("Pick")) {
    // Rugged premium dual-cab electric Ute profile
    bodyPath = "M 18,110 C 18,80 28,72 55,72 L 95,72 C 105,72 112,44 135,44 L 190,44 C 196,44 198,52 198,72 L 268,72 L 271,110 Z";
    windowPath = "M 112,50 L 146,50 L 146,70 L 94,70 Z M 152,50 L 182,50 C 187,50 189,56 189,70 L 152,70 Z";
    headlightY = 82;
    headlightX = 22;
    accessories = (
      <g>
        {/* Bed roll bar */}
        <path d="M 198,72 L 214,56 L 222,56 L 208,72 Z" fill="#2C3E50" stroke="#1A252F" strokeWidth="1.5" />
        {/* Cargo tie-down rails */}
        <line x1="205" y1="68" x2="265" y2="68" stroke={yellow.accent} strokeWidth="2.5" strokeLinecap="round" />
        {/* Heavy duty side step */}
        <rect x="95" y="112" width="100" height="4" rx="2" fill="#1C2833" stroke="#566573" strokeWidth="1" />
      </g>
    );
    panelLines = (
      <g stroke={green.dark} strokeWidth="1" strokeLinecap="round" opacity="0.6">
        <path d="M 148,44 L 148,110" />
        <path d="M 194,44 L 194,110" />
        <rect x="154" y="78" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
        <rect x="202" y="78" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
      </g>
    );
  } else {
    // Default to a premium Medium/Large SUV with modern roof rack and spoiler
    bodyPath = "M 18,110 C 18,84 30,78 54,74 L 88,74 C 102,74 110,44 138,44 L 225,44 C 245,44 255,62 260,72 L 271,72 C 276,72 276,92 276,110 Z";
    windowPath = "M 106,50 L 146,50 L 146,72 L 86,72 Z M 152,50 L 208,50 C 218,50 224,60 228,72 L 152,72 Z M 233,54 L 252,63 L 248,72 L 233,72 Z";
    headlightY = 82;
    headlightX = 22;
    accessories = (
      <g>
        {/* Sleek roof rails */}
        <line x1="120" y1="39" x2="215" y2="39" stroke={yellow.accent} strokeWidth="2.5" strokeLinecap="round" />
        <line x1="135" y1="39" x2="135" y2="44" stroke={green.dark} strokeWidth="2" />
        <line x1="195" y1="39" x2="195" y2="44" stroke={green.dark} strokeWidth="2" />
        {/* Panoramic sunroof trim */}
        <rect x="145" y="42" width="45" height="1.5" fill="#1C2833" />
      </g>
    );
    panelLines = (
      <g stroke={green.dark} strokeWidth="1" strokeLinecap="round" opacity="0.6">
        {/* Front and back door seams */}
        <path d="M 148,44 L 148,108" />
        <path d="M 212,46 L 212,108" />
        {/* Handles */}
        <rect x="156" y="80" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
        <rect x="220" y="80" width="12" height="3" rx="1" fill={yellow.accent} stroke={green.dark} strokeWidth="0.8" />
        {/* Charger door */}
        <rect x="42" y="80" width="11" height="9" rx="1" fill="none" />
      </g>
    );
  }

  const svgContent = (
    <svg 
      viewBox="0 0 300 150" 
      className="w-full h-full select-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Sophisticated dual underglow shadow/neon glow */}
        <radialGradient id={`underglow-${seed}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={green.neon} stopOpacity="0.8" />
          <stop offset="60%" stopColor={green.neon} stopOpacity="0.25" />
          <stop offset="100%" stopColor={green.neon} stopOpacity="0" />
        </radialGradient>
        
        {/* Windshield reflection of Australian sky & clouds */}
        <linearGradient id={`window-grad-${seed}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D4EFDF" stopOpacity="0.9" /> {/* Australian Sage/Mint reflection */}
          <stop offset="35%" stopColor={yellow.soft} stopOpacity="0.75" /> {/* Pale gold morning sky */}
          <stop offset="70%" stopColor="#AED6F1" stopOpacity="0.85" /> {/* Sky blue reflection */}
          <stop offset="100%" stopColor="#1B4F72" stopOpacity="0.95" /> {/* Rich dark glass base */}
        </linearGradient>
        
        {/* 3D Metallic Car Paint Sheen */}
        <linearGradient id={`body-grad-${seed}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={green.light} />
          <stop offset="25%" stopColor={green.metallic} />
          <stop offset="65%" stopColor={green.main} />
          <stop offset="100%" stopColor={green.dark} />
        </linearGradient>

        {/* Highlight sheen lines */}
        <linearGradient id={`sheen-grad-${seed}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        
        {/* Dual headlights glowing laser beam */}
        <linearGradient id={`light-beam-${seed}`} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor={yellow.bright} stopOpacity="0.8" />
          <stop offset="25%" stopColor={yellow.soft} stopOpacity="0.45" />
          <stop offset="100%" stopColor={yellow.soft} stopOpacity="0" />
        </linearGradient>
        
        {/* Wheel metallic diamond cut finish */}
        <linearGradient id={`wheel-grad-${seed}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#BDC3C7" />
          <stop offset="65%" stopColor="#7F8C8D" />
          <stop offset="100%" stopColor="#2C3E50" />
        </linearGradient>

        {/* Blueprint drafting grid background pattern */}
        <pattern id={`grid-pat-${seed}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M 12 0 L 0 0 0 12" fill="none" stroke={green.main} strokeWidth="0.35" strokeOpacity="0.08" />
        </pattern>
      </defs>

      {/* Grid Canvas Background (when cleanTransparent is false) */}
      {!cleanTransparent ? (
        <>
          {/* Subtle warm sandy-beige paper texture background */}
          <rect width="300" height="150" fill="#FCFAF2" />
          <rect width="300" height="150" fill={`url(#grid-pat-${seed})`} />
          
          {/* Technical engineering draft calibration lines */}
          <g stroke={green.main} strokeWidth="0.4" strokeOpacity="0.25" strokeDasharray="4,4">
            <line x1="75" y1="0" x2="75" y2="150" />
            <line x1="225" y1="0" x2="225" y2="150" />
            <line x1="0" y1="110" x2="300" y2="110" />
            <line x1="0" y1="48" x2="300" y2="48" />
          </g>
        </>
      ) : null}

      {/* Ambient Double-layered Ground Shadows and Neon Underglow */}
      <ellipse cx="150" cy="127" rx="105" ry="9" fill={`url(#underglow-${seed})`} />
      <ellipse cx="150" cy="128" rx="112" ry="5.5" fill="#1C2833" fillOpacity="0.22" />
      <ellipse cx="150" cy="128.5" rx="75" ry="2.5" fill="#000000" fillOpacity="0.4" />

      {/* Laser Headlight Forward Beam */}
      <polygon 
        points={`${headlightX},${headlightY} ${headlightX - lightBeamWidth},${headlightY - 18} ${headlightX - lightBeamWidth},${headlightY + 28}`} 
        fill={`url(#light-beam-${seed})`} 
      />

      {/* Aggressive Front Splitter Shadow */}
      <path d="M 20,111 C 35,111 60,114 85,114 C 95,114 95,110 85,110 C 60,110 35,108 20,108" fill={green.dark} opacity="0.3" />

      {/* Main Aero Car Body */}
      <path 
        d={bodyPath} 
        fill={`url(#body-grad-${seed})`} 
        stroke={green.light} 
        strokeWidth="1.5" 
        strokeLinejoin="round" 
      />

      {/* Dynamic Body Gloss Accent Overlay */}
      <path 
        d={bodyPath} 
        fill={`url(#sheen-grad-${seed})`} 
        opacity="0.25" 
        style={{ mixBlendMode: "overlay" }}
      />

      {/* Windshield and Passenger Cabin Windows */}
      <path 
        d={windowPath} 
        fill={`url(#window-grad-${seed})`} 
        stroke={green.dark} 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />

      {/* Internal steering wheel outline visible through the glass */}
      <circle cx="102" cy="72" r="5" fill="none" stroke="#2C3E50" strokeWidth="1.5" opacity="0.5" />
      <line x1="102" y1="72" x2="105" y2="78" stroke="#2C3E50" strokeWidth="1.5" opacity="0.5" />

      {/* Tail Light Clusters with LED brake accents */}
      <path 
        d="M 271,82 C 275,82 277,85 277,89 L 274,94 C 273,95 270,95 269,93 Z" 
        fill="#C0392B" 
        stroke="#E74C3C" 
        strokeWidth="1" 
      />
      <path d="M 273,84 L 275,88 L 272,92" fill="none" stroke="#FFA000" strokeWidth="1.2" opacity="0.9" /> {/* Indicator */}
      
      {/* Front Headlight Lamp assembly (Dual high-density LEDs) */}
      <rect x={headlightX - 2} y={headlightY - headlightHeight / 2} width={headlightWidth} height={headlightHeight} rx="3" fill="#ECF0F1" stroke={green.light} strokeWidth="1" />
      <circle cx={headlightX + 2} cy={headlightY} r="2.2" fill={yellow.bright} />
      <circle cx={headlightX + 8} cy={headlightY} r="1.5" fill="#00E5FF" />

      {/* Custom Body Parts / Side Mirrors */}
      <g>
        {/* Aerodynamic Side Mirror */}
        <path d="M 92,79 C 84,79 80,74 80,72 L 95,72 Z" fill={green.dark} stroke={green.light} strokeWidth="1" />
        <path d="M 83,73 C 81,73 81,75 83,75" stroke={yellow.bright} strokeWidth="1" /> {/* LED turning strip */}
      </g>

      {/* Accessories / Spoilers / Rails */}
      {accessories}

      {/* Finely-crafted panel gaps */}
      {panelLines}

      {/* Rear diffuser trim and quad exhaust blockout (Evs have a smooth aero diffuser) */}
      <rect x="255" y="105" width="20" height="4" rx="1" fill="#1A252F" />

      {/* Realistic Wheels (Tyres + Heavy Metal Rims + Brake Calipers) */}
      
      {/* Front Wheel */}
      <g transform="translate(75, 110)">
        {/* Outer tyre with tread lines */}
        <circle r="22.5" fill="#1C2833" stroke="#2C3E50" strokeWidth="0.8" />
        <circle r="19.5" fill="#111111" />
        
        {/* Brake Disc Rotors (Shiny silver) */}
        <circle r="14" fill="#BDC3C7" opacity="0.75" />
        {/* Red performance brake caliper */}
        <path d="M -11,-8 C -14,-4 -14,4 -11,8 L -7,6 C -9,3 -9,-3 -7,-6 Z" fill="#E74C3C" />
        
        {/* Heavy Metal Rim (Diamond cut) */}
        <circle r="15" fill={`url(#wheel-grad-${seed})`} stroke="#111111" strokeWidth="0.8" />
        {/* Intricate spokes */}
        <g stroke="#1C2833" strokeWidth="1.5" opacity="0.95">
          <line x1="0" y1="-14" x2="0" y2="14" />
          <line x1="-14" y1="0" x2="14" y2="0" />
          <line x1="-10" y1="-10" x2="10" y2="10" />
          <line x1="-10" y1="10" x2="10" y2="-10" />
        </g>
        {/* Inner rim highlights */}
        <circle r="10" fill="none" stroke="#FFFFFF" strokeWidth="0.7" strokeDasharray="3,2" opacity="0.4" />
        {/* Center Chrome Hubcap */}
        <circle r="4.5" fill={green.neon} stroke="#FFFFFF" strokeWidth="0.8" />
        <circle r="1.5" fill="#FFFFFF" />
      </g>

      {/* Rear Wheel */}
      <g transform="translate(225, 110)">
        {/* Outer tyre with tread lines */}
        <circle r="22.5" fill="#1C2833" stroke="#2C3E50" strokeWidth="0.8" />
        <circle r="19.5" fill="#111111" />
        
        {/* Brake Disc Rotors */}
        <circle r="14" fill="#BDC3C7" opacity="0.75" />
        {/* Red performance brake caliper */}
        <path d="M -11,-8 C -14,-4 -14,4 -11,8 L -7,6 C -9,3 -9,-3 -7,-6 Z" fill="#E74C3C" />
        
        {/* Heavy Metal Rim (Diamond cut) */}
        <circle r="15" fill={`url(#wheel-grad-${seed})`} stroke="#111111" strokeWidth="0.8" />
        {/* Intricate spokes */}
        <g stroke="#1C2833" strokeWidth="1.5" opacity="0.95">
          <line x1="0" y1="-14" x2="0" y2="14" />
          <line x1="-14" y1="0" x2="14" y2="0" />
          <line x1="-10" y1="-10" x2="10" y2="10" />
          <line x1="-10" y1="10" x2="10" y2="-10" />
        </g>
        {/* Inner rim highlights */}
        <circle r="10" fill="none" stroke="#FFFFFF" strokeWidth="0.7" strokeDasharray="3,2" opacity="0.4" />
        {/* Center Chrome Hubcap */}
        <circle r="4.5" fill={green.neon} stroke="#FFFFFF" strokeWidth="0.8" />
        <circle r="1.5" fill="#FFFFFF" />
      </g>

      {/* Ground reflections / lighting highlight below the car body */}
      <path 
        d="M 52,109 Q 150,105 248,109" 
        fill="none" 
        stroke={green.neon} 
        strokeWidth="1.8" 
        strokeLinecap="round" 
        opacity="0.6" 
      />

      {/* Technical draft labeling (Only when cleanTransparent is false) */}
      {!cleanTransparent ? (
        <text 
          x="150" 
          y="28" 
          textAnchor="middle" 
          fill={green.light} 
          fontFamily="monospace" 
          fontSize="9.5" 
          fontWeight="900" 
          letterSpacing="1.2"
          opacity="0.9"
        >
          {normType.toUpperCase()} • {brand.toUpperCase()} {model.toUpperCase()}
        </text>
      ) : null}
    </svg>
  );

  return svgContent;
}
