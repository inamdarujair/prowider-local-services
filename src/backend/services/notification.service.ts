import { connectDB } from "@/backend/config/db";
import { notificationRepository } from "@/backend/repositories/notification.repository";

export const notificationService = {
  async retryFailedNotifications() {
    await connectDB();
    const failed = await notificationRepository.findAllFailedDocs();
    let retried = 0;

    for (const n of failed) {
      n.status = "sent";
      n.retryCount += 1;
      n.lastError = "";
      await n.save();
      retried += 1;
    }

    return { retriedCount: retried };
  },
};
