import { apiRequest } from "@/frontend/services/apiClient";
import type {
  ProviderDTO,
  SubscriptionDTO,
  PaymentDTO,
  PaymentEventDTO,
} from "@/shared/types/domain";

export async function fetchSubscriptionOverview(providerId?: string) {
  const url = providerId
    ? `/api/subscribe?providerId=${encodeURIComponent(providerId)}`
    : "/api/subscribe";
  return apiRequest<{
    provider: ProviderDTO;
    subscription: SubscriptionDTO | null;
    payments: PaymentDTO[];
    events: PaymentEventDTO[];
  }>(url);
}

export async function createPendingSubscription(providerId?: string) {
  return apiRequest<{
    message: string;
    subscription: SubscriptionDTO;
    payment: PaymentDTO;
  }>("/api/subscribe", {
    method: "POST",
    body: JSON.stringify({ providerId }),
  });
}
