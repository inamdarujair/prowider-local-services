import { connectDB } from "@/backend/config/db";
import { leadRepository } from "@/backend/repositories/lead.repository";
import { allocateLead } from "@/backend/services/allocation.service";
import { emitSocketEvent } from "@/backend/sockets/io";
import { AppError } from "@/backend/middleware/errorHandler";
import type {
  CreateLeadInput,
  UpdateLeadStatusInput,
} from "@/shared/schemas/lead.schema";
import type { SessionUser } from "@/shared/types/domain";

export const leadService = {
  async createAndAllocateLead(input: CreateLeadInput) {
    await connectDB();

    const service = await leadRepository.findServiceByIdOrName(
      input.serviceId,
      input.serviceName
    );
    if (!service || !service.isActive) {
      throw new AppError("Selected service not found or inactive.", 404);
    }

    const referenceId = await leadRepository.generateNextReferenceId();

    let lead;
    try {
      lead = await leadRepository.createLead({
        referenceId,
        customerName: input.customerName,
        mobile: input.mobile,
        city: input.city,
        serviceId: service._id,
        description: input.description,
      });
    } catch (err: unknown) {
      const mongoErr = err as { code?: number };
      if (mongoErr?.code === 11000) {
        throw new AppError(
          `An enquiry for ${service.name} with mobile ${input.mobile} already exists.`,
          409
        );
      }
      throw err;
    }

    emitSocketEvent("lead:created", {
      leadId: lead._id.toString(),
      serviceName: service.name,
      city: lead.city,
    });

    const allocation = await allocateLead(lead._id.toString());
    const updatedLead = await leadRepository.findByIdPopulated(
      lead._id.toString()
    );

    return {
      lead: updatedLead,
      allocationStatus: allocation.allocationStatus,
      assignedProviders: allocation.assignedProviders,
      failureReason: allocation.failureReason,
    };
  },

  async listLeads(params: {
    q?: string;
    serviceFilter?: string;
    statusFilter?: string;
    leadStatusFilter?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    providerIdScope?: string;
    page: number;
    limit: number;
  }) {
    await connectDB();
    const [{ leads, total }, serviceSummary, { statusSummary, activitySummary }] =
      await Promise.all([
        leadRepository.listPaginated(params),
        leadRepository.getServiceBreakdown(params.providerIdScope),
        leadRepository.getStatusAndActivitySummary(params.providerIdScope),
      ]);
    return {
      leads,
      serviceSummary,
      statusSummary,
      activitySummary,
      pagination: {
        total,
        page: params.page,
        limit: params.limit,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  },

  async getLeadDetails(id: string, session?: SessionUser | null) {
    await connectDB();
    if (session?.role === "provider") {
      if (!session.providerId) {
        throw new AppError("Provider profile not linked.", 403);
      }
      const allowed = await leadRepository.isAssignedToProvider(
        id,
        session.providerId
      );
      if (!allowed) {
        throw new AppError(
          "Forbidden. You can only view enquiries assigned to your business.",
          403
        );
      }
    }

    const details = await leadRepository.findLeadDetails(id);
    if (!details) {
      throw new AppError("Lead not found", 404);
    }
    return details;
  },

  async updateLeadStatus(
    id: string,
    input: UpdateLeadStatusInput,
    session: SessionUser
  ) {
    await connectDB();
    if (session.role === "provider") {
      if (!session.providerId) {
        throw new AppError("Provider profile not linked.", 403);
      }
      const allowed = await leadRepository.isAssignedToProvider(
        id,
        session.providerId
      );
      if (!allowed) {
        throw new AppError(
          "Forbidden. You can only update enquiries assigned to your business.",
          403
        );
      }
    }

    const updated = await leadRepository.updateLeadStatus(id, input.leadStatus);
    if (!updated) {
      throw new AppError("Lead not found", 404);
    }

    emitSocketEvent("lead:updated", {
      leadId: id,
      leadStatus: input.leadStatus,
    });
    return { lead: updated };
  },
};
