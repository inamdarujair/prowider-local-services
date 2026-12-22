import { NextRequest, NextResponse } from "next/server";
import { subscriptionService } from "@/backend/services/subscription.service";
import { getSession } from "@/backend/middleware/auth.middleware";
import { handleApiError } from "@/backend/middleware/errorHandler";

export const subscriptionController = {
  async getOverview(req: NextRequest) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }

      const { searchParams } = new URL(req.url);
      const requestedId = searchParams.get("providerId") || undefined;

      if (
        session.role === "provider" &&
        requestedId &&
        requestedId !== session.providerId
      ) {
        return NextResponse.json(
          { error: "Forbidden." },
          { status: 403 }
        );
      }

      const providerId =
        session.role === "provider" ? session.providerId : requestedId;
      const data = await subscriptionService.getOverview(providerId);
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(
        err,
        "GET /api/subscribe",
        "Failed to fetch subscription info."
      );
    }
  },

  async subscribe(req: NextRequest) {
    try {
      const session = await getSession().catch(() => null);
      if (!session) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }

      const body = await req.json().catch(() => ({}));
      const requestedId = body.providerId as string | undefined;

      if (
        session.role === "provider" &&
        requestedId &&
        requestedId !== session.providerId
      ) {
        return NextResponse.json(
          { error: "Forbidden." },
          { status: 403 }
        );
      }

      const providerId =
        session.role === "provider" ? session.providerId : requestedId;
      const result = await subscriptionService.initiateSubscription(providerId);
      return NextResponse.json(result, { status: 201 });
    } catch (err) {
      return handleApiError(
        err,
        "POST /api/subscribe",
        "Failed to initiate subscription."
      );
    }
  },
};
