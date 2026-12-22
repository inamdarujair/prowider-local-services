import { NextRequest } from "next/server";
import { webhookController } from "@/backend/controllers/webhook.controller";

export async function POST(req: NextRequest) {
  return webhookController.handlePaymentSuccess(req);
}
