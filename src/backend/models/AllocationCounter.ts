import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IAllocationCounter extends Document {
  serviceId: Types.ObjectId;
  rotationPosition: number;
  updatedAt: Date;
}

const AllocationCounterSchema = new Schema<IAllocationCounter>(
  {
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      unique: true,
    },
    rotationPosition: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "allocationCounters" }
);

export const AllocationCounter: Model<IAllocationCounter> =
  mongoose.models.AllocationCounter ||
  mongoose.model<IAllocationCounter>(
    "AllocationCounter",
    AllocationCounterSchema
  );
