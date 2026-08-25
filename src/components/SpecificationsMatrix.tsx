import React, { useState, useMemo, useEffect } from "react";
import { EV } from "../types";
import { 
  Plus, 
  Trash2, 
  Search, 
  Filter, 
  Info, 
  ExternalLink, 
  RefreshCw, 
  Check, 
  X, 
  FileText,
  Sliders,
  DollarSign,
  Zap,
  ChevronUp,
  ChevronDown,
  Car,
  Settings,
  Upload,
  FileSpreadsheet,
  Sparkles,
  Image,
  Wand2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import DataImporter from "./DataImporter";
import { getFallbackImage, getCalculatedStateDriveaway } from "../evData";
import { renderCarPattern as renderCarPatternShared } from "./CarRenderer";

function SafeImage({ src, alt, className, bodyType }: { src: string | undefined; alt: string; className?: string; bodyType?: string }) {
  const [error, setError] = useState(false);
  const text = alt || "EV Model Image";

  // Check for client-side user uploaded image overrides matching the model alt text
  const resolvedSrc = useMemo(() => {
    try {
      const parts = text.split(" ");
      if (parts.length >= 1) {
        const b = parts[0].toLowerCase().trim();
        const m = parts.slice(1).join(" ").toLowerCase().trim();
        const lookupKey = `ev_custom_img_${b}_${m}`.replace(/[^a-z0-9]+/g, "_");
        const stored = localStorage.getItem(lookupKey);
        if (stored) return stored;

        // Try exact match matching
        const simpleKey = `${b}-${m}`.replace(/[^a-z0-9]+/g, "-");
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("ev_custom_img_") && k.toLowerCase().includes(simpleKey)) {
            const val = localStorage.getItem(k);
            if (val) return val;
          }
        }
      }
    } catch (e) {
      // ignore potential security restrictions in closed sandboxes
    }
    return src;
  }, [src, text]);

  const parts = text.split(" ");
  const brand = parts[0] || "EV";
  const model = parts.slice(1).join(" ") || "Model";

  const renderContent = () => {
    if (resolvedSrc && !error && !resolvedSrc.includes("blueprint")) {
      return (
        <img
          src={resolvedSrc}
          alt={alt}
          className="w-full h-full object-contain p-1"
          referrerPolicy="no-referrer"
          onError={() => setError(true)}
        />
      );
    }
    return renderCarPatternShared(brand, model, bodyType, true);
  };

  return (
    <div className={`w-full h-full relative overflow-hidden flex items-center justify-center select-none bg-gradient-to-tr from-slate-50 to-slate-100 border border-slate-200/60 rounded-xl ${className || ""}`}>
      <div className="w-full h-full flex items-center justify-center relative pb-6">
        {renderContent()}
      </div>
      {/* Elegantly name vehicle model clearly across the bottom of the card image */}
      <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 backdrop-blur-xs py-1.5 px-2.5 text-center border-t border-white/10 z-10">
        <span className="text-[10px] font-black text-white uppercase tracking-wider block truncate">
          {brand} {model}
        </span>
      </div>
    </div>
  );
}

// Import wireframe images using modern Vite new URL() to avoid type compilation errors
const blueprintHatchback = new URL("../assets/images/blueprint_hatchback_1780313110794.png", import.meta.url).href;
const blueprintSedan = new URL("../assets/images/blueprint_sedan_1780313126498.png", import.meta.url).href;
const blueprintCompactSuv = new URL("../assets/images/blueprint_compact_suv_1780313143159.png", import.meta.url).href;
const blueprintMediumSuv = new URL("../assets/images/blueprint_medium_suv_1780313160930.png", import.meta.url).href;
const blueprintLargeSuv = new URL("../assets/images/blueprint_large_suv_1780313179045.png", import.meta.url).href;
const blueprintPerformance = new URL("../assets/images/blueprint_performance_1780313195515.png", import.meta.url).href;

const bodyTypeImages: Record<string, string> = {
  "Hatchback": blueprintHatchback,
  "Sedan": blueprintSedan,
  "Compact SUV": blueprintCompactSuv,
  "Medium SUV": blueprintMediumSuv,
  "Large SUV": blueprintLargeSuv,
  "Performance": blueprintPerformance
};

const renderCarPattern = (brand: string, model: string, bodyType?: string, cleanTransparent?: boolean) => {
  return renderCarPatternShared(brand, model, bodyType, cleanTransparent);
};

// Initial set of columns/features that are key to buyers
export interface ColumnDef {
  key: string;
  label: string;
  type: "text" | "number" | "boolean" | "select";
  options?: string[];
  category: "Basic" | "Powertrain" | "Cabin" | "Financial" | "Custom";
}

interface SpecificationsMatrixProps {
  catalog: EV[];
  setCatalog: React.Dispatch<React.SetStateAction<EV[]>>;
  powerTariff: number;     // for calculating running cost info
  petrolPrice: number;     // comparison aid
  selectedState?: string;
  readOnly?: boolean;
}

