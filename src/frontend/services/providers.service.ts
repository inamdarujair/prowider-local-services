import { apiRequest } from "@/frontend/services/apiClient";
import type {
  CreateProviderInput,
  UpdateProviderInput,
} from "@/shared/schemas/provider.schema";
import type { LeadAssignmentDTO, ProviderDTO } from "@/shared/types/domain";

export async function fetchProviders() {
  return apiRequest<{ providers: ProviderDTO[] }>("/api/providers");
}

export async function fetchProviderById(id: string) {
  return apiRequest<{ provider: ProviderDTO }>(`/api/providers/${id}`);
}

export async function createProvider(input: CreateProviderInput) {
  return apiRequest<{ provider: ProviderDTO }>("/api/providers", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProvider(id: string, input: UpdateProviderInput) {
  return apiRequest<{ provider: ProviderDTO }>(`/api/providers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function fetchProviderLeads(id: string) {
  return apiRequest<{ assignments: LeadAssignmentDTO[] }>(
    `/api/providers/${id}/leads`
  );
}
