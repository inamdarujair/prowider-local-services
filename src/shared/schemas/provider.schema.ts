import { z } from "zod";
import { INDIAN_MOBILE_REGEX } from "@/shared/schemas/lead.schema";

export const createProviderSchema = z.object({
  providerName: z.string().trim().min(2, "Business name is required"),
  ownerName: z.string().trim().min(2, "Owner/contact name is required"),
  city: z.string().trim().min(2, "City is required"),
  contactEmail: z.string().trim().email("Valid business email is required"),
  contactMobile: z
    .string()
    .trim()
    .regex(
      INDIAN_MOBILE_REGEX,
      "Valid 10-digit Indian mobile number is required"
    ),
  password: z.string().min(6, "Initial password must be at least 6 characters"),
  serviceIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one eligible service"),
  monthlyQuota: z.number().int().min(1).max(500).default(10),
  isActive: z.boolean().optional().default(true),
});

export const updateProviderSchema = z.object({
  providerName: z.string().trim().min(2).optional(),
  ownerName: z.string().trim().min(2).optional(),
  city: z.string().trim().min(2).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactMobile: z.string().trim().regex(INDIAN_MOBILE_REGEX).optional(),
  serviceIds: z.array(z.string().min(1)).min(1).optional(),
  monthlyQuota: z.number().int().min(1).max(500).optional(),
  isActive: z.boolean().optional(),
});

export type CreateProviderInput = z.infer<typeof createProviderSchema>;
export type UpdateProviderInput = z.infer<typeof updateProviderSchema>;
