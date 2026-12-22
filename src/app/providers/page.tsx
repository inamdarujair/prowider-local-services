"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Edit3,
  Power,
  History,
  X,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { Card } from "@/frontend/components/ui/Card";
import { Badge } from "@/frontend/components/ui/Badge";
import { Button } from "@/frontend/components/ui/Button";
import { Input } from "@/frontend/components/ui/Input";
import { getCurrentUser } from "@/frontend/services/auth.service";
import {
  createProvider,
  fetchProviderLeads,
  fetchProviders,
  updateProvider,
} from "@/frontend/services/providers.service";
import { fetchServices } from "@/frontend/services/leads.service";
import { calculateQuotaPercent, formatDateTime } from "@/frontend/utils/formatters";
import type {
  LeadAssignmentDTO,
  LeadDTO,
  ProviderDTO,
  ServiceDTO,
  SessionUser,
} from "@/shared/types/domain";

export default function ProvidersPage() {
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [providers, setProviders] = useState<ProviderDTO[]>([]);
  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ProviderDTO | null>(
    null
  );
  const [formName, setFormName] = useState("");
  const [formOwner, setFormOwner] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formPassword, setFormPassword] = useState("Provider@123");
  const [formQuota, setFormQuota] = useState(10);
  const [formServiceIds, setFormServiceIds] = useState<string[]>([]);
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Assigned Lead History Drawer
  const [historyProvider, setHistoryProvider] = useState<ProviderDTO | null>(
    null
  );
  const [historyItems, setHistoryItems] = useState<LeadAssignmentDTO[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadData = useCallback(async () => {
    const [provData, svcData] = await Promise.all([
      fetchProviders(),
      fetchServices(),
    ]);
    setProviders(provData.providers || []);
    setServices(svcData.services || []);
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
        if (auth.user.role === "admin") {
          await loadData();
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load providers."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadData, router]);

  function openAddModal() {
    setEditingProvider(null);
    setFormName("");
    setFormOwner("");
    setFormCity("");
    setFormEmail("");
    setFormMobile("");
    setFormPassword("Provider@123");
    setFormQuota(10);
    setFormServiceIds(services[0] ? [services[0]._id] : []);
    setFormActive(true);
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(p: ProviderDTO) {
    setEditingProvider(p);
    setFormName(p.providerName);
    setFormOwner(p.ownerName || "");
    setFormCity(p.city || "");
    setFormEmail(p.contactEmail || "");
    setFormMobile(p.contactMobile || "");
    setFormQuota(p.monthlyQuota);
    setFormServiceIds(p.servicesOffered.map((s) => s._id));
    setFormActive(p.isActive);
    setError(null);
    setModalOpen(true);
  }

  function toggleServiceSelection(id: string) {
    setFormServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSaveProvider(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (editingProvider) {
        await updateProvider(editingProvider._id, {
          providerName: formName.trim(),
          ownerName: formOwner.trim(),
          city: formCity.trim(),
          contactEmail: formEmail.trim(),
          contactMobile: formMobile.trim(),
          serviceIds: formServiceIds,
          monthlyQuota: Number(formQuota),
          isActive: formActive,
        });
        setSuccessMsg(`Updated ${formName.trim()} successfully.`);
      } else {
        await createProvider({
          providerName: formName.trim(),
          ownerName: formOwner.trim(),
          city: formCity.trim(),
          contactEmail: formEmail.trim(),
          contactMobile: formMobile.trim(),
          password: formPassword,
          serviceIds: formServiceIds,
          monthlyQuota: Number(formQuota),
          isActive: formActive,
        });
        setSuccessMsg(`Added ${formName.trim()} to the service directory.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save provider."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(p: ProviderDTO) {
    setError(null);
    setSuccessMsg(null);
    try {
      await updateProvider(p._id, { isActive: !p.isActive });
      setSuccessMsg(
        `${p.providerName} marked as ${!p.isActive ? "Active" : "Inactive"}.`
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update provider status."
      );
    }
  }

  async function openHistory(p: ProviderDTO) {
    setHistoryProvider(p);
    setHistoryLoading(true);
    try {
      const res = await fetchProviderLeads(p._id);
      setHistoryItems(res.assignments || []);
    } finally {
      setHistoryLoading(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center text-sm text-[#66736D]">
        Loading...
      </div>
    );
  }

  if (sessionUser?.role !== "admin") {
    return (
      <AppShell userRole={sessionUser?.role} userName={sessionUser?.name}>
        <Card className="border-[#D9534F]/30 text-sm text-[#D9534F] flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          Admin authorization required to manage the provider directory.
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell userRole={sessionUser?.role} userName={sessionUser?.name}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#17231F]">
              Provider Directory
            </h1>
            <p className="text-sm text-[#66736D] mt-0.5">
              Manage service businesses, eligible categories, monthly lead
              quotas, and account status.
            </p>
          </div>
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="w-4 h-4" />
            Add Provider
          </Button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#D9534F]/10 border border-[#D9534F]/25 text-sm text-[#D9534F] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#239B65]/10 border border-[#239B65]/25 text-sm text-[#17231F] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#239B65] shrink-0" />
            {successMsg}
          </div>
        )}

        {loading ? (
          <Card className="h-48 animate-pulse">
            <div />
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {providers.map((p) => {
              const received = p.actualAssignments ?? p.monthlyLeadCount;
              const pct = calculateQuotaPercent(
                p.monthlyLeadCount,
                p.monthlyQuota
              );
              return (
                <Card key={p._id} className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Building2 className="w-4 h-4 text-[#075C46]" />
                        <h2 className="text-base font-semibold text-[#17231F]">
                          {p.providerName}
                        </h2>
                        <Badge variant={p.isActive ? "success" : "error"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {p.isSample && (
                          <Badge variant="neutral">Sample</Badge>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#66736D]">
                        {p.ownerName && <span>Owner: {p.ownerName}</span>}
                        {p.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {p.city}
                          </span>
                        )}
                        {p.contactMobile && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {p.contactMobile}
                          </span>
                        )}
                        {p.contactEmail && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {p.contactEmail}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {p.servicesOffered?.map((s) => (
                      <span
                        key={s._id}
                        className="text-xs px-2 py-0.5 rounded-md bg-[#EEF6F2] text-[#075C46] border border-[#DCE6E0]"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#66736D]">
                        Assigned Total: <strong>{received}</strong> · Cycle:{" "}
                        <strong>
                          {p.monthlyLeadCount}/{p.monthlyQuota}
                        </strong>
                      </span>
                      <span className="text-[#075C46] font-medium">
                        {p.remainingQuota} remaining
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#EEF6F2] overflow-hidden">
                      <div
                        className="h-full bg-[#075C46]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#DCE6E0] flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(p)}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleActive(p)}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {p.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openHistory(p)}
                    >
                      <History className="w-3.5 h-3.5" />
                      Lead History
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Add / Edit Provider Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17231F]/35 p-4">
            <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-[#DCE6E0] pb-3">
                <h2 className="text-base font-semibold text-[#17231F]">
                  {editingProvider ? "Edit Provider" : "Add New Provider"}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 text-[#66736D] hover:text-[#17231F]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveProvider} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Business Name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. MetroFix Services"
                    required
                  />
                  <Input
                    label="Owner / Contact Person"
                    value={formOwner}
                    onChange={(e) => setFormOwner(e.target.value)}
                    placeholder="e.g. Rohan Kale"
                    required
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Business City"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="e.g. Pune"
                    required
                  />
                  <Input
                    label="Monthly Lead Quota"
                    type="number"
                    min={1}
                    max={500}
                    value={formQuota}
                    onChange={(e) => setFormQuota(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Contact Email"
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="contact@metrofix.in"
                    required
                  />
                  <Input
                    label="Contact Mobile"
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    placeholder="10-digit Indian mobile"
                    maxLength={10}
                    required
                  />
                </div>

                {!editingProvider && (
                  <Input
                    label="Initial Portal Password"
                    type="password"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    required
                  />
                )}

                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#17231F] block">
                    Eligible Services
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {services.map((s) => {
                      const checked = formServiceIds.includes(s._id);
                      return (
                        <label
                          key={s._id}
                          className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs cursor-pointer ${
                            checked
                              ? "border-[#075C46] bg-[#EEF6F2] text-[#075C46] font-medium"
                              : "border-[#DCE6E0] bg-white text-[#66736D]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleServiceSelection(s._id)}
                          />
                          {s.name}
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#17231F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                  />
                  Active for new lead allocation
                </label>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#DCE6E0]">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" loading={saving}>
                    {editingProvider ? "Save Changes" : "Create Provider"}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Assigned Lead History Modal */}
        {historyProvider && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17231F]/35 p-4">
            <Card className="w-full max-w-2xl max-h-[85vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-[#DCE6E0] pb-3">
                <div>
                  <h2 className="text-base font-semibold text-[#17231F]">
                    Assigned Lead History — {historyProvider.providerName}
                  </h2>
                  <p className="text-xs text-[#66736D]">
                    {historyItems.length} recorded assignments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryProvider(null)}
                  className="p-1 text-[#66736D] hover:text-[#17231F]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {historyLoading ? (
                <p className="text-sm text-[#66736D] py-6 text-center">
                  Loading lead history...
                </p>
              ) : historyItems.length === 0 ? (
                <p className="text-sm text-[#66736D] py-6 text-center">
                  No leads assigned to this provider yet.
                </p>
              ) : (
                <div className="divide-y divide-[#DCE6E0]">
                  {historyItems.map((item) => {
                    const lead = item.leadId as LeadDTO;
                    return (
                      <div
                        key={item._id}
                        className="py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-[#17231F]">
                            {lead?.referenceId || ""} ·{" "}
                            {lead?.customerName || "Customer"}
                          </p>
                          <p className="text-xs text-[#66736D]">
                            {lead?.city} · {lead?.serviceId?.name} ·{" "}
                            {formatDateTime(item.assignedAt)}
                          </p>
                        </div>
                        {lead?._id && (
                          <Link
                            href={`/leads/${lead._id}`}
                            className="text-xs font-medium text-[#075C46] hover:underline"
                          >
                            View Lead
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
