import { Router } from "express";
import { PaymentOrchestrator, GatewayName } from "../services/paymentOrchestrator.js";

const router = Router();
const orchestrator = PaymentOrchestrator.getInstance();

// GET /api/v1/payments/gateways - Return live vs sandbox gateway readiness
router.get("/gateways", (_req, res) => {
  return res.json({
    gateways: orchestrator.getGatewayStatuses(),
    pciMode: "SAQ-A Tokenized",
  });
});

// POST /api/v1/payments/webhook/:gateway - Verified HMAC webhook endpoint skeleton
router.post("/webhook/:gateway", (req, res) => {
  const gatewayName = req.params.gateway as GatewayName;
  const adapter = orchestrator.getAdapter(gatewayName);
  const signature =
    (req.headers["x-razorpay-signature"] as string) ||
    (req.headers["stripe-signature"] as string) ||
    (req.headers["x-webhook-signature"] as string) ||
    "";

  const secret =
    gatewayName === "razorpay"
      ? process.env.RAZORPAY_WEBHOOK_SECRET || ""
      : gatewayName === "stripe"
      ? process.env.STRIPE_WEBHOOK_SECRET || ""
      : process.env.PAYMENT_WEBHOOK_SECRET || "";

  if (!secret) {
    return res.status(501).json({
      error: `Webhook secret for ${gatewayName} is not configured in environment variables.`,
    });
  }

  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  const valid = adapter.verifyWebhookSignature(rawBody, signature, secret);
  if (!valid) {
    return res.status(401).json({ error: "Invalid webhook signature" });
  }

  return res.json({ received: true, gateway: gatewayName });
});

export default router;
