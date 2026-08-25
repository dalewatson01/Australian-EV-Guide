import React from "react";

interface KandinskyGraphicProps {
  className?: string;
  variant?: "banner" | "circle-accent" | "divider" | "badge";
  size?: number;
}

export default function KandinskyGraphic({
  className = "",
  variant = "circle-accent",
  size = 64,
}: KandinskyGraphicProps) {
  if (variant === "divider") {
    return (
      <div className={`flex items-center justify-center py-6 w-full overflow-hidden select-none ${className}`}>
        <svg
          width="100%"
          height="32"
          viewBox="0 0 400 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="max-w-md opacity-80"
        >
          {/* Main intersecting diagonal lines */}
          <line x1="10" y1="16" x2="390" y2="16" stroke="#1a2c3a" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="50" y1="8" x2="180" y2="24" stroke="#1a2c3a" strokeWidth="1.5" />
          <line x1="160" y1="24" x2="320" y2="6" stroke="#1a2c3a" strokeWidth="1.5" />
          
          {/* Overlapping abstract colored geometric rings */}
          <circle cx="100" cy="16" r="10" fill="#478fa8" fillOpacity="0.75" />
          <circle cx="105" cy="12" r="6" stroke="#cc6167" strokeWidth="1.5" fill="none" />
          
          {/* Golden triangle accent */}
          <path d="M200,6 L212,24 L188,24 Z" fill="#dca243" fillOpacity="0.8" />
          
          {/* Intersecting circular arc */}
          <path d="M280,24 A12,12 0 0,1 304,12" stroke="#1a2c3a" strokeWidth="2" fill="none" />
          <circle cx="292" cy="18" r="4" fill="#cc6167" />
          
          {/* Small checker grid */}
          <rect x="140" y="10" width="12" height="12" fill="#1a2c3a" fillOpacity="0.1" stroke="#1a2c3a" strokeWidth="0.5" />
          <line x1="146" y1="10" x2="146" y2="22" stroke="#1a2c3a" strokeWidth="0.5" />
          <line x1="140" y1="16" x2="152" y2="16" stroke="#1a2c3a" strokeWidth="0.5" />
        </svg>
      </div>
    );
  }

  if (variant === "banner") {
    return (
      <div className={`relative overflow-hidden rounded-2xl p-6 bg-gradient-to-r from-stone-50 via-[#fcfbfa] to-stone-100 border-2 border-[#e5e0d5] shadow-sm ${className}`}>
        {/* Abstract Floating Shapes (Static or gently floating) */}
        <div className="absolute top-2 right-4 w-48 h-48 pointer-events-none select-none opacity-90 hidden sm:block">
          <svg width="100%" height="100%" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Soft background blue aura */}
            <circle cx="110" cy="100" r="45" fill="#478fa8" fillOpacity="0.15" />
            
            {/* Floating primary red circle */}
            <circle cx="80" cy="70" r="30" fill="#cc6167" fillOpacity="0.8" />
            
            {/* Dynamic intersecting black rods */}
            <line x1="20" y1="140" x2="170" y2="30" stroke="#1a2c3a" strokeWidth="2.5" />
            <line x1="30" y1="30" x2="150" y2="150" stroke="#1a2c3a" strokeWidth="1.5" />
            <line x1="110" y1="20" x2="110" y2="180" stroke="#1a2c3a" strokeWidth="1" strokeDasharray="3 3" />
            
            {/* Concentric solar yellow circle structure */}
            <circle cx="130" cy="120" r="24" stroke="#dca243" strokeWidth="3" fill="none" />
            <circle cx="130" cy="120" r="16" stroke="#1a2c3a" strokeWidth="1" fill="none" />
            <circle cx="130" cy="120" r="8" fill="#dca243" />
            
            {/* Small abstract curves (Kandinsky Free Curve) */}
            <path d="M 40,80 Q 60,110 50,140" stroke="#1a2c3a" strokeWidth="2" fill="none" />
            
            {/* Scattered stars or dots */}
            <circle cx="45" cy="50" r="3" fill="#1a2c3a" />
            <circle cx="160" cy="80" r="4" fill="#cc6167" />
            <circle cx="85" cy="145" r="2.5" fill="#478fa8" />
          </svg>
        </div>

        <div className="relative z-10 max-w-xl">
          <slot />
        </div>
      </div>
    );
  }

  if (variant === "badge") {
    return (
      <div className={`inline-flex items-center justify-center shrink-0 ${className}`} style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="select-none">
          {/* Overlapping soft color forms */}
          <circle cx="28" cy="30" r="18" fill="#478fa8" fillOpacity="0.3" />
          <circle cx="38" cy="34" r="14" fill="#cc6167" fillOpacity="0.45" />
          <rect x="22" y="16" width="22" height="22" stroke="#dca243" strokeWidth="2.5" transform="rotate(15 33 27)" fill="none" />
          
          {/* Intersecting fine lines */}
          <line x1="10" y1="45" x2="54" y2="15" stroke="#1a2c3a" strokeWidth="2" />
          <line x1="15" y1="20" x2="50" y2="48" stroke="#1a2c3a" strokeWidth="1" />
          
          {/* Center concentric target circle */}
          <circle cx="34" cy="28" r="6" fill="#1a2c3a" />
          <circle cx="34" cy="28" r="3" fill="#f4f1ea" />
        </svg>
      </div>
    );
  }

  // circle-accent (default)
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="select-none">
        <circle cx="50" cy="50" r="38" stroke="#e5e0d5" strokeWidth="1.5" fill="none" />
        <circle cx="45" cy="45" r="22" fill="#dca243" fillOpacity="0.4" />
        <circle cx="62" cy="55" r="16" fill="#478fa8" fillOpacity="0.5" />
        <circle cx="38" cy="65" r="10" fill="#cc6167" fillOpacity="0.6" />
        
        {/* Intersecting cross lines */}
        <line x1="20" y1="20" x2="80" y2="80" stroke="#1a2c3a" strokeWidth="1.5" />
        <line x1="20" y1="50" x2="80" y2="50" stroke="#1a2c3a" strokeWidth="1" strokeDasharray="2 2" />
        <circle cx="50" cy="50" r="4" fill="#1a2c3a" />
      </svg>
    </div>
  );
}
