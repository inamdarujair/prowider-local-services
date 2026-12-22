import { connectDB } from "@/backend/config/db";
import { providerRepository } from "@/backend/repositories/provider.repository";
import { subscriptionRepository } from "@/backend/repositories/subscription.repository";
import { AppError } from "@/backend/middleware/errorHandler";
import {
  DEFAULT_MONTHLY_QUOTA,
  SUBSCRIPTION_PLAN_AMOUNT,
} from "@/shared/constants/services";

export const subscriptionService = {
  async getOverview(providerId?: string) {
    await connectDB();
    const provider = await providerRepository.findByIdOrDefault(providerId);
    if (!provider) {
      throw new AppError("Provider not found", 404);
    }

    const overview = await subscriptionRepository.getOverviewForProvider(
      provider._id
    );

    return {
      provider,
      ...overview,
    };
  },

  async initiateSubscription(providerId?: string) {
    await connectDB();
    const provider = await providerRepository.findByIdOrDefault(providerId);
    if (!provider) {
      throw new AppError("Provider not found", 404);
    }

    const { subscription, payment } =
      await subscriptionRepository.createPendingSubscriptionAndPayment({
        providerId: provider._id,
        monthlyQuota: DEFAULT_MONTHLY_QUOTA,
        amount: SUBSCRIPTION_PLAN_AMOUNT,
      });

    return {
      message:
        "Pending subscription and payment created. Awaiting verified webhook confirmation.",
      subscription,
      payment,
    };
  },
};
