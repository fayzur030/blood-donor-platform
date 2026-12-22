import type { IProfile } from "../modules/users/profile.model.js";

export type CreateProfileInput = Pick<IProfile, "authUserId"> &
  Partial<Pick<IProfile, "avatar" | "bloodGroup" | "district" | "upazila">>;

export type OwnProfile = {
  name: string;
  avatar: string | null;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
  role: IProfile["role"];
  status: IProfile["status"];
};

export type UpdateOwnProfileResult = {
  profile: OwnProfile;
  setCookies: string[];
};
