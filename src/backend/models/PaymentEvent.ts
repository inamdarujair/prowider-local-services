import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPaymentEvent extends Document {
  eventId: string;
  signatureValid: boolean;
  processingStatus: "processed" | "duplicate" | "rejected" | "failed";
  receivedAt: Date;
}

const PaymentEventSchema = new Schema<IPaymentEvent>(
  {
    eventId: { type: String, required: true, unique: true },
    signatureValid: { type: Boolean, required: true },
    processingStatus: {
      type: String,
      enum: ["processed", "duplicate", "rejected", "failed"],
      required: true,
    },
    receivedAt: { type: Date, default: Date.now },
  },
  { collection: "paymentEvents" }
);

export const PaymentEvent: Model<IPaymentEvent> =
  mongoose.models.PaymentEvent ||
  mongoose.model<IPaymentEvent>("PaymentEvent", PaymentEventSchema);
