import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { CreditCard, Calendar, Lock, ShieldCheck, Copy, Check, RefreshCw, HelpCircle, User, Mail, Phone, MapPin } from "lucide-react";

interface ShopItem {
  id: string;
  title: string;
  type: "vehicle" | "accessory";
  price: string;
  badge?: string;
  description: string;
  specs: string[];
  image: string;
}

interface CheckoutDrawerProps {
  selectedShopItem: ShopItem | null;
  onClose: () => void;
  checkoutName: string;
  setCheckoutName: (val: string) => void;
  checkoutEmail: string;
  setCheckoutEmail: (val: string) => void;
  checkoutPhone: string;
  setCheckoutPhone: (val: string) => void;
  checkoutState: string;
  setCheckoutState: (val: string) => void;
  checkoutSuccessDetails: any;
  onConfirmPurchase: (licenseType: "Pro" | "Fleet" | "Free", orderId: string) => void;
  onLaunchSuite: () => void;
}

export default function CheckoutDrawer({
  selectedShopItem,
  onClose,
  checkoutName,
  setCheckoutName,
  checkoutEmail,
  setCheckoutEmail,
  checkoutPhone,
  setCheckoutPhone,
  checkoutState,
  setCheckoutState,
  checkoutSuccessDetails,
  onConfirmPurchase,
  onLaunchSuite,
}: CheckoutDrawerProps) {
  // Payment states
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [cardName, setCardName] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [copiedKey, setCopiedKey] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  // Auto-fill card name when checkoutName is edited
  useEffect(() => {
    if (!cardName && checkoutName) {
      setCardName(checkoutName);
    }
  }, [checkoutName]);

  if (!selectedShopItem) return null;

  const isFree = selectedShopItem.price === "Free" || selectedShopItem.price === "$0";

  // Formatter for card number (adding space every 4 digits)
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = value.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
  };

  // Formatter for card expiry (MM/YY)
  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (value.length >= 2) {
      value = `${value.slice(0, 2)}/${value.slice(2)}`;
    }
    setCardExpiry(value);
  };

  // Formatter for CVC
  const handleCvcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 4);
    setCardCvc(value);
  };

  // Detect card brand
  const getCardBrand = () => {
    const firstDigit = cardNumber.trim()[0];
    if (firstDigit === "4") return "visa";
    if (firstDigit === "5") return "mastercard";
    if (firstDigit === "3") return "amex";
    return "unknown";
  };

  const steps = [
    "🔒 Connecting securely to the payment system...",
    "🛡️ Verifying payment details safely...",
    "✍️ Preparing your tax receipt and invoice...",
    "🔑 Generating your unique license key...",
  ];

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutName || !checkoutEmail || !checkoutPhone) return;

    if (isFree) {
      // Instant path for free sandbox pass
      const randomId = Math.floor(100000 + Math.random() * 900000);
      const generatedLicenseKey = `EV-SANDBOX-${checkoutState}-${randomId}`;
      onConfirmPurchase("Free", generatedLicenseKey);
      return;
    }

    // Processing animation sequence for paid plans
    setIsProcessing(true);
    setProcessingStep(0);

    const stepIntervals = [600, 1200, 1800, 2400];
    
    stepIntervals.forEach((time, index) => {
      setTimeout(() => {
        setProcessingStep(index + 1);
        if (index === stepIntervals.length - 1) {
          const randomId = Math.floor(100000 + Math.random() * 900000);
          const planCode = selectedShopItem.id === "license-fleet" ? "FLEET" : "PRO";
          const licenseType = selectedShopItem.id === "license-fleet" ? "Fleet" : "Pro";
          const generatedLicenseKey = `EV-${planCode}-${checkoutState}-${randomId}`;
          
          onConfirmPurchase(licenseType, generatedLicenseKey);
          setIsProcessing(false);
        }
      }, time);
    });
  };

  const handleCopyText = (text: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch (err) {
      console.warn("Clipboard write failed");
    }
  };

  // Visual Card background details based on item
  const getCardStyle = () => {
    if (selectedShopItem.id === "license-fleet") {
      return "from-slate-900 via-emerald-950 to-purple-950 text-white border-emerald-500/30";
    }
    return "from-[#1b3024] via-[#2F4F3D] to-[#3a5d4a] text-white border-emerald-500/30";
  };

  // Price calculations
  const numericPrice = selectedShopItem.price === "Free" ? 0 : parseFloat(selectedShopItem.price.replace("$", ""));
  const gstAmount = numericPrice > 0 ? (numericPrice / 11).toFixed(2) : "0.00";
  const subtotal = numericPrice > 0 ? (numericPrice - parseFloat(gstAmount)).toFixed(2) : "0.00";

  return (
    <div className="fixed inset-0 z-55 flex justify-end bg-slate-950/70 backdrop-blur-xs" onClick={onClose} id="checkout-drawer-container">
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="w-full max-w-lg h-full bg-[#FAF5E8] border-l-2 border-[#D5C2A5] shadow-2xl flex flex-col relative text-[#2F241D] font-sans"
        onClick={(e) => e.stopPropagation()}
        id="checkout-drawer-body"
      >
        {/* Sticky Header */}
        <div className="bg-white text-[#2F241D] py-4 px-6 flex items-center justify-between border-b-2 border-dashed border-[#D5C2A5]/70 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛒</span>
            <div>
              <h3 className="font-sans font-bold text-sm tracking-tight uppercase text-[#3F5E4D]">Digital Secure Checkout</h3>
              <p className="text-[10px] text-slate-500 font-mono">Electric Vehicle Council Licensed Channel</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 px-3 border-2 border-[#D5C2A5] bg-white hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-[#2F241D] text-[10px] uppercase font-mono tracking-wider transition rounded-lg cursor-pointer font-bold"
            id="checkout-close-btn"
          >
            Close ✕
          </button>
        </div>

        {/* Scrollable Form Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isProcessing ? (
            /* SECURE PROCESSING STATE VIEW */
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 py-12" id="checkout-processing-view">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 border-4 border-[#3F5E4D]/20 rounded-full" />
                <div className="absolute inset-0 border-4 border-t-[#3F5E4D] rounded-full animate-spin" />
                <Lock className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#3F5E4D]" size={20} />
              </div>
              <div className="space-y-3 max-w-sm">
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#3F5E4D]">Securing Payment...</h4>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden w-48 mx-auto border border-slate-300">
                  <div 
                    className="h-full bg-[#3F5E4D] transition-all duration-300 rounded-full" 
                    style={{ width: `${(processingStep / steps.length) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-slate-500 animate-pulse mt-3 text-center min-h-[40px] leading-relaxed px-4">
                  {steps[Math.min(processingStep, steps.length - 1)]}
                </p>
              </div>
            </div>
          ) : !checkoutSuccessDetails ? (
            /* MAIN CHECKOUT FORM VIEW */
            <form onSubmit={handlePlaceOrder} className="space-y-6 text-left" id="checkout-order-form">
              
              {/* Product Info Board */}
              <div className="bg-white border-2 border-[#D5C2A5] rounded-xl p-4 flex gap-4 shadow-3xs" id="checkout-product-card">
                <img
                  src={selectedShopItem.image}
                  alt={selectedShopItem.title}
                  className="w-16 h-16 object-cover rounded-lg border border-[#D5C2A5] shrink-0 select-none"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-1">
                    <span className="text-[9px] bg-[#FAF5E8] border border-[#D5C2A5] text-[#3F5E4D] px-1.5 py-0.5 rounded font-mono font-bold uppercase block">
                      {selectedShopItem.badge || "SaaS Offer"}
                    </span>
                    <span className="text-xs font-mono font-black text-[#3F5E4D] bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded">
                      {selectedShopItem.price}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-[#2F241D] uppercase leading-snug mt-1.5 font-display truncate">
                    {selectedShopItem.title}
                  </h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5 font-sans leading-relaxed">
                    {selectedShopItem.description}
                  </p>
                </div>
              </div>

              {/* Secure Checkout Flow Guidance */}
              <div className="bg-white border-l-4 border-[#3F5E4D] bg-emerald-50/50 p-3.5 rounded-r-xl border border-y-[#D5C2A5]/35 border-r-[#D5C2A5]/35 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C4A3A]">
                  <ShieldCheck size={14} className="text-[#3F5E4D]" />
                  <span>Interactive Purchase Guidelines</span>
                </div>
                <p className="text-[10.5px] text-[#554A3E] leading-relaxed">
                  Enter your contact details and complete the simulated payment form below. Any test card details will be accepted, immediately generating your secure activation key.
                </p>
              </div>

              {/* Step 1: License Holder Details */}
              <div className="space-y-4">
                <h4 className="text-[10px] font-mono uppercase tracking-widest text-[#3F5E4D] font-bold flex items-center gap-1.5">
                  <User size={12} />
                  <span>1. License Holder Registration</span>
                </h4>

                <div className="bg-white border-2 border-[#D5C2A5]/70 rounded-2xl p-4.5 space-y-3.5 shadow-3xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Holder Full Name *</label>
                      <input
                        type="text"
                        required
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        placeholder="e.g. first_name Last_name"
                        className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition"
                        id="checkout-name-input"
                      />
                    </div>
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={checkoutEmail}
                        onChange={(e) => setCheckoutEmail(e.target.value)}
                        placeholder="dale@example.com.au"
                        className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition"
                        id="checkout-email-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={checkoutPhone}
                        onChange={(e) => setCheckoutPhone(e.target.value)}
                        placeholder="e.g. 0412 345 678"
                        className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition"
                        id="checkout-phone-input"
                      />
                    </div>
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Australian State *</label>
                      <select
                        value={checkoutState}
                        onChange={(e) => setCheckoutState(e.target.value)}
                        className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white font-semibold cursor-pointer"
                        id="checkout-state-select"
                      >
                        <option value="VIC">Victoria (VIC)</option>
                        <option value="NSW">New South Wales (NSW)</option>
                        <option value="QLD">Queensland (QLD)</option>
                        <option value="WA">Western Australia (WA)</option>
                        <option value="SA">South Australia (SA)</option>
                        <option value="TAS">Tasmania (TAS)</option>
                        <option value="ACT">Australian Capital Territory (ACT)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Payment Portal (Paid licenses only) */}
              {!isFree ? (
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase tracking-widest text-[#3F5E4D] font-bold flex items-center gap-1.5">
                    <CreditCard size={12} />
                    <span>2. Secured Digital Payment Portal</span>
                  </h4>

                  {/* 💳 DYNAMIC CARD GLOWING PREVIEW GRAPHIC */}
                  <div className={`relative h-44 rounded-2xl p-5 bg-gradient-to-br border shadow-md flex flex-col justify-between overflow-hidden transition-all duration-300 ${getCardStyle()}`} id="card-graphic-preview">
                    {/* Glassmorphic overlay highlights */}
                    <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                    <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-[#FAF5E8]/10 rounded-full blur-xl pointer-events-none" />

                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5 text-left">
                        <span className="text-[8px] tracking-widest font-mono text-white/50 block font-bold">DIGITAL LICENSE ACTIVATION CARD</span>
                        <strong className="text-xs uppercase font-bold tracking-tight text-white/90">
                          {selectedShopItem.title.replace(" License", "")}
                        </strong>
                      </div>
                      
                      {/* Dynamic Card Brand Logo */}
                      <div className="h-6 w-10 flex items-center justify-end">
                        {getCardBrand() === "visa" ? (
                          <span className="text-white font-mono font-black italic text-sm tracking-tighter bg-emerald-600/60 px-1.5 py-0.5 rounded">VISA</span>
                        ) : getCardBrand() === "mastercard" ? (
                          <div className="flex items-center">
                            <div className="w-4 h-4 bg-red-500 rounded-full z-10" />
                            <div className="w-4 h-4 bg-yellow-500 rounded-full -ml-2" />
                          </div>
                        ) : getCardBrand() === "amex" ? (
                          <span className="text-teal-200 font-mono font-bold text-[10px] bg-teal-800/80 px-1 py-0.5 rounded">AMEX</span>
                        ) : (
                          <CreditCard className="text-white/40" size={18} />
                        )}
                      </div>
                    </div>

                    {/* Card Chip & NFC */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-6 bg-yellow-500/80 rounded-sm border border-yellow-400 relative overflow-hidden flex items-center justify-center">
                        <div className="absolute inset-x-2 border-t border-b border-black/20 h-2" />
                        <div className="absolute inset-y-1.5 border-l border-r border-black/20 w-3" />
                      </div>
                      <svg className="h-4 w-4 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 17.5c1.67-1.67 1.67-4.33 0-6M8 20c3.33-3.33 3.33-8.67 0-12M2 15c.5-.5.5-1.5 0-2M11 22.5c5-5 5-13 0-18" />
                      </svg>
                    </div>

                    {/* Card Number */}
                    <div className="text-base sm:text-lg font-mono tracking-widest text-white/95 font-bold text-left py-1 text-shadow-xs">
                      {cardNumber || "•••• •••• •••• ••••"}
                    </div>

                    <div className="flex justify-between items-end font-mono text-left">
                      <div>
                        <span className="text-[7px] text-white/40 block">CARDHOLDER</span>
                        <span className="text-[10px] text-white/90 font-semibold uppercase tracking-wider block max-w-[200px] truncate">
                          {cardName || "CARDHOLDER NAME"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[7px] text-white/40 block">EXPIRY</span>
                        <span className="text-[10px] text-white/90 font-semibold block">
                          {cardExpiry || "MM/YY"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[7px] text-white/40 block">CVC</span>
                        <span className="text-[10px] text-white/90 font-semibold block">
                          {cardCvc || "•••"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Inputs Grid */}
                  <div className="bg-white border-2 border-[#D5C2A5]/70 rounded-2xl p-4.5 space-y-3 shadow-3xs">
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Cardholder Name *</label>
                      <input
                        type="text"
                        required
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="e.g. first_name Last_name"
                        className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg px-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition uppercase font-semibold"
                        id="checkout-cardname-input"
                      />
                    </div>

                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Credit Card Number *</label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={cardNumber}
                          onChange={handleCardNumberChange}
                          placeholder="4242 4242 4242 4242"
                          className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg pl-9 pr-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition font-mono font-bold"
                          id="checkout-cardnumber-input"
                        />
                        <CreditCard className="absolute left-3 top-2.5 text-slate-400" size={14} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Expiry Date *</label>
                        <div className="relative">
                          <input
                            type="text"
                            required
                            value={cardExpiry}
                            onChange={handleExpiryChange}
                            placeholder="MM/YY"
                            className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg pl-9 pr-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition font-mono font-bold"
                            id="checkout-expiry-input"
                          />
                          <Calendar className="absolute left-3 top-2.5 text-slate-400" size={14} />
                        </div>
                      </div>

                      <div>
                        <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">CVC / CVV *</label>
                        <div className="relative">
                          <input
                            type="password"
                            required
                            value={cardCvc}
                            onChange={handleCvcChange}
                            placeholder="123"
                            className="w-full bg-slate-50 border border-[#D5C2A5] rounded-lg pl-9 pr-3 py-2 text-xs text-[#2F241D] focus:outline-none focus:border-[#3F5E4D] focus:bg-white transition font-mono font-bold"
                            id="checkout-cvc-input"
                          />
                          <Lock className="absolute left-3 top-2.5 text-slate-400" size={14} />
                        </div>
                      </div>
                    </div>

                    {/* accepted test cards info */}
                    <div className="border-t border-[#D5C2A5]/40 pt-2.5 mt-1 text-[10px] text-slate-500 font-mono flex items-start gap-1.5">
                      <span className="text-[#3F5E4D] font-bold shrink-0">💡 Note:</span>
                      <span>Use any mock visa/mastercard (e.g. <strong className="text-slate-700">4242 4242 4242 4242</strong>) with any expiry in the future to complete this developer test storefront.</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* FREE ACTIVATION SUMMARY */
                <div className="bg-white border-2 border-[#D5C2A5]/70 rounded-2xl p-4.5 space-y-1.5 shadow-3xs text-xs">
                  <p className="font-bold text-[#3F5E4D] flex items-center gap-1">
                    <span>⭐</span> Zero-Cost Activation Approved
                  </p>
                  <p className="text-[11px] text-[#554A3E] leading-relaxed">
                    By submitting this license authorization form, your unique Standard Sandbox Pass will be compiled and bound to this browser's secure cache instantly.
                  </p>
                </div>
              )}

              {/* Submit Activation Button */}
              <button
                type="submit"
                className="w-full py-4 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] text-xs font-extrabold uppercase tracking-widest rounded-xl transition cursor-pointer block text-center border-2 border-[#2C3C31] shadow-md hover:shadow-lg active:scale-98"
                id="checkout-submit-purchase-btn"
              >
                {isFree ? "PROVISION FREE SANDBOX KEY" : `AUTHORIZE PAYMENT & ACTIVATE ${selectedShopItem.title.toUpperCase()}`}
              </button>
            </form>
          ) : (
            /* TAX INVOICE AND KEY RECEIPT VIEW */
            <div className="space-y-6 text-center py-4" id="checkout-receipt-view">
              <div className="w-14 h-14 bg-emerald-50 border-2 border-[#3F5E4D] text-[#3F5E4D] flex items-center justify-center text-xl rounded-full mx-auto font-bold shadow-2xs">
                ✓
              </div>

              <div className="space-y-1.5">
                <h4 className="text-base font-black uppercase text-[#2F241D] font-display tracking-tight">Digital License Activated</h4>
                <p className="text-xs text-[#554A3E] leading-relaxed max-w-sm mx-auto font-sans">
                  Your tax receipt is ready. Your secure license key has been saved directly to your browser's memory, unlocking all features instantly.
                </p>
              </div>

              {/* High-Fidelity TAX INVOICE Table */}
              <div className="bg-white border-2 border-[#D5C2A5] rounded-2xl p-5 space-y-3.5 text-left font-mono text-[11px] leading-relaxed text-[#2F241D] shadow-sm relative overflow-hidden" id="tax-receipt-card">
                {/* Visual Watermark */}
                <div className="absolute top-4 right-4 text-[9px] font-mono border-2 border-[#3F5E4D]/20 text-[#3F5E4D]/35 px-1.5 py-0.5 rounded rotate-12 font-black uppercase tracking-widest select-none pointer-events-none">
                  TAX PAID
                </div>

                <div className="border-b border-[#D5C2A5]/40 pb-2 flex justify-between items-center gap-1.5">
                  <span className="text-slate-500 uppercase font-bold">RECEIPT ID:</span>
                  <strong className="text-slate-800 font-bold">REC-EV-{Math.floor(10000 + Math.random() * 90000)}</strong>
                </div>

                <div className="border-b border-[#D5C2A5]/40 pb-2 flex justify-between items-center gap-1.5">
                  <span className="text-slate-500 uppercase font-bold">SECURE LICENSE KEY:</span>
                  <strong className="text-[#3F5E4D] font-black tracking-wider bg-slate-50 px-2 py-0.5 rounded border border-[#D5C2A5]/30">
                    {checkoutSuccessDetails.orderId}
                  </strong>
                </div>

                <div className="border-b border-[#D5C2A5]/40 pb-2">
                  <span className="text-slate-500 uppercase font-bold block mb-0.5">LICENSE TYPE:</span>
                  <strong className="text-[#3F5E4D] font-bold block leading-snug">{checkoutSuccessDetails.itemTitle}</strong>
                </div>

                <div className="border-b border-[#D5C2A5]/40 pb-2">
                  <span className="text-slate-500 uppercase font-bold block mb-0.5">REGISTERED LICENSEE:</span>
                  <strong className="text-slate-800 font-bold block leading-snug truncate">{checkoutName} ({checkoutEmail})</strong>
                </div>

                {/* ATO GST Breakdown */}
                <div className="bg-slate-50 border border-[#D5C2A5]/40 rounded-lg p-2.5 text-[10.5px] text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span>License Subtotal:</span>
                    <span>${subtotal} AUD</span>
                  </div>
                  <div className="flex justify-between border-b border-dashed border-slate-300 pb-1 mb-1">
                    <span>ATO 10% GST Component:</span>
                    <span>${gstAmount} AUD</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#2F241D]">
                    <span>Total Amount Charged:</span>
                    <span>{checkoutSuccessDetails.price}</span>
                  </div>
                </div>

                <div className="border-b border-[#D5C2A5]/40 pb-2 flex justify-between">
                  <span className="text-slate-500 uppercase font-bold">AUTHORIZATION CHANNEL:</span>
                  <strong className="text-[#3F5E4D] font-bold text-right">{checkoutSuccessDetails.dealerGroup}</strong>
                </div>

                <div className="border-b border-[#D5C2A5]/40 pb-2 flex justify-between">
                  <span className="text-slate-500 uppercase font-bold">REGION SCOPE:</span>
                  <strong className="text-[#3F5E4D] font-bold uppercase">{checkoutSuccessDetails.state} Node Hub</strong>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-500 uppercase font-bold">PROVISION TIMESTAMP:</span>
                  <span className="text-slate-500 text-right">{checkoutSuccessDetails.timestamp}</span>
                </div>
              </div>

              {/* Action utilities */}
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyText(checkoutSuccessDetails.orderId)}
                  className={`w-full py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 border-2 ${
                    copiedKey
                      ? "bg-[#3F5E4D] border-[#2C3C31] text-[#FAF5E8]"
                      : "bg-white border-[#D5C2A5] hover:border-[#BFAD90] text-[#2F241D]"
                  }`}
                  id="checkout-copy-key-btn"
                >
                  {copiedKey ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedKey ? "Key Copied!" : "Copy Secure License Key"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(true)}
                  className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-950 border-2 border-amber-300 rounded-xl font-bold uppercase tracking-wider text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                  id="checkout-generate-invoice-btn"
                >
                  📄 Generate Tax Invoice with ABN
                </button>
              </div>

              {/* Live Status indicator */}
              <div className="bg-emerald-50/60 border border-emerald-200 p-3 rounded-xl text-[10.5px] text-slate-600 text-left leading-relaxed flex gap-2">
                <span className="text-emerald-600 font-bold shrink-0 text-xs">💡</span>
                <span><strong>Live Session Confirmed:</strong> Your license state is active in local storage. All advanced calculators, specifications compares, and custom PDF exporting routes are now unlocked!</span>
              </div>

              {/* 📧 Email Notification Indicator */}
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-[11px] text-slate-700 text-left leading-relaxed space-y-2" id="email-confirmation-box">
                <div className="flex items-center gap-2 text-emerald-950 font-bold">
                  <span className="text-base">📧</span>
                  <span>License Key & Invoice Emailed Successfully</span>
                </div>
                <p className="text-slate-600 font-sans leading-relaxed">
                  A purchase receipt has been successfully generated and sent to <strong className="text-slate-800">{checkoutEmail || "your-email@example.com"}</strong>. This message includes your secure license access key (<strong className="text-emerald-800 font-mono text-[11px]">{checkoutSuccessDetails.orderId}</strong>) along with your official Tax Invoice attached as an offline-compliant PDF.
                </p>
                <div className="pt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      alert(`📬 Dynamic Email Inbox Preview\n\nFrom: payments@evguide.org.au\nTo: ${checkoutEmail || "your-email@example.com"}\nSubject: Your License Access Key & Official Tax Invoice - ${checkoutSuccessDetails.orderId}\n\nDear ${checkoutName || "Valued Customer"},\n\nThank you for choosing the Australian Electric Vehicle Guide. Your purchase has been processed successfully.\n\n🔑 YOUR UNIQUE ACCESS KEY: ${checkoutSuccessDetails.orderId}\n\n📄 ATTACHMENT DETAILS:\n- File Name: tax_invoice_${checkoutSuccessDetails.orderId.toLowerCase()}.pdf\n- ABN: 28 625 344 712\n- License Tier: ${checkoutSuccessDetails.itemTitle}\n- Price: ${checkoutSuccessDetails.price}\n\nYou can input this key anytime on the login/activation screen to restore your premium license and access features.\n\nSafe driving,\nAustralian EV Guide Licensing Hub Team`);
                    }}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] uppercase font-mono tracking-wider rounded-lg transition shadow-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>📬</span> Preview Emailed Invoice & Key
                  </button>
                </div>
              </div>

              {/* Invoice Modal Overlay */}
              {showInvoiceModal && (
                <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fade-in" id="invoice-modal-overlay">
                  <div className="bg-white border-2 border-slate-300 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                    {/* Modal Header */}
                    <div className="bg-[#FAF5E8] px-6 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">📄</span>
                        <div>
                          <h3 className="text-sm font-bold text-[#3F5E4D] uppercase tracking-wider font-mono">Official Tax Invoice</h3>
                          <p className="text-[10px] text-slate-500 font-mono">ABN Verification Copy</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowInvoiceModal(false)}
                        className="text-slate-400 hover:text-slate-600 font-bold px-2 py-1 text-xs rounded-lg transition"
                      >
                        ✕ CLOSE
                      </button>
                    </div>

                    {/* Modal Scrollable Content */}
                    <div className="p-8 space-y-6 overflow-y-auto font-sans text-xs text-slate-800" id="printable-invoice">
                      {/* Invoice Letterhead */}
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-slate-200">
                        <div className="space-y-1">
                          <h2 className="text-base font-bold text-slate-900 leading-tight uppercase tracking-tight">The Australian Electric Vehicle Guide</h2>
                          <p className="text-[10px] text-slate-500 font-mono">An Independent EV Community Publication Project</p>
                          <div className="pt-1.5 space-y-0.5 text-[9.5px] text-slate-500 font-mono">
                            <p>ABN: <span className="text-amber-800 font-bold">Pending Application</span></p>
                            <p>Vendor Name: <span className="font-bold text-slate-700">Aussie EV Guides</span></p>
                            <p>Location: Victoria, Australia</p>
                          </div>
                        </div>
                        <div className="text-left sm:text-right font-mono space-y-1 text-[9.5px]">
                          <span className="inline-block px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 font-black rounded uppercase tracking-wider mb-2 text-[8px]">TAX INVOICE</span>
                          <p className="text-slate-500">INVOICE ID: <span className="font-bold text-slate-800">INV-EV-{Math.floor(100000 + Math.random() * 900000)}</span></p>
                          <p className="text-slate-500">DATE: <span className="font-bold text-slate-800">{new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span></p>
                        </div>
                      </div>

                      {/* Personal Welcoming Message from the team */}
                      <div className="bg-[#FAF5E8]/60 border border-[#D5C2A5]/50 rounded-xl p-5 space-y-3 relative overflow-hidden text-left">
                        <div className="absolute -top-6 -right-6 text-slate-200/40 text-7xl font-serif pointer-events-none select-none">“</div>
                        <p className="font-bold text-slate-900 text-xs">A Warm Welcome from Aussie EV Guides</p>
                        <p className="leading-relaxed italic text-slate-700 text-[11px]">
                          "Dear {checkoutName || "EV Purchaser"},
                        </p>
                        <p className="leading-relaxed italic text-slate-700 text-[11px]">
                          Welcome to the premium suite of <strong className="text-[#3F5E4D]">The Australian Electric Vehicle Guide</strong>! Thank you so much for choosing to purchase your digital license pass today. Your support makes this independent, ad-free publication possible.
                        </p>
                        <p className="leading-relaxed italic text-slate-700 text-[11px]">
                          Embarking on an electric car journey is a wonderfully rewarding transition — not just for its significant running cost savings and environmental benefits, but for the sheer comfort, quiet power, and technological joy of driving electric. Whether you are navigating your daily school runs or planning ambitious road trips across our beautiful states, this suite is designed to give you precise confidence at every charge stop.
                        </p>
                        <p className="leading-relaxed italic text-slate-700 text-[11px]">
                          We wish you the absolute very best on your electric car journey! Drive safe, charge smart, and enjoy the smooth roads ahead."
                        </p>
                        <div className="pt-2 text-[10px] font-mono">
                          <p className="font-bold text-[#3F5E4D]">Aussie EV Guides</p>
                          <p className="text-[8.5px] text-slate-500">Editorial & Publishing Team</p>
                        </div>
                      </div>

                      {/* Bill To & Item Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200 text-left">
                        <div>
                          <p className="text-[9px] font-mono text-slate-400 uppercase tracking-wider font-bold block mb-1">BILL TO:</p>
                          <p className="text-xs font-bold text-slate-900">{checkoutName}</p>
                          <p className="text-[11px] text-slate-600">{checkoutEmail}</p>
                          {checkoutPhone && <p className="text-[11px] text-slate-600">Ph: {checkoutPhone}</p>}
                          <p className="text-[11px] text-slate-600 font-mono uppercase mt-1">{checkoutState} Node Hub Region</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-mono text-slate-400 uppercase tracking-wider font-bold block mb-1">PAYMENT STATUS:</p>
                          <p className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            Paid in Full &amp; Authorized
                          </p>
                          <p className="text-[11px] text-slate-500">Settled via Secure Token Validation</p>
                        </div>
                      </div>

                      {/* Line Item Table */}
                      <div className="space-y-2">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="border-b-2 border-slate-200 text-slate-500 font-mono text-[9px]">
                              <th className="pb-2 font-bold uppercase">Description</th>
                              <th className="pb-2 font-bold uppercase text-right">Qty</th>
                              <th className="pb-2 font-bold uppercase text-right">Unit Price</th>
                              <th className="pb-2 font-bold uppercase text-right">Total (AUD)</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-slate-100 text-slate-800 font-mono">
                              <td className="py-3 text-left">
                                <p className="font-bold text-xs text-slate-900">{checkoutSuccessDetails.itemTitle}</p>
                                <p className="text-[9px] text-slate-500">Secure license key: {checkoutSuccessDetails.orderId}</p>
                              </td>
                              <td className="py-3 text-right font-bold">1</td>
                              <td className="py-3 text-right">${numericPrice.toFixed(2)}</td>
                              <td className="py-3 text-right font-bold">${numericPrice.toFixed(2)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Final Tax Summary & Total */}
                      <div className="flex justify-end pt-4">
                        <div className="w-full max-w-xs font-mono text-[10px] text-slate-600 space-y-1.5 border-t border-slate-100 pt-3">
                          <div className="flex justify-between">
                            <span>Subtotal (excl. GST):</span>
                            <span>${subtotal} AUD</span>
                          </div>
                          <div className="flex justify-between border-b border-dashed border-slate-200 pb-1.5">
                            <span>ATO 10% GST Component:</span>
                            <span>${gstAmount} AUD</span>
                          </div>
                          <div className="flex justify-between font-black text-slate-900 text-sm">
                            <span>Grand Total:</span>
                            <span>${numericPrice.toFixed(2)} AUD</span>
                          </div>
                        </div>
                      </div>

                      {/* Disclaimer */}
                      <div className="pt-6 border-t border-slate-100 text-[8.5px] text-slate-400 font-mono text-center leading-relaxed">
                        Thank you for your business. For any customer support or inquiries, please contact the National Electric Vehicle Guide showroom desks directly via the live feedback community ledger. All sales support independent regional reporting.
                      </div>
                    </div>

                    {/* Modal Action Buttons Footer */}
                    <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5 sm:justify-end shrink-0">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        🖨️ PRINT INVOICE
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInvoiceModal(false)}
                        className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer"
                      >
                        DISMISS
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={onLaunchSuite}
                  className="w-full py-3.5 bg-[#3F5E4D] hover:bg-[#4E735F] text-[#FAF5E8] text-xs font-extrabold uppercase tracking-widest rounded-xl transition cursor-pointer border-2 border-[#2C3C31] shadow-md hover:shadow-lg flex items-center justify-center gap-1.5"
                  id="checkout-launch-suite-btn"
                >
                  <span>⚡ LAUNCH THE ELECTRIC VEHICLE GUIDE</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
