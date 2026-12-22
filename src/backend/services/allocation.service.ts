import mongoose from "mongoose";
import { connectDB } from "@/backend/config/db";
import type { IProvider } from "@/backend/models";
import { leadRepository } from "@/backend/repositories/lead.repository";
import { providerRepository } from "@/backend/repositories/provider.repository";
import { allocationRepository } from "@/backend/repositories/allocation.repository";
import { emitSocketEvent } from "@/backend/sockets/io";
import {
  SERVICE_ALLOCATION_RULES,
  type ServiceAllocationRule,
  type ServiceCode,
} from "@/shared/constants/services";
import type { AllocationResult } from "@/shared/types/domain";

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export interface ProviderCandidate {
  id: string;
  providerCode?: string;
  providerName: string;
  isActive: boolean;
  monthlyLeadCount: number;
  monthlyQuota: number;
}

export interface PureSelectionOutcome {
  ok: boolean;
  selected: ProviderCandidate[];
  nextRotationPosition: number;
  failureReason?: string;
}

/**
 * Pure deterministic selection function used by both the transactional
 * allocation engine and unit/concurrency tests.
 * Matches mandatory & base pool providers by `providerCode || providerName`
 * and dynamically appends any newly added eligible providers to the pool.
 */
export function selectProvidersForRule(
  serviceName: string,
  rule: ServiceAllocationRule,
  candidates: ProviderCandidate[],
  rotationPosition: number
): PureSelectionOutcome {
  const byKey = new Map<string, ProviderCandidate>();
  for (const c of candidates) {
    if (c.providerCode) byKey.set(c.providerCode, c);
    byKey.set(c.providerName, c);
  }

  const isEligible = (p: ProviderCandidate) =>
    p.isActive && p.monthlyLeadCount < p.monthlyQuota;

  const selected: ProviderCandidate[] = [];
  for (const mKey of rule.mandatory) {
    const mProv = byKey.get(mKey);
    if (!mProv) {
      return {
        ok: false,
        selected: [],
        nextRotationPosition: rotationPosition,
        failureReason: `Mandatory provider ${mKey} not found`,
      };
    }
    if (!mProv.isActive) {
      return {
        ok: false,
        selected: [],
        nextRotationPosition: rotationPosition,
        failureReason: `Mandatory provider ${mProv.providerName} (${mKey}) is inactive`,
      };
    }
    if (mProv.monthlyLeadCount >= mProv.monthlyQuota) {
      return {
        ok: false,
        selected: [],
        nextRotationPosition: rotationPosition,
        failureReason: `Mandatory provider ${mProv.providerName} (${mKey}) has exhausted monthly quota (${mProv.monthlyLeadCount}/${mProv.monthlyQuota})`,
      };
    }
    selected.push(mProv);
  }

  // Build ordered pool: configured pool keys + any newly registered providers offering this service.
  // Exclude core Provider 1..8 codes that are not part of this service's rule.
  const allowedCoreKeys = new Set([...rule.mandatory, ...rule.pool]);
  const seenIds = new Set(selected.map((s) => s.id));
  const orderedPool: ProviderCandidate[] = [];
  for (const poolKey of rule.pool) {
    const c = byKey.get(poolKey);
    if (c && !seenIds.has(c.id)) {
      orderedPool.push(c);
      seenIds.add(c.id);
    }
  }
  for (const c of candidates) {
    const key = c.providerCode || c.providerName;
    const isOtherCoreProvider =
      /^Provider [1-8]$/.test(key) && !allowedCoreKeys.has(key);
    if (!seenIds.has(c.id) && !isOtherCoreProvider) {
      orderedPool.push(c);
      seenIds.add(c.id);
    }
  }

  const poolSize = orderedPool.length;
  if (poolSize === 0) {
    return {
      ok: false,
      selected: [],
      nextRotationPosition: rotationPosition,
      failureReason: `No pool providers available for ${serviceName}`,
    };
  }

  const startPos = ((rotationPosition % poolSize) + poolSize) % poolSize;
  const additional: ProviderCandidate[] = [];
  let lastCheckedOffset = 0;

  for (let offset = 0; offset < poolSize; offset++) {
    if (additional.length >= rule.additionalNeeded) break;
    const idx = (startPos + offset) % poolSize;
    const candidate = orderedPool[idx];
    lastCheckedOffset = offset + 1;

    if (
      candidate &&
      isEligible(candidate) &&
      !selected.some((s) => s.id === candidate.id)
    ) {
      additional.push(candidate);
    }
  }

  if (additional.length < rule.additionalNeeded) {
    return {
      ok: false,
      selected: [],
      nextRotationPosition: rotationPosition,
      failureReason: `Insufficient eligible pool providers for ${serviceName} (needed ${rule.additionalNeeded}, found ${additional.length})`,
    };
  }

  return {
    ok: true,
    selected: [...selected, ...additional],
    nextRotationPosition: (startPos + lastCheckedOffset) % poolSize,
  };
}

