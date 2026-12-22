import { auth } from "../../config/better-auth.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { isValidDistrictAndUpazila } from "../../shared/bangladesh-locations.js";
import { isAllowedBloodGroup } from "../../utils/blood-groups.js";
import { Profile, type IProfile, type ProfileDocument } from "./profile.model.js";

export type CreateProfileInput = Pick<IProfile, "authUserId"> &
  Partial<Pick<IProfile, "avatar" | "bloodGroup" | "district" | "upazila">>;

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

export type UpdateOwnProfileResult = {
  profile: OwnProfile;
  setCookies: string[];
};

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

async function updateOwnAuthName(
  requestHeaders: Headers,
  name: string,
): Promise<string[]> {
  let authResponse: globalThis.Response;

  try {
    authResponse = await auth.api.updateUser({
      headers: requestHeaders,
      body: { name },
      asResponse: true,
    });
  } catch {
    throw new ProfileServiceError(
      "Your name could not be updated. Please try again.",
      502,
    );
  }

  if (!authResponse.ok) {
    const authError: unknown = await authResponse.json().catch(() => null);
    const message =
      typeof authError === "object" &&
      authError !== null &&
      "message" in authError &&
      typeof authError.message === "string"
        ? authError.message
        : "Your name could not be updated. Please try again.";

    throw new ProfileServiceError(
      message,
      authResponse.status >= 400 && authResponse.status < 500
        ? authResponse.status
        : 502,
    );
  }

  return authResponse.headers.getSetCookie();
}

export async function updateOwnProfile(
  viewer: AuthenticatedUser,
  body: unknown,
  requestHeaders: Headers,
): Promise<UpdateOwnProfileResult> {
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

  let nameUpdate: string | undefined;
  const updates: Partial<Pick<IProfile, "avatar" | "district" | "upazila">> = {};

  if ("name" in input) {
    const name = input.name;

    if (
      typeof name !== "string" ||
      name.trim().length === 0 ||
      name.trim().length > 120
    ) {
      throw new ProfileServiceError(
        "Name must be between 1 and 120 characters.",
        400,
      );
    }

    nameUpdate = name.trim();
  }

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

  let setCookies: string[] = [];

  if (nameUpdate !== undefined) {
    setCookies = await updateOwnAuthName(requestHeaders, nameUpdate);
  }

  if (Object.keys(updates).length > 0) {
    profile.set(updates);
    await profile.save();
  }

  return {
    profile: formatOwnProfile(profile, nameUpdate ?? viewer.name),
    setCookies,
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
