import { NextRequest, NextResponse } from "next/server";
import { parseAndValidateBody } from "@/backend/validators/request.validator";
import { allocationService } from "@/backend/services/allocation.service";
import { requireAdmin } from "@/backend/middleware/auth.middleware";
import { handleApiError } from "@/backend/middleware/errorHandler";
import {
  processAllocationSchema,
  retryAllocationSchema,
} from "@/shared/schemas/allocation.schema";

export const allocationController = {
  async process(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const { leadId } = await parseAndValidateBody(
        req,
        processAllocationSchema
      );
      const result = await allocationService.allocateLead(leadId);
      return NextResponse.json(result);
    } catch (err) {
      return handleApiError(
        err,
        "POST /api/allocation/process",
        "Failed to process allocation."
      );
    }
  },

  async listPending() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const pendingLeads = await allocationService.getPendingAllocations();
      return NextResponse.json({ pendingLeads });
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/allocation/pending",
        "Failed to fetch pending allocations."
      );
    }
  },

  async retry(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const { leadId } = await parseAndValidateBody(
        req,
        retryAllocationSchema,
        true
      );
      const result = await allocationService.retryPendingAllocations(leadId);
      return NextResponse.json(result);
    } catch (err) {
      return handleApiError(
        err,
        "POST /api/allocation/retry",
        "Failed to retry pending allocations."
      );
    }
  },
};
