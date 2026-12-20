import { ObjectId } from "mongodb";

import { authDatabase } from "../../config/database.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  DONATION_REQUEST_STATUSES,
  DonationRequest,
  type DonationRequestStatus,
} from "../donations/donation.model.js";
import { getTotalCompletedFunding } from "../funding/funding.service.js";
import {
  Profile,
  PROFILE_ROLES,
  PROFILE_STATUSES,
  type ProfileDocument,
  type ProfileRole,
  type ProfileStatus,
} from "../users/profile.model.js";

type FieldErrors = Record<string, string>;

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

export type AdminUsersQuery = {
  status?: unknown;
  page?: unknown;
  limit?: unknown;
};

type AuthUserSummary = {
  name: string;
  email: string;
};

export type AdminUsersPage = {
  users: AdminUserRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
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

export type AdminDashboardStats = {
  totalUsers: number;
  totalDonationRequests: number;
  requestStatusDistribution: Array<{
    status: DonationRequestStatus;
    count: number;
  }>;
  requestCreationByMonth: Array<{
    year: number;
    month: number;
    count: number;
  }>;
  totalFunding: number;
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

async function loadAuthUserSummaries(
  authUserIds: string[],
): Promise<Map<string, AuthUserSummary>> {
  const objectIds = authUserIds
    .map(getObjectId)
    .filter((objectId): objectId is ObjectId => objectId !== null);

  if (objectIds.length === 0) {
    return new Map();
  }

  // Better Auth owns its user collection; this is a read-only lookup for
  // Better Auth-owned name and email fields.
  const authUsers = await authDatabase
    .collection("user")
    .find(
      { _id: { $in: objectIds } },
      { projection: { _id: 1, name: 1, email: 1 } },
    )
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
    (currentRole === "volunteer" && nextRole === "admin") ||
    (currentRole === "admin" &&
      (nextRole === "donor" || nextRole === "volunteer"));

  if (!isAllowed) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      {
        role:
          "Allowed role changes are donor to volunteer or admin, volunteer to admin, and admin to donor or volunteer.",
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

function parsePositiveInteger(
  value: unknown,
  field: string,
  fallback: number,
  max?: number,
): number {
  if (value === undefined) return fallback;

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      { [field]: `Enter a valid ${field}.` },
    );
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1 || (max && parsed > max)) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      {
        [field]: max
          ? `${field} must be between 1 and ${max}.`
          : `${field} must be a positive number.`,
      },
    );
  }

  return parsed;
}

function parseAdminUsersQuery(query: AdminUsersQuery) {
  const statusValue = query.status;
  let status: ProfileStatus | undefined;

  if (statusValue !== undefined && statusValue !== "" && statusValue !== "all") {
    if (
      typeof statusValue !== "string" ||
      !PROFILE_STATUSES.includes(statusValue as ProfileStatus)
    ) {
      throw new AdminUserServiceError(
        "Please correct the highlighted fields.",
        400,
        { status: "Select a valid account status." },
      );
    }

    status = statusValue as ProfileStatus;
  }

  const page = parsePositiveInteger(query.page, "page", DEFAULT_PAGE);
  const limit = parsePositiveInteger(
    query.limit,
    "limit",
    DEFAULT_LIMIT,
    MAX_LIMIT,
  );

  return { status, page, limit };
}

export async function listUsers(
  viewer: AuthenticatedUser,
  query: AdminUsersQuery = {},
): Promise<AdminUsersPage> {
  await assertActiveAdmin(viewer.authUserId);

  const { status, page, limit } = parseAdminUsersQuery(query);
  const filter: Record<string, unknown> = {};

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [profiles, total] = await Promise.all([
    Profile.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Profile.countDocuments(filter),
  ]);

  const authUserSummaries = await loadAuthUserSummaries(
    profiles.map((profile) => profile.authUserId),
  );

  return {
    users: profiles.map((profile) =>
      formatAdminUser(
        profile,
        authUserSummaries.get(profile.authUserId) ?? {
          name: "",
          email: "",
        },
      ),
    ),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAdminDashboardStats(
  viewer: AuthenticatedUser,
): Promise<AdminDashboardStats> {
  await assertActiveAdmin(viewer.authUserId);

  const [
    totalFunding,
    totalUsers,
    totalDonationRequests,
    groupedStatuses,
    groupedCreationMonths,
  ] = await Promise.all([
    getTotalCompletedFunding(),
    authDatabase.collection("user").countDocuments(),
    DonationRequest.countDocuments(),
    DonationRequest.aggregate<{
      _id: DonationRequestStatus;
      count: number;
    }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    DonationRequest.aggregate<{
      _id: { year: number; month: number };
      count: number;
    }>([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
  ]);

  const statusCounts = new Map(
    groupedStatuses.map(({ _id, count }) => [_id, count]),
  );

  return {
    totalUsers,
    totalDonationRequests,
    requestStatusDistribution: DONATION_REQUEST_STATUSES.flatMap((status) => {
      const count = statusCounts.get(status) ?? 0;
      return count > 0 ? [{ status, count }] : [];
    }),
    requestCreationByMonth: groupedCreationMonths.map(({ _id, count }) => ({
      year: _id.year,
      month: _id.month,
      count,
    })),
    totalFunding,
  };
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

  if (status === "blocked" && profile.authUserId === viewer.authUserId) {
    throw new AdminUserServiceError(
      "Admins cannot block their own account.",
      403,
    );
  }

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

  if (profile.authUserId === viewer.authUserId) {
    throw new AdminUserServiceError(
      "Admins cannot change their own role.",
      403,
    );
  }

  assertRoleChangeAllowed(profile.role, nextRole);

  const authUser = await loadAuthUserSummary(profile.authUserId);

  profile.role = nextRole;
  await profile.save();

  return formatAdminUser(profile, authUser);
}
