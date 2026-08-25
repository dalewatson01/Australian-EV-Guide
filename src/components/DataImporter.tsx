import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { EV } from "../types";
import { 
  Upload, 
  FileSpreadsheet, 
  Download, 
  Link2, 
  Check, 
  X, 
  ChevronRight, 
  AlertCircle, 
  ArrowRight, 
  Play, 
  HelpCircle, 
  FileText, 
  RefreshCw, 
  Plus 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ColumnDef } from "./SpecificationsMatrix";

interface DataImporterProps {
  onImport: (importedVehicles: EV[], replace: boolean, extraColumns?: ColumnDef[]) => void;
  onClose: () => void;
  existingCatalog: EV[];
}

// Synonyms to map user headers to EV structure
const HEADER_SYNONYMS: Record<string, string[]> = {
  brand: ["brand", "make", "manufacturer", "brand name", "car brand", "maker"],
  model: ["model", "vehicle model", "model name"],
  trim: ["trim", "grade", "version", "spec", "specification", "trim level", "badge"],
  priceMSRP: ["pricemsrp", "msrp", "price", "retail price", "msrp aud", "price msrp", "price (aud)", "msrp ($)", "retail", "msrp aud", "price msrp $ aud"],
  driveawayEst: ["driveawayest", "driveaway", "estimated driveaway", "driveaway price", "driveaway est", "driveaway (vic)", "drive away", "estimated driveaway price", "driveaway est aud"],
  rangeWLTP: ["rangewltp", "range", "wltp range", "wltp", "driving range", "range (km)", "wltp range (km)", "wltp range km"],
  batteryCapacity: ["batterycapacity", "battery", "battery size", "kwh", "battery capacity", "capacity (kwh)", "battery (kwh)", "battery kwh"],
  bodyType: ["bodytype", "body type", "body", "style", "body style", "type", "body architecture"],
  fastChargeTimeMins: ["fastchargetimemins", "charge time", "fast charge", "charging time", "fast charge mins", "dc charge", "dc charge time", "charge time (10-80% min)", "time to charge", "time to charge mins"],
  features: ["features", "equipment", "standard features", "key features", "features list"],
  pros: ["pros", "advantages", "positives", "pro", "advantages list"],
  cons: ["cons", "disadvantages", "negatives", "con", "disadvantages list"],
  imageUrl: ["imageurl", "image", "photo", "image link", "picture", "imageUrl", "img", "image link", "image url"],
  drivetrain: ["drivetrain", "drive", "drive type", "wheels driven", "drive type"],
  screenSize: ["screensize", "screen", "display", "screen size", "tablet size", "screen info", "screen", "display screen info", "center screen display info"],
  sunroof: ["sunroof", "roof", "glass roof", "glass sunroof", "sunroof option"],
  discountFinance: ["discountfinance", "finance discount", "promo finance", "discount finance", "finance offer", "promo finance available", "discount finance available"],
  freeCharger: ["freecharger", "charger included", "free charger", "home charger", "free charger?", "free home wallbox included", "free wall charger"],
  rearCompartmentSize: ["rearcompartmentsize", "boot", "cargo", "boot capacity", "boot size", "rear compartment", "boot compartment", "boot space", "boot space size", "rear cargo volume"],
  electricFoldingMirrors: ["electricfoldingmirrors", "folding mirrors", "mirrors", "folding side mirrors", "electric folding mirrors"],
  heatedVentedSeats: ["heatedventedseats", "heated seats", "seats heating", "ventilated seats", "heating/cooling seats", "ventilated/heated seats", "heated/cooling seats", "heating / cooling seats"],
  automatedSeats: ["automatedseats", "power seats", "seat adjust", "driver seat adjust", "automated seats", "seat adjustment", "automated seat adjust", "seat adjustments"],
  hotLink: ["hotlink", "link", "website", "url", "portal", "website link", "official website", "dealer specs sheet web layout link"],
  warrantyVehicle: ["warrantyvehicle", "vehicle warranty", "car warranty", "warranty vehicle", "general car warranty"],
  warrantyBattery: ["warrantybattery", "battery warranty", "hv battery warranty", "warranty battery", "hv battery state health warranty"],
  roadsideAssist: ["roadsideassist", "roadside assistance", "roadside assist", "roadside", "roadside assistance terms"],
  facebookGroup: ["facebookgroup", "facebook link", "facebook group", "facebook", "fb page", "fb group", "owners facebook group"],
  
  // New columns requested / added in specifications matrix
  efficiencyWhKm: ["efficiencywhkm", "efficiency", "efficiency (wh/km)", "energy consumption", "wh/km", "efficiency wh/km"],
  seats: ["seats", "seating capacity", "seating", "passengers"],
  marketStatus: ["marketstatus", "status", "market status", "availability"],
  towingCapacity: ["towingcapacity", "towing", "towing capacity", "tow capacity"],
  affiliateLink: ["affiliatelink", "affiliate", "referral link", "partner link"],
  commissionRate: ["commissionrate", "commission", "rate"],
  leadGenPartner: ["leadgenpartner", "lead partner", "leads referrer"],
  testDriveCtaUrl: ["testdrivectaurl", "test drive", "test drive link", "test drive cta url"],
  financeCtaUrl: ["financectaurl", "finance link", "finance cta url"],
  insurancePartner: ["insurancepartner", "insurance", "insurance partner"],
  chargingPartner: ["chargingpartner", "charger partner", "charging partner"],
  evScore: ["evscore", "ev score", "ev score (1-10)", "overall score"],
  valueScore: ["valuescore", "value score", "value score (1-10)"],
  rangeScore: ["rangescore", "range score", "range score (1-10)"],
  chargingScore: ["chargingscore", "charging score", "charging score (1-10)"],
  comfortScore: ["comfortscore", "comfort score", "comfort score (1-10)"],
  lastVerified: ["lastverified", "verified date", "last data verified", "last verified"]
};

