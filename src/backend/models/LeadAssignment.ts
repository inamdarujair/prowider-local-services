import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ILeadAssignment extends Document {
  leadId: Types.ObjectId;
  providerId: Types.ObjectId;
  assignedAt: Date;
  monthKey: string;
  status: "assigned" | "contacted" | "closed";
}

const LeadAssignmentSchema = new Schema<ILeadAssignment>(
  {
    leadId: { type: Schema.Types.ObjectId, ref: "Lead", required: true },
    providerId: { type: Schema.Types.ObjectId, ref: "Provider", required: true },
    assignedAt: { type: Date, default: Date.now },
    monthKey: { type: String, required: true },
    status: {
      type: String,
      enum: ["assigned", "contacted", "closed"],
      default: "assigned",
    },
  },
  { collection: "leadAssignments" }
);
LeadAssignmentSchema.index({ leadId: 1, providerId: 1 }, { unique: true });
LeadAssignmentSchema.index({ providerId: 1, monthKey: 1 });

export const LeadAssignment: Model<ILeadAssignment> =
  mongoose.models.LeadAssignment ||
  mongoose.model<ILeadAssignment>("LeadAssignment", LeadAssignmentSchema);
