import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { LEAD_STATUSES, type LeadStatus } from "@/shared/constants/services";

export interface ILead extends Document {
  referenceId?: string;
  customerName: string;
  mobile: string;
  city: string;
  serviceId: Types.ObjectId;
  description: string;
  allocationStatus: "pending" | "allocated" | "failed";
  leadStatus: LeadStatus;
  allocationFailureReason?: string;
  isSample?: boolean;
  createdAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    referenceId: { type: String, trim: true, sparse: true },
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    description: { type: String, required: true, trim: true },
    allocationStatus: {
      type: String,
      enum: ["pending", "allocated", "failed"],
      default: "pending",
    },
    leadStatus: {
      type: String,
      enum: [...LEAD_STATUSES],
      default: "New",
    },
    allocationFailureReason: { type: String, default: "" },
    isSample: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "leads" }
);
LeadSchema.index({ mobile: 1, serviceId: 1 }, { unique: true });
LeadSchema.index({ allocationStatus: 1, createdAt: -1 });
LeadSchema.index({ leadStatus: 1, createdAt: -1 });

export const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);
