import {
  Subscription,
  Payment,
  PaymentEvent,
  Provider,
} from "@/backend/models";
import type { ClientSession, Types } from "mongoose";

export const subscriptionRepository = {
  async getOverviewForProvider(providerId: Types.ObjectId | string) {
    const [subscriptions, payments, events] = await Promise.all([
      Subscription.find({ providerId }).sort({ startDate: -1 }).limit(5).lean(),
      Payment.find({ providerId }).sort({ createdAt: -1 }).limit(10).lean(),
      PaymentEvent.find({}).sort({ receivedAt: -1 }).limit(10).lean(),
    ]);
    return {
      subscription: subscriptions[0] || null,
      payments,
      events,
    };
  },

  async createPendingSubscriptionAndPayment(params: {
    providerId: Types.ObjectId | string;
    monthlyQuota: number;
    amount: number;
  }) {
    const now = new Date();
    const renewalDate = new Date(now);
    renewalDate.setMonth(renewalDate.getMonth() + 1);

    const subscription = await Subscription.create({
      providerId: params.providerId,
      status: "pending",
      monthlyQuota: params.monthlyQuota,
      startDate: now,
      renewalDate,
    });

    const payment = await Payment.create({
      providerId: params.providerId,
      subscriptionId: subscription._id,
      amount: params.amount,
      status: "pending",
    });

    return { subscription, payment };
  },

  async recordRejectedEvent(eventId: string) {
    return PaymentEvent.create({
      eventId: `rejected_${Date.now()}_${eventId}`,
      signatureValid: false,
      processingStatus: "rejected",
      receivedAt: new Date(),
    });
  },

  async findEventById(eventId: string) {
    return PaymentEvent.findOne({ eventId });
  },

  async findLatestProcessedEvent() {
    return PaymentEvent.findOne({ processingStatus: "processed" }).sort({
      receivedAt: -1,
    });
  },

  async createPaymentEvent(
    data: {
      eventId: string;
      signatureValid: boolean;
      processingStatus: "processed" | "duplicate" | "rejected" | "failed";
    },
    session: ClientSession
  ) {
    return PaymentEvent.create([data], { session });
  },

  async markPaymentFailed(
    paymentId: string,
    eventId: string,
    session: ClientSession
  ) {
    return Payment.findByIdAndUpdate(
      paymentId,
      { status: "failed", paymentEventId: eventId },
      { session }
    );
  },

  async activateSubscriptionAndResetQuota(
    params: {
      eventId: string;
      paymentId?: string;
      providerId?: string;
    },
    session: ClientSession
  ) {
    let payment = params.paymentId
      ? await Payment.findById(params.paymentId).session(session)
      : null;

    if (!payment && params.providerId) {
      payment = await Payment.findOne({
        providerId: params.providerId,
        status: "pending",
      })
        .sort({ createdAt: -1 })
        .session(session);
    }

    if (payment) {
      payment.status = "succeeded";
      payment.paymentEventId = params.eventId;
      await payment.save({ session });

      await Subscription.findByIdAndUpdate(
        payment.subscriptionId,
        { status: "active" },
        { session }
      );

      await Provider.findByIdAndUpdate(
        payment.providerId,
        {
          subscriptionStatus: "active",
          monthlyLeadCount: 0,
          isActive: true,
        },
        { session }
      );
    } else if (params.providerId) {
      await Provider.findByIdAndUpdate(
        params.providerId,
        {
          subscriptionStatus: "active",
          monthlyLeadCount: 0,
          isActive: true,
        },
        { session }
      );
    }
  },
};
