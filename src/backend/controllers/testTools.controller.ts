import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/backend/middleware/auth.middleware";
import { testToolsService } from "@/backend/services/testTools.service";
import { notificationService } from "@/backend/services/notification.service";
import { handleApiError } from "@/backend/middleware/errorHandler";

export const testToolsController = {
  async generateLead(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const body = await req.json().catch(() => ({}));
      const data = await testToolsService.generateSingleLead(body.serviceName);
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/generate-lead");
    }
  },

  async generateBulkLeads(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const body = await req.json().catch(() => ({}));
      const data = await testToolsService.generateBulkLeads(body.count);
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/generate-bulk-leads");
    }
  },

  async simulatePaymentSuccess(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const body = await req.json().catch(() => ({}));
      const data = await testToolsService.simulatePaymentWebhook(
        "payment.succeeded",
        body.providerId
      );
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/payment-success");
    }
  },

  async simulatePaymentFailure(req: NextRequest) {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const body = await req.json().catch(() => ({}));
      const data = await testToolsService.simulatePaymentWebhook(
        "payment.failed",
        body.providerId
      );
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/payment-failure");
    }
  },

  async triggerDuplicateWebhook() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const data = await testToolsService.triggerDuplicateWebhook();
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/duplicate-webhook");
    }
  },

  async triggerInvalidSignature() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const data = await testToolsService.triggerInvalidSignature();
      return NextResponse.json(data);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/invalid-signature");
    }
  },

  async getQuotas() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const quotas = await testToolsService.getQuotas();
      return NextResponse.json({ quotas });
    } catch (err) {
      return handleApiError(err, "GET /api/test-tools/quotas");
    }
  },

  async getPending() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const snapshot = await testToolsService.getMonitoringSnapshot();
      return NextResponse.json(snapshot);
    } catch (err) {
      return handleApiError(err, "GET /api/test-tools/pending");
    }
  },

  async retryNotifications() {
    const authErr = await requireAdmin();
    if (authErr) return authErr;

    try {
      const result = await notificationService.retryFailedNotifications();
      return NextResponse.json(result);
    } catch (err) {
      return handleApiError(err, "POST /api/test-tools/retry-notifications");
    }
  },
};
