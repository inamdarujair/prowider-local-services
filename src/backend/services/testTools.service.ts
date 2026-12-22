import { connectDB } from "@/backend/config/db";
import { Lead, Service } from "@/backend/models";
import { allocateLead } from "@/backend/services/allocation.service";
import { providerRepository } from "@/backend/repositories/provider.repository";
import { leadRepository } from "@/backend/repositories/lead.repository";
import { notificationRepository } from "@/backend/repositories/notification.repository";
import { subscriptionRepository } from "@/backend/repositories/subscription.repository";
import {
  signWebhookPayload,
  webhookService,
} from "@/backend/services/webhook.service";
import { AppError } from "@/backend/middleware/errorHandler";
import { SERVICE_CODES } from "@/shared/constants/services";

async function invokeWebhookDirect(
  payload: string,
  signature: string
): Promise<{ status: number; data: unknown }> {
  try {
    const data = await webhookService.processPaymentWebhook(payload, signature);
    return { status: 200, data };
  } catch (err) {
    if (err instanceof AppError) {
      return { status: err.statusCode, data: { error: err.message } };
    }
    throw err;
  }
}

export const testToolsService = {
  async generateSingleLead(serviceName = "Service 1") {
    await connectDB();
    const service = await Service.findOne({
      $or: [{ name: serviceName }, { code: serviceName }],
    });
    if (!service) {
      throw new AppError("Service not found", 404);
    }

    const randMobile = `9${Math.floor(100000000 + Math.random() * 899999999)}`;
    const referenceId = await leadRepository.generateNextReferenceId();
    const lead = await Lead.create({
      referenceId,
      customerName: `Sample Enquiry ${randMobile.slice(-4)}`,
      mobile: randMobile,
      city: "Mumbai",
      serviceId: service._id,
      description: `Automated test enquiry for ${service.name} generated at ${new Date().toISOString()}`,
      allocationStatus: "pending",
      leadStatus: "New",
      isSample: true,
    });

    const allocation = await allocateLead(lead._id.toString());
    return { leadId: lead._id, allocation };
  },

  async generateBulkLeads(rawCount = 10) {
    await connectDB();
    const count = Math.min(20, Math.max(1, Number(rawCount || 10)));
    const services = await Service.find({
      $or: [{ code: { $in: [...SERVICE_CODES] } }, { isActive: true }],
    });
    if (services.length === 0) {
      throw new AppError("Services not seeded", 404);
    }

    const tasks = Array.from({ length: count }).map(async (_, idx) => {
      const svc = services[idx % services.length];
      const randMobile = `9${Math.floor(100000000 + Math.random() * 899999999)}`;
      const referenceId = await leadRepository.generateNextReferenceId();
      const lead = await Lead.create({
        referenceId,
        customerName: `Sample Bulk ${idx + 1}-${randMobile.slice(-3)}`,
        mobile: randMobile,
        city: ["Mumbai", "Pune", "Thane", "Navi Mumbai"][idx % 4],
        serviceId: svc._id,
        description: `Concurrent bulk test enquiry #${idx + 1} for ${svc.name}`,
        allocationStatus: "pending",
        leadStatus: "New",
        isSample: true,
      });
      return allocateLead(lead._id.toString());
    });

    const results = await Promise.all(tasks);
    const allocatedCount = results.filter((r) => r.success).length;
    const pendingCount = results.length - allocatedCount;

    return {
      total: results.length,
      allocatedCount,
      pendingCount,
      results,
    };
  },

  async simulatePaymentWebhook(
    eventType: "payment.succeeded" | "payment.failed",
    providerId?: string
  ) {
    await connectDB();
    const provider = await providerRepository.findByIdOrDefault(providerId);
    const prefix =
      eventType === "payment.succeeded" ? "evt_sim_ok" : "evt_sim_fail";

    const payload = JSON.stringify({
      eventId: `${prefix}_${Date.now()}`,
      eventType,
      providerId: provider?._id.toString(),
    });
    const signature = signWebhookPayload(payload);
    return invokeWebhookDirect(payload, signature);
  },

  async triggerDuplicateWebhook() {
    await connectDB();
    const latest = await subscriptionRepository.findLatestProcessedEvent();
    const eventId = latest?.eventId || `evt_dup_${Date.now()}`;

    const payload = JSON.stringify({
      eventId,
      eventType: "payment.succeeded",
    });
    const signature = signWebhookPayload(payload);
    return invokeWebhookDirect(payload, signature);
  },

  async triggerInvalidSignature() {
    const payload = JSON.stringify({
      eventId: `evt_invalid_${Date.now()}`,
      eventType: "payment.succeeded",
    });

    return invokeWebhookDirect(payload, "invalid-signature-tampered");
  },

  async getQuotas() {
    await connectDB();
    const providers = await providerRepository.findAllQuotas();
    return providers.map((p) => ({
      ...p,
      remainingQuota: Math.max(0, p.monthlyQuota - p.monthlyLeadCount),
    }));
  },

  async getMonitoringSnapshot() {
    await connectDB();
    const [pendingLeads, failedNotifications, paymentEvents] = await Promise.all([
      leadRepository.findPendingLeads(20),
      notificationRepository.findFailedNotifications(20),
      notificationRepository.findRecentPaymentEvents(20),
    ]);

    return { pendingLeads, failedNotifications, paymentEvents };
  },
};
