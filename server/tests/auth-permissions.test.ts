import assert from "node:assert/strict";
import { afterEach, test, mock } from "node:test";
import type { NextFunction, Request, Response } from "express";

import { authDatabase } from "../src/config/database.js";
import { Profile } from "../src/modules/users/profile.model.js";
import {
  AdminUserServiceError,
  updateUserRole,
  updateUserStatus,
} from "../src/modules/admin/admin.service.js";
import {
  getOwnProfile,
  ProfileServiceError,
  updateOwnProfile,
} from "../src/modules/users/profile.service.js";
import {
  DashboardServiceError,
  getVolunteerDashboard,
} from "../src/modules/dashboard/dashboard.service.js";

const fakeAuth = {
  api: {
    getSession: async (_options: unknown): Promise<unknown> => null,
    updateUser: async (): Promise<unknown> => ({ user: {} }),
  },
};

mock.module("../src/config/better-auth.js", {
  namedExports: { auth: fakeAuth },
});

const { authenticate, authenticateIfPresent } = await import(
  "../src/middlewares/authenticate.js"
);

function createMockResponse() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    locals: {} as Record<string, unknown>,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
  };

  return res;
}

function createNext() {
  let called = false;

  return {
    next: () => {
      called = true;
    },
    wasCalled: () => called,
  };
}

function stubProfileLean(profile: unknown) {
  mock.method(Profile, "findOne", (() => ({
    lean: async () => profile,
  })) as unknown as typeof Profile.findOne);
}

afterEach(() => {
  mock.restoreAll();
});

test("authenticate rejects a request without a session", async () => {
  mock.method(fakeAuth.api, "getSession", async () => null);
  const res = createMockResponse();
  const next = createNext();

  await authenticate(
    { headers: {} } as Request,
    res as unknown as Response,
    next.next as NextFunction,
  );

  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, {
    success: false,
    message: "Authentication is required.",
  });
  assert.equal(next.wasCalled(), false);
});

test("authenticateIfPresent allows an anonymous request", async () => {
  mock.method(fakeAuth.api, "getSession", async () => null);
  const res = createMockResponse();
  const next = createNext();

  await authenticateIfPresent(
    { headers: {} } as Request,
    res as unknown as Response,
    next.next as NextFunction,
  );

  assert.equal(next.wasCalled(), true);
  assert.equal(res.statusCode, 0);
});

test("authenticate sets the active user and continues", async () => {
  mock.method(fakeAuth.api, "getSession", async () => ({
    user: {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
    },
  }));
  stubProfileLean({ status: "active" });
  const res = createMockResponse();
  const next = createNext();

  await authenticate(
    { headers: {} } as Request,
    res as unknown as Response,
    next.next as NextFunction,
  );

  assert.equal(next.wasCalled(), true);
  assert.deepEqual(res.locals.authUser, {
    authUserId: "user-1",
    name: "Test User",
    email: "test@example.com",
  });
});

test("authenticate allows a blocked account to continue", async () => {
  mock.method(fakeAuth.api, "getSession", async () => ({
    user: {
      id: "user-1",
      name: "Blocked User",
      email: "blocked@example.com",
    },
  }));
  stubProfileLean({ status: "blocked" });
  const res = createMockResponse();
  const next = createNext();

  await authenticate(
    { headers: {} } as Request,
    res as unknown as Response,
    next.next as NextFunction,
  );

  assert.equal(next.wasCalled(), true);
  assert.deepEqual(res.locals.authUser, {
    authUserId: "user-1",
    name: "Blocked User",
    email: "blocked@example.com",
  });
});

test("authenticate rejects a missing profile", async () => {
  mock.method(fakeAuth.api, "getSession", async () => ({
    user: {
      id: "user-1",
      name: "Missing User",
      email: "missing@example.com",
    },
  }));
  stubProfileLean(null);
  const res = createMockResponse();
  const next = createNext();

  await authenticate(
    { headers: {} } as Request,
    res as unknown as Response,
    next.next as NextFunction,
  );

  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, {
    success: false,
    message: "Your profile could not be found.",
  });
  assert.equal(next.wasCalled(), false);
});

test("authenticate returns a safe error when session lookup fails", async () => {
  mock.method(fakeAuth.api, "getSession", async () => {
    throw new Error("Auth service unavailable");
  });
  const res = createMockResponse();
  const next = createNext();

  await authenticate(
    { headers: {} } as Request,
    res as unknown as Response,
    next.next as NextFunction,
  );

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, {
    success: false,
    message: "Authentication could not be verified. Please try again.",
  });
  assert.equal(next.wasCalled(), false);
});

