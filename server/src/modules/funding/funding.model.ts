import { model, Schema, type HydratedDocument } from "mongoose";

export const FUNDING_STATUSES = [
  "pending",
  "completed",
  "canceled",
  "failed",
] as const;

export type FundingStatus = (typeof FUNDING_STATUSES)[number];

export interface IFunding {
  funderAuthUserId: string;
  funderName: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type FundingDocument = HydratedDocument<IFunding>;

const fundingSchema = new Schema<IFunding>(
  {
    funderAuthUserId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    funderName: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      // Currency and amount limits remain open in OQ-008.
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: FUNDING_STATUSES,
      default: "pending",
      required: true,
    },
    stripeCheckoutSessionId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    stripePaymentIntentId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  },
);

fundingSchema.index({ status: 1, createdAt: -1 });

export const Funding = model<IFunding>("Funding", fundingSchema);
