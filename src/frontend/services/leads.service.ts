import { apiRequest } from "@/frontend/services/apiClient";
import type {
  CreateLeadInput,
  UpdateLeadStatusInput,
} from "@/shared/schemas/lead.schema";
import type {
  ActivityDaySummary,
  LeadDTO,
  LeadAssignmentDTO,
  LeadStatusSummary,
  PaginationMeta,
  ServiceDTO,
  ServiceLeadSummary,
} from "@/shared/types/domain";

export async function fetchServices() {
  return apiRequest<{ services: ServiceDTO[] }>("/api/services");
}

export async function submitLeadEnquiry(input: CreateLeadInput) {
  return apiRequest<{
    lead: LeadDTO;
    allocationStatus: string;
    assignedProviders: { id: string; providerName: string }[];
    failureReason?: string;
  }>("/api/leads", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function fetchLeads(params: {
  page?: number;
  limit?: number;
  q?: string;
  service?: string;
  status?: string;
  leadStatus?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.q?.trim()) qs.set("q", params.q.trim());
  if (params.service && params.service !== "all")
    qs.set("service", params.service);
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.leadStatus && params.leadStatus !== "all")
    qs.set("leadStatus", params.leadStatus);
  if (params.sortBy) qs.set("sortBy", params.sortBy);
  if (params.sortOrder) qs.set("sortOrder", params.sortOrder);

  return apiRequest<{
    leads: LeadDTO[];
    serviceSummary?: ServiceLeadSummary[];
    statusSummary?: LeadStatusSummary;
    activitySummary?: ActivityDaySummary[];
    pagination: PaginationMeta;
  }>(`/api/leads?${qs.toString()}`);
}

export async function fetchLeadDetails(id: string) {
  return apiRequest<{
    lead: LeadDTO;
    assignments: LeadAssignmentDTO[];
    notifications: unknown[];
  }>(`/api/leads/${id}`);
}

export async function updateLeadStatus(id: string, input: UpdateLeadStatusInput) {
  return apiRequest<{ lead: LeadDTO }>(`/api/leads/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
