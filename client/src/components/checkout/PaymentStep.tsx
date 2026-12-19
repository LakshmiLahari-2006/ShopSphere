import React, { useState, useMemo } from "react";
import {
  CreditCard,
  QrCode,
  Banknote,
  ShieldCheck,
  Check,
  Sparkles,
  Landmark,
  Wallet,
  CalendarClock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export type PaymentMethodType =
  | "demo"
  | "upi"
  | "card"
  | "netbanking"
  | "emi"
  | "wallet"
  | "cod";

interface PaymentStepProps {
  method: PaymentMethodType;
  onSelectMethod: (method: PaymentMethodType) => void;
  totalAmount: number;
  onPlaceOrder: () => void;
  isProcessing: boolean;
}

const POPULAR_BANKS = [
  { id: "HDFC", name: "HDFC Bank", badge: "HD" },
  { id: "ICICI", name: "ICICI Bank", badge: "IC" },
  { id: "SBI", name: "State Bank of India", badge: "SB" },
  { id: "AXIS", name: "Axis Bank", badge: "AX" },
  { id: "KOTAK", name: "Kotak Mahindra", badge: "KM" },
  { id: "PNB", name: "Punjab National Bank", badge: "PN" },
];

const ALL_BANKS = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
  "IndusInd Bank",
  "IDFC FIRST Bank",
  "Union Bank of India",
  "Yes Bank",
];

const UPI_APPS = [
  { id: "gpay", label: "Google Pay", suffix: "@okhdfcbank" },
  { id: "phonepe", label: "PhonePe", suffix: "@ybl" },
  { id: "paytm", label: "Paytm UPI", suffix: "@paytm" },
  { id: "bhim", label: "BHIM", suffix: "@upi" },
];

const WALLETS = [
  { id: "shopsphere", name: "ShopSphere Pay Later", desc: "0% interest for 30 days • Instant approval", tag: "Popular" },
  { id: "paytm", name: "Paytm Wallet", desc: "Instant one-tap wallet debit" },
  { id: "phonepe", name: "PhonePe Wallet", desc: "Fast balance checkout" },
  { id: "mobikwik", name: "MobiKwik", desc: "Up to ₹150 SuperCash cashback" },
  { id: "freecharge", name: "Freecharge", desc: "Seamless linked wallet payment" },
];

const EMI_PLANS = [
  { months: 3, rate: 0, label: "No-Cost EMI" },
  { months: 6, rate: 0, label: "No-Cost EMI" },
  { months: 9, rate: 12, label: "Standard EMI" },
  { months: 12, rate: 14, label: "Standard EMI" },
];

function detectCardNetwork(num: string): string {
  const digits = num.replace(/\D/g, "");
  if (digits.startsWith("4")) return "VISA";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "MasterCard";
  if (/^(60|65|81|82|508)/.test(digits)) return "RuPay";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Card";
}

/** Deterministic crisp SVG QR pattern for simulated UPI QR preview */
const DemoQrSvg: React.FC = () => {
  const cells = useMemo(() => {
    const grid: boolean[] = [];
    const size = 19;
    const isFinder = (r: number, c: number) =>
      (r < 6 && c < 6) || (r < 6 && c >= size - 6) || (r >= size - 6 && c < 6);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFinder(r, c)) {
          const lr = r >= size - 6 ? r - (size - 6) : r;
          const lc = c >= size - 6 ? c - (size - 6) : c;
          const onBorder = lr === 0 || lr === 5 || lc === 0 || lc === 5;
          const inCore = lr >= 2 && lr <= 3 && lc >= 2 && lc <= 3;
          grid.push(onBorder || inCore);
        } else {
          const hash = ((r * 31 + c * 17 + r * c * 7) % 11);
          grid.push(hash < 5);
        }
      }
    }
    return grid;
  }, []);

  return (
    <svg viewBox="0 0 19 19" className="w-28 h-28 bg-white p-2 rounded-xl border border-slate-200 shadow-inner">
      {cells.map((filled, i) =>
        filled ? (
          <rect
            key={i}
            x={i % 19}
            y={Math.floor(i / 19)}
            width={1}
            height={1}
            rx={0.15}
            className="fill-slate-900"
          />
        ) : null
      )}
    </svg>
  );
};

