import React, { useState } from "react";
import { EV } from "../types";
import { 
  Car, 
  Upload, 
  Check, 
  X,
  Plus,
  Trash2,
  TableProperties,
  Sparkles
} from "lucide-react";
import { getCalculatedStateDriveaway } from "../evData";
import SpecificationsMatrix from "./SpecificationsMatrix";

interface CatalogueModuleProps {
  isOpen?: boolean;
  onClose?: () => void;
  catalog: EV[];
  setCatalog: React.Dispatch<React.SetStateAction<EV[]>>;
  selectedState: string;
  compareList: EV[];
  toggleCompare: (ev: EV) => void;
  selectVehicle: (ev: EV, showSpotlight?: boolean) => void;
  selectedVehicle: EV | null;
  renderCarPattern: (brand: string, model: string, bodyType?: string, cleanTransparent?: boolean) => React.ReactNode;
  powerTariff: number;
  petrolPrice: number;
  inline?: boolean;
  readOnly?: boolean;
}

export default function CatalogueModule({
  isOpen,
  onClose,
  catalog,
  setCatalog,
  selectedState,
  compareList,
  toggleCompare,
  selectVehicle,
  selectedVehicle,
  renderCarPattern,
  powerTariff,
  petrolPrice,
  inline = false,
  readOnly = true
}: CatalogueModuleProps) {
  const [viewMode, setViewMode] = useState<"cards" | "matrix">("cards");

  const stableStringHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  };

  const PASTEL_PALETTES = [
    { bg: "from-rose-50 to-rose-100/80", border: "border-rose-200/80", text: "text-rose-800", accent: "bg-rose-200/40" },
    { bg: "from-orange-50 to-orange-100/80", border: "border-orange-200/80", text: "text-orange-900", accent: "bg-orange-200/40" },
    { bg: "from-amber-50 to-amber-100/80", border: "border-amber-200/80", text: "text-amber-900", accent: "bg-amber-200/40" },
    { bg: "from-emerald-50 to-emerald-100/80", border: "border-emerald-250/80", text: "text-emerald-900", accent: "bg-emerald-200/40" },
    { bg: "from-teal-50 to-teal-100/80", border: "border-teal-200/80", text: "text-teal-900", accent: "bg-teal-200/40" },
    { bg: "from-sky-50 to-sky-100/80", border: "border-sky-200/80", text: "text-sky-900", accent: "bg-sky-200/40" },
    { bg: "from-emerald-50 to-emerald-100/80", border: "border-emerald-200/80", text: "text-emerald-900", accent: "bg-emerald-200/40" },
    { bg: "from-emerald-50 to-emerald-100/80", border: "border-emerald-200/80", text: "text-emerald-900", accent: "bg-emerald-300/30" },
    { bg: "from-purple-50 to-purple-100/80", border: "border-purple-200/80", text: "text-purple-900", accent: "bg-purple-200/40" },
    { bg: "from-pink-50 to-pink-100/80", border: "border-pink-200/80", text: "text-pink-900", accent: "bg-pink-200/40" }
  ];

  if (inline) {
    return (
      <div 
        className="bg-white rounded-3xl border border-slate-200 flex flex-col w-full overflow-hidden text-left shadow-sm font-sans"
        id="catalogue-module-inline"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:px-8 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-2xl border border-amber-200">
              <Sparkles size={22} className="stroke-[2.5] text-amber-600" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <span>Unified Specifications &amp; EV Catalogue</span>
                <span className="text-[10px] bg-sky-100 text-sky-800 font-extrabold px-2 py-0.5 rounded-full border border-sky-200">INTEGRATED</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Consider this complete manufacturer directory. Flip between Card Overview and the full Technical Database to add specific vehicles to your comparison.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            {/* View Mode Switcher */}
            <div className="inline-flex bg-slate-200/80 p-0.5 rounded-xl text-[11px] font-semibold select-none border border-slate-300 shadow-3xs">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1.5 rounded-lg font-extrabold tracking-wide uppercase transition-all cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Browse Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                className={`px-3 py-1.5 rounded-lg font-extrabold tracking-wide uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === "matrix"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-904"
                }`}
              >
                <TableProperties size={13} className="stroke-[2.5] text-emerald-600" />
                <span>Vehicle Database</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable grid area */}
        <div className="p-5 sm:p-8 space-y-6">
          {viewMode === "matrix" ? (
            <div className="bg-white p-2 rounded-2xl border border-slate-200/80 animate-fadeIn overflow-hidden">
              <SpecificationsMatrix 
                catalog={catalog} 
                setCatalog={setCatalog} 
                powerTariff={powerTariff} 
                petrolPrice={petrolPrice} 
                selectedState={selectedState}
                readOnly={readOnly}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {catalog.map((ev) => {
                const isCompared = compareList.some(item => item.id === ev.id);
                const isSelected = selectedVehicle?.id === ev.id;
                const colorIdx = stableStringHash(ev.id) % PASTEL_PALETTES.length;
                const palette = PASTEL_PALETTES[colorIdx];

                return (
                  <div 
                    key={ev.id} 
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between relative transition-all duration-300 cursor-pointer h-full group ${
                      isSelected 
                        ? "border-sky-500 bg-sky-50/20 shadow-md ring-2 ring-sky-200 scale-[1.01]" 
                        : "border-slate-200/80 hover:border-slate-350 hover:shadow-lg bg-white"
                    }`}
                    onClick={() => {
                      selectVehicle(ev, true);
                    }}
                  >
                    {/* EV Image Box */}
                    <div className={`w-full h-40 rounded-xl overflow-hidden mb-3.5 relative border-2 ${palette.border} bg-gradient-to-tr ${palette.bg} p-2 flex items-center justify-center shadow-2xs select-none shrink-0 group-hover:shadow-md transition-shadow`}>
                      <div className="w-full h-28 flex items-center justify-center relative -mt-3">
                        {ev.imageUrl && !ev.imageUrl.includes("blueprint") ? (
                          <img 
                            src={ev.imageUrl} 
                            alt={`${ev.brand} ${ev.model}`} 
                            className="w-auto h-full max-h-[85px] object-contain transition-transform duration-500 group-hover:scale-105" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          renderCarPattern(ev.brand, ev.model, ev.bodyType, true)
                        )}
                      </div>

                      {/* Stunning Glassmorphic Model Label Across the Image */}
                      <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 backdrop-blur-xs py-1.5 px-3 flex items-center justify-center border-t border-white/10 shadow-inner z-10">
                        <span className="text-[10px] font-black text-white uppercase tracking-widest text-center truncate drop-shadow-md">
                          {ev.brand} {ev.model}
                        </span>
                      </div>

                      {/* Staging Photo Upload Link overlay (at top-right corner) */}
                      <label 
                        className="absolute top-2 right-2 bg-white/95 hover:bg-white border border-slate-200 pointer-events-auto p-1.5 rounded-lg cursor-pointer flex items-center gap-1 text-[8px] font-black text-slate-700 tracking-wider shadow-xs z-10 transition duration-200 hover:scale-[1.02]" 
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Upload size={10} className="text-[#d97706] stroke-[2.5]" />
                        <span>UPLOAD</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const img = new Image();
                                img.onload = () => {
                                  const canvas = document.createElement("canvas");
                                  const maxDim = 500;
                                  let width = img.width;
                                  let height = img.height;
                                  if (width > maxDim || height > maxDim) {
                                    if (width > height) {
                                      height = Math.round((height * maxDim) / width);
                                      width = maxDim;
                                    } else {
                                      width = Math.round((width * maxDim) / height);
                                      height = maxDim;
                                    }
                                  }
                                  canvas.width = width;
                                  canvas.height = height;
                                  const ctx = canvas.getContext("2d");
                                  if (ctx) {
                                    ctx.drawImage(img, 0, 0, width, height);
                                    const base64 = canvas.toDataURL("image/jpeg", 0.7);
                                    const cleanBrand = ev.brand.toLowerCase().trim();
                                    const cleanModel = ev.model.toLowerCase().trim();
                                    const storageKey = `ev_custom_img_${cleanBrand}_${cleanModel}`.replace(/[^a-z0-9]+/g, "_");
                                    try {
                                      localStorage.setItem(storageKey, base64);
                                    } catch (storageErr) {
                                      console.warn("Storage limits", storageErr);
                                    }
                                    setCatalog(prev => prev.map(item => item.id === ev.id ? { ...item, imageUrl: base64 } : item));
                                  }
                                };
                                img.src = event.target?.result as string;
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>

                    {/* Info Box */}
                    <div className="mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black tracking-wider text-[#475569] uppercase">
                          {ev.brand}
                        </span>
                        <span className="text-[8.5px] font-bold tracking-wide text-emerald-700 uppercase bg-emerald-50 border border-emerald-100 rounded-md px-1.5 py-0.5 shrink-0">
                          {ev.trim}
                        </span>
                      </div>
                      <h4 className="text-base font-black text-slate-950 mt-0.5 truncate" title={`${ev.model} ${ev.trim}`}>
                        {ev.model}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap mb-3">
                      <span className={`text-[9px] font-extrabold leading-none px-2 py-0.5 uppercase rounded-md tracking-wider border ${palette.border} ${palette.accent} ${palette.text}`}>
                        {ev.bodyType}
                      </span>
                      <span className="text-[9px] font-black leading-none bg-emerald-50 text-emerald-850 px-2 py-0.5 rounded-md border border-emerald-200/40 uppercase tracking-widest font-mono">
                        AVAILABLE
                      </span>
                    </div>

                    {/* Core merits items */}
                    <div className="w-full bg-slate-50 border border-slate-100 p-2 rounded-xl mb-3 flex-1 flex flex-col justify-center">
                      <ul className="list-disc list-inside text-[9.5px] text-slate-600 leading-tight space-y-1">
                        {(ev.pros || []).slice(0, 2).map((pro, index) => (
                          <li key={index} className="truncate" title={pro}>
                            {pro}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Expert Commentary box */}
                    {ev.commentary && (
                      <div className="mt-1 mb-2.5 p-2.5 rounded-xl text-[10.5px] leading-relaxed border bg-amber-50/20 border-amber-200/50 font-sans text-slate-600 flex gap-1.5 items-start">
                        <Sparkles size={11} className="text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                        <div>
                          <span className="font-extrabold uppercase text-[8px] text-amber-805 block mb-0.5 tracking-wider">Expert Insights:</span>
                          <p className="italic text-slate-700 leading-normal">{ev.commentary}</p>
                        </div>
                      </div>
                    )}

                    {/* State OTR & compare toggle button */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 w-full font-sans">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400 font-bold uppercase text-[8.5px]">Driveaway ({selectedState})</span>
                        <span className="font-extrabold font-mono text-slate-900 text-xs">
                          ${getCalculatedStateDriveaway(ev, selectedState === "VIC" ? "driveawayEst" : `driveaway${selectedState}`).toLocaleString()}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompare(ev);
                          }}
                          className={`w-full flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border h-8 cursor-pointer select-none text-[8.5px] uppercase font-bold tracking-wider ${
                            isCompared
                              ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          }`}
                        >
                          {isCompared ? "✓ Compared" : "+ Compare"}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectVehicle(ev, false);
                          }}
                          className="w-full py-1.5 px-2 border border-slate-300 rounded-lg h-8 text-[8.5px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer text-center flex items-center justify-center"
                        >
                          ✓ Select
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!isOpen) return null;


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-10 select-none bg-slate-900/60 backdrop-blur-xs font-sans">
      <div 
        className="bg-white rounded-3xl shadow-2xl flex flex-col w-full max-w-6xl h-[85vh] overflow-hidden border border-slate-200 animate-slideUp text-left"
        id="catalogue-module-modal"
      >
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:px-8 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-100 text-sky-800 rounded-2xl border border-sky-200">
              <Car size={22} className="stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Electric Vehicle Catalogue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare or configure {catalog.length} high-specifications EV models currently audited for the Australian market.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            {/* View Mode Switcher */}
            <div className="inline-flex bg-slate-200/80 p-0.5 rounded-xl text-[11px] font-semibold select-none border border-slate-300 shadow-3xs">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1.5 rounded-lg font-extrabold tracking-wide uppercase transition-all cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Browse Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                className={`px-3 py-1.5 rounded-lg font-extrabold tracking-wide uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === "matrix"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-904"
                }`}
              >
                <TableProperties size={13} className="stroke-[2.5] text-emerald-600" />
                <span>Vehicle Database</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition rounded-xl cursor-pointer ml-auto"
              title="Close Catalogue"
            >
              <X size={20} className="stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Scrollable grid area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
          {viewMode === "matrix" ? (
            <div className="bg-white p-2 rounded-2xl border border-slate-200/80 animate-fadeIn overflow-hidden">
              <SpecificationsMatrix 
                catalog={catalog} 
                setCatalog={setCatalog} 
                powerTariff={powerTariff} 
                petrolPrice={petrolPrice} 
                selectedState={selectedState}
                readOnly={readOnly}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {catalog.map((ev) => {
                const isCompared = compareList.some(item => item.id === ev.id);
                const isSelected = selectedVehicle?.id === ev.id;
                const colorIdx = stableStringHash(ev.id) % PASTEL_PALETTES.length;
                const palette = PASTEL_PALETTES[colorIdx];

                return (
                  <div 
                    key={ev.id} 
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between relative transition-all duration-300 cursor-pointer h-full group ${
                      isSelected 
                        ? "border-sky-500 bg-sky-50/20 shadow-md ring-2 ring-sky-200 scale-[1.01]" 
                        : "border-slate-200/80 hover:border-slate-350 hover:shadow-lg bg-white"
                    }`}
                    onClick={() => {
                      selectVehicle(ev, true);
                    }}
                  >
                    {/* EV Image Box */}
                    <div className={`w-full h-40 rounded-xl overflow-hidden mb-3.5 relative border-2 ${palette.border} bg-gradient-to-tr ${palette.bg} p-2 flex items-center justify-center shadow-2xs select-none shrink-0 group-hover:shadow-md transition-shadow`}>
                      <div className="w-full h-28 flex items-center justify-center relative -mt-3">
                        {ev.imageUrl && !ev.imageUrl.includes("blueprint") ? (
                          <img 
                            src={ev.imageUrl} 
                            alt={`${ev.brand} ${ev.model}`} 
                            className="w-auto h-full max-h-[85px] object-contain transition-transform duration-500 group-hover:scale-105" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          renderCarPattern(ev.brand, ev.model, ev.bodyType, true)
                        )}
                      </div>

                      {/* Stunning Glassmorphic Model Label Across the Image */}
                      <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 backdrop-blur-xs py-1.5 px-3 flex items-center justify-center border-t border-white/10 shadow-inner z-10">
                        <span className="text-[10px] font-black text-white uppercase tracking-widest text-center truncate drop-shadow-md">
                          {ev.brand} {ev.model}
                        </span>
                      </div>

                      {/* Staging Photo Upload Link overlay (at top-right corner) */}
                      <label 
                        className="absolute top-2 right-2 bg-white/95 hover:bg-white border border-slate-200 pointer-events-auto p-1.5 rounded-lg cursor-pointer flex items-center gap-1 text-[8px] font-black text-slate-700 tracking-wider shadow-xs z-10 transition duration-200 hover:scale-[1.02]" 
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Upload size={10} className="text-[#d97706] stroke-[2.5]" />
                        <span>UPLOAD</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const img = new Image();
                                img.onload = () => {
                                  const canvas = document.createElement("canvas");
                                  const maxDim = 500;
                                  let width = img.width;
                                  let height = img.height;
                                  if (width > maxDim || height > maxDim) {
                                    if (width > height) {
                                      height = Math.round((height * maxDim) / width);
                                      width = maxDim;
                                    } else {
                                      width = Math.round((width * maxDim) / height);
                                      height = maxDim;
                                    }
                                  }
                                  canvas.width = width;
                                  canvas.height = height;
                                  const ctx = canvas.getContext("2d");
                                  if (ctx) {
                                    ctx.drawImage(img, 0, 0, width, height);
                                    const base64 = canvas.toDataURL("image/jpeg", 0.7);
                                    const cleanBrand = ev.brand.toLowerCase().trim();
                                    const cleanModel = ev.model.toLowerCase().trim();
                                    const storageKey = `ev_custom_img_${cleanBrand}_${cleanModel}`.replace(/[^a-z0-9]+/g, "_");
                                    try {
                                      localStorage.setItem(storageKey, base64);
                                    } catch (storageErr) {
                                      console.warn("Storage limits", storageErr);
                                    }
                                    setCatalog(prev => prev.map(item => item.id === ev.id ? { ...item, imageUrl: base64 } : item));
                                  }
                                };
                                img.src = event.target?.result as string;
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>

                    {/* Info Box */}
                    <div className="mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black tracking-wider text-[#475569] uppercase">
                          {ev.brand}
                        </span>
                        <span className="text-[8.5px] font-bold tracking-wide text-emerald-700 uppercase bg-emerald-50 border border-emerald-100 rounded-md px-1.5 py-0.5 shrink-0">
                          {ev.trim}
                        </span>
                      </div>
                      <h4 className="text-base font-black text-slate-905 mt-0.5 truncate" title={`${ev.model} ${ev.trim}`}>
                        {ev.model}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap mb-3">
                      <span className={`text-[9px] font-extrabold leading-none px-2 py-0.5 uppercase rounded-md tracking-wider border ${palette.border} ${palette.accent} ${palette.text}`}>
                        {ev.bodyType}
                      </span>
                      <span className="text-[9px] font-black leading-none bg-emerald-50 text-emerald-850 px-2 py-0.5 rounded-md border border-emerald-200/40 uppercase tracking-widest font-mono">
                        AVAILABLE
                      </span>
                    </div>

                    {/* Core merits items */}
                    <div className="w-full bg-slate-50 border border-slate-100 p-2 rounded-xl mb-3 flex-1 flex flex-col justify-center">
                      <ul className="list-disc list-inside text-[9.5px] text-slate-600 leading-tight space-y-1">
                        {(ev.pros || []).slice(0, 2).map((pro, index) => (
                          <li key={index} className="truncate" title={pro}>
                            {pro}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Expert Commentary box */}
                    {ev.commentary && (
                      <div className="mt-1 mb-2.5 p-2.5 rounded-xl text-[10.5px] leading-relaxed border bg-amber-50/20 border-amber-200/50 font-sans text-slate-600 flex gap-1.5 items-start">
                        <Sparkles size={11} className="text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                        <div>
                          <span className="font-extrabold uppercase text-[8px] text-amber-805 block mb-0.5 tracking-wider">Expert Insights:</span>
                          <p className="italic text-slate-700 leading-normal">{ev.commentary}</p>
                        </div>
                      </div>
                    )}

                    {/* State OTR & compare toggle button */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 w-full font-sans">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400 font-bold uppercase text-[8.5px]">Driveaway ({selectedState})</span>
                        <span className="font-extrabold font-mono text-slate-900 text-xs">
                          ${getCalculatedStateDriveaway(ev, selectedState === "VIC" ? "driveawayEst" : `driveaway${selectedState}`).toLocaleString()}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompare(ev);
                          }}
                          className={`w-full flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border h-8 cursor-pointer select-none text-[8.5px] uppercase font-bold tracking-wider ${
                            isCompared
                              ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          }`}
                        >
                          {isCompared ? "✓ Compared" : "+ Compare"}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectVehicle(ev, false);
                            onClose();
                          }}
                          className="w-full py-1.5 px-2 border border-slate-300 rounded-lg h-8 text-[8.5px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer text-center"
                        >
                          ✓ Select
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end items-center sm:px-8 shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm shadow-emerald-900/10"
          >
            Close Catalogue
          </button>
        </div>
      </div>
    </div>
  );
}
