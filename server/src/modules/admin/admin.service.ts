import { ObjectId } from "mongodb";

import { authDatabase } from "../../config/database.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import type {
  AdminDashboardStats,
  AdminUserRecord,
  AdminUsersPage,
  AdminUsersQuery,
} from "../../types/admin.types.js";
import type { FieldErrors } from "../../types/common.types.js";
import { parsePositiveIntegerValue } from "../../utils/pagination.js";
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

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

type AuthUserSummary = {
  name: string;
  email: string;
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

async function assertAdmin(authUserId: string): Promise<ProfileDocument> {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new AdminUserServiceError(
      "Your admin profile could not be found.",
      403,
    );
  }

  if (profile.status !== "active") {
    throw new AdminUserServiceError("Only active admins can manage users.", 403);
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
    profileId: profile._id.toString(),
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
  const result = parsePositiveIntegerValue(value, field, fallback, max);

  if (typeof result === "string") {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      { [field]: result },
    );
  }

  return result;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseAdminUsersSearch(query: AdminUsersQuery): string {
  const value = query.search ?? query.q;

  if (value === undefined) {
    return "";
  }

  if (typeof value !== "string") {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      { search: "Enter a valid search term." },
    );
  }

  const search = value.trim();

  if (search.length > 100) {
    throw new AdminUserServiceError(
      "Please correct the highlighted fields.",
      400,
      { search: "Search must be 100 characters or fewer." },
    );
  }

  return search;
}

async function loadMatchingAuthUserIds(search: string): Promise<string[]> {
  const pattern = new RegExp(escapeRegExp(search), "i");
  const authUsers = await authDatabase
    .collection("user")
    .find(
      { $or: [{ name: pattern }, { email: pattern }] },
      { projection: { _id: 1 } },
    )
    .toArray();

  return authUsers.map((authUser) => String(authUser._id));
}

async function buildAdminUsersFilter(
  status: ProfileStatus | undefined,
  search: string,
): Promise<Record<string, unknown>> {
  const filter: Record<string, unknown> = {};

  if (status) {
    filter.status = status;
  }

  if (!search) {
    return filter;
  }

  const matchingAuthUserIds = await loadMatchingAuthUserIds(search);
  const pattern = new RegExp(escapeRegExp(search), "i");
  const searchConditions: Array<Record<string, unknown>> = [
    { authUserId: { $in: matchingAuthUserIds } },
    { authUserId: pattern },
    { bloodGroup: pattern },
    { district: pattern },
    { upazila: pattern },
    { role: pattern },
    { status: pattern },
  ];

  if (/^[a-f\d]{24}$/i.test(search)) {
    searchConditions.push({ _id: new ObjectId(search) });
  }

  // Admin listing and search intentionally ignore searchVisible so admins can
  // find every profile regardless of donor search privacy settings.
  filter.$or = searchConditions;

  return filter;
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
  const search = parseAdminUsersSearch(query);

  return { status, page, limit, search };
}

export async function listUsers(
  viewer: AuthenticatedUser,
  query: AdminUsersQuery = {},
): Promise<AdminUsersPage> {
  await assertAdmin(viewer.authUserId);

  const { status, page, limit, search } = parseAdminUsersQuery(query);
  const filter = await buildAdminUsersFilter(status, search);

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
  await assertAdmin(viewer.authUserId);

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
  await assertAdmin(viewer.authUserId);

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
  await assertAdmin(viewer.authUserId);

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