export const PaymentStep: React.FC<PaymentStepProps> = ({
  method,
  onSelectMethod,
  totalAmount,
  onPlaceOrder,
  isProcessing,
}) => {
  // UPI states
  const [upiMode, setUpiMode] = useState<"id" | "qr">("id");
  const [upiId, setUpiId] = useState("");
  const [upiApp, setUpiApp] = useState("gpay");
  const [upiVerified, setUpiVerified] = useState<boolean | null>(null);

  // Card states
  const [cardNumber, setCardNumber] = useState("4532 8910 2234 8921");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("842");
  const [cardName, setCardName] = useState("RAHUL SHARMA");

  // Net Banking states
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");

  // EMI states
  const [emiMonths, setEmiMonths] = useState(3);
  const [emiBank, setEmiBank] = useState("HDFC Bank");

  // Wallet states
  const [selectedWallet, setSelectedWallet] = useState("shopsphere");

  const formatINR = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  const handleVerifyUpi = () => {
    const valid = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim());
    setUpiVerified(valid);
  };

  const handleCardNumberChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(.{4})/g, "$1 ").trim();
    setCardNumber(formatted);
  };

  const cardNetwork = detectCardNetwork(cardNumber);

  const calcMonthlyEmi = (months: number, annualRate: number) => {
    if (annualRate === 0) return Math.ceil(totalAmount / months);
    const r = annualRate / 12 / 100;
    const emi = (totalAmount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    return Math.ceil(emi);
  };

  const activeEmiPlan = EMI_PLANS.find((p) => p.months === emiMonths) || EMI_PLANS[0];
  const monthlyEmi = calcMonthlyEmi(activeEmiPlan.months, activeEmiPlan.rate);

  const ctaLabel =
    method === "cod"
      ? `Confirm COD Order • ${formatINR(totalAmount)}`
      : method === "emi"
      ? `Pay via ${activeEmiPlan.months}-Mo EMI • ${formatINR(monthlyEmi)}/mo`
      : `Pay Securely • ${formatINR(totalAmount)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">Select Payment Method</h3>
          <p className="text-xs text-slate-500">
            Choose from 7 verified checkout options — encrypted demo payment simulation
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" />
          SSL Secured
        </span>
      </div>

      <div className="space-y-3">
        {/* 1. Express 1-Click Pay */}
        <div
          onClick={() => onSelectMethod("demo")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "demo"
              ? "border-emerald-500 bg-emerald-50/40 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 text-sm">Express 1-Click Pay</h4>
                  <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                    Fastest
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Instant simulated payment with automated order confirmation
                </p>
              </div>
            </div>
            {method === "demo" && (
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>

        {/* 2. UPI / QR Code */}
        <div
          onClick={() => onSelectMethod("upi")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "upi"
              ? "border-indigo-600 bg-indigo-50/35 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">UPI / Scan QR Code</h4>
                <p className="text-xs text-slate-500">Google Pay, PhonePe, Paytm, BHIM</p>
              </div>
            </div>
            {method === "upi" && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {method === "upi" && (
            <div
              className="mt-4 pt-3 border-t border-indigo-100 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Toggle UPI ID vs Scan QR */}
              <div className="flex gap-2 bg-white p-1 rounded-xl border border-indigo-100 w-fit">
                <button
                  type="button"
                  onClick={() => setUpiMode("id")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    upiMode === "id" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Enter UPI ID
                </button>
                <button
                  type="button"
                  onClick={() => setUpiMode("qr")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    upiMode === "qr" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Scan QR Code
                </button>
              </div>

              {upiMode === "id" ? (
                <div className="space-y-3">
                  {/* App quick-select */}
                  <div className="flex flex-wrap gap-2">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          setUpiApp(app.id);
                          const local = upiId.split("@")[0] || "rahul.sharma";
                          setUpiId(`${local}${app.suffix}`);
                          setUpiVerified(null);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                          upiApp === app.id
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                        }`}
                      >
                        {app.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="yourname@okhdfcbank"
                      value={upiId}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        setUpiVerified(null);
                      }}
                      className="flex-1 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyUpi}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl"
                    >
                      Verify
                    </button>
                  </div>

                  {upiVerified === true && (
                    <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      UPI ID verified! Ready for instant payment.
                    </p>
                  )}
                  {upiVerified === false && (
                    <p className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Enter a valid UPI ID (example: name@okhdfcbank).
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-white rounded-xl border border-indigo-100">
                  <DemoQrSvg />
                  <div className="space-y-1 text-center sm:text-left">
                    <p className="text-xs font-bold text-slate-900">
                      Scan with any UPI app to pay {formatINR(totalAmount)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Supports Google Pay, PhonePe, Paytm, Cred & BHIM. Click Place Order below to confirm simulated payment.
                    </p>
                    <span className="inline-block text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                      shopsphere.pay@icici
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Credit / Debit Card */}
        <div
          onClick={() => onSelectMethod("card")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "card"
              ? "border-indigo-600 bg-indigo-50/35 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Credit or Debit Card</h4>
                <p className="text-xs text-slate-500">Visa, MasterCard, RuPay, American Express</p>
              </div>
            </div>
            {method === "card" && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {method === "card" && (
            <div
              className="mt-4 pt-3 border-t border-indigo-100 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Live Mini Card Visual */}
              <div className="rounded-2xl bg-gradient-to-tr from-slate-900 via-indigo-950 to-indigo-700 text-white p-4 shadow-md flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-indigo-200 font-bold">
                  <span>ShopSphere Secure Card</span>
                  <span className="px-2 py-0.5 rounded bg-white/15 text-white">{cardNetwork}</span>
                </div>
                <p className="font-mono text-sm sm:text-base tracking-widest font-semibold">
                  {cardNumber || "•••• •••• •••• ••••"}
                </p>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="uppercase tracking-wider truncate max-w-[180px]">
                    {cardName || "CARDHOLDER NAME"}
                  </span>
                  <span className="font-mono">{cardExpiry || "MM/YY"}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => handleCardNumberChange(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Thru (MM/YY)</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ""))}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name on Card</label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* 4. Net Banking */}
        <div
          onClick={() => onSelectMethod("netbanking")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "netbanking"
              ? "border-indigo-600 bg-indigo-50/35 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Net Banking</h4>
                <p className="text-xs text-slate-500">HDFC, ICICI, SBI, Axis, Kotak & 40+ banks</p>
              </div>
            </div>
            {method === "netbanking" && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {method === "netbanking" && (
            <div
              className="mt-4 pt-3 border-t border-indigo-100 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {POPULAR_BANKS.map((bank) => {
                  const active = selectedBank === bank.name;
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => setSelectedBank(bank.name)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-[10px] font-black flex items-center justify-center shrink-0 ${
                          active ? "bg-white/20 text-white" : "bg-slate-100 text-indigo-700"
                        }`}
                      >
                        {bank.badge}
                      </span>
                      <span className="text-[11px] font-bold truncate">{bank.name}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Or choose another bank
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {ALL_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* 5. No-Cost EMI */}
        <div
          onClick={() => onSelectMethod("emi")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "emi"
              ? "border-indigo-600 bg-indigo-50/35 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 text-sm">EMI (Easy Monthly Installments)</h4>
                  <span className="text-[10px] font-bold bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full">
                    No-Cost Available
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Split into 3, 6, 9, or 12 months • Starts at {formatINR(Math.ceil(totalAmount / 12))}/mo
                </p>
              </div>
            </div>
            {method === "emi" && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {method === "emi" && (
            <div
              className="mt-4 pt-3 border-t border-indigo-100 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {EMI_PLANS.map((plan) => {
                  const perMonth = calcMonthlyEmi(plan.months, plan.rate);
                  const active = emiMonths === plan.months;
                  return (
                    <button
                      key={plan.months}
                      type="button"
                      onClick={() => setEmiMonths(plan.months)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? "bg-violet-600 text-white border-violet-600 shadow-sm"
                          : "bg-white text-slate-800 border-slate-200 hover:border-violet-300"
                      }`}
                    >
                      <p className="text-xs font-extrabold">{plan.months} Months</p>
                      <p className={`text-[11px] font-bold ${active ? "text-violet-100" : "text-indigo-700"}`}>
                        {formatINR(perMonth)}/mo
                      </p>
                      <p className={`text-[9px] font-semibold mt-0.5 ${active ? "text-white/80" : "text-emerald-700"}`}>
                        {plan.rate === 0 ? "0% No-Cost" : `${plan.rate}% p.a.`}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] bg-white px-3 py-2 rounded-xl border border-indigo-100">
                <span className="text-slate-600">Issuer Bank:</span>
                <select
                  value={emiBank}
                  onChange={(e) => setEmiBank(e.target.value)}
                  className="font-bold text-slate-900 bg-transparent focus:outline-none"
                >
                  {ALL_BANKS.slice(0, 6).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* 6. Wallets & Pay Later */}
        <div
          onClick={() => onSelectMethod("wallet")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "wallet"
              ? "border-indigo-600 bg-indigo-50/35 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Wallets & Pay Later</h4>
                <p className="text-xs text-slate-500">ShopSphere Pay Later, Paytm, PhonePe, MobiKwik</p>
              </div>
            </div>
            {method === "wallet" && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {method === "wallet" && (
            <div
              className="mt-4 pt-3 border-t border-indigo-100 space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              {WALLETS.map((w) => {
                const active = selectedWallet === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWallet(w.id)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                      active
                        ? "bg-white border-indigo-600 ring-1 ring-indigo-300"
                        : "bg-white/70 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{w.name}</span>
                        {w.tag && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                            {w.tag}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">{w.desc}</p>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        active ? "border-indigo-600 bg-indigo-600" : "border-slate-300"
                      }`}
                    >
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 7. Cash on Delivery */}
        <div
          onClick={() => onSelectMethod("cod")}
          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
            method === "cod"
              ? "border-indigo-600 bg-indigo-50/35 shadow-sm"
              : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Banknote className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Cash on Delivery (COD)</h4>
                <p className="text-xs text-slate-500">Pay cash or scan QR when your order arrives</p>
              </div>
            </div>
            {method === "cod" && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Trust reassurance banner */}
      <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-500">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>256-bit encrypted simulated checkout — no real money is charged.</span>
      </div>

      <div className="pt-3 border-t border-slate-100">
        <button
          onClick={onPlaceOrder}
          disabled={isProcessing}
          className="w-full py-3.5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-extrabold text-base rounded-2xl shadow-lg shadow-indigo-500/25 transition-all active:scale-98 disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {isProcessing ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Processing Your Order...
            </span>
          ) : (
            <span>{ctaLabel}</span>
          )}
        </button>
      </div>
    </div>
  );
};
