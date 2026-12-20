import { model, Schema, type HydratedDocument } from "mongoose";

export const FUNDING_STATUSES = [
  "pending",
  "completed",
  "canceled",
  "failed",
] as const;

export const FUNDING_CURRENCY = "bdt";
export const MIN_FUNDING_AMOUNT = 50;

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
      min: MIN_FUNDING_AMOUNT,
    },
    currency: {
      type: String,
      enum: [FUNDING_CURRENCY],
      default: FUNDING_CURRENCY,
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
