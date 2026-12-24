import crypto from "crypto";

export type GatewayName =
  | "razorpay"
  | "stripe"
  | "paypal"
  | "wallet"
  | "cod"
  | "emi"
  | "upi"
  | "card"
  | "netbanking"
  | "demo";

export interface GatewayStatus {
  name: GatewayName;
  label: string;
  mode: "live" | "sandbox";
  configured: boolean;
  supportedMethods: string[];
}

export interface CreatePaymentInput {
  orderId: string;
  amountMinor: number; // paise / cents
  currency: string;
  idempotencyKey: string;
  method: GatewayName;
}

export interface PaymentIntentResult {
  gateway: GatewayName;
  mode: "live" | "sandbox";
  intentId: string;
  status: "requires_confirmation" | "succeeded" | "pending_cod";
  idempotencyKey: string;
  amountMinor: number;
  currency: string;
}

export interface IPaymentGateway {
  name: GatewayName;
  isConfigured(): boolean;
  createIntent(input: CreatePaymentInput): PaymentIntentResult;
  verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean;
}

function safeCompareHmac(rawBody: string, signature: string, secret: string): boolean {
  if (!rawBody || !signature || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

class StandardGatewayAdapter implements IPaymentGateway {
  constructor(
    public name: GatewayName,
    private envCheck: () => boolean
  ) {}

  isConfigured(): boolean {
    return this.envCheck();
  }

  createIntent(input: CreatePaymentInput): PaymentIntentResult {
    const mode = this.isConfigured() ? "live" : "sandbox";
    const intentId = `pi_${this.name}_${crypto
      .createHash("sha256")
      .update(`${input.idempotencyKey}:${input.orderId}`)
      .digest("hex")
      .slice(0, 16)}`;

    return {
      gateway: this.name,
      mode,
      intentId,
      status: this.name === "cod" ? "pending_cod" : "succeeded",
      idempotencyKey: input.idempotencyKey,
      amountMinor: input.amountMinor,
      currency: input.currency,
    };
  }

  verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
    return safeCompareHmac(rawBody, signature, secret);
  }
}

export class PaymentOrchestrator {
  private static instance: PaymentOrchestrator;
  private adapters: Map<GatewayName, IPaymentGateway> = new Map();
  private idempotencyCache: Map<string, { response: any; createdAt: number }> = new Map();

  private constructor() {
    const razorpayLive = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const stripeLive = () => Boolean(process.env.STRIPE_SECRET_KEY);
    const paypalLive = () => Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);

    this.adapters.set("razorpay", new StandardGatewayAdapter("razorpay", razorpayLive));
    this.adapters.set("stripe", new StandardGatewayAdapter("stripe", stripeLive));
    this.adapters.set("paypal", new StandardGatewayAdapter("paypal", paypalLive));
    this.adapters.set("upi", new StandardGatewayAdapter("upi", razorpayLive));
    this.adapters.set("netbanking", new StandardGatewayAdapter("netbanking", razorpayLive));
    this.adapters.set("emi", new StandardGatewayAdapter("emi", razorpayLive));
    this.adapters.set("card", new StandardGatewayAdapter("card", () => stripeLive() || razorpayLive()));
    this.adapters.set("wallet", new StandardGatewayAdapter("wallet", () => true));
    this.adapters.set("cod", new StandardGatewayAdapter("cod", () => true));
    this.adapters.set("demo", new StandardGatewayAdapter("demo", () => false));
  }

  public static getInstance(): PaymentOrchestrator {
    if (!PaymentOrchestrator.instance) {
      PaymentOrchestrator.instance = new PaymentOrchestrator();
    }
    return PaymentOrchestrator.instance;
  }

  public getAdapter(name: GatewayName): IPaymentGateway {
    return this.adapters.get(name) || this.adapters.get("demo")!;
  }

  public getGatewayStatuses(): GatewayStatus[] {
    return [
      {
        name: "razorpay",
        label: "Razorpay (India)",
        configured: this.getAdapter("razorpay").isConfigured(),
        mode: this.getAdapter("razorpay").isConfigured() ? "live" : "sandbox",
        supportedMethods: ["UPI", "RuPay / Visa / MC", "Net Banking", "No-Cost EMI", "Wallets"],
      },
      {
        name: "stripe",
        label: "Stripe (Global)",
        configured: this.getAdapter("stripe").isConfigured(),
        mode: this.getAdapter("stripe").isConfigured() ? "live" : "sandbox",
        supportedMethods: ["International Cards", "Apple Pay", "Google Pay", "Link"],
      },
      {
        name: "paypal",
        label: "PayPal",
        configured: this.getAdapter("paypal").isConfigured(),
        mode: this.getAdapter("paypal").isConfigured() ? "live" : "sandbox",
        supportedMethods: ["PayPal Balance", "Pay-in-4", "Cards"],
      },
      {
        name: "wallet",
        label: "ShopSphere Wallet & Pay Later",
        configured: true,
        mode: "live",
        supportedMethods: ["Instant Store Credit", "Pay Later 0%"],
      },
      {
        name: "cod",
        label: "Cash on Delivery",
        configured: true,
        mode: "live",
        supportedMethods: ["Cash", "QR on Delivery"],
      },
    ];
  }

  public getIdempotentResponse(key: string): any | null {
    if (!key) return null;
    const entry = this.idempotencyCache.get(key);
    if (!entry) return null;
    // Expire idempotency records after 15 minutes
    if (Date.now() - entry.createdAt > 15 * 60 * 1000) {
      this.idempotencyCache.delete(key);
      return null;
    }
    return entry.response;
  }

  public setIdempotentResponse(key: string, response: any): void {
    if (!key) return;
    if (this.idempotencyCache.size > 2000) {
      const oldestKey = this.idempotencyCache.keys().next().value;
      if (oldestKey) this.idempotencyCache.delete(oldestKey);
    }
    this.idempotencyCache.set(key, { response, createdAt: Date.now() });
  }
}
