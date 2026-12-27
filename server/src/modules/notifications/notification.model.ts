import { model, Schema, type HydratedDocument } from "mongoose";

export const NOTIFICATION_TYPES = [
  "emergency_accepted",
  "emergency_rejected",
  "normal_response",
  "response_confirmed",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface INotification {
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedDonationId?: string;
  dedupeKey?: string;
  params?: {
    donorName?: string;
    recipientName?: string;
  };
  isRead: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type NotificationDocument = HydratedDocument<INotification>;

const notificationSchema = new Schema<INotification>(
  {
    recipientId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    relatedDonationId: {
      type: String,
      trim: true,
    },
    dedupeKey: {
      type: String,
      trim: true,
    },
    params: {
      donorName: { type: String, trim: true },
      recipientName: { type: String, trim: true },
    },
    isRead: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

notificationSchema.index({ recipientId: 1, isRead: 1 });
notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index(
  { recipientId: 1, dedupeKey: 1 },
  { unique: true, sparse: true },
);

export const Notification = model<INotification>(
  "Notification",
  notificationSchema,
);
