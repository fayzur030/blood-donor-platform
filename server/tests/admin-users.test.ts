import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { afterEach, mock, test } from "node:test";

import { authDatabase } from "../src/config/database.js";
import { Profile } from "../src/modules/users/profile.model.js";

const adminAuthUserId = "507f1f77bcf86cd799439011";
const donorAuthUserId = "507f1f77bcf86cd799439012";
const donorProfileId = new ObjectId("507f1f77bcf86cd799439021");

const fakeAuth = {
  api: {
    getSession: async (_options: unknown): Promise<unknown> => null,
  },
};

mock.module("../src/config/better-auth.js", {
  namedExports: { auth: fakeAuth },
});

const { listUsers } = await import("../src/modules/admin/admin.service.js");

afterEach(() => {
  mock.restoreAll();
});

test("admin user list exposes profileId separately from the auth user id", async () => {
  const donorProfile = {
    _id: donorProfileId,
    authUserId: donorAuthUserId,
    avatar: undefined,
    bloodGroup: "A+",
    role: "donor" as const,
    status: "active" as const,
    searchVisible: false,
  };
  let listFilter: Record<string, unknown> | undefined;
  let countFilter: Record<string, unknown> | undefined;
  let skipValue: number | undefined;

  mock.method(Profile, "findOne", (async (filter: { authUserId: string }) =>
    filter.authUserId === adminAuthUserId
      ? { authUserId: adminAuthUserId, role: "admin", status: "active" }
      : null) as unknown as typeof Profile.findOne);

  mock.method(Profile, "find", ((filter: Record<string, unknown>) => {
    listFilter = filter;
    return {
      sort: () => ({
        skip: (skip: number) => {
          skipValue = skip;
          return {
            limit: async () => [donorProfile],
          };
        },
      }),
    };
  }) as unknown as typeof Profile.find);

  mock.method(Profile, "countDocuments", (async (
    filter: Record<string, unknown>,
  ) => {
    countFilter = filter;
    return 1;
  }) as unknown as typeof Profile.countDocuments);

  mock.method(authDatabase, "collection", (() => ({
    find: () => ({
      toArray: async () => [
        {
          _id: donorAuthUserId,
          name: "Donor Name",
          email: "donor@example.com",
        },
      ],
    }),
  })) as unknown as typeof authDatabase.collection);

  const page = await listUsers(
    {
      authUserId: adminAuthUserId,
      name: "Admin",
      email: "admin@example.com",
    },
    {},
  );

  assert.equal(page.total, 1);
  assert.equal(page.users.length, 1);
  assert.deepEqual(listFilter, {});
  assert.deepEqual(countFilter, {});
  assert.equal("searchVisible" in (listFilter ?? {}), false);
  assert.equal(skipValue, 0);

  const [user] = page.users;

  assert.equal(user.id, donorAuthUserId);
  assert.equal(user.profileId, donorProfileId.toHexString());
  assert.notEqual(user.profileId, user.id);
  assert.equal(user.name, "Donor Name");
  assert.equal(user.email, "donor@example.com");
  assert.equal(user.role, "donor");
  assert.equal(user.status, "active");
  assert.equal(user.avatar, null);
  assert.equal(user.bloodGroup, "A+");
});

test("admin user search finds hidden donors and keeps total count consistent", async () => {
  const donorProfile = {
    _id: donorProfileId,
    authUserId: donorAuthUserId,
    avatar: undefined,
    bloodGroup: "A+",
    role: "donor" as const,
    status: "active" as const,
    searchVisible: false,
  };
  const authUserQueries: unknown[] = [];
  let listFilter: Record<string, unknown> | undefined;
  let countFilter: Record<string, unknown> | undefined;
  let skipValue: number | undefined;
  let limitValue: number | undefined;

  mock.method(Profile, "findOne", (async (filter: { authUserId: string }) =>
    filter.authUserId === adminAuthUserId
      ? { authUserId: adminAuthUserId, role: "admin", status: "active" }
      : null) as unknown as typeof Profile.findOne);

  mock.method(Profile, "find", ((filter: Record<string, unknown>) => {
    listFilter = filter;
    return {
      sort: () => ({
        skip: (skip: number) => {
          skipValue = skip;
          return {
            limit: async (limit: number) => {
              limitValue = limit;
              return [donorProfile];
            },
          };
        },
      }),
    };
  }) as unknown as typeof Profile.find);

  mock.method(Profile, "countDocuments", (async (
    filter: Record<string, unknown>,
  ) => {
    countFilter = filter;
    return 6;
  }) as unknown as typeof Profile.countDocuments);

  mock.method(authDatabase, "collection", (() => ({
    find: (query: unknown) => {
      authUserQueries.push(query);
      return {
        toArray: async () => [
          {
            _id: donorAuthUserId,
            name: "Hidden Donor",
            email: "hidden@example.com",
          },
        ],
      };
    },
  })) as unknown as typeof authDatabase.collection);

  const page = await listUsers(
    {
      authUserId: adminAuthUserId,
      name: "Admin",
      email: "admin@example.com",
    },
    { status: "active", search: "  Hidden  ", page: "2", limit: "5" },
  );

  assert.equal(page.total, 6);
  assert.equal(page.page, 2);
  assert.equal(page.limit, 5);
  assert.equal(page.totalPages, 2);
  assert.equal(skipValue, 5);
  assert.equal(limitValue, 5);
  assert.equal(page.users.length, 1);
  assert.equal(page.users[0]?.profileId, donorProfileId.toHexString());
  assert.equal(page.users[0]?.name, "Hidden Donor");

  assert.equal("searchVisible" in (listFilter ?? {}), false);
  assert.equal("searchVisible" in (countFilter ?? {}), false);
  assert.equal(listFilter?.status, "active");
  assert.deepEqual(countFilter, listFilter);

  const searchCondition = listFilter?.$or as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(searchCondition));
  assert.deepEqual(searchCondition[0], {
    authUserId: { $in: [donorAuthUserId] },
  });
  assert.ok(
    authUserQueries.some((query) => {
      const conditions = (query as { $or?: unknown[] }).$or;
      return (
        Array.isArray(conditions) &&
        conditions.some(
          (condition) =>
            (condition as { name?: RegExp }).name instanceof RegExp,
        )
      );
    }),
  );

  const pageByQueryAlias = await listUsers(
    {
      authUserId: adminAuthUserId,
      name: "Admin",
      email: "admin@example.com",
    },
    { q: "Hidden", limit: "5" },
  );
  assert.equal(pageByQueryAlias.total, 6);
});