test("non-admin users cannot manage users", async () => {
  mock.method(Profile, "findOne", (async () => ({
    role: "donor",
    status: "active",
  })) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateUserStatus(
        { authUserId: "user-1", name: "Donor", email: "donor@example.com" },
        "user-2",
        { status: "blocked" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AdminUserServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "Only admins can manage users.");
      return true;
    },
  );
});

test("admins cannot block their own account", async () => {
  const admin = {
    authUserId: "507f1f77bcf86cd799439012",
    role: "admin",
    status: "active",
  };

  mock.method(Profile, "findOne", (async () => admin) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateUserStatus(
        { authUserId: admin.authUserId, name: "Admin", email: "admin@example.com" },
        admin.authUserId,
        { status: "blocked" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AdminUserServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "Admins cannot block their own account.");
      return true;
    },
  );
});

test("admins cannot change their own role", async () => {
  const admin = {
    authUserId: "507f1f77bcf86cd799439012",
    role: "admin",
    status: "active",
  };

  mock.method(Profile, "findOne", (async () => admin) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateUserRole(
        { authUserId: admin.authUserId, name: "Admin", email: "admin@example.com" },
        admin.authUserId,
        { role: "donor" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AdminUserServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "Admins cannot change their own role.");
      return true;
    },
  );
});

test("invalid role transitions are rejected", async () => {
  const admin = {
    authUserId: "507f1f77bcf86cd799439012",
    role: "admin",
    status: "active",
  };
  const target = {
    authUserId: "507f1f77bcf86cd799439011",
    role: "donor",
    status: "active",
  };

  mock.method(Profile, "findOne", (async (query: { authUserId: string }) =>
    query.authUserId === admin.authUserId ? admin : target) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateUserRole(
        { authUserId: admin.authUserId, name: "Admin", email: "admin@example.com" },
        target.authUserId,
        { role: "donor" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AdminUserServiceError);
      assert.equal(error.statusCode, 400);
      assert.match(error.fieldErrors?.role ?? "", /Allowed role changes/);
      return true;
    },
  );
});

test("admins can apply an allowed role transition", async () => {
  const admin = {
    authUserId: "507f1f77bcf86cd799439012",
    role: "admin",
    status: "active",
  };
  let saved = false;
  const target = {
    _id: "507f1f77bcf86cd799439021",
    authUserId: "507f1f77bcf86cd799439011",
    avatar: null,
    bloodGroup: null,
    role: "donor",
    status: "active",
    save: async () => {
      saved = true;
    },
  };

  mock.method(Profile, "findOne", (async (query: { authUserId: string }) =>
    query.authUserId === admin.authUserId ? admin : target) as unknown as typeof Profile.findOne);
  mock.method(authDatabase, "collection", (() => ({
    findOne: async () => ({
      name: "Target User",
      email: "target@example.com",
    }),
  })) as unknown as typeof authDatabase.collection);

  const result = await updateUserRole(
    { authUserId: admin.authUserId, name: "Admin", email: "admin@example.com" },
    target.authUserId,
    { role: "volunteer" },
  );

  assert.equal(saved, true);
  assert.equal(result.id, target.authUserId);
  assert.equal(result.profileId, target._id);
  assert.equal(result.role, "volunteer");
  assert.equal(result.name, "Target User");
  assert.equal(result.email, "target@example.com");
});

test("profile update saves only Mongoose-owned fields and skips Better Auth", async () => {
  let authUpdateCalled = false;
  mock.method(fakeAuth.api, "updateUser", (async () => {
    authUpdateCalled = true;
    return { user: {} };
  }) as unknown as typeof fakeAuth.api.updateUser);

  let capturedQuery: { authUserId: string } | undefined;
  const profile = {
    authUserId: "user-1",
    avatar: null as string | null,
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    role: "donor",
    status: "active",
    set(updates: Record<string, unknown>) {
      Object.assign(this, updates);
    },
    save: async () => {},
  };

  mock.method(Profile, "findOne", (async (query: { authUserId: string }) => {
    capturedQuery = query;
    return profile;
  }) as unknown as typeof Profile.findOne);

  const result = await updateOwnProfile(
    { authUserId: "user-1", name: "Test User", email: "user@example.com" },
    {
      avatar: "https://example.com/avatar.png",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
      searchVisible: false,
    },
  );

  assert.equal(authUpdateCalled, false);
  assert.equal(capturedQuery?.authUserId, "user-1");
  assert.equal(result.profile.name, "Test User");
  assert.equal(result.profile.avatar, "https://example.com/avatar.png");
  assert.equal(result.profile.district, "Bagerhat");
  assert.equal(result.profile.searchVisible, false);
});

