import { model, Schema, type HydratedDocument } from "mongoose";

export const DONATION_REQUEST_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

export type DonationRequestStatus =
  (typeof DONATION_REQUEST_STATUSES)[number];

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
