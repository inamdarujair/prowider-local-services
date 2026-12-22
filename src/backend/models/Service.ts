import mongoose, { Schema, Document, Model } from "mongoose";

export interface IService extends Document {
  code?: string;
  name: string;
  description: string;
  isActive: boolean;
}

const ServiceSchema = new Schema<IService>(
  {
    code: { type: String, trim: true, sparse: true },
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { collection: "services" }
);

export const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);
