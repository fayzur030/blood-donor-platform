import { ObjectId } from "mongodb";

import { authDatabase } from "../../config/database.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  Profile,
  PROFILE_ROLES,
  PROFILE_STATUSES,
  type ProfileDocument,
  type ProfileRole,
  type ProfileStatus,
} from "../users/profile.model.js";

type FieldErrors = Record<string, string>;

type AuthUserSummary = {
  name: string;
  email: string;
};

export type AdminUserRecord = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  bloodGroup: string | null;
  role: ProfileRole;
  status: ProfileStatus;
};

export class AdminUserServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "AdminUserServiceError";
  }
}

async function assertActiveAdmin(
  authUserId: string,
): Promise<ProfileDocument> {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new AdminUserServiceError(
      "Your admin profile could not be found.",
      403,
    );
  }

  if (profile.status !== "active") {
    throw new AdminUserServiceError(
      "Your account is blocked and cannot manage users.",
      403,
    );
  }

  if (profile.role !== "admin") {
    throw new AdminUserServiceError("Only admins can manage users.", 403);
  }

  return profile;
}

function getObjectId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

async function loadAuthUserSummaries(): Promise<
  Map<string, AuthUserSummary>
> {
  // Better Auth owns its user collection; this is a read-only lookup for
  // Better Auth-owned name and email fields.
  const authUsers = await authDatabase
    .collection("user")
    .find({}, { projection: { _id: 1, name: 1, email: 1 } })
    .toArray();

  return new Map(
    authUsers.map((authUser) => [
      authUser._id.toString(),
      {
        name: typeof authUser.name === "string" ? authUser.name : "",
        email: typeof authUser.email === "string" ? authUser.email : "",
      },
    ]),
  );
}

async function loadAuthUserSummary(
  authUserId: string,
): Promise<AuthUserSummary> {
  const objectId = getObjectId(authUserId);
  const authUser = objectId
    ? await authDatabase
        .collection("user")
        .findOne(
          { _id: objectId },
          { projection: { _id: 1, name: 1, email: 1 } },
        )
    : null;

  return {
    name: typeof authUser?.name === "string" ? authUser.name : "",
    email: typeof authUser?.email === "string" ? authUser.email : "",
  };
}

function formatAdminUser(
  profile: ProfileDocument,
  authUser: AuthUserSummary,
): AdminUserRecord {
  return {
    id: profile.authUserId,
    name: authUser.name,
    email: authUser.email,
    avatar: profile.avatar ?? null,
    bloodGroup: profile.bloodGroup ?? null,
    role: profile.role,
    status: profile.status,
  };
}

function parseStatusUpdateBody(body: unknown): ProfileStatus {
  const status =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).status
      : undefined;

  if (
    typeof status !== "string" ||
    !PROFILE_STATUSES.includes(status as ProfileStatus)
  ) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      { status: "Select a valid account status." },
    );
  }

  return status as ProfileStatus;
}

function parseRoleUpdateBody(body: unknown): ProfileRole {
  const role =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).role
      : undefined;

  if (
    typeof role !== "string" ||
    !PROFILE_ROLES.includes(role as ProfileRole)
  ) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      { role: "Select a valid user role." },
    );
  }

  return role as ProfileRole;
}

function assertRoleChangeAllowed(
  currentRole: ProfileRole,
  nextRole: ProfileRole,
) {
  const isAllowed =
    (currentRole === "donor" &&
      (nextRole === "volunteer" || nextRole === "admin")) ||
    (currentRole === "volunteer" && nextRole === "admin");

  if (!isAllowed) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      {
        role:
          "Only donors can become volunteers or admins, and volunteers can become admins.",
      },
    );
  }
}

async function findTargetProfile(
  authUserId: string,
): Promise<ProfileDocument> {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new AdminUserServiceError("User not found.", 404);
  }

  return profile;
}

export async function listUsers(
  viewer: AuthenticatedUser,
): Promise<AdminUserRecord[]> {
  await assertActiveAdmin(viewer.authUserId);

  const [profiles, authUserSummaries] = await Promise.all([
    Profile.find({}).sort({ createdAt: -1, _id: -1 }),
    loadAuthUserSummaries(),
  ]);

  return profiles.map((profile) =>
    formatAdminUser(
      profile,
      authUserSummaries.get(profile.authUserId) ?? {
        name: "",
        email: "",
      },
    ),
  );
}

export async function updateUserStatus(
  viewer: AuthenticatedUser,
  authUserId: unknown,
  body: unknown,
): Promise<AdminUserRecord> {
  await assertActiveAdmin(viewer.authUserId);

  if (typeof authUserId !== "string" || authUserId.trim().length === 0) {
    throw new AdminUserServiceError("User not found.", 404);
  }

  const status = parseStatusUpdateBody(body);
  const profile = await findTargetProfile(authUserId);
  const authUser = await loadAuthUserSummary(profile.authUserId);

  profile.status = status;
  await profile.save();

  return formatAdminUser(profile, authUser);
}

export async function updateUserRole(
  viewer: AuthenticatedUser,
  authUserId: unknown,
  body: unknown,
): Promise<AdminUserRecord> {
  await assertActiveAdmin(viewer.authUserId);

  if (typeof authUserId !== "string" || authUserId.trim().length === 0) {
    throw new AdminUserServiceError("User not found.", 404);
  }

  const nextRole = parseRoleUpdateBody(body);
  const profile = await findTargetProfile(authUserId);

  assertRoleChangeAllowed(profile.role, nextRole);

  const authUser = await loadAuthUserSummary(profile.authUserId);

  profile.role = nextRole;
  await profile.save();

  return formatAdminUser(profile, authUser);
}
