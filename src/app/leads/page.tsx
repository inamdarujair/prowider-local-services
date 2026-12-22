"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { Card } from "@/frontend/components/ui/Card";
import { Badge } from "@/frontend/components/ui/Badge";
import { Button } from "@/frontend/components/ui/Button";
import { useSocket } from "@/frontend/hooks/useSocket";
import { getCurrentUser } from "@/frontend/services/auth.service";
import {
  fetchLeads,
  fetchServices,
  updateLeadStatus,
} from "@/frontend/services/leads.service";
import { formatDateTime } from "@/frontend/utils/formatters";
import { LEAD_STATUSES, type LeadStatus } from "@/shared/constants/services";
import type {
  LeadDTO,
  ServiceDTO,
  SessionUser,
} from "@/shared/types/domain";

export default function LeadsManagementPage() {
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [leadStatusFilter, setLeadStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [svcRes, leadRes] = await Promise.all([
      fetchServices(),
      fetchLeads({
        page,
        limit: 10,
        q: search,
        service: serviceFilter,
        status: statusFilter,
        leadStatus: leadStatusFilter,
        sortBy,
        sortOrder,
      }),
    ]);
    setServices(svcRes.services || []);
    setLeads(leadRes.leads || []);
    setTotalLeads(leadRes.pagination?.total ?? 0);
    setTotalPages(leadRes.pagination?.totalPages ?? 1);
    setError(null);
  }, [
    page,
    search,
    serviceFilter,
    statusFilter,
    leadStatusFilter,
    sortBy,
    sortOrder,
  ]);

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
        setAuthChecked(true);
        await loadData();
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load leads.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadData, router]);

  useSocket(() => {
    if (authChecked) {
      void loadData().catch(() => {});
    }
  });

  function toggleSort(column: string) {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPage(1);
  }

  async function handleLeadStatusChange(leadId: string, nextStatus: LeadStatus) {
    try {
      await updateLeadStatus(leadId, { leadStatus: nextStatus });
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update lead status."
      );
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center text-sm text-[#66736D]">
        Loading enquiries...
      </div>
    );
  }

  return (
    <AppShell userRole={sessionUser?.role} userName={sessionUser?.name}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#17231F]">
              {sessionUser?.role === "provider"
                ? "Assigned Enquiries"
                : "Lead Management"}
            </h1>
            <p className="text-sm text-[#66736D] mt-0.5">
              Search, filter, sort, and update enquiry workflow statuses.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>

        {error && (
          <Card className="border-[#D9534F]/30 text-sm text-[#D9534F]">
            {error}
          </Card>
        )}

        <Card padding="none" className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE6E0] flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#66736D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search ref ID, customer, mobile, city..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white border border-[#DCE6E0] focus:outline-none focus:border-[#075C46]"
              />
            </div>

            <select
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-lg bg-white border border-[#DCE6E0] focus:outline-none focus:border-[#075C46]"
            >
              <option value="all">All Services</option>
              {services.map((s) => (
                <option key={s._id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-lg bg-white border border-[#DCE6E0] focus:outline-none focus:border-[#075C46]"
            >
              <option value="all">All Allocation</option>
              <option value="allocated">Allocated</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={leadStatusFilter}
              onChange={(e) => {
                setLeadStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-lg bg-white border border-[#DCE6E0] focus:outline-none focus:border-[#075C46]"
            >
              <option value="all">All Lead Statuses</option>
              {LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE6E0] bg-[#EEF6F2]/60 text-xs font-medium text-[#66736D]">
                  <th className="py-3 px-4">Ref ID</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("customerName")}
                      className="inline-flex items-center gap-1 hover:text-[#17231F] cursor-pointer"
                    >
                      Customer
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("city")}
                      className="inline-flex items-center gap-1 hover:text-[#17231F] cursor-pointer"
                    >
                      City
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("createdAt")}
                      className="inline-flex items-center gap-1 hover:text-[#17231F] cursor-pointer"
                    >
                      Date
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Assigned Businesses</th>
                  <th className="py-3 px-4">Allocation</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("leadStatus")}
                      className="inline-flex items-center gap-1 hover:text-[#17231F] cursor-pointer"
                    >
                      Lead Status
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE6E0] text-sm">
                {leads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-10 text-center text-sm text-[#66736D]"
                    >
                      {loading
                        ? "Loading enquiries..."
                        : "No enquiries match your filters."}
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr
                      key={lead._id}
                      className="hover:bg-[#EEF6F2]/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-[#66736D]">
                        {lead.referenceId || lead._id.slice(-6)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#17231F]">
                          {lead.customerName}
                        </p>
                        <p className="font-mono text-xs text-[#66736D]">
                          {lead.mobile}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-[#66736D]">{lead.city}</td>
                      <td className="py-3 px-4">
                        <Badge variant="sage">
                          {lead.serviceId?.name || "Service"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#66736D]">
                        {formatDateTime(lead.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#17231F] max-w-[200px]">
                        {lead.assignedProviders &&
                        lead.assignedProviders.length > 0
                          ? lead.assignedProviders.join(", ")
                          : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            lead.allocationStatus === "allocated"
                              ? "success"
                              : "warning"
                          }
                        >
                          {lead.allocationStatus}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={lead.leadStatus || "Assigned"}
                          onChange={(e) =>
                            handleLeadStatusChange(
                              lead._id,
                              e.target.value as LeadStatus
                            )
                          }
                          className="text-xs rounded-lg border border-[#DCE6E0] bg-white px-2 py-1 focus:outline-none focus:border-[#075C46]"
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/leads/${lead._id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#075C46] hover:underline"
                        >
                          View
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-[#DCE6E0] flex items-center justify-between text-xs text-[#66736D]">
            <span>
              Page {page} of {totalPages} ({totalLeads} total)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
