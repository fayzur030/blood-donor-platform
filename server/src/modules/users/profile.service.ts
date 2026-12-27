import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { isValidDistrictAndUpazila } from "../../shared/bangladesh-locations.js";
import { isAllowedBloodGroup } from "../../utils/blood-groups.js";
import type {
  CreateProfileInput,
  OwnProfile,
  UpdateOwnProfileResult,
} from "../../types/user.types.js";
import { Profile, type IProfile, type ProfileDocument } from "./profile.model.js";

export class ProfileServiceError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = "ProfileServiceError";
  }
}

function formatOwnProfile(
  profile: ProfileDocument,
  name: string,
): OwnProfile {
  return {
    // Better Auth owns the user's name; the Profile only owns application
    // fields such as location, blood group, role, and account status.
    name,
    avatar: profile.avatar ?? null,
    bloodGroup: profile.bloodGroup ?? null,
    district: profile.district ?? null,
    upazila: profile.upazila ?? null,
    searchVisible: profile.searchVisible !== false,
    role: profile.role,
    status: profile.status,
  };
}

async function getProfile(authUserId: string) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new ProfileServiceError("Your profile could not be found.", 404);
  }

  return profile;
}

export async function getOwnProfile(
  viewer: AuthenticatedUser,
): Promise<OwnProfile> {
  const profile = await getProfile(viewer.authUserId);

  return formatOwnProfile(profile, viewer.name);
}

export async function updateOwnProfile(
  viewer: AuthenticatedUser,
  body: unknown,
): Promise<UpdateOwnProfileResult> {
  const profile = await getProfile(viewer.authUserId);

  if (profile.status !== "active") {
    throw new ProfileServiceError(
      "Your account is blocked and cannot update your profile.",
      403,
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ProfileServiceError("Enter valid profile information.", 400);
  }

  const input = body as Record<string, unknown>;

  if ("name" in input) {
    throw new ProfileServiceError(
      "The name field cannot be updated here.",
      400,
    );
  }

  const allowedFields = new Set(["avatar", "district", "upazila", "searchVisible"]);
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

  const updates: Partial<
    Pick<IProfile, "avatar" | "district" | "upazila" | "searchVisible">
  > = {};

  for (const field of ["district", "upazila"] as const) {
    if (!(field in input)) continue;

    const value = input[field];

    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.trim().length > 100
    ) {
      throw new ProfileServiceError(
        `${field === "district" ? "District" : "Upazila"} must be between 1 and 100 characters.`,
        400,
      );
    }

    updates[field] = value.trim();
  }

  if ("district" in input || "upazila" in input) {
    const district = updates.district ?? profile.district;
    const upazila = updates.upazila ?? profile.upazila;

    if (
      !district ||
      !upazila ||
      !isValidDistrictAndUpazila(district, upazila)
    ) {
      throw new ProfileServiceError(
        "Select a valid district and upazila.",
        400,
      );
    }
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

  if ("searchVisible" in input) {
    const searchVisible = input.searchVisible;

    if (typeof searchVisible !== "boolean") {
      throw new ProfileServiceError(
        "Search visibility must be true or false.",
        400,
      );
    }

    updates.searchVisible = searchVisible;
  }

  if (Object.keys(updates).length > 0) {
    profile.set(updates);
    await profile.save();
  }

  return {
    profile: formatOwnProfile(profile, viewer.name),
  };
}

export async function createProfile(input: CreateProfileInput) {
  if (input.bloodGroup && !isAllowedBloodGroup(input.bloodGroup)) {
    throw new ProfileServiceError("Select a valid blood group.", 400);
  }

  const profileFields = {
    authUserId: input.authUserId,
    ...(input.avatar ? { avatar: input.avatar } : {}),
    ...(input.bloodGroup ? { bloodGroup: input.bloodGroup } : {}),
    ...(input.district ? { district: input.district } : {}),
    ...(input.upazila ? { upazila: input.upazila } : {}),
    searchVisible: true,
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
