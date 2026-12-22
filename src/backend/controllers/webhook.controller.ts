import { NextRequest, NextResponse } from "next/server";
import { webhookService } from "@/backend/services/webhook.service";
import { checkRateLimit } from "@/backend/middleware/rateLimiter";
import { handleApiError } from "@/backend/middleware/errorHandler";

export const webhookController = {
  async handlePaymentSuccess(req: NextRequest) {
    const rateLimited = checkRateLimit(req, "webhook_payment", 60, 60_000);
    if (rateLimited) return rateLimited;

    try {
      const rawBody = await req.text();
      const signature = req.headers.get("x-prowider-signature");
      const result = await webhookService.processPaymentWebhook(
        rawBody,
        signature
      );
      return NextResponse.json(result, { status: 200 });
    } catch (err) {
      return handleApiError(
        err,
        "POST /api/webhook/payment-success",
        "Webhook processing failed"
      );
    }
  },
};