export default function SpecificationsMatrix({
  catalog,
  setCatalog,
  powerTariff,
  petrolPrice,
  selectedState = "VIC",
  readOnly = false
}: SpecificationsMatrixProps) {
  // Search and Filtering states
  const [searchTerm, setSearchTerm] = useState("");
  const [bodyTypeFilter, setBodyTypeFilter] = useState("all");
  const [drivetrainFilter, setDrivetrainFilter] = useState("all");
  
  // Custom columns definition state
  const [columns, setColumns] = useState<ColumnDef[]>(() => {
    const saved = localStorage.getItem("SANDPIT_EV_COLUMNS");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.some((col: any) => col.key === "driveawayNSW")) {
          return parsed;
        }
      } catch (e) {
        console.error("Error parsing saved columns", e);
      }
    }
    return [
      { key: "brand", label: "Brand", type: "text", category: "Basic" },
      { key: "model", label: "Model", type: "text", category: "Basic" },
      { key: "trim", label: "Trim", type: "text", category: "Basic" },
      { key: "imageUrl", label: "Image Link", type: "text", category: "Basic" },
      { key: "warrantyVehicle", label: "Car Warranty", type: "text", category: "Basic" },
      { key: "warrantyBattery", label: "Battery Warranty", type: "text", category: "Basic" },
      { key: "roadsideAssist", label: "Roadside Assist", type: "text", category: "Basic" },
      { key: "facebookGroup", label: "Facebook Group", type: "text", category: "Basic" },
      { key: "priceMSRP", label: "MSRP ($ AUD)", type: "number", category: "Financial" },
      { key: "driveawayEst", label: "Driveaway (VIC)", type: "number", category: "Financial" },
      { key: "driveawayNSW", label: "Driveaway (NSW)", type: "number", category: "Financial" },
      { key: "driveawayQLD", label: "Driveaway (QLD)", type: "number", category: "Financial" },
      { key: "driveawayWA", label: "Driveaway (WA)", type: "number", category: "Financial" },
      { key: "driveawaySA", label: "Driveaway (SA)", type: "number", category: "Financial" },
      { key: "driveawayTAS", label: "Driveaway (TAS)", type: "number", category: "Financial" },
      { key: "driveawayACT", label: "Driveaway (ACT)", type: "number", category: "Financial" },
      { key: "driveawayNT", label: "Driveaway (NT)", type: "number", category: "Financial" },
      { key: "discountFinance", label: "Discount Finance", type: "text", category: "Financial" },
      { key: "freeCharger", label: "Free Charger", type: "boolean", category: "Financial" },
      { key: "rangeWLTP", label: "WLTP Range (km)", type: "number", category: "Powertrain" },
      { key: "batteryCapacity", label: "Battery (kWh)", type: "number", category: "Powertrain" },
      { key: "drivetrain", label: "Drivetrain", type: "select", options: ["FWD", "RWD", "AWD"], category: "Powertrain" },
      { key: "fastChargeTimeMins", label: "Charge Time (10-80% min)", type: "number", category: "Powertrain" },
      { key: "sunroof", label: "Sunroof", type: "text", category: "Cabin" },
      { key: "rearCompartmentSize", label: "Boot Compartment", type: "text", category: "Cabin" },
      { key: "screenSize", label: "Screen Info", type: "text", category: "Cabin" },
      { key: "electricFoldingMirrors", label: "Folding Mirrors", type: "boolean", category: "Cabin" },
      { key: "heatedVentedSeats", label: "Heating/Cooling Seats", type: "text", category: "Cabin" },
      { key: "automatedSeats", label: "Seat Adjust", type: "text", category: "Cabin" },
      { key: "v2l", label: "V2L Support", type: "text", category: "Cabin" },
      { key: "appleCarPlay", label: "Apple CarPlay", type: "text", category: "Cabin" },
      { key: "commentary", label: "Expert Commentary", type: "text", category: "Basic" },
      { key: "marketStatus", label: "Market Status", type: "text", category: "Basic" }
    ];
  });

  useEffect(() => {
    localStorage.setItem("SANDPIT_EV_COLUMNS", JSON.stringify(columns));
  }, [columns]);

  // Sorting state
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>({
    key: "priceMSRP",
    direction: "asc"
  });

  // Selected vehicle for details drawer
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"specs" | "edit">("specs");

  useEffect(() => {
    if (readOnly) {
      setDrawerTab("specs");
    }
  }, [readOnly, selectedVehicleId]);

  // Inline editing cell tracker
  const [editingCell, setEditingCell] = useState<{ vehicleId: string; colKey: string } | null>(null);
  const [editingValue, setEditingValue] = useState<string>("");

  // Modals / Dropdowns for creating things
  const [showAddColModal, setShowAddColModal] = useState(false);
  const [newColLabel, setNewColLabel] = useState("");
  const [newColType, setNewColType] = useState<"text" | "number" | "boolean" | "select">("text");

  const [showAddCarModal, setShowAddCarModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showImageIngestorModal, setShowImageIngestorModal] = useState(false);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  
  // Array of user uploaded files processed as base64 images
  interface UploadedImageItem {
    id: string;
    name: string;
    size: number;
    dataUrl: string;
    matchedEvId: string;
    status: "pending" | "processing" | "saving" | "saved" | "error";
  }
  const [uploadedImages, setUploadedImages] = useState<UploadedImageItem[]>([]);

  // Downsize raw high-res images directly within iPad canvas memory for tight size compression
  const resizeAndCompressFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxDim = 500; // Optimal 500px resolution is perfect for full-width cards and fast UI render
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
            const compressed = canvas.toDataURL("image/jpeg", 0.7); // 0.7 JPEG compression yields ~20KB file size
            resolve(compressed);
          } else {
            resolve(e.target?.result as string);
          }
        };
        img.onerror = () => reject(new Error("Failed to render image dimensions"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read local asset file"));
      reader.readAsDataURL(file);
    });
  };

  // Sizable fuzzy matching logic targeting brand, model or trim keywords in filenames
  const findBestCarMatch = (fileName: string): string => {
    const cleanName = fileName.toLowerCase().replace(/[^a-z0-9]+/g, " ");
    const tokens = cleanName.split(" ").filter(t => t.length > 2 && !["jpg", "png", "jpeg", "webp", "gif", "image", "car", "ev", "trim", "model"].includes(t));
    if (tokens.length === 0) return "";

    let bestId = "";
    let maxOverlaps = 0;

    catalog.forEach(car => {
      let score = 0;
      const bNorm = car.brand.toLowerCase();
      const mNorm = car.model.toLowerCase();
      const tNorm = (car.trim || "").toLowerCase();

      tokens.forEach(token => {
        if (bNorm.includes(token)) score += 3.5;
        if (mNorm.includes(token)) score += 4.5;
        if (tNorm.includes(token)) score += 1.5;
        if (bNorm === token || mNorm === token) score += 6.0;
      });

      if (score > maxOverlaps) {
        maxOverlaps = score;
        bestId = car.id;
      }
    });

    return maxOverlaps >= 3.0 ? bestId : "";
  };

  // Process folder or multiple-file input
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessingImages(true);
    const newItems: UploadedImageItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) continue;

      try {
        const compressedBase64 = await resizeAndCompressFile(file);
        const autoMatchedId = findBestCarMatch(file.name);
        
        newItems.push({
          id: `upload_${Date.now()}_${i}`,
          name: file.name,
          size: file.size,
          dataUrl: compressedBase64,
          matchedEvId: autoMatchedId,
          status: "pending"
        });
      } catch (err) {
        console.error("Error processing directory file asset", err);
      }
    }

    setUploadedImages(prev => [...newItems, ...prev]);
    setIsProcessingImages(false);
  };

  // Map individual image upload to target EV in state and localStorage
  const handleMapAndSaveImage = (imgId: string, evId: string) => {
    const item = uploadedImages.find(x => x.id === imgId);
    if (!item || !evId) return;

    try {
      const vehicle = catalog.find(x => x.id === evId);
      if (!vehicle) return;

      const cleanBrand = vehicle.brand.toLowerCase().trim();
      const cleanModel = vehicle.model.toLowerCase().trim();
      const storageKey = `ev_custom_img_${cleanBrand}_${cleanModel}`.replace(/[^a-z0-9]+/g, "_");

      localStorage.setItem(storageKey, item.dataUrl);

      // Instantly inject mapped image URL into current catalog runtime state
      setCatalog(prev => prev.map(car => {
        if (car.id === evId) {
          return {
            ...car,
            imageUrl: item.dataUrl
          };
        }
        return car;
      }));

      // Update mapping item status visually
      setUploadedImages(prev => prev.map(x => {
        if (x.id === imgId) {
          return {
            ...x,
            matchedEvId: evId,
            status: "saved"
          };
        }
        return x;
      }));
    } catch (err) {
      console.error(err);
      alert("Local state quota warning. Compressing this item further to ensure state persists comfortably.");
    }
  };

  // Apply auto-detected matching maps in single batch click
  const handleBatchMapAll = () => {
    let successCount = 0;
    const pendingWithMatches = uploadedImages.filter(item => item.matchedEvId && item.status !== "saved");
    
    if (pendingWithMatches.length === 0) return;

    pendingWithMatches.forEach(item => {
      try {
        const vehicle = catalog.find(x => x.id === item.matchedEvId);
        if (vehicle) {
          const cleanBrand = vehicle.brand.toLowerCase().trim();
          const cleanModel = vehicle.model.toLowerCase().trim();
          const storageKey = `ev_custom_img_${cleanBrand}_${cleanModel}`.replace(/[^a-z0-9]+/g, "_");
          
          localStorage.setItem(storageKey, item.dataUrl);
          successCount++;
        }
      } catch (err) {
        console.error(err);
      }
    });

    if (successCount > 0) {
      // Synchronize in-memory catalog images in one operation
      setCatalog(prev => prev.map(car => {
        const matchingUpload = pendingWithMatches.find(x => x.matchedEvId === car.id);
        if (matchingUpload) {
          return {
            ...car,
            imageUrl: matchingUpload.dataUrl
          };
        }
        return car;
      }));

      setUploadedImages(prev => prev.map(x => {
        const matched = pendingWithMatches.find(y => y.id === x.id);
        if (matched) {
          return { ...x, status: "saved" as const };
        }
        return x;
      }));
    }
  };

  // Clear all locally stored custom image overrides
  const handleClearImageCache = () => {
    if (confirm("Are you sure you want to remove all custom image uploads from local memory? This restores original showroom assets.")) {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("ev_custom_img_")) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
        
        // Reset catalog in-memory images back to blank/default resolver fallback
        setCatalog(prev => prev.map(car => ({
          ...car,
          imageUrl: ""
        })));

        setUploadedImages([]);
        alert("Cache cleared successfully! Default showroom models have been restored.");
      } catch (err) {
        console.error(err);
      }
    }
  };

  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [newCar, setNewCar] = useState<Partial<EV>>({
    brand: "",
    model: "",
    trim: "",
    priceMSRP: 45000,
    driveawayEst: 47000,
    rangeWLTP: 400,
    batteryCapacity: 60,
    bodyType: "Compact SUV",
    fastChargeTimeMins: 30,
    isLCTExempt: true,
    isFBTExempt: true,
    features: ["V2L Feature Included"],
    pros: ["Spacious premium seating layout"],
    cons: ["Slower initial charger loading"],
    imageUrl: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=600",
    drivetrain: "RWD",
    screenSize: "14.6-inch Screen",
    sunroof: "None",
    discountFinance: "No",
    freeCharger: false,
    rearCompartmentSize: "400 Liters",
    electricFoldingMirrors: true,
    heatedVentedSeats: "Heated Front",
    automatedSeats: "Manual Adjust",
    hotLink: "https://geely.com.au/"
  });



  // List of unique body types in the database
  const bodyTypes = useMemo(() => {
    const types = new Set<string>();
    catalog.forEach(ev => {
      if (ev.bodyType) types.add(ev.bodyType);
    });
    return Array.from(types);
  }, [catalog]);

  // Handle cell edit save
  const handleSaveCell = (vehicleId: string, colKey: string, val: string) => {
    setCatalog(prev => prev.map(ev => {
      if (ev.id === vehicleId) {
        let typedVal: any = val;
        // Cast input type accordingly
        const column = columns.find(c => c.key === colKey);
        if (column?.type === "number") {
          typedVal = parseFloat(val) || 0;
        } else if (column?.type === "boolean") {
          typedVal = val === "true";
        }
        return {
          ...ev,
          [colKey]: typedVal
        };
      }
      return ev;
    }));
    setEditingCell(null);
  };

  // Handle whole vehicle form update
  const handleSaveForm = (updatedVehicle: EV) => {
    setCatalog(prev => prev.map(ev => {
      if (ev.id === updatedVehicle.id) {
        return updatedVehicle;
      }
      return ev;
    }));
  };

  // Column Add Handler
  const handleAddColumn = () => {
    if (!newColLabel) return;
    const key = newColLabel.toLowerCase().replace(/[^a-z0-9]/g, "_");
    
    // Check if key already exists
    if (columns.some(col => col.key === key)) {
      alert("A variables key like that already exists.");
      return;
    }

    const newCol: ColumnDef = {
      key,
      label: newColLabel,
      type: newColType,
      category: "Custom"
    };

    setColumns(prev => [...prev, newCol]);
    setNewColLabel("");
    setShowAddColModal(false);
  };

  // Row Add Handler
  const handleAddVehicle = () => {
    if (!newCar.brand || !newCar.model) {
      alert("Please fill in the baseline Brand and Model names.");
      return;
    }

    const registeredId = `custom-${newCar.brand.toLowerCase()}-${newCar.model.toLowerCase()}-${Date.now().toString().slice(-4)}`;
    const completeVehicle: EV = {
      id: registeredId,
      brand: newCar.brand,
      model: newCar.model,
      trim: newCar.trim || "Base Spec",
      priceMSRP: Number(newCar.priceMSRP) || 45000,
      driveawayEst: Number(newCar.driveawayEst) || 47000,
      rangeWLTP: Number(newCar.rangeWLTP) || 350,
      batteryCapacity: Number(newCar.batteryCapacity) || 50,
      bodyType: (newCar.bodyType as any) || "Compact SUV",
      fastChargeTimeMins: Number(newCar.fastChargeTimeMins) || 30,
      isLCTExempt: (newCar.priceMSRP || 45000) < 89332,
      isFBTExempt: (newCar.priceMSRP || 45000) < 89332,
      features: newCar.features || [],
      pros: newCar.pros || [],
      cons: newCar.cons || [],
      imageUrl: newCar.imageUrl || "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=600",
      // Custom and extended properties
      drivetrain: newCar.drivetrain || "RWD",
      screenSize: newCar.screenSize || "14.6-inch Screen",
      sunroof: newCar.sunroof || "None",
      discountFinance: newCar.discountFinance || "No",
      freeCharger: !!newCar.freeCharger,
      rearCompartmentSize: newCar.rearCompartmentSize || "400 Liters",
      electricFoldingMirrors: newCar.electricFoldingMirrors !== false,
      heatedVentedSeats: newCar.heatedVentedSeats || "Heated Front",
      automatedSeats: newCar.automatedSeats || "Manual Adjust",
      hotLink: newCar.hotLink || "https://geely.com.au/"
    };

    setCatalog(prev => [completeVehicle, ...prev]);
    setShowAddCarModal(false);
    setSelectedVehicleId(completeVehicle.id); // auto select
    setDrawerTab("specs");
    // reset form
    setNewCar({
      brand: "",
      model: "",
      trim: "",
      priceMSRP: 45000,
      driveawayEst: 47000,
      rangeWLTP: 400,
      batteryCapacity: 60,
      bodyType: "Compact SUV",
      fastChargeTimeMins: 30,
      isLCTExempt: true,
      isFBTExempt: true,
      features: ["V2L Feature Included"],
      pros: ["Spacious premium seating layout"],
      cons: ["Slower initial charger loading"],
      imageUrl: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=600",
      drivetrain: "RWD",
      screenSize: "14.6-inch Screen",
      sunroof: "None",
      discountFinance: "No",
      freeCharger: false,
      rearCompartmentSize: "400 Liters",
      electricFoldingMirrors: true,
      heatedVentedSeats: "Heated Front",
      automatedSeats: "Manual Adjust",
      hotLink: "https://geely.com.au/"
    });
  };

  // Reset Callback (rebuilt from app parent normally, but resets custom columns here as well)
  const handleResetCatalog = () => {
    if (confirm("Reset comparison registry to standard Australian factory model listings? All customized variables and custom rows will be wiped.")) {
      localStorage.removeItem("SANDPIT_EV_CATALOG");
      localStorage.removeItem("SANDPIT_EV_COLUMNS");
      window.location.reload(); // Quick clean reset to re-trigger original catalog load
    }
  };

  // Delete row helper
  const handleDeleteVehicle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent modal drawer opening
    if (confirm("Are you sure you want to remove this vehicle from the specifications comparison matrix?")) {
      setCatalog(prev => prev.filter(ev => ev.id !== id));
      if (selectedVehicleId === id) setSelectedVehicleId(null);
    }
  };

  // Sorting helper
  const handleRequestSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  // Filter & Search computation
  const filteredCatalog = useMemo(() => {
    return catalog.filter(ev => {
      // Search matches
      const stringified = `${ev.brand} ${ev.model} ${ev.trim} ${ev.bodyType} ${ev.drivetrain || ""}`.toLowerCase();
      const matchesSearch = stringified.includes(searchTerm.toLowerCase());
      
      // Body type filter matches
      const matchesBodyType = bodyTypeFilter === "all" || ev.bodyType === bodyTypeFilter;

      // Drivetrain filter
      const evDrivetrain = (ev.drivetrain || "RWD").toUpperCase();
      const matchesDrivetrain = drivetrainFilter === "all" || evDrivetrain.includes(drivetrainFilter.toUpperCase());

      return matchesSearch && matchesBodyType && matchesDrivetrain;
    }).sort((a: any, b: any) => {
      if (!sortConfig) return 0;
      const key = sortConfig.key;
      let valA = a[key];
      let valB = b[key];

      const isDriveawayStateKey = key === "driveawayEst" || key.startsWith("driveaway");
      if (isDriveawayStateKey) {
        if (valA === undefined || valA === null || valA === "") {
          valA = getCalculatedStateDriveaway(a, key);
        }
        if (valB === undefined || valB === null || valB === "") {
          valB = getCalculatedStateDriveaway(b, key);
        }
      } else {
        if (valA === undefined || valA === null) valA = "";
        if (valB === undefined || valB === null) valB = "";
      }

      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [catalog, searchTerm, bodyTypeFilter, drivetrainFilter, sortConfig]);

  // Selected object definition
  const selectedVehicle = useMemo(() => {
    return catalog.find(ev => ev.id === selectedVehicleId) || null;
  }, [catalog, selectedVehicleId]);

  return (
    <div className="relative space-y-5">
      {/* 1. TOP INTERACTIVE DASH / BLUEPRINT LABELS */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-5 bg-white border border-[#1a1a1a]/15 rounded-none shadow-sm">
        <div className="space-y-1">
          <span className="text-[9px] font-mono-editorial text-sky-700 font-bold uppercase tracking-widest block">Chapter II (B) — Comprehensive Specs Database</span>
          <h2 className="text-xl font-serif-editorial italic font-bold text-slate-900 leading-none">
            Electric Vehicle database
          </h2>
          <p className="text-[11px] text-slate-500 leading-relaxed md:max-w-2xl">
            {readOnly ? (
              "Explore detailed, independent vehicle specifications, range ratings, MSRP pricing, and charging statistics. (Note: Specifications editing, variable customization, and CSV updates are only available through the database editor link on the primary start page.)"
            ) : (
              "Double-click any cell inside the matrix database to safely modify its parameter inline. Click columns to instantly sort, register custom specifications, or append brand-new EV models for dynamic full-system evaluations."
            )}
          </p>
        </div>

        {/* Dynamic controls strip */}
        {readOnly ? (
          <div className="text-[10px] font-mono-editorial text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 font-bold uppercase tracking-wider rounded-lg flex items-center gap-1.5 select-none">
            🔒 View-Only Mode
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddColModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono-editorial font-bold uppercase border border-slate-300 hover:bg-slate-50 text-slate-800 transition rounded-xl tracking-wider select-none bg-white font-semibold cursor-pointer"
            >
              <Plus size={12} className="text-slate-600" /> new feature to all cars
            </button>
            
            <button
              type="button"
              onClick={() => setShowAddCarModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono-editorial font-bold uppercase bg-sky-50 border border-sky-200 hover:bg-sky-100 text-sky-850 hover:text-sky-900 transition rounded-xl tracking-wider select-none font-semibold cursor-pointer"
            >
              <Plus size={12} className="text-sky-600" /> + Register Custom EV
            </button>

            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono-editorial font-bold uppercase bg-emerald-700 hover:bg-emerald-800 text-white transition rounded-none tracking-wider select-none font-semibold shadow-sm border border-transparent cursor-pointer"
            >
              <Upload size={12} className="text-white" /> 📊 Upload a new database
            </button>

            <button
              type="button"
              onClick={() => setShowImageIngestorModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono-editorial font-bold uppercase bg-emerald-700 hover:bg-emerald-800 text-white transition rounded-none tracking-wider select-none font-semibold shadow-sm border border-transparent cursor-pointer"
            >
              <Image size={12} className="text-emerald-200" /> 📷 Upload new images from an IPad.
            </button>

            <button
              type="button"
              onClick={handleResetCatalog}
              title="Reset Catalog to Factory Values"
              className="p-2 border border-slate-200 hover:border-[#1a1a1a] text-slate-500 hover:text-slate-900 transition rounded-none bg-slate-50 cursor-pointer"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        )}
      </div>



      {/* 2. DYNAMIC FILTERS AND SEARCH SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#fbfbfa] p-4 border border-slate-200/70 rounded-none shadow-xs">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search brand, model, trim..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 text-xs focus:outline-none focus:border-slate-500 rounded-none text-slate-800"
          />
        </div>

        {/* Body Type Filter */}
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold text-slate-400 uppercase font-mono-editorial shrink-0">BodyType</span>
          <select
            value={bodyTypeFilter}
            onChange={(e) => setBodyTypeFilter(e.target.value)}
            className="w-full bg-white border border-slate-200 text-xs p-2 focus:outline-none focus:border-slate-500 rounded-none select-none text-slate-700"
          >
            <option value="all">All Styles</option>
            {bodyTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Drivetrain filter */}
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold text-slate-400 uppercase font-mono-editorial shrink-0">Drive</span>
          <select
            value={drivetrainFilter}
            onChange={(e) => setDrivetrainFilter(e.target.value)}
            className="w-full bg-white border border-slate-200 text-xs p-2 focus:outline-none focus:border-slate-500 rounded-none select-none text-slate-700"
          >
            <option value="all">All Drivetrains</option>
            <option value="FWD">Front-Wheel Drive (FWD)</option>
            <option value="RWD">Rear-Wheel Drive (RWD)</option>
            <option value="AWD">All-Wheel Drive (AWD)</option>
          </select>
        </div>

        {/* Record Counter */}
        <div className="flex items-center justify-end text-[10px] font-mono-editorial text-slate-500 pr-1">
          Showing <strong className="text-slate-900 mx-1">{filteredCatalog.length}</strong> of {catalog.length} model entries
        </div>
      </div>

      {/* 3. CORE COMPARISON MATRIX TABLE */}
      <div className="overflow-x-auto border border-slate-200/80 rounded-2xl bg-white custom-scrollbar max-h-[500px]">
        <table className="w-full text-left text-xs border-collapse relative font-sans">
          <thead>
            <tr className="bg-slate-100 text-slate-800 uppercase font-mono-editorial text-[9.5px] tracking-wider sticky top-0 z-10 shadow-xs transition border-b border-slate-200">
              <th className="p-3 border-r border-slate-200 sticky left-0 bg-slate-100 min-w-[130px] z-20 text-slate-800 font-bold">
                Model Specification
              </th>
              {columns.map(col => {
                const isSorted = sortConfig?.key === col.key;
                return (
                  <th 
                    key={col.key} 
                    onClick={() => handleRequestSort(col.key)}
                    className={`p-3 border-r border-slate-200 cursor-pointer hover:bg-slate-200 transition select-none text-nowrap`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      {col.label}
                      {isSorted && (
                        sortConfig?.direction === "asc" ? <ChevronUp size={11} /> : <ChevronDown size={11} />
                      )}
                    </div>
                  </th>
                );
              })}
              {!readOnly && (
                <th className="p-3 bg-slate-100 border-l border-slate-200 text-slate-800 text-center min-w-[70px] font-bold">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono-editorial text-[11px]">
            {filteredCatalog.map(ev => {
              const isSelected = selectedVehicleId === ev.id;
              return (
                <tr 
                  key={ev.id} 
                  onClick={() => setSelectedVehicleId(ev.id)}
                  className={`cursor-pointer transition-colors border-b border-dashed hover:bg-slate-50 ${
                    isSelected ? "bg-sky-50/70 font-bold border-l-4 border-l-sky-500" : ""
                  }`}
                >
                  {/* Model Identification (Sticky Left Column) */}
                  <td className={`p-3 border-r border-slate-100 font-bold bg-white font-serif-editorial italic text-xs text-slate-900 sticky left-0 z-10 shadow-xs min-w-[150px] ${
                    isSelected ? "bg-sky-50/70 text-sky-800" : ""
                  }`}>
                    <div className="truncate w-36 font-semibold uppercase tracking-tight text-slate-800 font-sans text-[11px] not-italic">
                      {ev.brand}
                    </div>
                    <div className="truncate w-36 text-xs text-slate-950 font-serif-editorial italic leading-tight">
                      {ev.model}
                    </div>
                    <div className="truncate w-36 text-[9.5px] font-mono text-slate-500 tracking-tight font-normal not-italic mt-0.5">
                      {ev.trim}
                    </div>
                  </td>

                  {/* Render Columns */}
                  {columns.map(col => {
                    let rawVal = (ev as any)[col.key];
                    const isDriveawayStateKey = col.key === "driveawayEst" || col.key.startsWith("driveaway");
                    if (isDriveawayStateKey && (rawVal === undefined || rawVal === null || rawVal === "")) {
                      rawVal = getCalculatedStateDriveaway(ev, col.key);
                    }
                    const isCellEditing = editingCell?.vehicleId === ev.id && editingCell?.colKey === col.key;
                    
                    // Display text formatter
                    let displayVal = "";
                    if (rawVal !== undefined && rawVal !== null) {
                      if (typeof rawVal === "boolean") {
                        displayVal = rawVal ? "Yes ✓" : "No ✗";
                      } else if (col.key === "priceMSRP" || col.key === "driveawayEst" || col.key.startsWith("driveaway")) {
                        displayVal = `$${rawVal.toLocaleString()}`;
                      } else {
                        displayVal = rawVal.toString();
                      }
                    } else {
                      // Fallback logic for vehicles without set values
                      if (col.key === "discountFinance") displayVal = "No";
                      else if (col.key === "freeCharger") displayVal = "No ✗";
                      else if (col.key === "sunroof") displayVal = "None";
                      else if (col.key === "rearCompartmentSize") displayVal = "380 Liters";
                      else if (col.key === "drivetrain") displayVal = "RWD";
                      else if (col.key === "electricFoldingMirrors") displayVal = "Yes ✓";
                      else if (col.key === "heatedVentedSeats") displayVal = "Heated Front";
                      else if (col.key === "automatedSeats") displayVal = "Manual";
                      else if (col.key === "screenSize") displayVal = "12.8-inch Screen";
                      else if (col.key === "warrantyVehicle") displayVal = "5 Years / Unlimited km";
                      else if (col.key === "warrantyBattery") displayVal = "8 Years / 160,000 km";
                      else if (col.key === "roadsideAssist") displayVal = "5 Years Complimentary";
                      else if (col.key === "facebookGroup") displayVal = "https://www.facebook.com/";
                    }

                    return (
                      <td 
                        key={col.key}
                        onDoubleClick={(e) => {
                          if (readOnly) return;
                          e.stopPropagation();
                          setEditingCell({ vehicleId: ev.id, colKey: col.key });
                          setEditingValue(rawVal !== undefined ? rawVal.toString() : displayVal);
                        }}
                        className={`p-3 border-r border-slate-100 text-[#1a1a1a] text-nowrap relative ${
                          col.type === "number" ? "text-right font-mono text-slate-800" : ""
                        } ${
                          typeof rawVal === "boolean" && rawVal ? "text-emerald-700 font-extrabold" : ""
                        }`}
                      >
                        {isCellEditing ? (
                          <div className="absolute inset-0 bg-white p-1 z-30" onClick={e => e.stopPropagation()}>
                            {col.type === "boolean" ? (
                              <select
                                value={editingValue}
                                onChange={(e) => {
                                  handleSaveCell(ev.id, col.key, e.target.value);
                                }}
                                onBlur={() => handleSaveCell(ev.id, col.key, editingValue)}
                                className="w-full h-full bg-slate-50 border border-[#d97706] text-xs p-1 focus:outline-none focus:ring-0"
                                autoFocus
                              >
                                <option value="true">Yes</option>
                                <option value="false">No</option>
                              </select>
                            ) : col.type === "select" ? (
                              <select
                                value={editingValue}
                                onChange={(e) => setEditingValue(e.target.value)}
                                onBlur={() => handleSaveCell(ev.id, col.key, editingValue)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSaveCell(ev.id, col.key, editingValue);
                                  if (e.key === "Escape") setEditingCell(null);
                                }}
                                className="w-full h-full bg-slate-50 border border-[#d97706] text-xs p-1 focus:outline-none focus:ring-0"
                                autoFocus
                              >
                                {col.options?.map(opt => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={col.type === "number" ? "number" : "text"}
                                value={editingValue}
                                onChange={(e) => setEditingValue(e.target.value)}
                                onBlur={() => handleSaveCell(ev.id, col.key, editingValue)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSaveCell(ev.id, col.key, editingValue);
                                  if (e.key === "Escape") setEditingCell(null);
                                }}
                                className="w-full h-full bg-slate-50 border border-[#d97706] p-1 text-xs focus:outline-none focus:ring-0 rounded-none font-mono font-bold text-slate-900"
                                autoFocus
                              />
                            )}
                          </div>
                        ) : (
                          col.key === "facebookGroup" && rawVal ? (
                            <a href={rawVal} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline font-bold">Group Link ↗</a>
                          ) : col.key === "imageUrl" && rawVal ? (
                            <a href={rawVal} target="_blank" rel="noreferrer" className="text-amber-600 hover:underline font-bold truncate max-w-[120px] block" title={rawVal}>{rawVal.substring(0, 25)}... ↗</a>
                          ) : (
                            <span>{displayVal}</span>
                          )
                        )}
                      </td>
                    );
                  })}

                  {/* Actions Row with Image Upload and Delete */}
                  {!readOnly && (
                    <td className="p-3 text-center border-r-0" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        <label 
                          className="p-1.5 text-slate-500 hover:text-amber-800 hover:bg-amber-50 border border-transparent hover:border-amber-250 transition-all rounded-lg cursor-pointer flex items-center justify-center relative shrink-0"
                          title="Upload Custom Photo for EV"
                        >
                          <Upload size={12} className="stroke-[2.5]" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  const base64 = reader.result as string;
                                  setCatalog(prev => prev.map(item => item.id === ev.id ? { ...item, imageUrl: base64 } : item));
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteVehicle(ev.id, e)}
                          title="De-register vehicle model"
                          className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-rose-50 transition rounded-lg border border-transparent hover:border-rose-200 shrink-0"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] text-slate-500 bg-slate-50 border-x border-b border-slate-200 p-3.5 space-y-2.5 rounded-b-lg">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-2">
          {readOnly ? (
            <span className="flex items-center gap-1.5 font-sans"><Info size={13} className="text-amber-600 shrink-0" /> Note: Double-click editing, custom vehicle registration and spreadsheet uploads are disabled in this View-Only Mode.</span>
          ) : (
            <span className="flex items-center gap-1.5 font-sans"><Info size={13} className="text-emerald-600 shrink-0" /> Double-click any sheet cell above to initiate quick localized edits directly on the catalog table.</span>
          )}
          <span className="font-mono text-[9px] bg-slate-200/60 border border-slate-300 text-slate-700 px-2 py-0.5 rounded uppercase font-semibold">{selectedState === "VIC" ? "Melbourne" : (selectedState === "NSW" ? "Sydney" : (selectedState === "QLD" ? "Brisbane" : (selectedState === "ACT" ? "Canberra" : "State")))} off-peak rate: {(powerTariff * 100).toFixed(0)}c (Home)</span>
        </div>
        <div className="pt-0.5 font-sans">
          <div className="text-[9.5px] uppercase font-bold tracking-wider text-slate-400 font-mono mb-1 flex items-center gap-1">
            <span>Sourced Data &amp; Authority Attributions:</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[9.5px] text-slate-500 leading-relaxed font-sans">
            <div className="bg-white/40 p-1.5 rounded border border-slate-200/40">
              <strong>1. EV Specifications &amp; Ranges</strong><br/>
              WLTP range metrics, power levels, and capacities compiled directly from vehicle manufacturers’ technical registers and official Australian importer guides.
            </div>
            <div className="bg-white/40 p-1.5 rounded border border-slate-200/40">
              <strong>2. Stamp Duty &amp; Rego Sourcing</strong><br/>
              Policy parameters, Stamp Duty formulas, and rebates sourced from {selectedState === "VIC" ? "VicRoads & State Revenue Office Victoria" : selectedState === "NSW" ? "Transport for NSW & Revenue NSW" : selectedState === "QLD" ? "QLD Transport and Main Roads & Treasury" : selectedState === "WA" ? "Department of Transport WA" : selectedState === "ACT" ? "Access Canberra & ACT Revenue Office" : "state transport/revenue departments"}.
            </div>
            <div className="bg-white/40 p-1.5 rounded border border-slate-200/40">
              <strong>3. Commonwealth Taxation Laws</strong><br/>
              Fringe Benefits Tax (FBT) exclusions, LCT thresholds, and business savings rules calculated under standard current Australian Taxation Office (ATO) legislation guidelines.
            </div>
            <div className="bg-white/40 p-1.5 rounded border border-slate-200/40">
              <strong>4. Public Charging &amp; Visual Media</strong><br/>
              National public charger coordinates are sourced via OpenStreetMap contributors. General vehicle imagery is selected from free-to-use Unsplash public photography references.
            </div>
          </div>
        </div>
      </div>

      {/* 4. DETAILS DRAWER & BLUEPRINT EDITOR (SIDE PANEL) */}
      <AnimatePresence>
        {selectedVehicleId && selectedVehicle && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.2 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVehicleId(null)}
              className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-40"
            />
            
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed right-0 top-0 bottom-0 w-full md:w-[480px] bg-white border-l border-slate-200 z-50 shadow-2xl flex flex-col justify-between overflow-hidden"
            >
              {/* Drawer Cover Header */}
              <div>
                <div className="p-4 md:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 text-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-mono font-extrabold uppercase text-sky-700 tracking-wider">Dynamic Blueprint Vehicle</span>
                    <h3 className="text-base font-sans font-bold flex items-center gap-1.5 leading-none text-slate-900">
                      {selectedVehicle.brand} {selectedVehicle.model}
                    </h3>
                    <p className="text-[10px] text-slate-500 font-mono">{selectedVehicle.trim}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedVehicleId(null)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 transition bg-slate-100 rounded-lg cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Cover Image Banner replaced with Random High-Tech Car-Based Pattern as requested */}
                <div className="w-full h-36 relative border-b border-slate-100 group">
                  {renderCarPattern(selectedVehicle.brand, selectedVehicle.model, selectedVehicle.bodyType)}
                  
                  {/* Real Link Overlapped Banner with Safety target */}
                  <a
                    href={selectedVehicle.hotLink || "https://geely.com.au"}
                    target="_blank"
                    rel="noreferrer"
                    referrerPolicy="no-referrer"
                    className="absolute bottom-3 right-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-sm transition text-[10px] font-bold font-mono px-3 py-1.5 rounded-xl flex items-center gap-1 tracking-wider uppercase cursor-pointer"
                  >
                    Dealer Sheet / Catalog link <ExternalLink size={11} />
                  </a>
                </div>

                {/* Sub-tabs Selection inside Sidebar Panel */}
                <div className="flex border-b-2 border-slate-200 bg-slate-100 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawerTab("specs")}
                    className={`flex-1 py-2 text-[10.5px] uppercase tracking-wider font-bold font-mono rounded-lg text-center transition cursor-pointer border ${
                      drawerTab === "specs"
                        ? "border-sky-600 text-sky-950 bg-white font-black shadow-xs"
                        : "border-transparent bg-transparent text-slate-600 hover:text-slate-900 hover:bg-white/50"
                    }`}
                  >
                    ⚙️ Technical Specifications
                  </button>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => setDrawerTab("edit")}
                      className={`flex-1 py-2 text-[10.5px] uppercase tracking-wider font-bold font-mono rounded-lg text-center transition cursor-pointer border ${
                        drawerTab === "edit"
                          ? "border-sky-600 text-sky-950 bg-white font-black shadow-xs"
                          : "border-transparent bg-transparent text-slate-600 hover:text-slate-900 hover:bg-white/50"
                      }`}
                    >
                      ✏️ Full Spec Editor
                    </button>
                  )}
                </div>
              </div>

              {/* Drawer Panel Body (Scrollable container) */}
              <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-5 custom-scrollbar text-xs">
                
                {drawerTab === "specs" && (
                  <div className="space-y-5 animate-fadeIn">
                    
                    {/* Feature Lists Card Groups */}
                    <div className="space-y-4">
                      {/* Section A: Cost & Finance Overview */}
                      <div className="border border-slate-200 p-4 space-y-3.5 bg-slate-50/50 rounded-none">
                        <h4 className="font-mono text-[9px] text-sky-800 uppercase font-bold tracking-wider">I. Purchase & Finance Parameters</h4>
                        <div className="grid grid-cols-2 gap-4 text-xs font-mono-editorial">
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">List Price (MSRP)</span>
                            <span className="text-[#1a1a1a] font-extrabold">${selectedVehicle.priceMSRP.toLocaleString()} AUD</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Driveaway ({selectedState})</span>
                            <span className="text-[#1a1a1a] font-extrabold">
                              ${getCalculatedStateDriveaway(selectedVehicle, selectedState === "VIC" ? "driveawayEst" : `driveaway${selectedState}`).toLocaleString()} AUD
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Discount Finance Available</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.discountFinance || "No special rate"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Free Wall Charger</span>
                            <span className={selectedVehicle.freeCharger ? "text-emerald-700 font-extrabold" : "text-slate-700 font-semibold"}>
                              {selectedVehicle.freeCharger ? "Yes (Included ✓)" : "No (Excl.)"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Section B: Powertrain & Performance */}
                      <div className="border border-slate-200 p-4 space-y-3.5 bg-slate-50/50 rounded-none">
                        <h4 className="font-mono text-[9px] text-sky-800 uppercase font-bold tracking-wider">II. Powertrain & Batteries</h4>
                        <div className="grid grid-cols-2 gap-4 text-xs font-mono-editorial">
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Drivetrain</span>
                            <span className="text-[#1a1a1a] font-extrabold">{selectedVehicle.drivetrain || "RWD"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">WLTP Driving Range</span>
                            <span className="text-[#1a1a1a] font-extrabold">{selectedVehicle.rangeWLTP} km</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Battery Chemistry Size</span>
                            <span className="text-[#1a1a1a] font-extrabold">{selectedVehicle.batteryCapacity} kWh</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">DC Fast Charge Min</span>
                            <span className="text-[#1a1a1a] font-extrabold">~ {selectedVehicle.fastChargeTimeMins} mins</span>
                          </div>
                        </div>
                      </div>

                      {/* Section C: Cabin Comfort Specs */}
                      <div className="border border-slate-200 p-4 space-y-3.5 bg-slate-50/50 rounded-none">
                        <h4 className="font-mono text-[9px] text-sky-800 uppercase font-bold tracking-wider">III. Cabin Comfort & Trim</h4>
                        <div className="grid grid-cols-2 gap-4 text-xs font-mono-editorial">
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Glass Sunroof</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.sunroof || "None"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Rear Boot Cargo Capacity</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.rearCompartmentSize || "380 Liters"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Media Screen Dimension</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.screenSize || "12.8-inch display"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Electric Folding Mirrors</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.electricFoldingMirrors !== false ? "Yes ✓" : "No ✗"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Heated & Vented Seats</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.heatedVentedSeats || "Heated seats"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">Automated Seat Adjustment</span>
                            <span className="text-slate-800 font-bold">{selectedVehicle.automatedSeats || "Manual"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Dynamic Custom Column values injected on-the-fly */}
                      {columns.filter(c => c.category === "Custom").length > 0 && (
                        <div className="border border-slate-200 p-4 space-y-3 bg-slate-50/50 rounded-none">
                          <h4 className="font-mono text-[9px] text-sky-800 uppercase font-bold tracking-wider">IV. Registered Custom Features</h4>
                          <div className="grid grid-cols-2 gap-4 text-xs font-mono-editorial">
                            {columns.filter(c => c.category === "Custom").map(col => {
                              const v = (selectedVehicle as any)[col.key];
                              let printVal = "Not declared";
                              if (v !== undefined) {
                                printVal = typeof v === "boolean" ? (v ? "Yes ✓" : "No ✗") : v.toString();
                              }
                              return (
                                <div key={col.key}>
                                  <span className="text-slate-400 block text-[9px] uppercase">{col.label}</span>
                                  <span className="text-slate-850 font-bold">{printVal}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Tax Benefits Indicators */}
                    <div className="border border-slate-200/60 p-4 bg-emerald-50/10 space-y-2 rounded-none">
                      <span className="text-[9px] font-mono-editorial uppercase text-emerald-800 font-bold block">V. Australian Statutory Taxes & Exemption</span>
                      <div className="space-y-1 text-slate-600 font-mono-editorial text-[10.5px]">
                        <p className="flex justify-between">
                          <span>VIC Stamp Concession (EV base)</span>
                          <span className="text-[#1a1a1a] font-bold">Applied ✓</span>
                        </p>
                        <p className="flex justify-between">
                          <span>Fringe Benefits FBT Novated</span>
                          <span className={selectedVehicle.isFBTExempt ? "text-emerald-700 font-bold" : "text-slate-600"}>
                            {selectedVehicle.isFBTExempt ? "Eligible ✓ (<$89,332)" : "Ineligible (LCT limit)"}
                          </span>
                        </p>
                      </div>
                    </div>

                    {selectedVehicle.brand === "Aion" && selectedVehicle.model === "UT" && (
                      <div className="border border-sky-200 p-4 bg-sky-50/50 space-y-1.5 rounded-xl text-slate-800 font-sans">
                        <span className="text-[10px] uppercase text-sky-800 font-bold flex items-center gap-1.5">
                          ⚠️ SHOWROOM SERVICING DISCLAIMER (AION UT)
                        </span>
                        <p className="text-[11px] leading-relaxed">
                          GAC Aion's advertised <strong>$168 flat-rate capped-price logbook servicing</strong> applies <strong>exclusively</strong> to the larger AION Y Plus model. Dealer agreements do not offer any $168 service cap on the new <strong>AION UT model</strong>. The UT utilizes a Traditional Pay-As-You-Go service model where maintenance is paid at variable dealer workshop rates.
                        </p>
                      </div>
                    )}

                    {/* Features checklist tags */}
                    <div className="space-y-2">
                      <span className="text-[9px] uppercase font-mono-editorial text-slate-400 font-bold block">VI. Top Driver Technology Features</span>
                      <div className="flex flex-wrap gap-1">
                        {selectedVehicle.features.map((f, i) => (
                          <span key={i} className="text-[10px] bg-slate-100 text-[#1a1a1a] px-2 py-1 font-mono-editorial border border-slate-200 rounded-none">
                            • {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* VII. AI / EXPERT ADVISOR COMMENTARY */}
                    <div className="bg-amber-50/40 border border-amber-250 p-4 rounded-xl space-y-2 text-slate-800 font-sans mt-4">
                      <span className="text-[10px] uppercase text-amber-800 font-extrabold tracking-wider flex items-center gap-1.5">
                        <Sparkles size={13} className="text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                        ★ OFFICIAL EXPERT ADVISOR COMMENTARY
                      </span>
                      <p className="text-[11px] leading-relaxed italic text-slate-700">
                        {selectedVehicle.commentary || "No commentary registered for this model yet. Select dynamic attributes to auto-compile insights."}
                      </p>
                    </div>
                  </div>
                )}

                 {/* TAB 2: EDIT TAB COMPONENT FORM */}
                 {drawerTab === "edit" && (
                   <div className="space-y-4 font-mono-editorial text-xs animate-fadeIn">
                     
                     {/* Brand */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Brand Manufacturer</label>
                      <input
                        type="text"
                        value={selectedVehicle.brand}
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, brand: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] text-slate-900 bg-white"
                      />
                    </div>

                    {/* Model */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Model Designation</label>
                      <input
                        type="text"
                        value={selectedVehicle.model}
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, model: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] text-slate-900 bg-white"
                      />
                    </div>

                    {/* Trim */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Trim Level Specification</label>
                      <input
                        type="text"
                        value={selectedVehicle.trim}
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, trim: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] text-slate-900 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Price MSRP */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">MSRP ($ AUD)</label>
                        <input
                          type="number"
                          value={selectedVehicle.priceMSRP}
                          onChange={(e) => {
                            const msrp = parseInt(e.target.value) || 0;
                            handleSaveForm({ 
                              ...selectedVehicle, 
                              priceMSRP: msrp,
                              isLCTExempt: msrp < 89332,
                              isFBTExempt: msrp < 89332
                            });
                          }}
                          className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] font-mono text-slate-900 bg-white"
                        />
                      </div>

                      {/* Driveaway */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Driveaway Est ($)</label>
                        <input
                          type="number"
                          value={selectedVehicle.driveawayEst}
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, driveawayEst: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] font-mono text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Range */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">WLTP Range (km)</label>
                        <input
                          type="number"
                          value={selectedVehicle.rangeWLTP}
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, rangeWLTP: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] font-mono text-slate-900 bg-white"
                        />
                      </div>

                      {/* Battery Size */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Battery Size (kWh)</label>
                        <input
                          type="number"
                          value={selectedVehicle.batteryCapacity}
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, batteryCapacity: parseFloat(e.target.value) || 0 })}
                          className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] font-mono text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Drivetrain FWD/RWD/AWD */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Drivetrain</label>
                        <select
                          value={selectedVehicle.drivetrain || "RWD"}
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, drivetrain: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] text-slate-900 bg-white"
                        >
                          <option value="RWD">RWD</option>
                          <option value="FWD">FWD</option>
                          <option value="AWD">AWD</option>
                        </select>
                      </div>

                      {/* Fast charging mins */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">10-80% Charge (min)</label>
                        <input
                          type="number"
                          value={selectedVehicle.fastChargeTimeMins}
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, fastChargeTimeMins: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 border border-slate-200 rounded-none focus:outline-none focus:border-[#d97706] font-mono text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    {/* Sunroof */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Glass Sunroof</label>
                      <input
                        type="text"
                        value={selectedVehicle.sunroof || ""}
                        placeholder="e.g. Panoramic Fixed, Opening Glass Roof, None"
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, sunroof: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none-edit focus:outline-none focus:border-[#d97706] text-slate-900 bg-white"
                      />
                    </div>

                    {/* Rear compartment */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Rear Cargo Volume (Boot, Liters)</label>
                      <input
                        type="text"
                        value={selectedVehicle.rearCompartmentSize || ""}
                        placeholder="e.g. 400 Liters (Generous), 363L"
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, rearCompartmentSize: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none-edit focus:outline-none focus:border-[#d97706] text-slate-900 bg-white"
                      />
                    </div>

                    {/* Custom and and extra specifications input */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* Premium screen info */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Display Screen Info</label>
                        <input
                          type="text"
                          value={selectedVehicle.screenSize || ""}
                          placeholder="e.g. 15.4-inch Panel"
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, screenSize: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                        />
                      </div>

                      {/* Folding mirrors boolean */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Folding Mirrors</label>
                        <select
                          value={selectedVehicle.electricFoldingMirrors !== false ? "true" : "false"}
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, electricFoldingMirrors: e.target.value === "true" })}
                          className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                        >
                          <option value="true">Yes (Power ✓)</option>
                          <option value="false">No ✗</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Heated and cooling seats */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Seat Heating/Cooling</label>
                        <input
                          type="text"
                          value={selectedVehicle.heatedVentedSeats || ""}
                          placeholder="e.g. Heated & Vented Front"
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, heatedVentedSeats: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                        />
                      </div>

                      {/* Seat automatic adjustable */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[9px] font-bold">Seat Adjustments</label>
                        <input
                          type="text"
                          value={selectedVehicle.automatedSeats || ""}
                          placeholder="e.g. 12-way Power Front"
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, automatedSeats: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    {/* Finance specials */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Discount Finance Available</label>
                      <input
                        type="text"
                        value={selectedVehicle.discountFinance || ""}
                        placeholder="e.g. Yes (3.9% promotional), No"
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, discountFinance: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                      />
                    </div>

                    {/* Free Charger boolean */}
                    <div className="space-y-1">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Free Charger Included</label>
                      <select
                        value={selectedVehicle.freeCharger ? "true" : "false"}
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, freeCharger: e.target.value === "true" })}
                        className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                      >
                        <option value="true">Yes ✓</option>
                        <option value="false">No ✗</option>
                      </select>
                    </div>

                    {/* External Link */}
                    <div className="space-y-1 font-mono-editorial">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Dealer Sheet Hot Link (URL)</label>
                      <input
                        type="text"
                        value={selectedVehicle.hotLink || ""}
                        placeholder="e.g. https://www.tesla.com/en_au/model3"
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, hotLink: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                      />
                    </div>

                    {/* Image URL Link */}
                    <div className="space-y-1 font-mono-editorial">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Catalogue Image link (URL)</label>
                      <input
                        type="text"
                        value={selectedVehicle.imageUrl || ""}
                        placeholder="Catalogue image URL"
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, imageUrl: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                      />
                    </div>

                    {/* Facebook Group Link */}
                    <div className="space-y-1 font-mono-editorial">
                      <label className="text-slate-500 uppercase block text-[9px] font-bold">Owners Facebook Group (URL)</label>
                      <input
                        type="text"
                        value={selectedVehicle.facebookGroup || ""}
                        placeholder="Facebook group URL"
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, facebookGroup: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                      />
                    </div>

                    {/* Warranty Specifics Accordion Section */}
                    <div className="bg-slate-50 p-3.5 space-y-3.5 border border-dashed border-slate-200 font-mono-editorial">
                      <span className="text-[9.5px] font-mono uppercase text-[#d97706] tracking-wider block font-bold">Assistance & Warranty Protocols</span>
                      
                      {/* Car Warranty */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[8px] font-extrabold">General Car Warranty</label>
                        <input
                          type="text"
                          value={selectedVehicle.warrantyVehicle || ""}
                          placeholder="e.g. 7 Years / Unlimited km"
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, warrantyVehicle: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none bg-white text-slate-900"
                        />
                      </div>

                      {/* Battery Warranty */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[8px] font-extrabold">HV Battery State-Health Warranty</label>
                        <input
                          type="text"
                          value={selectedVehicle.warrantyBattery || ""}
                          placeholder="e.g. 8 Years / 160,000 km"
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, warrantyBattery: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none bg-white text-slate-900"
                        />
                      </div>

                      {/* Roadside Assistance */}
                      <div className="space-y-1">
                        <label className="text-slate-500 uppercase block text-[8px] font-extrabold">Roadside Assistance Terms</label>
                        <input
                          type="text"
                          value={selectedVehicle.roadsideAssist || ""}
                          placeholder="e.g. 7 Years Complimentary"
                          onChange={(e) => handleSaveForm({ ...selectedVehicle, roadsideAssist: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-none bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    {/* custom properties inputs */}
                    {columns.filter(c => c.category === "Custom").map(col => {
                      const v = (selectedVehicle as any)[col.key] || "";
                      return (
                        <div key={col.key} className="space-y-1">
                          <label className="text-[#d97706] uppercase block text-[9px] font-bold">Custom: {col.label}</label>
                          {col.type === "boolean" ? (
                            <select
                              value={v === true ? "true" : "false"}
                              onChange={(e) => handleSaveForm({ ...selectedVehicle, [col.key]: e.target.value === "true" })}
                              className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                            >
                              <option value="true">Yes ✓</option>
                              <option value="false">No ✗</option>
                            </select>
                          ) : (
                            <input
                              type={col.type === "number" ? "number" : "text"}
                              value={v}
                              onChange={(e) => {
                                let val: any = e.target.value;
                                if (col.type === "number") val = parseFloat(e.target.value) || 0;
                                handleSaveForm({ ...selectedVehicle, [col.key]: val });
                              }}
                              className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white"
                            />
                          )}
                        </div>
                      );
                    })}

                    {/* Expert Commentary Editor */}
                    <div className="space-y-1 font-mono-editorial mt-3">
                      <label className="text-[#d97706] uppercase block text-[9px] font-bold">Expert Commentary Insights</label>
                      <textarea
                        value={selectedVehicle.commentary || ""}
                        placeholder="Provide deep-dive commentary, design rationale, battery facts, and regional viability analysis..."
                        onChange={(e) => handleSaveForm({ ...selectedVehicle, commentary: e.target.value })}
                        rows={4}
                        className="w-full p-2 border border-slate-200 rounded-none text-slate-900 bg-white font-sans text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Sticky Action Box */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">Your selections will be saved as you browse.</span>
                <button
                  type="button"
                  onClick={() => setSelectedVehicleId(null)}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold uppercase tracking-wider rounded-xl transition cursor-pointer shadow-sm shadow-emerald-900/10"
                >
                  Apply & Close
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 5. ADD CUSTOM COLUMN MODAL PROMPT OVERLAY */}
      <AnimatePresence>
        {showAddColModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setShowAddColModal(false)} />
            <div className="bg-white border border-slate-200/85 p-6 w-full max-w-sm shrink-0 z-10 shadow-2xl rounded-2xl relative space-y-4 font-sans text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <span className="text-[9px] uppercase font-bold text-[#d97706] tracking-wider block">Add Custom Database Variable</span>
                <button type="button" onClick={() => setShowAddColModal(false)} className="text-slate-400 hover:text-slate-800 cursor-pointer"><X size={15} /></button>
              </div>
              <p className="text-[11px] text-slate-500 leading-normal">
                Register a brand new column (e.g. "Towing Power", "Safety Stars", or "Warranty Years") across all standard and custom EV row elements.
              </p>
              
              {/* Field Label */}
              <div className="space-y-1">
                <label className="text-slate-500 font-bold block uppercase text-[8px]">Variable Header Name</label>
                <input
                  type="text"
                  value={newColLabel}
                  onChange={(e) => setNewColLabel(e.target.value)}
                  placeholder="e.g. Warranty Period"
                  className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#d97706]"
                  autoFocus
                />
              </div>

              {/* Field Type */}
              <div className="space-y-1">
                <label className="text-slate-500 font-bold block uppercase text-[8px]">Data Entry Model Type</label>
                <select
                  value={newColType}
                  onChange={(e) => setNewColType(e.target.value as any)}
                  className="w-full bg-white p-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#d97706]"
                >
                  <option value="text">Alphanumeric Text (Word/phrase)</option>
                  <option value="number">Numeric Decimal (Quantity)</option>
                  <option value="boolean">Logical Switch (Yes / No)</option>
                </select>
              </div>

              {/* CTAs */}
              <div className="flex gap-2 pt-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddColModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl font-bold uppercase text-[10px] tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddColumn}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold uppercase text-[10px] tracking-wider cursor-pointer shadow-sm shadow-emerald-900/10"
                >
                  Create Column
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. ADD REGISTER NEW EV VEHICLE FORM MODAL */}
      <AnimatePresence>
        {showAddCarModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setShowAddCarModal(false)} />
            <div className="bg-white border border-slate-200/85 p-6 w-full max-w-lg shrink-0 z-10 shadow-2xl rounded-2xl relative space-y-4 font-sans text-xs max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <span className="text-[9px] uppercase font-bold text-[#d97706] tracking-wider block">Register New EV Model Row</span>
                <button type="button" onClick={() => setShowAddCarModal(false)} className="text-slate-400 hover:text-slate-800 cursor-pointer"><X size={15} /></button>
              </div>
              <p className="text-[11px] text-slate-500 leading-normal">
                Register a brand-new electric vehicle model into the dynamic datasheet registry to compare it against the prebuilt portfolio.
              </p>

              <div className="grid grid-cols-2 gap-3.5">
                {/* Brand */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Brand Manufacturer *</label>
                  <input
                    type="text"
                    value={newCar.brand}
                    onChange={(e) => setNewCar({ ...newCar, brand: e.target.value })}
                    placeholder="e.g. GWM"
                    className="w-full p-2 border border-slate-200 rounded-none text-xs focus:outline-none focus:border-[#d97706]"
                  />
                </div>

                {/* Model */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Model Designation *</label>
                  <input
                    type="text"
                    value={newCar.model}
                    onChange={(e) => setNewCar({ ...newCar, model: e.target.value })}
                    placeholder="e.g. Ora"
                    className="w-full p-2 border border-slate-200 rounded-none text-xs focus:outline-none focus:border-[#d97706]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {/* Trim */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Trim Level Variant</label>
                  <input
                    type="text"
                    value={newCar.trim}
                    onChange={(e) => setNewCar({ ...newCar, trim: e.target.value })}
                    placeholder="e.g. Standard Range"
                    className="w-full p-2 border border-slate-200 rounded-none text-xs"
                  />
                </div>

                {/* Body Type */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Body Architecture</label>
                  <select
                    value={newCar.bodyType}
                    onChange={(e) => setNewCar({ ...newCar, bodyType: e.target.value as any })}
                    className="w-full bg-white p-2 border border-slate-200 rounded-none text-xs focus:outline-none focus:border-[#d97706]"
                  >
                    <option value="Hatchback">Hatchback</option>
                    <option value="Sedan">Sedan</option>
                    <option value="Compact SUV">Compact SUV</option>
                    <option value="Medium SUV">Medium SUV</option>
                    <option value="Large SUV">Large SUV</option>
                    <option value="Performance">Performance</option>
                    <option value="Van">Van</option>
                    <option value="Ute / Truck">Ute / Truck</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {/* List MSRP */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">List MSRP ($ AUD) *</label>
                  <input
                    type="number"
                    value={newCar.priceMSRP}
                    onChange={(e) => setNewCar({ ...newCar, priceMSRP: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 border border-slate-200 rounded-none font-mono"
                  />
                </div>

                {/* Driveaway Est */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Driveaway {selectedState === "VIC" ? "Victoria" : selectedState} ($ AUD) *</label>
                  <input
                    type="number"
                    value={newCar.driveawayEst}
                    onChange={(e) => setNewCar({ ...newCar, driveawayEst: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 border border-slate-200 rounded-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {/* WLTP Driving Range (km) */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">WLTP Driving Range (km)</label>
                  <input
                    type="number"
                    value={newCar.rangeWLTP}
                    onChange={(e) => setNewCar({ ...newCar, rangeWLTP: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 border border-slate-200 rounded-none font-mono"
                  />
                </div>

                {/* Battery Dimensions Capacity  */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Battery capacity (kWh)</label>
                  <input
                    type="number"
                    value={newCar.batteryCapacity}
                    onChange={(e) => setNewCar({ ...newCar, batteryCapacity: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 border border-slate-200 rounded-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {/* Drivetrain FWD/RWD/AWD */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">Drivetrain Platform</label>
                  <select
                    value={newCar.drivetrain || "RWD"}
                    onChange={(e) => setNewCar({ ...newCar, drivetrain: e.target.value as any })}
                    className="w-full bg-white p-2 border border-slate-200 rounded-none text-xs focus:outline-none"
                  >
                    <option value="RWD">RWD (Rear-Wheel Drive)</option>
                    <option value="FWD">FWD (Front-Wheel Drive)</option>
                    <option value="AWD">AWD (All-Wheel Drive)</option>
                  </select>
                </div>

                {/* Fast charge duration */}
                <div className="space-y-1">
                  <label className="text-slate-500 block uppercase font-bold text-[8px]">10-80% DC Charging Speed (min)</label>
                  <input
                    type="number"
                    value={newCar.fastChargeTimeMins}
                    onChange={(e) => setNewCar({ ...newCar, fastChargeTimeMins: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 border border-slate-200 rounded-none font-mono"
                  />
                </div>
              </div>

              {/* Core Comfort variables inputs */}
              <div className="bg-slate-50 p-3 space-y-3 rounded-none border border-slate-200/60">
                <span className="text-[8px] font-mono-editorial text-[#d97706] font-bold block uppercase tracking-wider">Key Cabin comfort Specification settings</span>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Sunroof */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Sunroof Option</label>
                    <input
                      type="text"
                      value={newCar.sunroof}
                      onChange={(e) => setNewCar({ ...newCar, sunroof: e.target.value })}
                      placeholder="e.g. Panoramic Glass"
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                    />
                  </div>

                  {/* Rear Cargo sizes */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Boot Space Size</label>
                    <input
                      type="text"
                      value={newCar.rearCompartmentSize}
                      onChange={(e) => setNewCar({ ...newCar, rearCompartmentSize: e.target.value })}
                      placeholder="e.g. 400 Liters"
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Screen info size */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Center Screen Display Info</label>
                    <input
                      type="text"
                      value={newCar.screenSize}
                      onChange={(e) => setNewCar({ ...newCar, screenSize: e.target.value })}
                      placeholder="e.g. 14.6-inch Curved"
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                    />
                  </div>

                  {/* Folding mirrors bool */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Folding Mirrors</label>
                    <select
                      value={newCar.electricFoldingMirrors !== false ? "true" : "false"}
                      onChange={(e) => setNewCar({ ...newCar, electricFoldingMirrors: e.target.value === "true" })}
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px] bg-white text-xs"
                    >
                      <option value="true">Yes ✓</option>
                      <option value="false">No ✗</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Heated seats */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Heating / Cooling Seats</label>
                    <input
                      type="text"
                      value={newCar.heatedVentedSeats}
                      onChange={(e) => setNewCar({ ...newCar, heatedVentedSeats: e.target.value })}
                      placeholder="e.g. Heated & Vented"
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                    />
                  </div>

                  {/* Automated electric seats adjustment */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Automated Seat Adjust</label>
                    <input
                      type="text"
                      value={newCar.automatedSeats}
                      onChange={(e) => setNewCar({ ...newCar, automatedSeats: e.target.value })}
                      placeholder="e.g. 8-way Power"
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Finance availability string */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Promo Finance Available</label>
                    <input
                      type="text"
                      value={newCar.discountFinance}
                      onChange={(e) => setNewCar({ ...newCar, discountFinance: e.target.value })}
                      placeholder="No / Yes (Promo)"
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                    />
                  </div>

                  {/* Free Wallbox charger */}
                  <div className="space-y-1 bg-white p-2 border border-slate-200">
                    <label className="text-slate-400 block text-[8px] uppercase">Free Home Wallbox Included</label>
                    <select
                      value={newCar.freeCharger ? "true" : "false"}
                      onChange={(e) => setNewCar({ ...newCar, freeCharger: e.target.value === "true" })}
                      className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px] bg-white text-xs"
                    >
                      <option value="true">Yes ✓</option>
                      <option value="false">No ✗</option>
                    </select>
                  </div>
                </div>

                {/* Hot link info for dealer sheet */}
                <div className="space-y-1 bg-white p-2 border border-slate-200">
                  <label className="text-slate-400 block text-[8px] uppercase">Dealer Specs sheet web layout link (URL)</label>
                  <input
                    type="text"
                    value={newCar.hotLink}
                    onChange={(e) => setNewCar({ ...newCar, hotLink: e.target.value })}
                    placeholder="https://brand.au/model"
                    className="w-full border-b border-slate-200 focus:outline-none p-1 text-[11px]"
                  />
                </div>
              </div>

              {/* CTAs */}
              <div className="flex gap-2 pt-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddCarModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-750 hover:bg-slate-50 rounded-xl font-bold uppercase text-[10px] tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddVehicle}
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold uppercase text-[10px] tracking-wider cursor-pointer shadow-sm shadow-emerald-900/10"
                >
                  Register Vehicle
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. DYNAMIC SPREADSHEET / GOOGLE SHEETS PORTAL DIALOG */}
      <AnimatePresence>
        {showUploadModal && (
          <DataImporter 
            existingCatalog={catalog}
            onClose={() => setShowUploadModal(false)}
            onImport={(importedVehicles, replace, extraColumns) => {
              if (replace) {
                setCatalog(importedVehicles);
              } else {
                setCatalog(prev => {
                  const existingIds = new Set(prev.map(ev => ev.id));
                  const uniqImported = importedVehicles.filter(ev => !existingIds.has(ev.id));
                  return [...uniqImported, ...prev];
                });
              }

              // Automatically incorporate any imported custom columns or inactive standard ones
              setColumns(prev => {
                const nextCols = [...prev];
                const existingKeys = new Set(prev.map(c => c.key));

                // 1. Incorporate custom columns passed from spreadsheet headers
                if (extraColumns) {
                  extraColumns.forEach(c => {
                    if (!existingKeys.has(c.key)) {
                      nextCols.push(c);
                      existingKeys.add(c.key);
                    }
                  });
                }

                // 2. Scan and auto-mount standard fields if they are populated in the imported dataset
                const standardKeyMetadata: Record<string, { label: string; type: "text" | "number" | "boolean"; category: "Basic" | "Financial" | "Powertrain" | "Cabin" | "Custom" }> = {
                  efficiencyWhKm: { label: "Efficiency (Wh/km)", type: "number", category: "Powertrain" },
                  seats: { label: "Seating", type: "number", category: "Cabin" },
                  marketStatus: { label: "Market Status", type: "text", category: "Basic" },
                  towingCapacity: { label: "Towing Capacity", type: "text", category: "Powertrain" },
                  affiliateLink: { label: "Affiliate Link", type: "text", category: "Financial" },
                  commissionRate: { label: "Commission Rate", type: "text", category: "Financial" },
                  leadGenPartner: { label: "Lead Partner", type: "text", category: "Financial" },
                  testDriveCtaUrl: { label: "Test Drive CTA", type: "text", category: "Financial" },
                  financeCtaUrl: { label: "Finance CTA", type: "text", category: "Financial" },
                  insurancePartner: { label: "Insurance Partner", type: "text", category: "Financial" },
                  chargingPartner: { label: "Charging Partner", type: "text", category: "Financial" },
                  evScore: { label: "EV Score (1-10)", type: "number", category: "Basic" },
                  valueScore: { label: "Value Score (1-10)", type: "number", category: "Financial" },
                  rangeScore: { label: "Range Score (1-10)", type: "number", category: "Powertrain" },
                  chargingScore: { label: "Charging/Speed Score (1-10)", type: "number", category: "Powertrain" },
                  comfortScore: { label: "Comfort Score (1-10)", type: "number", category: "Cabin" },
                  lastVerified: { label: "Last Verified", type: "text", category: "Basic" }
                };

                Object.entries(standardKeyMetadata).forEach(([key, meta]) => {
                  if (!existingKeys.has(key)) {
                    const hasDataVal = importedVehicles.some(ev => (ev as any)[key] !== undefined && (ev as any)[key] !== null && (ev as any)[key] !== "" && (ev as any)[key] !== 0);
                    if (hasDataVal) {
                      nextCols.push({
                        key,
                        label: meta.label,
                        type: meta.type,
                        category: meta.category
                      });
                      existingKeys.add(key);
                    }
                  }
                });

                return nextCols;
              });
            }}
          />
        )}
      </AnimatePresence>

      {/* 8. IPAD IMAGE / DIRECTORY INGESTOR MODAL */}
      <AnimatePresence>
        {showImageIngestorModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <Image size={18} className="text-emerald-400" />
                  <span className="font-sans font-bold text-sm tracking-tight uppercase">📷 iPad Local Image Uploader</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowImageIngestorModal(false)}
                  className="text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Informational Guidelines / iPad Sourcing Splicer */}
              <div className="bg-amber-50 border-b border-amber-100 p-4 shrink-0 text-[11px] text-amber-950 leading-relaxed font-sans">
                <div className="flex gap-2">
                  <span className="text-base select-none">💡</span>
                  <div>
                    <strong>iPad Sourcing Guide:</strong> iPadOS supports full directory upload! Tap <strong>Select Image Directory</strong> to upload an entire folder containing vehicle images, or tap <strong>Select Multiple Files</strong> to pick photos directly from your Camera Roll or local storage. Filenames (e.g., <code>atto3.jpg</code>, <code>byd_seal.png</code>, <code>modely.jpg</code>) are automatically parsed to auto-match catalog vehicles!
                  </div>
                </div>
              </div>

              {/* Upload Dropzones */}
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Select Multiple Files */}
                  <div className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 bg-emerald-50/20 hover:bg-emerald-50/45 p-6 rounded-xl text-center space-y-2 cursor-pointer transition relative group">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="flex justify-center group-hover:scale-105 transition"><Image className="text-emerald-600" size={32} /></div>
                    <p className="text-xs font-bold text-slate-800">Select Multiple Photos</p>
                    <p className="text-[10px] text-slate-500">Pick from iPad Photo Library or Files app</p>
                  </div>
                  
                  {/* Select Directory */}
                  <div className="border-2 border-dashed border-sky-300 hover:border-sky-400 bg-sky-50/20 hover:bg-sky-50/45 p-6 rounded-xl text-center space-y-2 cursor-pointer transition relative group">
                    <input
                      type="file"
                      multiple
                      // @ts-ignore - directory attributes for folder uploads
                      webkitdirectory=""
                      directory=""
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="flex justify-center group-hover:scale-105 transition"><Upload className="text-sky-600" size={32} /></div>
                    <p className="text-xs font-bold text-slate-800">Select Image Directory</p>
                    <p className="text-[10px] text-slate-500">Upload an entire folder of photos (Safari & iPadOS supported)</p>
                  </div>
                </div>

                {isProcessingImages && (
                  <div className="py-6 flex items-center justify-center gap-2 bg-slate-50 border border-slate-200 rounded-lg shrink-0">
                    <RefreshCw className="animate-spin text-emerald-600" size={16} />
                    <span className="text-xs text-slate-600 font-medium">Downsizing & compressing assets in memory... Perfect for local storage!</span>
                  </div>
                )}

                {/* List of processed images */}
                {uploadedImages.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                      <span className="text-xs font-bold text-slate-800">{uploadedImages.length} Uploaded Assets</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleBatchMapAll}
                          className="flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 transition rounded-none cursor-pointer"
                        >
                          <Sparkles size={11} /> Batch Map Connected ({uploadedImages.filter(x => x.matchedEvId && x.status !== "saved").length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setUploadedImages([])}
                          className="text-[#991b1b] hover:bg-red-50 text-[10px] font-bold uppercase tracking-wider px-2 py-1.5 transition rounded-none cursor-pointer"
                        >
                          Clear List
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 max-h-[30vh] overflow-y-auto border border-slate-100 rounded-lg">
                      {uploadedImages.map((item) => {
                        const isSaved = item.status === "saved";
                        return (
                          <div key={item.id} className="p-3 bg-[#fafafa]/60 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <img 
                                src={item.dataUrl} 
                                alt={item.name} 
                                className="w-12 h-9 object-cover rounded shadow-sm border border-slate-200 shrink-0 bg-slate-300"
                              />
                              <div className="min-w-0 select-none">
                                <span className="block text-xs font-bold text-slate-800 truncate" title={item.name}>{item.name}</span>
                                <span className="block text-[9.5px] text-slate-500 font-mono mt-0.5">{(item.size / 1024).toFixed(0)} KB • Compressed jpeg</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {/* EV Map Selector */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-400 font-semibold select-none">Assign to:</span>
                                <select
                                  disabled={isSaved}
                                  value={item.matchedEvId}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setUploadedImages(prev => prev.map(x => x.id === item.id ? { ...x, matchedEvId: val } : x));
                                  }}
                                  className="text-xs border border-slate-200 bg-white rounded p-1 max-w-[170px] font-medium"
                                >
                                  <option value="">-- Unassigned --</option>
                                  {catalog.map(car => (
                                    <option key={car.id} value={car.id}>{car.brand} {car.model} {car.trim ? `(${car.trim})` : ""}</option>
                                  ))}
                                </select>
                              </div>

                              {/* Action Trigger */}
                              {isSaved ? (
                                <span className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 font-sans">
                                  ✓ Converted
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!item.matchedEvId}
                                  onClick={() => handleMapAndSaveImage(item.id, item.matchedEvId)}
                                  className={`px-3 py-1 flex items-center gap-1 text-[10px] font-bold uppercase cursor-pointer rounded-none tracking-wider transition ${item.matchedEvId ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"}`}
                                >
                                  Link Image
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400 border border-slate-100 rounded-lg">
                    <span className="text-4xl select-none block mb-2">📸</span>
                    <span className="text-xs font-semibold block text-slate-700 select-none">No custom images active in this queue.</span>
                    <span className="text-[10px] block mt-1 select-none">Select files or directories above to populate this panel.</span>
                  </div>
                )}
              </div>

              {/* Modal Footer Controls */}
              <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={handleClearImageCache}
                  className="text-slate-500 hover:text-red-700 text-xs font-bold uppercase flex items-center gap-1 border border-slate-200 hover:border-red-200 px-3 py-1.5 transition bg-white cursor-pointer"
                >
                  <Trash2 size={13} /> Reset Image Cache
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImageIngestorModal(false)}
                    className="border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold uppercase px-4 py-2 transition tracking-wider rounded-none cursor-pointer"
                  >
                    Close Uploader
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


    </div>
  );
}