test("profile update rejects non-boolean search visibility", async () => {
  mock.method(Profile, "findOne", (async () => ({
    authUserId: "user-1",
    role: "donor",
    status: "active",
    set(updates: Record<string, unknown>) {
      Object.assign(this, updates);
    },
    save: async () => {},
  })) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateOwnProfile(
        { authUserId: "user-1", name: "Test User", email: "user@example.com" },
        { searchVisible: "hidden" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof ProfileServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(error.message, "Search visibility must be true or false.");
      return true;
    },
  );
});

test("profile update rejects name changes through the Express endpoint", async () => {
  mock.method(Profile, "findOne", (async () => ({
    authUserId: "user-1",
    role: "donor",
    status: "active",
  })) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateOwnProfile(
        { authUserId: "user-1", name: "Test User", email: "user@example.com" },
        { name: "New Name" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof ProfileServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.message,
        "The name field cannot be updated here.",
      );
      return true;
    },
  );
});

test("volunteers and admins can update their own profile fields", async () => {
  for (const role of ["volunteer", "admin"] as const) {
    mock.method(Profile, "findOne", (async (query: { authUserId: string }) => ({
      authUserId: query.authUserId,
      avatar: null,
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
      role,
      status: "active",
      set(updates: Record<string, unknown>) {
        Object.assign(this, updates);
      },
      save: async () => {},
    })) as unknown as typeof Profile.findOne);

    const result = await updateOwnProfile(
      { authUserId: `${role}-1`, name: `${role} user`, email: `${role}@example.com` },
      { district: "Bagerhat", upazila: "Bagerhat Sadar" },
    );

    assert.equal(result.profile.role, role);
    assert.equal(result.profile.name, `${role} user`);
  }
});

test("blocked users can still view their own profile", async () => {
  mock.method(Profile, "findOne", (async () => ({
    authUserId: "user-1",
    avatar: null,
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    role: "donor",
    status: "blocked",
    searchVisible: true,
  })) as unknown as typeof Profile.findOne);

  const profile = await getOwnProfile({
    authUserId: "user-1",
    name: "Blocked User",
    email: "blocked@example.com",
  });

  assert.equal(profile.role, "donor");
  assert.equal(profile.status, "blocked");
  assert.equal(profile.name, "Blocked User");
});

test("blocked users cannot update their own profile", async () => {
  mock.method(Profile, "findOne", (async () => ({
    authUserId: "user-1",
    role: "donor",
    status: "blocked",
  })) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateOwnProfile(
        { authUserId: "user-1", name: "Blocked User", email: "blocked@example.com" },
        { searchVisible: false },
      ),
    (error: unknown) => {
      assert.ok(error instanceof ProfileServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(
        error.message,
        "Your account is blocked and cannot update your profile.",
      );
      return true;
    },
  );
});

test("blocked admins cannot manage users or reactivate themselves", async () => {
  const adminId = "507f1f77bcf86cd799439012";

  mock.method(Profile, "findOne", (async () => ({
    authUserId: adminId,
    role: "admin",
    status: "blocked",
  })) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      updateUserStatus(
        { authUserId: adminId, name: "Admin", email: "admin@example.com" },
        adminId,
        { status: "active" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AdminUserServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "Only active admins can manage users.");
      return true;
    },
  );

  await assert.rejects(
    () =>
      updateUserRole(
        { authUserId: adminId, name: "Admin", email: "admin@example.com" },
        "507f1f77bcf86cd799439011",
        { role: "volunteer" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AdminUserServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "Only active admins can manage users.");
      return true;
    },
  );
});

test("blocked volunteers cannot access the volunteer dashboard", async () => {
  mock.method(Profile, "findOne", (async () => ({
    authUserId: "volunteer-1",
    role: "volunteer",
    status: "blocked",
  })) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () =>
      getVolunteerDashboard({
        authUserId: "volunteer-1",
        name: "Blocked Volunteer",
        email: "volunteer@example.com",
      }),
    (error: unknown) => {
      assert.ok(error instanceof DashboardServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(
        error.message,
        "Only active volunteers can access the volunteer dashboard.",
      );
      return true;
    },
  );
});
