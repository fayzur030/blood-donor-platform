import { model, Schema, type HydratedDocument } from "mongoose";

export const DONATION_REQUEST_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

export type DonationRequestStatus =
  (typeof DONATION_REQUEST_STATUSES)[number];

export const DONATION_REQUEST_TYPES = ["normal", "emergency"] as const;

export type DonationRequestType = (typeof DONATION_REQUEST_TYPES)[number];

export const URGENCY_LEVELS = ["normal", "urgent", "critical"] as const;

export type UrgencyLevel = (typeof URGENCY_LEVELS)[number];

export interface IDonationRequest {
  requesterAuthUserId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  donationDate: Date;
  donationTime: string;
  requestMessage: string;
  requestType: DonationRequestType;
  urgencyLevel: UrgencyLevel;
  expiresAt?: Date;
  status: DonationRequestStatus;
  donorAuthUserId?: string;
  donorName?: string;
  donorEmail?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type DonationRequestDocument = HydratedDocument<IDonationRequest>;

const donationRequestSchema = new Schema<IDonationRequest>(
  {
    requesterAuthUserId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    requesterName: {
      type: String,
      required: true,
      trim: true,
    },
    requesterEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    recipientName: {
      type: String,
      required: true,
      trim: true,
    },
    bloodGroup: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    upazila: {
      type: String,
      required: true,
      trim: true,
    },
    hospitalName: {
      type: String,
      required: true,
      trim: true,
    },
    fullAddress: {
      type: String,
      required: true,
      trim: true,
    },
    donationDate: {
      type: Date,
      required: true,
    },
    donationTime: {
      type: String,
      required: true,
      trim: true,
    },
    requestMessage: {
      type: String,
      required: true,
      trim: true,
    },
    requestType: {
      type: String,
      enum: DONATION_REQUEST_TYPES,
      default: "normal",
      required: true,
      index: true,
    },
    urgencyLevel: {
      type: String,
      enum: URGENCY_LEVELS,
      default: "normal",
      required: true,
    },
    expiresAt: {
      type: Date,
      index: true,
    },
    status: {
      type: String,
      enum: DONATION_REQUEST_STATUSES,
      default: "pending",
      required: true,
      index: true,
    },
    donorAuthUserId: {
      type: String,
      trim: true,
    },
    donorName: {
      type: String,
      trim: true,
    },
    donorEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
  },
  {
    timestamps: true,
  },
);

export const DonationRequest = model<IDonationRequest>(
  "DonationRequest",
  donationRequestSchema,
);
