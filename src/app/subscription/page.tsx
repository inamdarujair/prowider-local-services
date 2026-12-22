"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { Card } from "@/frontend/components/ui/Card";
import { Badge } from "@/frontend/components/ui/Badge";
import { Button } from "@/frontend/components/ui/Button";
import { getCurrentUser } from "@/frontend/services/auth.service";
import {
  createPendingSubscription,
  fetchSubscriptionOverview,
} from "@/frontend/services/subscription.service";
import {
  formatCurrencyINR,
  formatDateOnly,
  formatDateTime,
} from "@/frontend/utils/formatters";
import type {
  PaymentDTO,
  ProviderDTO,
  SessionUser,
  SubscriptionDTO,
} from "@/shared/types/domain";

export default function SubscriptionPage() {
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [provider, setProvider] = useState<ProviderDTO | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionDTO | null>(
    null
  );
  const [payments, setPayments] = useState<PaymentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchSubscriptionOverview();
      setProvider(data.provider);
      setSubscription(data.subscription);
      setPayments(data.payments || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load subscription information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const auth = await getCurrentUser();
        if (!active) return;
        if (!auth.user) {
          router.replace("/login");
          return;
        }
        setSessionUser(auth.user);
        const data = await fetchSubscriptionOverview();
        if (!active) return;
        setProvider(data.provider);
        setSubscription(data.subscription);
        setPayments(data.payments || []);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load subscription information."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubscribe() {
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      const data = await createPendingSubscription(provider?._id);
      setMessage(data.message);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to initiate subscription."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell userRole={sessionUser?.role} userName={sessionUser?.name}>
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-semibold text-[#17231F]">
              Subscription &amp; Billing
            </h1>
            <p className="text-sm text-[#66736D] mt-0.5">
              Manage monthly lead quota plan, renewal dates, and verified
              payment history.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={handleSubscribe}
            loading={submitting}
          >
            <CreditCard className="w-4 h-4" />
            Subscribe / Renew Plan (₹999/mo)
          </Button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#D9534F]/10 border border-[#D9534F]/25 text-sm text-[#D9534F] flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="p-4 rounded-xl bg-[#EEF6F2] border border-[#075C46]/20 text-sm text-[#075C46] flex items-center gap-2.5">
            <Clock className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <Card className="h-40 animate-pulse">
            <div />
          </Card>
        ) : (
          <>
            <div className="grid sm:grid-cols-3 gap-4">
              <Card className="space-y-1.5">
                <span className="text-xs text-[#66736D]">
                  Current Subscription
                </span>
                <div className="flex items-center gap-2">
                  <p className="text-xl font-semibold text-[#17231F]">
                    Pro Monthly Plan
                  </p>
                  <Badge
                    variant={
                      provider?.subscriptionStatus === "active"
                        ? "success"
                        : "warning"
                    }
                  >
                    {provider?.subscriptionStatus || "active"}
                  </Badge>
                </div>
                <p className="text-xs text-[#66736D]">
                  {provider?.providerName || "Provider 1"}
                </p>
              </Card>

              <Card className="space-y-1.5">
                <span className="text-xs text-[#66736D]">Quota Usage</span>
                <p className="text-xl font-semibold text-[#17231F]">
                  {provider?.monthlyLeadCount ?? 0} /{" "}
                  {provider?.monthlyQuota ?? 10} leads
                </p>
                <p className="text-xs text-[#239B65]">
                  Resets on verified payment webhook
                </p>
              </Card>

              <Card className="space-y-1.5">
                <span className="text-xs text-[#66736D]">Renewal Date</span>
                <p className="text-xl font-semibold text-[#17231F]">
                  {formatDateOnly(subscription?.renewalDate)}
                </p>
                <p className="text-xs text-[#66736D] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#075C46]" />
                  HMAC-SHA256 webhook protected
                </p>
              </Card>
            </div>

            <Card padding="none" className="overflow-hidden">
              <div className="p-5 border-b border-[#DCE6E0]">
                <h2 className="text-[18px] font-semibold text-[#17231F]">
                  Payment History
                </h2>
                <p className="text-xs text-[#66736D]">
                  Only verified payment webhooks activate subscriptions and
                  reset monthly quotas.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE6E0] bg-[#EEF6F2]/60 text-[12px] font-medium text-[#66736D]">
                      <th className="py-3 px-4">Payment ID</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Webhook Event ID</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6E0] text-sm">
                    {payments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-sm text-[#66736D]"
                        >
                          No payment records yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p._id} className="hover:bg-[#EEF6F2]/40">
                          <td className="py-3 px-4 font-mono text-xs text-[#66736D]">
                            {p._id}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#17231F]">
                            {formatCurrencyINR(p.amount)}
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={
                                p.status === "succeeded"
                                  ? "success"
                                  : p.status === "failed"
                                  ? "error"
                                  : "warning"
                              }
                            >
                              {p.status === "succeeded" && (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              {p.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#66736D]">
                            {p.paymentEventId || "—"}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#66736D]">
                            {formatDateTime(p.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
