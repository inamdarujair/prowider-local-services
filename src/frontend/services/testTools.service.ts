import type { PaymentEventDTO } from "@/shared/types/domain";

export interface QuotaRow {
  _id: string;
  providerName: string;
  monthlyLeadCount: number;
  monthlyQuota: number;
  remainingQuota: number;
  isActive: boolean;
}

export interface MonitoringState {
  pendingLeads: {
    _id: string;
    customerName: string;
    allocationFailureReason?: string;
  }[];
  failedNotifications: { _id: string; lastError?: string }[];
  paymentEvents: PaymentEventDTO[];
}

export async function fetchTestQuotas() {
  const res = await fetch("/api/test-tools/quotas");
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

export async function fetchTestPending() {
  const res = await fetch("/api/test-tools/pending");
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

export async function invokeTestAction(
  url: string,
  body?: Record<string, unknown>
) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}
