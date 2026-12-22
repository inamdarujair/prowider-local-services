import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IProvider extends Document {
  userId: Types.ObjectId;
  providerCode?: string;
  providerName: string;
  ownerName?: string;
  city?: string;
  contactEmail?: string;
  contactMobile?: string;
  servicesOffered: Types.ObjectId[];
  monthlyQuota: number;
  monthlyLeadCount: number;
  isActive: boolean;
  isSample?: boolean;
  subscriptionStatus: "active" | "inactive" | "pending";
}

const ProviderSchema = new Schema<IProvider>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    providerCode: { type: String, trim: true, sparse: true },
    providerName: { type: String, required: true, unique: true, trim: true },
    ownerName: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    contactEmail: { type: String, trim: true, lowercase: true, default: "" },
    contactMobile: { type: String, trim: true, default: "" },
    servicesOffered: [{ type: Schema.Types.ObjectId, ref: "Service" }],
    monthlyQuota: { type: Number, default: 10 },
    monthlyLeadCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false },
    subscriptionStatus: {
      type: String,
      enum: ["active", "inactive", "pending"],
      default: "active",
    },
  },
  { collection: "providers" }
);
ProviderSchema.index({ isActive: 1, monthlyLeadCount: 1 });

export const Provider: Model<IProvider> =
  mongoose.models.Provider ||
  mongoose.model<IProvider>("Provider", ProviderSchema);
