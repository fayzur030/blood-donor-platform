import { Profile, type IProfile } from "./profile.model.js";

export type CreateProfileInput = Pick<IProfile, "authUserId"> &
  Partial<Pick<IProfile, "avatar" | "bloodGroup" | "district" | "upazila">>;

export function createProfile(input: CreateProfileInput) {
  return Profile.create({
    authUserId: input.authUserId,
    avatar: input.avatar,
    bloodGroup: input.bloodGroup,
    district: input.district,
    upazila: input.upazila,
    role: "donor",
    status: "active",
  });
}
