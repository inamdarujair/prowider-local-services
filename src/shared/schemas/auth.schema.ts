import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or mobile is required"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(true),
});

export type LoginInput = z.infer<typeof loginSchema>;