export async function allocateLead(leadId: string): Promise<AllocationResult> {
  await connectDB();
  const session = await mongoose.startSession();
  let result: AllocationResult = {
    success: false,
    leadId,
    allocationStatus: "pending",
    assignedProviders: [],
  };

  try {
    await session.withTransaction(async () => {
      const lead = await leadRepository.findByIdWithSession(leadId, session);
      if (!lead) {
        throw new Error("Lead not found");
      }

      if (lead.allocationStatus === "allocated") {
        const existing = await allocationRepository.findAssignmentsByLead(
          lead._id,
          session
        );
        result = {
          success: true,
          leadId: lead._id.toString(),
          allocationStatus: "allocated",
          assignedProviders: existing.map((a) => {
            const p = a.providerId as unknown as IProvider;
            return { id: p._id.toString(), providerName: p.providerName };
          }),
        };
        return;
      }

      const service = await allocationRepository.findServiceById(
        lead.serviceId,
        session
      );
      if (!service) {
        throw new Error("Service not found");
      }

      const ruleKey = (service.code || service.name) as ServiceCode;
      const rule = SERVICE_ALLOCATION_RULES[ruleKey];
      if (!rule) {
        lead.allocationStatus = "pending";
        lead.leadStatus = "Pending Allocation";
        lead.allocationFailureReason = `No allocation rule defined for ${service.name}`;
        await lead.save({ session });
        result.failureReason = lead.allocationFailureReason;
        return;
      }

      const allProviders = await providerRepository.findForServiceWithSession(
        service._id,
        rule.mandatory,
        session
      );

      const counter = await allocationRepository.findOrCreateCounter(
        service._id,
        session
      );

      const selection = selectProvidersForRule(
        service.name,
        rule,
        allProviders.map((p) => ({
          id: p._id.toString(),
          providerCode: p.providerCode,
          providerName: p.providerName,
          isActive: p.isActive,
          monthlyLeadCount: p.monthlyLeadCount,
          monthlyQuota: p.monthlyQuota,
        })),
        counter.rotationPosition
      );

      if (!selection.ok) {
        lead.allocationStatus = "pending";
        lead.leadStatus = "Pending Allocation";
        lead.allocationFailureReason = selection.failureReason || "Pending";
        await lead.save({ session });
        result.failureReason = lead.allocationFailureReason;
        return;
      }

      const monthKey = getCurrentMonthKey();

      for (const prov of selection.selected) {
        const updated = await providerRepository.incrementLeadCountAtomically(
          prov.id,
          session
        );
        if (!updated) {
          throw new Error(
            `Concurrent quota exhaustion for ${prov.providerName}`
          );
        }

        await allocationRepository.createAssignmentAndNotification(
          {
            leadId: lead._id,
            providerId: prov.id,
            monthKey,
          },
          session
        );
      }

      counter.rotationPosition = selection.nextRotationPosition;
      counter.updatedAt = new Date();
      await counter.save({ session });

      lead.allocationStatus = "allocated";
      lead.leadStatus = "Assigned";
      lead.allocationFailureReason = "";
      await lead.save({ session });

      result = {
        success: true,
        leadId: lead._id.toString(),
        allocationStatus: "allocated",
        assignedProviders: selection.selected.map((p) => ({
          id: p.id,
          providerName: p.providerName,
        })),
      };
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Allocation failed";
    await leadRepository.markPending(leadId, message);
    result = {
      success: false,
      leadId,
      allocationStatus: "pending",
      assignedProviders: [],
      failureReason: message,
    };
  } finally {
    await session.endSession();
  }

  // Emit Socket.IO events ONLY AFTER transaction commits
  if (result.success) {
    emitSocketEvent("lead:assigned", {
      leadId: result.leadId,
      assignedProviders: result.assignedProviders,
    });
    emitSocketEvent("quota:updated", {
      providerIds: result.assignedProviders.map((p) => p.id),
    });
  } else {
    emitSocketEvent("lead:pending", {
      leadId: result.leadId,
      reason: result.failureReason,
    });
  }

  return result;
}

export const allocationService = {
  allocateLead,

  async getPendingAllocations() {
    await connectDB();
    return leadRepository.findPendingLeads(50);
  },

  async retryPendingAllocations(leadId?: string) {
    await connectDB();
    if (leadId) {
      const result = await allocateLead(leadId);
      return { results: [result] };
    }

    const pendingLeads = await leadRepository.findPendingLeadDocsForRetry(50);
    const results: AllocationResult[] = [];
    for (const lead of pendingLeads) {
      const res = await allocateLead(lead._id.toString());
      results.push(res);
    }

    return {
      retriedCount: results.length,
      results,
    };
  },
};
