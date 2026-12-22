import { NextRequest, NextResponse } from "next/server";
import { parseAndValidateBody } from "@/backend/validators/request.validator";
import { leadService } from "@/backend/services/lead.service";
import { getSession } from "@/backend/middleware/auth.middleware";
import { checkRateLimit } from "@/backend/middleware/rateLimiter";
import { handleApiError } from "@/backend/middleware/errorHandler";
import {
  createLeadSchema,
  updateLeadStatusSchema,
} from "@/shared/schemas/lead.schema";

export const leadController = {
  async create(req: NextRequest) {
    const rateLimited = checkRateLimit(req, "lead_create", 30, 60_000);
    if (rateLimited) return rateLimited;

    try {
      const input = await parseAndValidateBody(req, createLeadSchema);
      const result = await leadService.createAndAllocateLead(input);
      return NextResponse.json(result, { status: 201 });
    } catch (err) {
      return handleApiError(err, "POST /api/leads", "Failed to submit enquiry.");
    }
  },

  async list(req: NextRequest) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }

      const { searchParams } = new URL(req.url);
      const q = searchParams.get("q")?.trim() || "";
      const serviceFilter = searchParams.get("service")?.trim() || "";
      const statusFilter = searchParams.get("status")?.trim() || "";
      const leadStatusFilter = searchParams.get("leadStatus")?.trim() || "";
      const sortBy = searchParams.get("sortBy")?.trim() || "createdAt";
      const sortOrder =
        searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
      const page = Math.max(1, Number(searchParams.get("page") || 1));
      const limit = Math.min(
        50,
        Math.max(1, Number(searchParams.get("limit") || 10))
      );

      const providerIdScope =
        session.role === "provider" ? session.providerId : undefined;

      const data = await leadService.listLeads({
        q,
        serviceFilter,
        statusFilter,
        leadStatusFilter,
        sortBy,
        sortOrder,
        providerIdScope,
        page,
        limit,
      });

      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "GET /api/leads", "Failed to fetch leads.");
    }
  },

  async getById(id: string) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      const details = await leadService.getLeadDetails(id, session);
      return NextResponse.json(details);
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/leads/[id]",
        "Failed to fetch lead details."
      );
    }
  },

  async updateStatus(req: NextRequest, id: string) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      const input = await parseAndValidateBody(req, updateLeadStatusSchema);
      const result = await leadService.updateLeadStatus(id, input, session);
      return NextResponse.json(result);
    } catch (err) {
      return handleApiError(
        err,
        "PATCH /api/leads/[id]",
        "Failed to update lead status."
      );
    }
  },
};