// Help helper to get default key labels
const KEY_LABELS: Record<string, string> = {
  brand: "Brand / Make",
  model: "Model Name",
  trim: "Trim / Badge",
  priceMSRP: "MSRP Price ($)",
  driveawayEst: "Driveaway Price ($)",
  rangeWLTP: "WLTP Range (km)",
  batteryCapacity: "Battery (kWh)",
  bodyType: "Body Type",
  fastChargeTimeMins: "Charge Time (mins)",
  features: "Features (Comma list)",
  pros: "Pros (Comma list)",
  cons: "Cons (Comma list)",
  imageUrl: "Image Link URL",
  drivetrain: "Drivetrain (RWD/FWD/AWD)",
  screenSize: "Screen Details",
  sunroof: "Sunroof",
  discountFinance: "Discount Finance",
  freeCharger: "Free Charger (Y/N)",
  rearCompartmentSize: "Boot Space",
  electricFoldingMirrors: "Folding Mirrors (Y/N)",
  heatedVentedSeats: "Heated Seats",
  automatedSeats: "Seat Adjust",
  hotLink: "Website Link",
  warrantyVehicle: "Car Warranty",
  warrantyBattery: "HV Battery Warranty",
  roadsideAssist: "Roadside Assist",
  facebookGroup: "Facebook Group Link",
  
  // New
  efficiencyWhKm: "Efficiency (Wh/km)",
  seats: "Seating Capacity",
  marketStatus: "Market Status",
  towingCapacity: "Towing Capacity",
  affiliateLink: "Affiliate Link",
  commissionRate: "Commission Rate",
  leadGenPartner: "Lead Gen Partner",
  testDriveCtaUrl: "Test Drive CTA URL",
  financeCtaUrl: "Finance CTA URL",
  insurancePartner: "Insurance Partner",
  chargingPartner: "Charging Partner",
  evScore: "Overall EV Score (1-10)",
  valueScore: "Value Score (1-10)",
  rangeScore: "Range Score (1-10)",
  chargingScore: "Charging Score (1-10)",
  comfortScore: "Comfort Score (1-10)",
  lastVerified: "Last Verified"
};

