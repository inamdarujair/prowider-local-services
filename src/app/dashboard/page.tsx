"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  Building2,
  Layers,
  RefreshCw,
  ArrowUpRight,
  Wifi,
  WifiOff,
  MapPin,
  Phone,
  Mail,
  AlertTriangle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { Card } from "@/frontend/components/ui/Card";
import { Badge } from "@/frontend/components/ui/Badge";
import { Button } from "@/frontend/components/ui/Button";
import { useSocket } from "@/frontend/hooks/useSocket";
import { getCurrentUser } from "@/frontend/services/auth.service";
import {
  fetchProviderById,
  fetchProviders,
} from "@/frontend/services/providers.service";
import {
  fetchLeads,
  fetchServices,
  updateLeadStatus,
} from "@/frontend/services/leads.service";
import {
  calculateQuotaPercent,
  formatDateTime,
} from "@/frontend/utils/formatters";
import { LEAD_STATUSES, type LeadStatus } from "@/shared/constants/services";
import type {
  ActivityDaySummary,
  LeadDTO,
  LeadStatusSummary,
  ProviderDTO,
  ServiceDTO,
  ServiceLeadSummary,
  SessionUser,
} from "@/shared/types/domain";

export default function DashboardPage() {
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [providers, setProviders] = useState<ProviderDTO[]>([]);
  const [myProvider, setMyProvider] = useState<ProviderDTO | null>(null);
  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [pendingLeads, setPendingLeads] = useState<LeadDTO[]>([]);
  const [serviceSummary, setServiceSummary] = useState<ServiceLeadSummary[]>(
    []
  );
  const [statusSummary, setStatusSummary] = useState<LeadStatusSummary>({
    allocated: 0,
    pending: 0,
    total: 0,
  });
  const [activitySummary, setActivitySummary] = useState<ActivityDaySummary[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastEvent, setLastEvent] = useState<string | null>(null);

  const loadDashboard = useCallback(async (user: SessionUser) => {
    const [svcData, leadsData] = await Promise.all([
      fetchServices(),
      fetchLeads({ page: 1, limit: 8 }),
    ]);

    setServices(svcData.services || []);
    setLeads(leadsData.leads || []);
    setServiceSummary(leadsData.serviceSummary || []);
    if (leadsData.statusSummary) {
      setStatusSummary(leadsData.statusSummary);
    }
    setActivitySummary(leadsData.activitySummary || []);

    if (user.role === "admin") {
      const [provData, pendingData] = await Promise.all([
        fetchProviders(),
        fetchLeads({ page: 1, limit: 5, status: "pending" }),
      ]);
      setProviders(provData.providers || []);
      setPendingLeads(pendingData.leads || []);
    } else if (user.providerId) {
      const provData = await fetchProviderById(user.providerId);
      setMyProvider(provData.provider);
    }
    setError(null);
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
        setAuthChecked(true);
        await loadDashboard(auth.user);
      } catch (err) {
        if (!active) return;
        if (err instanceof Error && err.message.includes("401")) {
          router.replace("/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load data.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadDashboard, router]);

  const { connected } = useSocket((event) => {
    setLastEvent(event);
    if (sessionUser) {
      void loadDashboard(sessionUser).catch(() => {});
    }
  });

  async function handleStatusChange(leadId: string, nextStatus: LeadStatus) {
    try {
      await updateLeadStatus(leadId, { leadStatus: nextStatus });
      if (sessionUser) {
        await loadDashboard(sessionUser);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update lead status."
      );
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center text-sm text-[#66736D]">
        Loading workspace...
      </div>
    );
  }

  const isProvider = sessionUser?.role === "provider";
  const activeProvidersCount = providers.filter((p) => p.isActive).length;
  const totalQuota = providers.reduce((acc, p) => acc + p.monthlyQuota, 0);
  const totalAssigned = providers.reduce(
    (acc, p) => acc + p.monthlyLeadCount,
    0
  );

  const quotaChartData = providers.map((p) => ({
    name: p.providerName.split(" ")[0],
    fullName: p.providerName,
    used: p.monthlyLeadCount,
    remaining: p.remainingQuota,
  }));

  return (
    <AppShell userRole={sessionUser?.role} userName={sessionUser?.name}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#17231F]">
              {isProvider ? "Partner Workspace" : "Operations Dashboard"}
            </h1>
            <p className="text-sm text-[#66736D] mt-0.5">
              {isProvider
                ? "Manage your assigned customer enquiries, lead statuses, and monthly quota."
                : "Monitor service enquiries, provider capacity, and allocation performance."}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Badge variant={connected ? "success" : "neutral"}>
              {connected ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
              {connected ? "Live" : "Connecting"}
            </Badge>
            {lastEvent && (
              <span className="hidden sm:inline-block text-xs text-[#66736D] bg-white border border-[#DCE6E0] px-2.5 py-1 rounded-md">
                {lastEvent}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => sessionUser && loadDashboard(sessionUser)}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          </div>
        </div>

        {error && (
          <Card className="border-[#D9534F]/30 bg-[#D9534F]/5 text-sm text-[#D9534F]">
            {error}
          </Card>
        )}

        {/* PROVIDER PORTAL VIEW */}
        {isProvider ? (
          <>
            {myProvider && (
              <Card className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-semibold text-[#17231F]">
                      {myProvider.providerName}
                    </h2>
                    <Badge variant={myProvider.isActive ? "success" : "error"}>
                      {myProvider.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {myProvider.isSample && (
                      <Badge variant="neutral">Sample Business</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#66736D]">
                    {myProvider.ownerName && (
                      <span>Contact: {myProvider.ownerName}</span>
                    )}
                    {myProvider.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#075C46]" />
                        {myProvider.city}
                      </span>
                    )}
                    {myProvider.contactMobile && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#075C46]" />
                        {myProvider.contactMobile}
                      </span>
                    )}
                    {myProvider.contactEmail && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#075C46]" />
                        {myProvider.contactEmail}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {myProvider.servicesOffered?.map((s) => (
                      <span
                        key={s._id}
                        className="text-xs px-2 py-0.5 rounded-md bg-[#EEF6F2] text-[#075C46] border border-[#DCE6E0]"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="min-w-[210px] p-3.5 rounded-xl bg-[#F7FAF8] border border-[#DCE6E0] space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#66736D]">Monthly Quota</span>
                    <span className="font-semibold text-[#17231F]">
                      {myProvider.monthlyLeadCount} / {myProvider.monthlyQuota}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#DCEFE7] overflow-hidden">
                    <div
                      className="h-full bg-[#075C46]"
                      style={{
                        width: `${calculateQuotaPercent(
                          myProvider.monthlyLeadCount,
                          myProvider.monthlyQuota
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-[#075C46]">
                    {myProvider.remainingQuota} leads remaining this cycle
                  </p>
                </div>
              </Card>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D]">
                  Assigned Enquiries
                </span>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {myProvider?.actualAssignments ?? statusSummary.total}
                </p>
              </Card>
              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D]">
                  Quota Used (Cycle)
                </span>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {myProvider?.monthlyLeadCount ?? 0} /{" "}
                  {myProvider?.monthlyQuota ?? 10}
                </p>
              </Card>
              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D]">Remaining Quota</span>
                <p className="text-2xl font-semibold text-[#075C46]">
                  {myProvider?.remainingQuota ?? 0}
                </p>
              </Card>
              <Card padding="sm" className="space-y-1">
                <span className="text-xs text-[#66736D]">
                  Eligible Services
                </span>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {myProvider?.servicesOffered?.length ?? 0}
                </p>
              </Card>
            </div>

            <Card padding="none" className="overflow-hidden">
              <div className="p-5 border-b border-[#DCE6E0] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#17231F]">
                    Your Assigned Enquiries
                  </h2>
                  <p className="text-xs text-[#66736D]">
                    Only enquiries assigned to your business appear here.
                  </p>
                </div>
                <Link
                  href="/leads"
                  className="text-xs font-medium text-[#075C46] hover:underline"
                >
                  View All Enquiries
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE6E0] bg-[#EEF6F2]/60 text-xs font-medium text-[#66736D]">
                      <th className="py-3 px-4">Ref</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Mobile</th>
                      <th className="py-3 px-4">City</th>
                      <th className="py-3 px-4">Service</th>
                      <th className="py-3 px-4">Lead Status</th>
                      <th className="py-3 px-4">Received</th>
                      <th className="py-3 px-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6E0] text-sm">
                    {leads.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-10 text-center text-sm text-[#66736D]"
                        >
                          {loading
                            ? "Loading assigned enquiries..."
                            : "No enquiries have been assigned to your business yet."}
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
                          <td className="py-3 px-4 font-medium text-[#17231F]">
                            {lead.customerName}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#17231F]">
                            {lead.mobile}
                          </td>
                          <td className="py-3 px-4 text-[#66736D]">
                            {lead.city}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant="sage">
                              {lead.serviceId?.name || "Service"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={lead.leadStatus || "Assigned"}
                              onChange={(e) =>
                                handleStatusChange(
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
                          <td className="py-3 px-4 text-xs text-[#66736D]">
                            {formatDateTime(lead.createdAt)}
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
            </Card>
          </>
        ) : (
          /* ADMIN OPERATIONS DASHBOARD */
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              <Card padding="sm" className="space-y-1">
                <div className="flex items-center justify-between text-[#66736D]">
                  <span className="text-xs font-medium">Total Enquiries</span>
                  <ClipboardList className="w-4 h-4 text-[#075C46]" />
                </div>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {statusSummary.total}
                </p>
              </Card>

              <Card padding="sm" className="space-y-1">
                <div className="flex items-center justify-between text-[#66736D]">
                  <span className="text-xs font-medium">Allocated</span>
                  <CheckCircle2 className="w-4 h-4 text-[#239B65]" />
                </div>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {statusSummary.allocated}
                </p>
              </Card>

              <Card padding="sm" className="space-y-1">
                <div className="flex items-center justify-between text-[#66736D]">
                  <span className="text-xs font-medium">
                    Pending Allocation
                  </span>
                  <Clock className="w-4 h-4 text-[#E6A23C]" />
                </div>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {statusSummary.pending}
                </p>
              </Card>

              <Card padding="sm" className="space-y-1">
                <div className="flex items-center justify-between text-[#66736D]">
                  <span className="text-xs font-medium">Active Providers</span>
                  <Building2 className="w-4 h-4 text-[#075C46]" />
                </div>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {activeProvidersCount} / {providers.length}
                </p>
              </Card>

              <Card padding="sm" className="space-y-1 col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between text-[#66736D]">
                  <span className="text-xs font-medium">Active Services</span>
                  <Layers className="w-4 h-4 text-[#075C46]" />
                </div>
                <p className="text-2xl font-semibold text-[#17231F]">
                  {services.length}
                </p>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-5">
              <Card>
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-[#17231F]">
                    Allocation Performance by Service
                  </h2>
                  <p className="text-xs text-[#66736D]">
                    Allocated vs. pending enquiries across service categories
                  </p>
                </div>
                <div className="h-56 w-full">
                  {statusSummary.total > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={serviceSummary}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE6E0" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: "#66736D" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#66736D" }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#FFFFFF",
                            borderColor: "#DCE6E0",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="allocated"
                          name="Allocated"
                          fill="#075C46"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="pending"
                          name="Pending"
                          fill="#E6A23C"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-[#66736D]">
                      {loading ? "Loading..." : "No enquiry records yet."}
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#17231F]">
                      Provider Quota Consumption
                    </h2>
                    <p className="text-xs text-[#66736D]">
                      {totalAssigned} assigned out of {totalQuota} total monthly
                      capacity
                    </p>
                  </div>
                  <Link
                    href="/providers"
                    className="text-xs font-medium text-[#075C46] hover:underline"
                  >
                    Manage Providers
                  </Link>
                </div>
                <div className="h-56 w-full">
                  {providers.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={quotaChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE6E0" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: "#66736D" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#66736D" }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#FFFFFF",
                            borderColor: "#DCE6E0",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="used"
                          name="Assigned"
                          stackId="a"
                          fill="#075C46"
                        />
                        <Bar
                          dataKey="remaining"
                          name="Remaining"
                          stackId="a"
                          fill="#DCEFE7"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-[#66736D]">
                      {loading ? "Loading..." : "No providers configured."}
                    </div>
                  )}
                </div>
              </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-5">
              <Card className="lg:col-span-2">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-[#17231F]">
                    Daily Enquiry &amp; Assignment Volume
                  </h2>
                  <p className="text-xs text-[#66736D]">
                    Aggregated directly from MongoDB enquiries and assignments
                  </p>
                </div>
                <div className="h-52 w-full">
                  {activitySummary.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activitySummary}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE6E0" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 11, fill: "#66736D" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#66736D" }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#FFFFFF",
                            borderColor: "#DCE6E0",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="assignments"
                          name="Provider Assignments"
                          stroke="#075C46"
                          fill="#DCEFE7"
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="leads"
                          name="Customer Enquiries"
                          stroke="#239B65"
                          fill="#EEF6F2"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-[#66736D]">
                      {loading ? "Loading..." : "No activity data yet."}
                    </div>
                  )}
                </div>
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#17231F]">
                    Pending Allocation Reasons
                  </h2>
                  <Badge variant="warning">{statusSummary.pending}</Badge>
                </div>
                {pendingLeads.length === 0 ? (
                  <p className="text-xs text-[#66736D]">
                    No enquiries are currently awaiting allocation.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {pendingLeads.map((pl) => (
                      <Link
                        key={pl._id}
                        href={`/leads/${pl._id}`}
                        className="block p-2.5 rounded-lg bg-[#E6A23C]/10 border border-[#E6A23C]/25 hover:border-[#E6A23C]/50 transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs font-medium text-[#17231F]">
                          <span>
                            {pl.referenceId || pl._id.slice(-6)} ·{" "}
                            {pl.customerName}
                          </span>
                          <AlertTriangle className="w-3.5 h-3.5 text-[#b87b1e]" />
                        </div>
                        <p className="text-[11px] text-[#66736D] mt-0.5 line-clamp-2">
                          {pl.allocationFailureReason || "Awaiting capacity"}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Recent Enquiries Table */}
            <Card padding="none" className="overflow-hidden">
              <div className="p-5 border-b border-[#DCE6E0] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#17231F]">
                    Recent Enquiries
                  </h2>
                  <p className="text-xs text-[#66736D]">
                    Latest customer requests and assigned service businesses
                  </p>
                </div>
                <Link
                  href="/leads"
                  className="text-xs font-medium text-[#075C46] hover:underline inline-flex items-center gap-1"
                >
                  Open Lead Management
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE6E0] bg-[#EEF6F2]/60 text-xs font-medium text-[#66736D]">
                      <th className="py-3 px-4">Ref</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">City</th>
                      <th className="py-3 px-4">Service</th>
                      <th className="py-3 px-4">Assigned Businesses</th>
                      <th className="py-3 px-4">Lead Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6E0] text-sm">
                    {leads.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-8 text-center text-sm text-[#66736D]"
                        >
                          No enquiries found.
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
                          <td className="py-3 px-4 font-medium text-[#17231F]">
                            {lead.customerName}
                          </td>
                          <td className="py-3 px-4 text-[#66736D]">
                            {lead.city}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant="sage">
                              {lead.serviceId?.name || "Service"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#17231F]">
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
                              {lead.leadStatus || lead.allocationStatus}
                            </Badge>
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
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
