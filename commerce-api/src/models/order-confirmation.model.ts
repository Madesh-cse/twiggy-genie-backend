import { Schema, model, Types } from "mongoose";

interface IOrderConfirmation {
  user: Types.ObjectId;
  tokenHash: string;
  snapshotHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

const orderConfirmationSchema = new Schema<IOrderConfirmation>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    // Identifies the exact order preview
    snapshotHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orderConfirmationSchema.index({ expiresAt: 1 },{ expireAfterSeconds: 0 });
const OrderConfirmation = model<IOrderConfirmation>("OrderConfirmation",orderConfirmationSchema);

export default OrderConfirmation;
