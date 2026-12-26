import { model, Schema, type HydratedDocument } from "mongoose";

export const PROFILE_ROLES = ["donor", "volunteer", "admin"] as const;
export const PROFILE_STATUSES = ["active", "blocked"] as const;

export type ProfileRole = (typeof PROFILE_ROLES)[number];
export type ProfileStatus = (typeof PROFILE_STATUSES)[number];

export interface IProfile {
  authUserId: string;
  avatar?: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  searchVisible?: boolean;
  role: ProfileRole;
  status: ProfileStatus;
}

export type ProfileDocument = HydratedDocument<IProfile>;

const profileSchema = new Schema<IProfile>(
  {
    authUserId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    avatar: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    bloodGroup: {
      type: String,
      trim: true,
    },
    district: {
      type: String,
      trim: true,
    },
    upazila: {
      type: String,
      trim: true,
    },
    searchVisible: {
      type: Boolean,
      default: true,
    },
    role: {
      type: String,
      enum: PROFILE_ROLES,
      default: "donor",
      required: true,
    },
    status: {
      type: String,
      enum: PROFILE_STATUSES,
      default: "active",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export const Profile = model<IProfile>("Profile", profileSchema);
