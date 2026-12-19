import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { Profile, type IProfile, type ProfileDocument } from "./profile.model.js";

export type CreateProfileInput = Pick<IProfile, "authUserId"> &
  Partial<Pick<IProfile, "name" | "avatar" | "bloodGroup" | "district" | "upazila">>;

export class ProfileServiceError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = "ProfileServiceError";
  }
}

export type OwnProfile = {
  name: string;
  avatar: string | null;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
  role: IProfile["role"];
  status: IProfile["status"];
};

function formatOwnProfile(
  profile: ProfileDocument,
  fallbackName: string,
): OwnProfile {
  return {
    name: profile.name ?? fallbackName,
    avatar: profile.avatar ?? null,
    bloodGroup: profile.bloodGroup ?? null,
    district: profile.district ?? null,
    upazila: profile.upazila ?? null,
    role: profile.role,
    status: profile.status,
  };
}

export async function getOwnProfile(
  viewer: AuthenticatedUser,
): Promise<OwnProfile> {
  const profile = await Profile.findOne({ authUserId: viewer.authUserId });

  if (!profile) {
    throw new ProfileServiceError("Your profile could not be found.", 404);
  }

  if (profile.status !== "active") {
    throw new ProfileServiceError(
      "Blocked accounts cannot access their profile.",
      403,
    );
  }

  return formatOwnProfile(profile, viewer.name);
}

export async function updateOwnProfile(
  viewer: AuthenticatedUser,
  body: unknown,
): Promise<OwnProfile> {
  const profile = await Profile.findOne({ authUserId: viewer.authUserId });

  if (!profile) {
    throw new ProfileServiceError("Your profile could not be found.", 404);
  }

  if (profile.status !== "active") {
    throw new ProfileServiceError(
      "Blocked accounts cannot update their profile.",
      403,
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ProfileServiceError("Enter valid profile information.", 400);
  }

  const input = body as Record<string, unknown>;
  const allowedFields = new Set(["name", "avatar", "district", "upazila"]);
  const unknownField = Object.keys(input).find(
    (field) => !allowedFields.has(field),
  );

  if (unknownField) {
    throw new ProfileServiceError(
      `The ${unknownField} field cannot be updated here.`,
      400,
    );
  }

  if (Object.keys(input).length === 0) {
    throw new ProfileServiceError("Choose at least one profile field to update.", 400);
  }

  const updates: Partial<Pick<IProfile, "name" | "avatar" | "district" | "upazila">> = {};

  for (const field of ["name", "district", "upazila"] as const) {
    if (!(field in input)) continue;

    const value = input[field];
    const maximumLength = field === "name" ? 120 : 100;

    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.trim().length > maximumLength
    ) {
      throw new ProfileServiceError(
        `${field === "name" ? "Name" : field === "district" ? "District" : "Upazila"} must be between 1 and ${maximumLength} characters.`,
        400,
      );
    }

    updates[field] = value.trim();
  }

  if ("avatar" in input) {
    const avatar = input.avatar;

    if (avatar !== null) {
      if (typeof avatar !== "string" || avatar.trim().length > 2048) {
        throw new ProfileServiceError("Choose a valid avatar image.", 400);
      }

      let avatarUrl: URL;
      try {
        avatarUrl = new URL(avatar);
      } catch {
        throw new ProfileServiceError("Choose a valid avatar image.", 400);
      }

      if (avatarUrl.protocol !== "https:") {
        throw new ProfileServiceError("Avatar image must use HTTPS.", 400);
      }

      updates.avatar = avatarUrl.toString();
    } else {
      updates.avatar = undefined;
    }
  }

  profile.set(updates);
  await profile.save();

  return formatOwnProfile(profile, viewer.name);
}

export async function createProfile(input: CreateProfileInput) {
  const profileFields = {
    authUserId: input.authUserId,
    ...(input.name ? { name: input.name } : {}),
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
