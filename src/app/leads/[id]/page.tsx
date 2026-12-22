"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  MapPin,
  Calendar,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { Card } from "@/frontend/components/ui/Card";
import { Badge } from "@/frontend/components/ui/Badge";
import { Button } from "@/frontend/components/ui/Button";
import { getCurrentUser } from "@/frontend/services/auth.service";
import {
  fetchLeadDetails,
  updateLeadStatus,
} from "@/frontend/services/leads.service";
import { formatDateTime } from "@/frontend/utils/formatters";
import { LEAD_STATUSES, type LeadStatus } from "@/shared/constants/services";
import type {
  LeadAssignmentDTO,
  LeadDTO,
  SessionUser,
} from "@/shared/types/domain";

function LeadDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [lead, setLead] = useState<LeadDTO | null>(null);
  const [assignments, setAssignments] = useState<LeadAssignmentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const auth = await getCurrentUser();
        if (!active) return;
        if (!auth.user) {
          router.replace("/login");
          return;
        }
        setSessionUser(auth.user);

        const data = await fetchLeadDetails(params.id);
        if (!active) return;
        setLead(data.lead);
        setAssignments(data.assignments || []);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Error loading lead");
      } finally {
        if (active) setLoading(false);
      }
    }
    if (params.id) void load();
    return () => {
      active = false;
    };
  }, [params.id, router]);

  function copyMobile() {
    if (!lead?.mobile) return;
    navigator.clipboard.writeText(lead.mobile);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleStatusChange(nextStatus: LeadStatus) {
    if (!lead) return;
    setError(null);
    setStatusMsg(null);
    try {
      const res = await updateLeadStatus(lead._id, { leadStatus: nextStatus });
      setLead(res.lead);
      setStatusMsg(`Lead status updated to "${nextStatus}".`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update lead status."
      );
    }
  }

  return (
    <AppShell userRole={sessionUser?.role} userName={sessionUser?.name}>
      <div className="space-y-6 max-w-4xl">
        <Link
          href="/leads"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#075C46] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Enquiries
        </Link>

        {loading ? (
          <Card className="h-48 animate-pulse">
            <div />
          </Card>
        ) : error || !lead ? (
          <Card className="border-[#D9534F]/30 text-sm text-[#D9534F] flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error || "Lead not found."}
          </Card>
        ) : (
          <>
            {statusMsg && (
              <div className="p-3.5 rounded-xl bg-[#239B65]/10 border border-[#239B65]/25 text-sm text-[#17231F] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#239B65]" />
                {statusMsg}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl font-semibold text-[#17231F]">
                    {lead.customerName}
                  </h1>
                  <Badge
                    variant={
                      lead.allocationStatus === "allocated"
                        ? "success"
                        : "warning"
                    }
                  >
                    {lead.allocationStatus}
                  </Badge>
                  <Badge variant="sage">
                    {lead.leadStatus || "Assigned"}
                  </Badge>
                </div>
                <p className="text-xs font-mono text-[#66736D] mt-1">
                  Reference: {lead.referenceId || lead._id} · ID: {lead._id}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Update Lead Status"
                  value={lead.leadStatus || "Assigned"}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as LeadStatus)
                  }
                  className="rounded-xl border border-[#DCE6E0] bg-white px-3 py-2 text-xs font-medium text-[#17231F] focus:outline-none focus:border-[#075C46]"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <Button variant="outline" size="sm" onClick={copyMobile}>
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#239B65]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? "Copied" : "Copy Mobile"}
                </Button>
                <a href={`tel:${lead.mobile}`}>
                  <Button variant="primary" size="sm">
                    <Phone className="w-3.5 h-3.5" />
                    Call Customer
                  </Button>
                </a>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#075C46]" />
                  Mobile Number
                </span>
                <p className="text-sm font-mono font-medium text-[#17231F]">
                  {lead.mobile}
                </p>
              </Card>

              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#075C46]" />
                  City &amp; Service
                </span>
                <p className="text-sm font-medium text-[#17231F]">
                  {lead.city} · {lead.serviceId?.name || "Service"}
                </p>
              </Card>

              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#075C46]" />
                  Date Received
                </span>
                <p className="text-sm font-medium text-[#17231F]">
                  {formatDateTime(lead.createdAt)}
                </p>
              </Card>
            </div>

            <Card className="space-y-2">
              <h2 className="text-base font-semibold text-[#17231F]">
                Requirement Description
              </h2>
              <p className="text-sm text-[#66736D] leading-relaxed">
                {lead.description}
              </p>
              {lead.allocationFailureReason && (
                <div className="mt-3 p-3 rounded-xl bg-[#E6A23C]/10 border border-[#E6A23C]/25 text-xs text-[#b87b1e]">
                  <strong>Pending Reason:</strong>{" "}
                  {lead.allocationFailureReason}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-[#17231F]">
                Assigned Service Businesses ({assignments.length})
              </h2>
              {assignments.length === 0 ? (
                <p className="text-sm text-[#66736D]">
                  No businesses assigned yet.
                </p>
              ) : (
                <div className="grid sm:grid-cols-3 gap-3">
                  {assignments.map((a) => (
                    <div
                      key={a._id}
                      className="p-3.5 rounded-xl bg-[#EEF6F2] border border-[#DCE6E0] space-y-1"
                    >
                      <p className="text-sm font-semibold text-[#17231F]">
                        {a.providerId?.providerName || "Service Business"}
                      </p>
                      {a.providerId?.city && (
                        <p className="text-xs text-[#66736D]">
                          {a.providerId.city}
                          {a.providerId.ownerName
                            ? ` · ${a.providerId.ownerName}`
                            : ""}
                        </p>
                      )}
                      <p className="text-xs text-[#66736D]">
                        Assigned:{" "}
                        {new Date(a.assignedAt).toLocaleTimeString()}
                      </p>
                      <Badge variant="success">{a.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function LeadDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7FAF8] p-8 text-sm text-[#66736D]">
          Loading lead...
        </div>
      }
    >
      <LeadDetailsContent />
    </Suspense>
  );
}
