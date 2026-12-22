import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ISubscription extends Document {
  providerId: Types.ObjectId;
  status: "active" | "pending" | "cancelled" | "expired";
  monthlyQuota: number;
  startDate: Date;
  renewalDate: Date;
}

const SubscriptionSchema = new Schema<ISubscription>(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "pending", "cancelled", "expired"],
      default: "pending",
    },
    monthlyQuota: { type: Number, default: 10 },
    startDate: { type: Date, default: Date.now },
    renewalDate: { type: Date, required: true },
  },
  { collection: "subscriptions" }
);
SubscriptionSchema.index({ providerId: 1, status: 1 });

export const Subscription: Model<ISubscription> =
  mongoose.models.Subscription ||
  mongoose.model<ISubscription>("Subscription", SubscriptionSchema);