export default function DataImporter({ onImport, onClose, existingCatalog }: DataImporterProps) {
  const [activeTab, setActiveTab] = useState<"file" | "link" | "paste">("file");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // URL and Raw Paste states
  const [sheetUrl, setSheetUrl] = useState("");
  const [rawCsvPaste, setRawCsvPaste] = useState("");
  
  // Parsed content output
  const [parsedData, setParsedData] = useState<{
    headers: string[];
    rows: any[][];
    mapping: Record<number, string>; // colIdx -> systemKey or 'custom' or 'ignore'
  } | null>(null);
  
  const [isReplace, setIsReplace] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Smart Sync & Database Merge states
  const [reviewMode, setReviewMode] = useState<boolean>(false);
  const [newModelsToImport, setNewModelsToImport] = useState<EV[]>([]);
  const [updateComparisons, setUpdateComparisons] = useState<Array<{
    existing: EV;
    imported: EV;
    changes: Array<{
      field: string;
      label: string;
      oldVal: any;
      newVal: any;
    }>;
    accepted: boolean;
  }>>([]);
  const [ignoredExistingCount, setIgnoredExistingCount] = useState<number>(0);
  const [discoveredExtraColumns, setDiscoveredExtraColumns] = useState<ColumnDef[]>([]);

  // Parse Raw 2D Array data of headers and rows
  const processRawGrid = (grid: any[][]) => {
    setErrorMsg(null);
    if (!grid || grid.length === 0) {
      setErrorMsg("The spreadsheet contains no data rows.");
      return;
    }

    // Clean headers row 
    const originalHeaders = grid[0].map(h => String(h || "").trim());
    const dataRows = grid.slice(1).filter(row => row && row.some(cell => cell !== null && cell !== ""));

    if (dataRows.length === 0) {
      setErrorMsg("Found column headers but no vehicle entry rows.");
      return;
    }

    // Attempt auto mapping (columnIndex -> systemKey or 'custom' or 'ignore')
    const mapping: Record<number, string> = {};
    
    for (let i = 0; i < originalHeaders.length; i++) {
      const headerText = originalHeaders[i];
      const cleanHeader = headerText.toLowerCase().replace(/[^a-z0-9]/g, "");
      
      let matchedKey: string | null = null;
      for (const [key, synonyms] of Object.entries(HEADER_SYNONYMS)) {
        if (synonyms.some(syn => syn.toLowerCase().replace(/[^a-z0-9]/g, "") === cleanHeader)) {
          matchedKey = key;
          break;
        }
      }
      
      if (matchedKey) {
        mapping[i] = matchedKey;
      } else {
        // Automatically default unrecognized columns to "custom" so they are kept!
        mapping[i] = "custom";
      }
    }

    setParsedData({
      headers: originalHeaders,
      rows: dataRows,
      mapping
    });
  };

  // 1. File upload handler (FileReader)
  const handleFileUpload = (file: File) => {
    setLoading(true);
    setErrorMsg(null);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const bstr = e.target?.result;
        if (!bstr) throw new Error("Could not read file data.");
        
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        
        // Convert to array of arrays to support custom synonyms search and mapping
        const grid = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1 });
        processRawGrid(grid);
      } catch (err: any) {
        console.error(err);
        setErrorMsg(`Failed to parse Excel/CSV: ${err.message || "Invalid file content."}`);
      } finally {
        setLoading(false);
      }
    };
    
    reader.onerror = () => {
      setErrorMsg("FileReader error encountered.");
      setLoading(false);
    };

    reader.readAsBinaryString(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // 2. Fetch from Google Sheets URL
  const handleFetchGSheet = async () => {
    if (!sheetUrl) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      // Use our server-side proxy
      const response = await fetch(`/api/fetch-gsheet?url=${encodeURIComponent(sheetUrl)}`);
      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with ${response.status}`);
      }

      const csvText = await response.text();
      // Read CSV with XLSX
      const wb = XLSX.read(csvText, { type: "string" });
      const wsName = wb.SheetNames[0];
      const ws = wb.Sheets[wsName];
      const grid = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1 });
      
      processRawGrid(grid);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Google Sheet Import Failed: ${err.message || "Please make sure the link is shared as 'Anyone with the link can view'."}`);
    } finally {
      setLoading(false);
    }
  };

  // 3. Raw Text Paste Parser
  const handlePasteParse = () => {
    if (!rawCsvPaste) return;
    setErrorMsg(null);
    try {
      const wb = XLSX.read(rawCsvPaste, { type: "string" });
      const wsName = wb.SheetNames[0];
      const ws = wb.Sheets[wsName];
      const grid = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1 });
      processRawGrid(grid);
    } catch (err: any) {
      setErrorMsg(`Failed parsing raw pasted text: ${err.message}`);
    }
  };

  // Generate and download a sample excel template
  const handleDownloadTemplate = () => {
    const tableHeaders = [
      "Brand", "Model", "Trim", "Price MSRP", "Driveaway Est", "Range WLTP", 
      "Battery Capacity", "Body Type", "Fast Charge Time Mins", "Drivetrain", 
      "Screen Size", "Sunroof", "Discount Finance", "Free Charger", 
      "Rear Compartment Size", "Electric Folding Mirrors", "Heated Vented Seats", 
      "Automated Seats", "Website Link", "Features", "Pros", "Cons", "Image Url"
    ];
    
    const sampleRows = [
      [
        "Tesla", "Model Y", "Rear-Wheel Drive", "60900", "63900", "455", 
        "60", "Medium SUV", "25", "RWD", "15-inch center control screen", 
        "Panoramic glass roof", "No", "FALSE", "854 Liters", "TRUE", 
        "Heated Front", "Power Adjust", "https://tesla.com", 
        "Supercharger access, HEPA cabin filter, Autopilot basic",
        "Ample utility space, Industry leading software", "Firmer ride over bumps, Turning radius"
      ],
      [
        "BYD", "Sealion 6", "Dynamic FWD", "48990", "50900", "80", 
        "18.3", "Medium SUV", "35", "FWD", "15.6-inch center screen", 
        "Sunroof", "No", "TRUE", "570 Liters", "TRUE", 
        "Heated and Ventilated Front", "Power Adjust", "https://bydauto.com.au",
        "Dual-wireless fast chargers, Head-up Display, DM-i plug-in powertrain",
        "Tremendous hybrid fuel capability, Plush interior materials", "Slower 18kW DC charging, Body roll"
      ]
    ];

    const ws = XLSX.utils.aoa_to_sheet([tableHeaders, ...sampleRows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Australian EV Template");
    XLSX.writeFile(wb, "australian_ev_import_template.xlsx");
  };

  // Reusable row parser to convert Excel/CSV raw rows to EV structures
  const parseRowsToEVs = (): { importedEVs: EV[]; dynamicNewColumns: ColumnDef[] } => {
    if (!parsedData) return { importedEVs: [], dynamicNewColumns: [] };
    const { rows, mapping, headers } = parsedData;
    const dynamicNewColumns: ColumnDef[] = [];
    
    // Determine columns that the user mapped (both custom and standard)
    Object.entries(mapping).forEach(([colIdxStr, rawTarget]) => {
      const colIdx = parseInt(colIdxStr);
      const target = rawTarget as string;
      if (target === "ignore") return;
      
      const header = headers[colIdx];
      
      if (target === "custom") {
        const safeKey = "custom_" + header.toLowerCase().replace(/[^a-z0-9]/g, "_");
        
        dynamicNewColumns.push({
          key: safeKey,
          label: header,
          type: "text",
          category: "Custom"
        });
      } else {
        // Standard mapped column! Find label, type and category for safe column addition.
        const label = KEY_LABELS[target] || header;
        let colType: "text" | "number" | "boolean" | "select" = "text";
        
        if (["priceMSRP", "driveawayEst", "rangeWLTP", "batteryCapacity", "fastChargeTimeMins", "efficiencyWhKm", "seats", "evScore", "valueScore", "rangeScore", "chargingScore", "comfortScore"].includes(target)) {
          colType = "number";
        } else if (["freeCharger", "electricFoldingMirrors"].includes(target)) {
          colType = "boolean";
        } else if (["drivetrain"].includes(target)) {
          colType = "select";
        }
        
        let colCat: "Basic" | "Financial" | "Powertrain" | "Cabin" | "Custom" = "Basic";
        if (["priceMSRP", "driveawayEst", "discountFinance", "freeCharger", "affiliateLink", "commissionRate", "leadGenPartner", "testDriveCtaUrl", "financeCtaUrl", "insurancePartner", "chargingPartner", "valueScore"].includes(target)) {
          colCat = "Financial";
        } else if (["rangeWLTP", "batteryCapacity", "drivetrain", "fastChargeTimeMins", "efficiencyWhKm", "towingCapacity", "rangeScore", "chargingScore"].includes(target)) {
          colCat = "Powertrain";
        } else if (["sunroof", "rearCompartmentSize", "screenSize", "electricFoldingMirrors", "heatedVentedSeats", "automatedSeats", "seats", "comfortScore"].includes(target)) {
          colCat = "Cabin";
        }
        
        dynamicNewColumns.push({
          key: target,
          label,
          type: colType,
          category: colCat,
          ...(target === "drivetrain" ? { options: ["FWD", "RWD", "AWD"] } : {})
        });
      }
    });

    const importedEVs: EV[] = rows.map((row, rowIdx) => {
      // Helper to find a cell value for a particular key based on mapping
      const getVal = (key: string): any => {
        const colIdxStr = Object.keys(mapping).find(idx => mapping[parseInt(idx)] === key);
        if (colIdxStr === undefined) return undefined;
        const colIdx = parseInt(colIdxStr);
        if (colIdx >= row.length) return undefined;
        return row[colIdx];
      };

      const getString = (key: string): string => {
        const val = getVal(key);
        if (val === null || val === undefined) return "";
        return String(val).trim();
      };

      const getNumber = (key: string, backup: number): number => {
        const val = getVal(key);
        if (val === null || val === undefined) return backup;
        if (typeof val === "number") return val;
        const cleanStr = String(val).replace(/[^0-9.]/g, "");
        const num = parseFloat(cleanStr);
        return isNaN(num) ? backup : num;
      };

      const getBoolean = (key: string, backup: boolean): boolean => {
        const val = getVal(key);
        if (val === null || val === undefined) return backup;
        if (typeof val === "boolean") return val;
        const str = String(val).trim().toLowerCase();
        if (["true", "yes", "1", "y", "t"].includes(str)) return true;
        if (["false", "no", "0", "n", "f"].includes(str)) return false;
        return backup;
      };

      const getArray = (key: string): string[] => {
        let val = getVal(key);
        if (val === null || val === undefined) return [];
        if (Array.isArray(val)) return val.map(v => String(v).trim());
        if (typeof val === "string") {
          return val
            .split(/[,;\n]+/)
            .map(v => v.trim())
            .filter(v => v !== "");
        }
        return [String(val).trim()];
      };

      const brand = getString("brand") || "Imported Manufacturer";
      const model = getString("model") || `EV Class-${rowIdx + 1}`;
      const cleanBrand = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
      const cleanModel = model.toLowerCase().replace(/[^a-z0-9]/g, "");
      const id = `imported-${cleanBrand}-${cleanModel}-${Date.now().toString().slice(-4)}-${rowIdx}`;

      const priceMSRP = getNumber("priceMSRP", 45000);
      const isExempt = priceMSRP < 89332;

      const evObj: any = {
        id,
        brand,
        model,
        trim: getString("trim") || "Import Spec",
        priceMSRP,
        driveawayEst: getNumber("driveawayEst", priceMSRP + 2000),
        rangeWLTP: getNumber("rangeWLTP", 350),
        batteryCapacity: getNumber("batteryCapacity", 50),
        bodyType: (getString("bodyType") as any) || "Compact SUV",
        fastChargeTimeMins: getNumber("fastChargeTimeMins", 30),
        isLCTExempt: isExempt,
        isFBTExempt: isExempt,
        features: getArray("features"),
        pros: getArray("pros"),
        cons: getArray("cons"),
        imageUrl: getString("imageUrl") || "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=600",
        
        drivetrain: getString("drivetrain") || "RWD",
        screenSize: getString("screenSize") || "12.8-inch Interactive Screen",
        sunroof: getString("sunroof") || "None",
        discountFinance: getString("discountFinance") || "No",
        freeCharger: getBoolean("freeCharger", false),
        rearCompartmentSize: getString("rearCompartmentSize") || "400 Liters",
        electricFoldingMirrors: getBoolean("electricFoldingMirrors", true),
        heatedVentedSeats: getString("heatedVentedSeats") || "Heated Front",
        automatedSeats: getString("automatedSeats") || "Manual Adjust",
        hotLink: getString("hotLink") || "https://geely.com.au/",
        warrantyBattery: getString("warrantyBattery") || "8 Years / 160,000 km (Factory Standard)",
        warrantyVehicle: getString("warrantyVehicle") || "5 Years / Unlimited km",
        roadsideAssist: getString("roadsideAssist") || "5 Years Complimentary",
        facebookGroup: getString("facebookGroup") || "",
        
        efficiencyWhKm: getNumber("efficiencyWhKm", 160),
        seats: getNumber("seats", 5),
        marketStatus: getString("marketStatus") || "Available",
        towingCapacity: getString("towingCapacity") || "None",
        affiliateLink: getString("affiliateLink") || "",
        commissionRate: getString("commissionRate") || "",
        leadGenPartner: getString("leadGenPartner") || "",
        testDriveCtaUrl: getString("testDriveCtaUrl") || "",
        financeCtaUrl: getString("financeCtaUrl") || "",
        insurancePartner: getString("insurancePartner") || "",
        chargingPartner: getString("chargingPartner") || "",
        evScore: getNumber("evScore", 7.5),
        valueScore: getNumber("valueScore", 7.5),
        rangeScore: getNumber("rangeScore", 7.5),
        chargingScore: getNumber("chargingScore", 7.5),
        comfortScore: getNumber("comfortScore", 7.5),
        lastVerified: getString("lastVerified") || ""
      };

      Object.entries(mapping).forEach(([colIdxStr, target]) => {
        const colIdx = parseInt(colIdxStr);
        if (target === "custom") {
          const header = headers[colIdx];
          const safeKey = "custom_" + header.toLowerCase().replace(/[^a-z0-9]/g, "_");
          const val = row[colIdx];
          evObj[safeKey] = val !== undefined && val !== null ? String(val).trim() : "";
        }
      });

      return evObj;
    });

    return { importedEVs, dynamicNewColumns };
  };

  // Perform final simple import mapping with cleaning (override/merge)
  const handleCommitImport = () => {
    if (!parsedData) return;
    try {
      const { importedEVs, dynamicNewColumns } = parseRowsToEVs();
      // Pass parsed cars back to parents
      onImport(importedEVs, isReplace, dynamicNewColumns);
      onClose();
    } catch (err: any) {
      setErrorMsg(`Commit Import failed: ${err.message || err}`);
    }
  };

  // Analyze spreadsheet vs database records for selective Smart Sync
  const handleSmartSyncInit = () => {
    if (!parsedData) return;
    setErrorMsg(null);
    try {
      const { importedEVs, dynamicNewColumns } = parseRowsToEVs();
      setDiscoveredExtraColumns(dynamicNewColumns);

      const newModels: EV[] = [];
      const updates: Array<{
        existing: EV;
        imported: EV;
        changes: Array<{
          field: string;
          label: string;
          oldVal: any;
          newVal: any;
        }>;
        accepted: boolean;
      }> = [];
      let exactDuplicatesCount = 0;

      // Find mapped keys we want to evaluate for changes (excluding ignore and custom keys)
      const mappedKeys: string[] = Object.values(parsedData.mapping).filter(k => k !== "ignore" && k !== "custom") as string[];

      importedEVs.forEach(imp => {
        // Find existing match by Brand, Model, and optionally Trim
        const matched = existingCatalog.find(ex => {
          const brandMatch = ex.brand.trim().toLowerCase() === imp.brand.trim().toLowerCase();
          const modelMatch = ex.model.trim().toLowerCase() === imp.model.trim().toLowerCase();
          
          const exTrim = (ex.trim || "").trim().toLowerCase();
          const impTrim = (imp.trim || "").trim().toLowerCase();
          if (exTrim && impTrim) {
            return brandMatch && modelMatch && exTrim === impTrim;
          }
          return brandMatch && modelMatch;
        });

        if (!matched) {
          newModels.push(imp);
        } else {
          // Compare specifications for updates
          const changesList: Array<{
            field: string;
            label: string;
            oldVal: any;
            newVal: any;
          }> = [];

          const isSame = (v1: any, v2: any) => {
            if (Array.isArray(v1) && Array.isArray(v2)) {
              const s1 = [...v1].sort().join(",").toLowerCase();
              const s2 = [...v2].sort().join(",").toLowerCase();
              return s1 === s2;
            }
            const norm1 = v1 === undefined || v1 === null ? "" : String(v1).trim().toLowerCase();
            const norm2 = v2 === undefined || v2 === null ? "" : String(v2).trim().toLowerCase();
            return norm1 === norm2;
          };

          mappedKeys.forEach(key => {
            const exVal = matched[key as keyof EV];
            const impVal = imp[key as keyof EV];

            // Only consider it an update if the spreadsheet has a non-blank value and it differs
            const hasSpreadsheetValue = impVal !== undefined && impVal !== null && String(impVal).trim() !== "";
            if (hasSpreadsheetValue && !isSame(exVal, impVal)) {
              changesList.push({
                field: key,
                label: KEY_LABELS[key] || key,
                oldVal: exVal,
                newVal: impVal
              });
            }
          });

          if (changesList.length > 0) {
            updates.push({
              existing: matched,
              imported: imp,
              changes: changesList,
              accepted: true // Default to true for easy review
            });
          } else {
            exactDuplicatesCount++;
          }
        }
      });

      if (newModels.length === 0 && updates.length === 0) {
        setErrorMsg(`All ${importedEVs.length} spreadsheet rows already exist inside the current database with active matching specifications. No imports or updates needed.`);
        return;
      }

      setNewModelsToImport(newModels);
      setUpdateComparisons(updates);
      setIgnoredExistingCount(exactDuplicatesCount);
      setReviewMode(true);
    } catch (err: any) {
      setErrorMsg(`Smart Sync analysis failed: ${err.message || err}`);
    }
  };

  // Perform final merge of Smart Sync changes and additions back to the catalog
  const handleApplySmartSync = () => {
    try {
      // Reconstitute catalog starting with current database:
      let updatedCatalog = [...existingCatalog];

      // Update accepted modifications in-place:
      updateComparisons.forEach(comp => {
        if (comp.accepted) {
          const index = updatedCatalog.findIndex(ev => ev.id === comp.existing.id);
          if (index !== -1) {
            const updatedItem = { ...updatedCatalog[index] };
            comp.changes.forEach(ch => {
              (updatedItem as any)[ch.field] = comp.imported[ch.field as keyof EV];
            });
            updatedCatalog[index] = updatedItem;
          }
        }
      });

      // Append brand-new models at the top:
      updatedCatalog = [...newModelsToImport, ...updatedCatalog];

      // Fire change callback:
      onImport(updatedCatalog, true, discoveredExtraColumns);
      onClose();
    } catch (err: any) {
      setErrorMsg(`Failed applying Smart Sync updates: ${err.message || err}`);
    }
  };

  // Human-friendly representation formatter for specifications review columns
  const formatVal = (key: string, val: any) => {
    if (val === undefined || val === null || val === "") return "empty";
    if (typeof val === "boolean") return val ? "Yes" : "No";
    if (Array.isArray(val)) return val.join(", ");
    
    if (["priceMSRP", "driveawayEst"].includes(key) && typeof val === "number") {
      return `$${val.toLocaleString()}`;
    }
    if (["rangeWLTP"].includes(key) && typeof val === "number") {
      return `${val} km`;
    }
    if (["batteryCapacity"].includes(key) && typeof val === "number") {
      return `${val} kWh`;
    }
    if (["fastChargeTimeMins"].includes(key) && typeof val === "number") {
      return `${val} mins`;
    }
    return String(val);
  };

  // Change mapping handler
  const handleMapColumnChange = (colIdx: number, targetKey: string) => {
    if (!parsedData) return;
    setParsedData(prev => {
      if (!prev) return null;
      const nextMapping = { ...prev.mapping };
      nextMapping[colIdx] = targetKey;
      return {
        ...prev,
        mapping: nextMapping
      };
    });
  };

  return (
    <div className="fixed inset-0 bg-[#0f172a]/65 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="w-full max-w-4xl bg-white border border-slate-900 rounded-none shadow-2xl flex flex-col max-h-[85vh]"
        id="data-importer-modal"
      >
        {/* Modal Header */}
        <div className="bg-[#1a1a1a] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="text-amber-500" size={20} />
            <span className="font-mono-editorial font-bold uppercase tracking-wider text-xs font-mono">Spreadsheet & Google Sheets Portal</span>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Workspace Subdivisions */}
        <div className="flex-1 overflow-y-auto p-6 font-sans">
          
          {!parsedData ? (
            <div className="space-y-6">
              {/* Context Summary Instruction card */}
              <div className="bg-slate-50 border-l-4 border-amber-500 p-4 rounded-none text-xs text-slate-600 leading-relaxed grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                <div className="md:col-span-3">
                  <strong className="text-slate-800 font-bold block mb-1">Upload EV Listings Database</strong>
                  Import arbitrary EV makes, pricing, ranges, charging details, pros/cons, and premium specs directly. We auto-match and sanitize your column headings, letting you visual-align any custom formatting.
                </div>
                <div className="flex justify-end md:col-span-1">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="flex items-center gap-1.5 px-3 py-2 text-[10px] uppercase font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 font-mono transition shadow-xs"
                  >
                    <Download size={12} className="text-amber-600" /> Excel Template
                  </button>
                </div>
              </div>

              {/* Tabs list */}
              <div className="flex flex-col space-y-2 mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest font-black text-amber-800 flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md max-w-max shadow-2xs">
                  <span className="inline-block w-1.5 h-1.5 bg-amber-600 rounded-full animate-pulse" />
                  Import Method (Select a tab to switch imports)
                </span>
                
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-250 gap-1.5 overflow-x-auto scrollbar-none" id="importer-tabs-row">
                  <button
                    type="button"
                    onClick={() => setActiveTab("file")}
                    className={`flex-1 min-w-[130px] text-center px-4 py-2.5 text-[10.5px] font-bold uppercase tracking-wider rounded-lg transition duration-150 font-mono cursor-pointer border-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      activeTab === "file" 
                        ? "bg-amber-700 border-amber-800 text-white font-extrabold shadow-sm" 
                        : "bg-white border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:border-slate-400"
                    }`}
                  >
                    <Upload size={12} /> Upload Excel/CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("link")}
                    className={`flex-1 min-w-[130px] text-center px-4 py-2.5 text-[10.5px] font-bold uppercase tracking-wider rounded-lg transition duration-150 font-mono cursor-pointer border-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      activeTab === "link" 
                        ? "bg-amber-700 border-amber-800 text-white font-extrabold shadow-sm" 
                        : "bg-white border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:border-slate-400"
                    }`}
                  >
                    <Link2 size={12} /> Google Sheets URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("paste")}
                    className={`flex-1 min-w-[130px] text-center px-4 py-2.5 text-[10.5px] font-bold uppercase tracking-wider rounded-lg transition duration-150 font-mono cursor-pointer border-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      activeTab === "paste" 
                        ? "bg-amber-700 border-amber-800 text-white font-extrabold shadow-sm" 
                        : "bg-white border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:border-slate-400"
                    }`}
                  >
                    <FileText size={12} /> Paste Raw CSV Text
                  </button>
                </div>
              </div>

              {/* Tab Workspace content */}
              <div className="min-h-[220px]">
                {errorMsg && (
                  <div className="mb-4 bg-red-50 border border-red-200 p-3 text-xs text-red-600 flex items-start gap-2 rounded-none">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {loading ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
                    <RefreshCw className="animate-spin text-amber-500" size={24} />
                    <span className="text-xs font-mono">Parsing registry rows...</span>
                  </div>
                ) : (
                  <>
                    {activeTab === "file" && (
                      <div 
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-none py-10 px-4 flex flex-col items-center justify-center gap-3 transition cursor-pointer select-none ${
                          dragActive 
                            ? "border-amber-500 bg-amber-50/20" 
                            : "border-slate-300 hover:border-[#1a1a1a] bg-slate-50/50"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleFileUpload(e.target.files[0]);
                            }
                          }}
                          className="hidden"
                        />
                        <Upload size={32} className="text-slate-400" />
                        <div className="text-center">
                          <span className="text-xs font-bold text-slate-800 block">Drag & drop your Excel or CSV file here</span>
                          <span className="text-[10px] text-slate-400 block mt-1">Supports Microsoft Excel (.xlsx, .xls) and Raw CSV formats</span>
                        </div>
                        <button
                          type="button"
                          className="mt-2 bg-slate-800 hover:bg-slate-950 text-white font-mono text-[9px] uppercase font-bold py-1 px-3 rounded shadow-xs"
                        >
                          Choose Local File
                        </button>
                      </div>
                    )}

                    {activeTab === "link" && (
                      <div className="space-y-4 bg-slate-50 border border-slate-200 p-5 rounded-none">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold uppercase text-slate-500 block">Paste Shareable Google Sheet URL</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={sheetUrl}
                              onChange={(e) => setSheetUrl(e.target.value)}
                              placeholder="e.g. https://docs.google.com/spreadsheets/d/.../edit?usp=sharing"
                              className="grow bg-white border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-slate-500 rounded-none text-slate-800 font-mono"
                            />
                            <button
                              type="button"
                              onClick={handleFetchGSheet}
                              disabled={!sheetUrl}
                              className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#3F5E4D] disabled:bg-slate-300 disabled:hover:bg-slate-300 transition text-white text-[10px] font-mono uppercase font-bold tracking-wider shrink-0"
                            >
                              Sync Worksheet
                            </button>
                          </div>
                        </div>
                        <div className="text-[10px] text-slate-400 leading-relaxed space-y-1">
                          <p>• <strong>Condition:</strong> The Google Sheet must be shared so that "Anyone with the link can view".</p>
                          <p>• <strong>Multiple Sheets:</strong> The loader will synchronize the primary active tab unless a specific <code>gid</code> suffix exists on the link.</p>
                        </div>
                      </div>
                    )}

                    {activeTab === "paste" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-500 block">Paste Comma/Tab Separated Values</label>
                          <textarea
                            value={rawCsvPaste}
                            onChange={(e) => setRawCsvPaste(e.target.value)}
                            placeholder="Brand,Model,Trim,Price MSRP,Range WLTP&#10;Tesla,Model 3,RWD,54900,513&#10;BYD,Dolphin,Dynamic,36890,340"
                            className="w-full h-44 p-3 bg-white border border-slate-200 text-xs focus:outline-none focus:border-slate-500 font-mono text-slate-800 leading-normal"
                          />
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handlePasteParse}
                            disabled={!rawCsvPaste}
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-950 disabled:bg-slate-200 transition text-white text-[10px] font-mono uppercase font-bold tracking-wider"
                          >
                            Analyze Clipboard Text
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : reviewMode ? (
            /* Smart Sync Review Interface */
            <div className="space-y-6">
              {/* Review Header Stat Grid */}
              <div className="bg-slate-900 text-white p-5 rounded-none border border-slate-705 shadow-md">
                <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-emerald-400 mb-2">Smart Sync Integration Audit</h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl mb-4">
                  We've compared the spreadsheet rows against your existing database. Review completely new models and choose which specification updates to apply or ignore.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-700 pt-4 text-center">
                  <div className="bg-emerald-950/20 border border-emerald-900/30 p-2.5 rounded-none">
                    <span className="block text-2xl font-black text-emerald-400 font-mono">{newModelsToImport.length}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">New Models to Add</span>
                  </div>
                  <div className="bg-amber-950/20 border border-amber-900/30 p-2.5 rounded-none">
                    <span className="block text-2xl font-black text-amber-400 font-mono">{updateComparisons.length}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Existing with Updates</span>
                  </div>
                  <div className="bg-slate-800/30 border border-slate-707 p-2.5 rounded-none">
                    <span className="block text-2xl font-black text-slate-400 font-mono">{ignoredExistingCount}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide font-medium">Exact Duplicates (will ignore)</span>
                  </div>
                </div>
              </div>

              {/* SECTION A: NEW MODELS (READONLY PREVIEW) */}
              {newModelsToImport.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold text-[#111827] uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Complete New Models to be Appended ({newModelsToImport.length})
                  </h4>
                  <div className="border border-slate-200 bg-slate-50 p-3 max-h-[160px] overflow-y-auto rounded-none">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {newModelsToImport.map((ev, idx) => (
                        <div key={ev.id || idx} className="bg-white border border-slate-200 p-2 text-xs flex justify-between items-center">
                          <div>
                            <strong className="text-slate-800 font-bold block">{ev.brand} {ev.model}</strong>
                            <span className="text-[10px] text-slate-400 font-mono">{ev.trim || "Standard"}</span>
                          </div>
                          <span className="text-[9px] bg-emerald-500/10 text-emerald-700 font-mono px-1.5 py-0.5 rounded uppercase font-bold shrink-0">New Model</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION B: SPECIFICATION UPDATES REVIEW */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-[11px] font-bold text-[#111827] uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Review Specification Updates for {updateComparisons.length} Existing Vehicles
                  </h4>
                  {updateComparisons.length > 0 && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setUpdateComparisons(prev => prev.map(c => ({ ...c, accepted: true })))}
                        className="text-[9px] uppercase font-mono font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Accept All
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setUpdateComparisons(prev => prev.map(c => ({ ...c, accepted: false })))}
                        className="text-[9px] uppercase font-mono font-bold text-rose-750 hover:underline cursor-pointer"
                      >
                        Ignore All
                      </button>
                    </div>
                  )}
                </div>

                {updateComparisons.length === 0 ? (
                  <div className="p-6 bg-slate-50 text-center border text-xs text-slate-500 font-medium">
                    No existing models require specification updates.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {updateComparisons.map((comp, idx) => (
                      <div 
                        key={idx} 
                        className={`border p-4 bg-white transition relative ${
                          comp.accepted 
                            ? "border-amber-300 bg-amber-50/10 shadow-xs" 
                            : "border-slate-200 opacity-60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <label className="flex items-start gap-2.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={comp.accepted}
                              onChange={(e) => {
                                setUpdateComparisons(prev => {
                                  const copy = [...prev];
                                  copy[idx].accepted = e.target.checked;
                                  return copy;
                                });
                              }}
                              className="accent-amber-600 mt-1 w-4 h-4 rounded-none border border-slate-300 cursor-pointer"
                            />
                            <div>
                              <span className="text-xs font-black text-slate-800">
                                {comp.existing.brand} {comp.existing.model}
                              </span>
                              <span className="block text-[10px] text-slate-500 font-mono">
                                Trim variant: {comp.existing.trim || "Standard"}
                              </span>
                            </div>
                          </label>

                          <span className={`text-[9px] px-2 py-0.5 font-bold uppercase font-mono shrink-0 rounded-sm ${
                            comp.accepted 
                              ? "bg-amber-100 text-amber-800 border border-amber-200" 
                              : "bg-slate-100 text-slate-400 border border-slate-200 line-through"
                          }`}>
                            {comp.accepted ? "Compare Updates (Will Merge)" : "Ignored (Leave Untouched)"}
                          </span>
                        </div>

                        {/* Changed parameters details side-by-side */}
                        <div className="pl-6 border-l-2 border-slate-100 space-y-1.5">
                          <div className="grid grid-cols-12 text-[10px] uppercase font-mono font-bold text-slate-400 mb-1 border-b pb-1">
                            <div className="col-span-4">Specification</div>
                            <div className="col-span-4">Current Value</div>
                            <div className="col-span-1 text-center font-normal"></div>
                            <div className="col-span-3 font-semibold text-slate-600">Spreadsheet Value</div>
                          </div>
                          {comp.changes.map((ch, cIdx) => (
                            <div key={cIdx} className="grid grid-cols-12 text-xs items-center py-1 font-mono">
                              <div className="col-span-4 text-slate-500 font-sans font-medium text-[11px]">{ch.label}</div>
                              <div className="col-span-4 text-slate-450 truncate pr-2">
                                {formatVal(ch.field, ch.oldVal)}
                              </div>
                              <div className="col-span-1 text-center text-slate-400 font-bold">→</div>
                              <div className="col-span-3 text-emerald-700 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded truncate inline-block max-w-full">
                                {formatVal(ch.field, ch.newVal)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions below Review Console */}
              <div className="bg-slate-50 border border-slate-200 p-4 flex items-center justify-between font-mono my-2">
                <button
                  type="button"
                  onClick={() => setReviewMode(false)}
                  className="text-xs transition uppercase font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  ← Back to Columns Mapping
                </button>
                <button
                  type="button"
                  onClick={handleApplySmartSync}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white uppercase text-xs font-bold tracking-wider select-none shrink-0 border border-emerald-700 flex items-center gap-2 cursor-pointer"
                >
                  Apply Selected Imports & Updates <Check size={13} />
                </button>
              </div>
            </div>
          ) : (
            /* Columns mapping overlay and rows preview */
            <div className="space-y-6">
              
              {/* Notification parsed row stats */}
              <div className="flex items-center justify-between border-b pb-3 border-slate-200">
                <div className="text-xs font-sans text-slate-700">
                  <Check className="inline-block text-emerald-600 mr-2" size={16} />
                  Found <strong className="text-slate-900 font-bold">{parsedData.rows.length} rows</strong> with <strong className="text-slate-900 font-bold">{parsedData.headers.length} spreadsheet headers</strong> in input file.
                </div>
                <button
                  type="button"
                  onClick={() => setParsedData(null)}
                  className="text-[10px] font-bold text-amber-600 uppercase font-mono hover:underline"
                >
                  ← Select Different Dataset
                </button>
              </div>

              {/* Column Mapping Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Confirm Layout Alignment Variable Matrix</h3>
                  <span className="text-[10px] text-slate-400">Map each spreadsheet column in your file to a comparison variable.</span>
                </div>
                <div className="GRID-FIELDS max-h-[220px] overflow-y-auto border border-slate-200/60 p-3 bg-slate-50/50 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {parsedData.headers.map((headerText, colIdx) => {
                    const currentTargetKey = parsedData.mapping[colIdx] || "ignore";
                    const isMappedToStandard = currentTargetKey !== "ignore" && currentTargetKey !== "custom";
                    const isMappedToCustom = currentTargetKey === "custom";

                    return (
                      <div 
                        key={colIdx} 
                        className={`p-2 border rounded-none flex flex-col justify-between transition text-xs ${
                          isMappedToStandard 
                            ? "bg-amber-50/30 border-amber-200/60" 
                            : isMappedToCustom 
                              ? "bg-emerald-50/30 border-emerald-200/40" 
                              : "bg-white border-slate-200 opacity-80"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1 text-[11px]">
                          <span className="font-semibold text-slate-850 truncate max-w-[180px]" title={headerText}>
                            Column {colIdx + 1}: <span className="text-slate-900 font-bold">"{headerText}"</span>
                          </span>
                          
                          {isMappedToStandard ? (
                            <span className="text-[9px] bg-amber-500/20 text-[#a16207] px-1 rounded uppercase font-mono">
                              Mapped: {KEY_LABELS[currentTargetKey]}
                            </span>
                          ) : isMappedToCustom ? (
                            <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1 rounded uppercase font-mono">
                              Custom Column
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-400 uppercase font-mono">Ignored</span>
                          )}
                        </div>

                        <select
                          value={currentTargetKey}
                          onChange={(e) => handleMapColumnChange(colIdx, e.target.value)}
                          className="w-full text-[11px] bg-white border border-slate-200 p-1 focus:outline-none focus:border-amber-500 rounded-none text-slate-600 font-mono cursor-pointer"
                        >
                          <option value="ignore">-- Ignore / Omit Column --</option>
                          <option value="custom">Create as New Custom Column</option>
                          <optgroup label="Core Identifiers (Highly Recommended)">
                            <option value="brand">Brand / Make *</option>
                            <option value="model">Model Name *</option>
                            <option value="trim">Trim / Badge</option>
                            <option value="bodyType">Body Type</option>
                            <option value="imageUrl">Image Link URL</option>
                            <option value="hotLink">Official Website Link</option>
                          </optgroup>
                          <optgroup label="Financial Specifications">
                            <option value="priceMSRP">MSRP Price ($ AUD)</option>
                            <option value="driveawayEst">Estimated Driveaway Price ($ AUD)</option>
                            <option value="discountFinance">Discount Finance details</option>
                            <option value="freeCharger">Free Wall Charger included (Y/N)</option>
                            <option value="affiliateLink">Affiliate Partner Link</option>
                            <option value="commissionRate">Referral Commission Rate</option>
                            <option value="leadGenPartner">Lead Gen Partner name</option>
                            <option value="testDriveCtaUrl">Book Test Drive CTA URL</option>
                            <option value="financeCtaUrl">Get Finance CTA URL</option>
                          </optgroup>
                          <optgroup label="Power & Battery Specs">
                            <option value="rangeWLTP">WLTP Range (km)</option>
                            <option value="batteryCapacity">Battery Size (kWh)</option>
                            <option value="drivetrain">Drivetrain layout (RWD/FWD/AWD)</option>
                            <option value="fastChargeTimeMins">DC 10-80% Charge Duration (mins)</option>
                            <option value="efficiencyWhKm">Efficiency rating (Wh/km)</option>
                          </optgroup>
                          <optgroup label="Cabin Comfort & Equipment">
                            <option value="sunroof">Glass Sunroof spec</option>
                            <option value="rearCompartmentSize">Rear Boot Space capacity</option>
                            <option value="screenSize">Screen Dimensions</option>
                            <option value="electricFoldingMirrors">Folding Power Mirrors (Y/N)</option>
                            <option value="heatedVentedSeats">Heated / Ventilated Seats info</option>
                            <option value="automatedSeats">Power Adjustable Seats</option>
                            <option value="seats">Total Seating Capacity</option>
                            <option value="towingCapacity">Tow Capacity</option>
                          </optgroup>
                          <optgroup label="Assistance & Support channels">
                            <option value="warrantyVehicle">Car / Manufacturer Warranty</option>
                            <option value="warrantyBattery">EV Battery Warranty</option>
                            <option value="roadsideAssist">Roadside Assistance coverage</option>
                            <option value="facebookGroup">Facebook Group portal link</option>
                          </optgroup>
                          <optgroup label="Scores & General">
                            <option value="evScore">Overall EV Score (1-10)</option>
                            <option value="valueScore">Value Score (1-10)</option>
                            <option value="rangeScore">Range Score (1-10)</option>
                            <option value="chargingScore">Charging Score (1-10)</option>
                            <option value="comfortScore">Comfort Score (1-10)</option>
                            <option value="marketStatus">Market Status / Availability</option>
                            <option value="lastVerified">Last Verified Date</option>
                          </optgroup>
                        </select>
                      </div>
                    );
                  })}
                </div>
                {(!Object.values(parsedData.mapping).includes("brand") || !Object.values(parsedData.mapping).includes("model")) && (
                  <div className="bg-sky-50 border border-sky-200 text-sky-950 p-2.5 rounded-xl text-[10.5px] leading-relaxed flex items-center gap-1.5 font-bold font-sans">
                    <AlertCircle size={13} className="shrink-0 text-sky-700" />
                    Please map at least one column to "Brand / Make" and another to "Model Name" to build complete, functional EV entries.
                  </div>
                )}
              </div>

              {/* Rows entry sample preview list */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Entries Preview Row Array (Showing up to 3)</h3>
                <div className="border border-slate-200 rounded-none overflow-x-auto bg-white">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold font-mono text-[10px]">
                        <th className="p-2 border-r border-slate-200">#</th>
                        {parsedData.headers.map((h, colIdx) => {
                          const targetKey = parsedData.mapping[colIdx];
                          if (!targetKey || targetKey === "ignore") return null;
                          return (
                            <th key={colIdx} className="p-2 border-r border-slate-200 text-nowrap">
                              {h} <span className="text-[8px] text-slate-400 block font-normal uppercase">({targetKey === "custom" ? "Custom" : KEY_LABELS[targetKey] || targetKey})</span>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {parsedData.rows.slice(0, 3).map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-100 text-slate-700 last:border-0 hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 font-mono text-slate-400">{rIdx + 1}</td>
                          {parsedData.headers.map((_, colIdx) => {
                            const targetKey = parsedData.mapping[colIdx];
                            if (!targetKey || targetKey === "ignore") return null;
                            const rawVal = row[colIdx];
                            let valStr = rawVal === null || rawVal === undefined ? "" : String(rawVal);
                            if (valStr.length > 40) valStr = valStr.substring(0, 40) + "...";
                            return (
                              <td key={colIdx} className="p-2 border-r border-slate-100 font-mono text-[10px]" title={String(rawVal || "")}>
                                {valStr || <span className="text-slate-300">--</span>}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Settings and confirmations */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-none flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                <div className="space-y-1 text-slate-600 text-xs flex-grow max-w-xl">
                  <div className="font-bold text-slate-800">Database Policy & Integration Options</div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Choose <strong className="text-emerald-700">Smart Sync & Review</strong> to discover completely new models and selectively update specification deltas for existing vehicle records, or use <strong className="text-slate-700">Confirm Simple Import</strong> to overwrite/append.
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <label className="relative flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isReplace}
                        onChange={(e) => setIsReplace(e.target.checked)}
                        className="accent-amber-600 w-3.5 h-3.5 rounded-none border border-slate-300 focus:outline-none"
                      />
                      <span className="text-slate-700 font-semibold select-none text-[11px]">
                        Replace current specifications listing entirely ({parsedData.rows.length} models will override catalog)
                      </span>
                    </label>
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSmartSyncInit}
                    disabled={!Object.values(parsedData.mapping).includes("brand") || !Object.values(parsedData.mapping).includes("model")}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:hover:bg-slate-300 text-white font-mono uppercase text-[11px] font-bold tracking-wider select-none shrink-0 border border-emerald-800 cursor-pointer"
                  >
                    Smart Sync & Review <RefreshCw size={12} />
                  </button>

                  <button
                    type="button"
                    onClick={handleCommitImport}
                    disabled={!Object.values(parsedData.mapping).includes("brand") || !Object.values(parsedData.mapping).includes("model")}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#3F5E4D] hover:bg-[#4E735F] disabled:bg-slate-300 disabled:hover:bg-slate-300 text-white font-mono uppercase text-[11px] font-bold tracking-wider select-none shrink-0 border border-[#2C3C31] cursor-pointer"
                  >
                    Confirm Simple Import <ArrowRight size={12} />
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-between items-center text-[10px] text-slate-400">
          <span>Australia National EV Calculator Companion Portal v2.5</span>
          <button 
            type="button"
            onClick={onClose} 
            className="text-slate-500 hover:text-slate-900 uppercase font-mono font-bold tracking-wider"
          >
            Cancel
          </button>
        </div>

      </motion.div>
    </div>
  );
}
