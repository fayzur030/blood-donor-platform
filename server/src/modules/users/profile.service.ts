import { Profile, type IProfile } from "./profile.model.js";

export type CreateProfileInput = Pick<IProfile, "authUserId"> &
  Partial<Pick<IProfile, "avatar" | "bloodGroup" | "district" | "upazila">>;

export async function createProfile(input: CreateProfileInput) {
  const profileFields = {
    authUserId: input.authUserId,
    ...(input.avatar ? { avatar: input.avatar } : {}),
    ...(input.bloodGroup ? { bloodGroup: input.bloodGroup } : {}),
    ...(input.district ? { district: input.district } : {}),
    ...(input.upazila ? { upazila: input.upazila } : {}),
    role: "donor" as const,
    status: "active" as const,
  };

  try {
    const profile = await Profile.findOneAndUpdate(
      { authUserId: input.authUserId },
      { $setOnInsert: profileFields },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    if (!profile) {
      throw new Error("Profile could not be created.");
    }

    return profile;
  } catch (error) {
    const isDuplicateKeyError =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000;

    if (!isDuplicateKeyError) {
      throw error;
    }

    const existingProfile = await Profile.findOne({ authUserId: input.authUserId });

    if (!existingProfile) {
      throw error;
    }

    return existingProfile;
  }
}
