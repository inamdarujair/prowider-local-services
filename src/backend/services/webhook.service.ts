import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "@/backend/config/env";
import { connectDB } from "@/backend/config/db";
import { subscriptionRepository } from "@/backend/repositories/subscription.repository";
import { emitSocketEvent } from "@/backend/sockets/io";
import { AppError } from "@/backend/middleware/errorHandler";
import type { WebhookPayloadInput } from "@/shared/schemas/allocation.schema";

export function signWebhookPayload(
  payload: string,
  secret = env.webhookSecret
): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signature: string | null,
  secret = env.webhookSecret
): boolean {
  if (!signature) return false;
  const expected = signWebhookPayload(payload, secret);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export const webhookService = {
  async processPaymentWebhook(rawBody: string, signature: string | null) {
    let payload: WebhookPayloadInput;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      throw new AppError("Invalid JSON payload", 400);
    }

    const eventId = payload.eventId || `evt_${Date.now()}`;
    await connectDB();

    const signatureValid = verifyWebhookSignature(rawBody, signature);
    if (!signatureValid) {
      await subscriptionRepository.recordRejectedEvent(eventId);
      throw new AppError("Invalid webhook signature", 401);
    }

    const existingEvent = await subscriptionRepository.findEventById(eventId);
    if (existingEvent) {
      return {
        message: "Duplicate webhook event ignored (idempotent)",
        eventId,
        status: "duplicate",
      };
    }

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        if (payload.eventType === "payment.failed") {
          await subscriptionRepository.createPaymentEvent(
            {
              eventId,
              signatureValid: true,
              processingStatus: "failed",
            },
            session
          );

          if (payload.paymentId) {
            await subscriptionRepository.markPaymentFailed(
              payload.paymentId,
              eventId,
              session
            );
          }
          return;
        }

        await subscriptionRepository.createPaymentEvent(
          {
            eventId,
            signatureValid: true,
            processingStatus: "processed",
          },
          session
        );

        await subscriptionRepository.activateSubscriptionAndResetQuota(
          {
            eventId,
            paymentId: payload.paymentId,
            providerId: payload.providerId,
          },
          session
        );
      });

      emitSocketEvent("quota:updated", { providerId: payload.providerId });

      return {
        message: "Webhook processed",
        eventId,
        eventType: payload.eventType || "payment.succeeded",
      };
    } finally {
      await session.endSession();
    }
  },
};
