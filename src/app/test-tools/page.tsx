"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FlaskConical,
  Zap,
  CreditCard,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { Card } from "@/frontend/components/ui/Card";
import { Button } from "@/frontend/components/ui/Button";
import { Badge } from "@/frontend/components/ui/Badge";
import {
  fetchTestPending,
  fetchTestQuotas,
  invokeTestAction,
  type MonitoringState,
  type QuotaRow,
} from "@/frontend/services/testTools.service";

export default function TestToolsPage() {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [lastOutput, setLastOutput] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [quotas, setQuotas] = useState<QuotaRow[]>([]);
  const [monitoring, setMonitoring] = useState<MonitoringState>({
    pendingLeads: [],
    failedNotifications: [],
    paymentEvents: [],
  });

  const loadMonitoring = useCallback(async () => {
    try {
      const [qRes, pRes] = await Promise.all([
        fetchTestQuotas(),
        fetchTestPending(),
      ]);
      if (qRes.status === 401 || qRes.status === 403) {
        setAuthError(qRes.data?.error || "Admin access required.");
        return;
      }
      setAuthError(null);
      if (qRes.ok) {
        setQuotas(qRes.data.quotas || []);
      }
      if (pRes.ok) {
        setMonitoring({
          pendingLeads: pRes.data.pendingLeads || [],
          failedNotifications: pRes.data.failedNotifications || [],
          paymentEvents: pRes.data.paymentEvents || [],
        });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [qRes, pRes] = await Promise.all([
          fetchTestQuotas(),
          fetchTestPending(),
        ]);
        if (!active) return;
        if (qRes.status === 401 || qRes.status === 403) {
          setAuthError(qRes.data?.error || "Admin access required.");
          return;
        }
        setAuthError(null);
        if (qRes.ok) {
          setQuotas(qRes.data.quotas || []);
        }
        if (pRes.ok) {
          setMonitoring({
            pendingLeads: pRes.data.pendingLeads || [],
            failedNotifications: pRes.data.failedNotifications || [],
            paymentEvents: pRes.data.paymentEvents || [],
          });
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function runAction(
    key: string,
    url: string,
    body?: Record<string, unknown>
  ) {
    setBusyAction(key);
    setLastOutput(null);
    try {
      const result = await invokeTestAction(url, body);
      setLastOutput(JSON.stringify(result, null, 2));
      await loadMonitoring();
    } catch (err) {
      setLastOutput(String(err));
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <FlaskConical className="w-6 h-6 text-[#075C46]" />
              <h1 className="text-[26px] sm:text-[30px] font-semibold text-[#17231F]">
                Testing &amp; System Panel
              </h1>
            </div>
            <p className="text-sm text-[#66736D] mt-0.5">
              Protected admin interface for concurrency, webhook security, and
              allocation recovery testing.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadMonitoring}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh State
          </Button>
        </div>

        {authError && (
          <Card className="border-[#D9534F]/30 bg-[#D9534F]/5 flex items-center gap-3 text-sm text-[#D9534F]">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>
              {authError} Sign in with{" "}
              <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded">
                admin@prowider.in
              </code>{" "}
              to run privileged test actions.
            </span>
          </Card>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#075C46]" />
              <h2 className="text-[18px] font-semibold text-[#17231F]">
                Lead Generation &amp; Concurrency
              </h2>
            </div>
            <p className="text-xs text-[#66736D]">
              Test single lead allocation or concurrent bursts (10 / 20
              simultaneous requests).
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                size="sm"
                loading={busyAction === "single"}
                onClick={() =>
                  runAction("single", "/api/test-tools/generate-lead", {
                    serviceName: "Service 1",
                  })
                }
              >
                Generate 1 Test Lead
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={busyAction === "bulk10"}
                onClick={() =>
                  runAction("bulk10", "/api/test-tools/generate-bulk-leads", {
                    count: 10,
                  })
                }
              >
                Generate 10 Simultaneous
              </Button>
              <Button
                variant="outline"
                size="sm"
                loading={busyAction === "bulk20"}
                onClick={() =>
                  runAction("bulk20", "/api/test-tools/generate-bulk-leads", {
                    count: 20,
                  })
                }
              >
                Generate 20 Simultaneous
              </Button>
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#075C46]" />
              <h2 className="text-[18px] font-semibold text-[#17231F]">
                Payment Webhook Testing
              </h2>
            </div>
            <p className="text-xs text-[#66736D]">
              Simulate HMAC-SHA256 signed webhooks, failures, duplicates, and
              tampered signatures.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                size="sm"
                loading={busyAction === "pay-ok"}
                onClick={() =>
                  runAction("pay-ok", "/api/test-tools/payment-success")
                }
              >
                Simulate Payment Success
              </Button>
              <Button
                variant="outline"
                size="sm"
                loading={busyAction === "pay-fail"}
                onClick={() =>
                  runAction("pay-fail", "/api/test-tools/payment-failure")
                }
              >
                Simulate Payment Failed
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={busyAction === "pay-dup"}
                onClick={() =>
                  runAction("pay-dup", "/api/test-tools/duplicate-webhook")
                }
              >
                Trigger Duplicate Webhook
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={busyAction === "pay-inv"}
                onClick={() =>
                  runAction("pay-inv", "/api/test-tools/invalid-signature")
                }
              >
                Trigger Invalid Signature
              </Button>
            </div>
          </Card>
        </div>

        {lastOutput && (
          <Card className="space-y-2">
            <p className="text-xs font-semibold text-[#075C46]">
              API Response Output
            </p>
            <pre className="text-xs font-mono bg-[#EEF6F2] p-3.5 rounded-xl border border-[#DCE6E0] overflow-x-auto max-h-60">
              {lastOutput}
            </pre>
          </Card>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#17231F]">
                Provider Quotas
              </h3>
              <Badge variant="sage">{quotas.length}</Badge>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {quotas.map((q) => (
                <div
                  key={q._id}
                  className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#EEF6F2]/70"
                >
                  <span className="font-medium text-[#17231F]">
                    {q.providerName}
                  </span>
                  <span className="font-mono text-[#075C46]">
                    {q.monthlyLeadCount}/{q.monthlyQuota}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#17231F]">
                Pending Allocations ({monitoring.pendingLeads.length})
              </h3>
              <Button
                variant="outline"
                size="sm"
                loading={busyAction === "retry-alloc"}
                onClick={() =>
                  runAction("retry-alloc", "/api/allocation/retry")
                }
              >
                Retry All
              </Button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {monitoring.pendingLeads.length === 0 ? (
                <p className="text-xs text-[#66736D]">No pending leads.</p>
              ) : (
                monitoring.pendingLeads.map((l) => (
                  <div
                    key={l._id}
                    className="p-2 rounded-lg bg-[#E6A23C]/10 border border-[#E6A23C]/20 text-xs"
                  >
                    <p className="font-medium text-[#17231F]">
                      {l.customerName}
                    </p>
                    <p className="text-[#66736D] mt-0.5">
                      {l.allocationFailureReason || "Pending"}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#17231F]">
                Payment Events &amp; Notifications
              </h3>
              <Button
                variant="outline"
                size="sm"
                loading={busyAction === "retry-notif"}
                onClick={() =>
                  runAction("retry-notif", "/api/test-tools/retry-notifications")
                }
              >
                Retry Notifs ({monitoring.failedNotifications.length})
              </Button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {monitoring.paymentEvents.length === 0 ? (
                <p className="text-xs text-[#66736D]">No payment events yet.</p>
              ) : (
                monitoring.paymentEvents.map((ev) => (
                  <div
                    key={ev._id}
                    className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#EEF6F2]/70"
                  >
                    <span className="font-mono truncate max-w-[140px]">
                      {ev.eventId}
                    </span>
                    <Badge
                      variant={
                        ev.processingStatus === "processed"
                          ? "success"
                          : ev.processingStatus === "rejected"
                          ? "error"
                          : "warning"
                      }
                    >
                      {ev.processingStatus}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
