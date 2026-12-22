import { connectDB } from "@/backend/config/db";
import { providerRepository } from "@/backend/repositories/provider.repository";
import { hashPassword } from "@/backend/services/auth.service";
import { emitSocketEvent } from "@/backend/sockets/io";
import { AppError } from "@/backend/middleware/errorHandler";
import type {
  CreateProviderInput,
  UpdateProviderInput,
} from "@/shared/schemas/provider.schema";

export const providerService = {
  async listProviders() {
    await connectDB();
    const providers = await providerRepository.findAllPopulated();
    return providers.map((p) => ({
      ...p,
      remainingQuota: Math.max(0, p.monthlyQuota - p.monthlyLeadCount),
    }));
  },

  async getProviderById(id: string) {
    await connectDB();
    const provider = await providerRepository.findByIdPopulated(id);
    if (!provider) {
      throw new AppError("Provider not found", 404);
    }
    return {
      ...provider,
      remainingQuota: Math.max(
        0,
        provider.monthlyQuota - provider.monthlyLeadCount
      ),
    };
  },

  async createProvider(input: CreateProviderInput) {
    await connectDB();
    const passwordHash = await hashPassword(input.password);
    try {
      const created = await providerRepository.createWithUserAndSubscription({
        providerName: input.providerName,
        ownerName: input.ownerName,
        city: input.city,
        contactEmail: input.contactEmail,
        contactMobile: input.contactMobile,
        passwordHash,
        serviceIds: input.serviceIds,
        monthlyQuota: input.monthlyQuota,
        isActive: input.isActive,
      });
      const full = await providerRepository.findByIdPopulated(
        created._id.toString()
      );
      emitSocketEvent("quota:updated", { providerId: created._id.toString() });
      return full
        ? {
            ...full,
            remainingQuota: Math.max(
              0,
              full.monthlyQuota - full.monthlyLeadCount
            ),
          }
        : created;
    } catch (err: unknown) {
      const mongoErr = err as { code?: number };
      if (mongoErr?.code === 11000) {
        throw new AppError(
          "A provider with this business name, email, or mobile already exists.",
          409
        );
      }
      throw err;
    }
  },

  async updateProvider(id: string, input: UpdateProviderInput) {
    await connectDB();
    const updated = await providerRepository.updateProviderById(id, input);
    if (!updated) {
      throw new AppError("Provider not found", 404);
    }
    emitSocketEvent("quota:updated", { providerId: id });
    return {
      ...updated,
      remainingQuota: Math.max(
        0,
        updated.monthlyQuota - updated.monthlyLeadCount
      ),
    };
  },

  async getProviderLeads(id: string) {
    await connectDB();
    return providerRepository.findLeadsForProvider(id);
  },

  async getProviderQuota(id: string) {
    await connectDB();
    const provider = await providerRepository.findQuotaById(id);
    if (!provider) {
      throw new AppError("Provider not found", 404);
    }
    return {
      providerName: provider.providerName,
      monthlyQuota: provider.monthlyQuota,
      monthlyLeadCount: provider.monthlyLeadCount,
      remainingQuota: Math.max(
        0,
        provider.monthlyQuota - provider.monthlyLeadCount
      ),
      isActive: provider.isActive,
      subscriptionStatus: provider.subscriptionStatus,
    };
  },
};
