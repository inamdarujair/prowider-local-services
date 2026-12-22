import { z } from "zod";
import { LEAD_STATUSES } from "@/shared/constants/services";

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const createLeadSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters)."),
  mobile: z
    .string()
    .trim()
    .regex(
      INDIAN_MOBILE_REGEX,
      "Enter a valid 10-digit Indian mobile number starting with 6–9."
    ),
  city: z.string().trim().min(2, "Please enter your city."),
  serviceName: z.string().optional(),
  serviceId: z.string().optional(),
  description: z
    .string()
    .trim()
    .min(10, "Please describe your requirement (at least 10 characters)."),
});

export const updateLeadStatusSchema = z.object({
  leadStatus: z.enum(LEAD_STATUSES),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;
