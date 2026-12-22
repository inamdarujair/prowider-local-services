import { Notification, PaymentEvent } from "@/backend/models";

export const notificationRepository = {
  async findFailedNotifications(limit = 20) {
    return Notification.find({ status: "failed" })
      .populate("providerId", "providerName")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  },

  async findAllFailedDocs() {
    return Notification.find({ status: "failed" });
  },

  async findRecentPaymentEvents(limit = 20) {
    return PaymentEvent.find({}).sort({ receivedAt: -1 }).limit(limit).lean();
  },
};
