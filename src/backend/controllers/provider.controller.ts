import { NextRequest, NextResponse } from "next/server";
import { providerService } from "@/backend/services/provider.service";
import {
  getSession,
  requireAdmin,
} from "@/backend/middleware/auth.middleware";
import { parseAndValidateBody } from "@/backend/validators/request.validator";
import { handleApiError } from "@/backend/middleware/errorHandler";
import {
  createProviderSchema,
  updateProviderSchema,
} from "@/shared/schemas/provider.schema";

export const providerController = {
  async list() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const providers = await providerService.listProviders();
      return NextResponse.json({ providers });
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/providers",
        "Failed to fetch providers."
      );
    }
  },

  async create(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const input = await parseAndValidateBody(req, createProviderSchema);
      const provider = await providerService.createProvider(input);
      return NextResponse.json({ provider }, { status: 201 });
    } catch (err) {
      return handleApiError(
        err,
        "POST /api/providers",
        "Failed to create provider."
      );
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
      if (session.role === "provider" && session.providerId !== id) {
        return NextResponse.json(
          { error: "Forbidden. Providers can only access their own profile." },
          { status: 403 }
        );
      }
      const provider = await providerService.getProviderById(id);
      return NextResponse.json({ provider });
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/providers/[id]",
        "Failed to fetch provider."
      );
    }
  },

  async update(req: NextRequest, id: string) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const input = await parseAndValidateBody(req, updateProviderSchema);
      const provider = await providerService.updateProvider(id, input);
      return NextResponse.json({ provider });
    } catch (err) {
      return handleApiError(
        err,
        "PATCH /api/providers/[id]",
        "Failed to update provider."
      );
    }
  },

  async getLeads(id: string) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      if (session.role === "provider" && session.providerId !== id) {
        return NextResponse.json(
          { error: "Forbidden. Providers can only access their own leads." },
          { status: 403 }
        );
      }
      const assignments = await providerService.getProviderLeads(id);
      return NextResponse.json({ assignments });
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/providers/[id]/leads",
        "Failed to fetch provider leads."
      );
    }
  },

  async getQuota(id: string) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      if (session.role === "provider" && session.providerId !== id) {
        return NextResponse.json(
          { error: "Forbidden. Providers can only view their own quota." },
          { status: 403 }
        );
      }
      const quota = await providerService.getProviderQuota(id);
      return NextResponse.json(quota);
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/providers/[id]/quota",
        "Failed to fetch provider quota."
      );
    }
  },
};
