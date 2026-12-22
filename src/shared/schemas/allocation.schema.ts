import { z } from "zod";

export const processAllocationSchema = z.object({
  leadId: z.string().min(1, "leadId is required"),
});

export const retryAllocationSchema = z.object({
  leadId: z.string().optional(),
});

export const webhookPayloadSchema = z.object({
  eventId: z.string().optional(),
  eventType: z.enum(["payment.succeeded", "payment.failed"]).optional(),
  paymentId: z.string().optional(),
  providerId: z.string().optional(),
});

export type WebhookPayloadInput = z.infer<typeof webhookPayloadSchema>;
