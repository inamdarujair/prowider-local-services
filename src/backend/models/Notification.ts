import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface INotification extends Document {
  leadId: Types.ObjectId;
  providerId: Types.ObjectId;
  status: "sent" | "failed" | "pending";
  retryCount: number;
  lastError?: string;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    leadId: { type: Schema.Types.ObjectId, ref: "Lead", required: true },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    status: {
      type: String,
      enum: ["sent", "failed", "pending"],
      default: "pending",
    },
    retryCount: { type: Number, default: 0 },
    lastError: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "notifications" }
);
NotificationSchema.index({ status: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
