import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPayment extends Document {
  providerId: Types.ObjectId;
  subscriptionId: Types.ObjectId;
  amount: number;
  status: "pending" | "succeeded" | "failed";
  paymentEventId?: string;
  createdAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "succeeded", "failed"],
      default: "pending",
    },
    paymentEventId: { type: String, sparse: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "payments" }
);
PaymentSchema.index({ providerId: 1, createdAt: -1 });

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);
