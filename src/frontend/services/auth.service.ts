import { apiRequest } from "@/frontend/services/apiClient";
import type { LoginInput } from "@/shared/schemas/auth.schema";
import type { SessionUser } from "@/shared/types/domain";

export async function login(input: LoginInput) {
  return apiRequest<{
    user: {
      id: string;
      name: string;
      email: string;
      role: "admin" | "provider";
      providerId?: string;
    };
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function logout() {
  return apiRequest<{ ok: boolean }>("/api/auth/logout", {
    method: "POST",
  });
}

export async function getCurrentUser() {
  return apiRequest<{ user: SessionUser | null }>("/api/auth/me");
}
