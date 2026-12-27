import assert from "node:assert/strict";
import { afterEach, test, mock } from "node:test";
import type { Request, Response } from "express";

import {
  findDistrictByName,
  isValidDistrictAndUpazila,
} from "../src/shared/bangladesh-locations.js";
import { isAllowedBloodGroup } from "../src/utils/blood-groups.js";
import { parsePositiveIntegerValue } from "../src/utils/pagination.js";
import { Profile } from "../src/modules/users/profile.model.js";
import { searchDonors, getPublicDonorProfile } from "../src/modules/donors/donors.service.js";
import { authDatabase } from "../src/config/database.js";

const fakeAuth = {
  api: {
    signUpEmail: async (_options: unknown): Promise<unknown> => {
      throw new Error("signUpEmail was not mocked");
    },
  },
};

mock.module("../src/config/better-auth.js", {
  namedExports: { auth: fakeAuth },
});

const { registerUser } = await import(
  "../src/modules/users/registration.controller.js"
);

const validBody = {
  name: "Test User",
  email: "test@example.com",
  password: "password123",
  avatar: "https://example.com/avatar.png",
  bloodGroup: "A+",
  district: "Bagerhat",
  upazila: "Bagerhat Sadar",
};

function createMockResponse() {
  const appendedCookies: string[] = [];
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    cookies: appendedCookies,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
    append(name: string, value: string) {
      if (name.toLowerCase() === "set-cookie") {
        appendedCookies.push(value);
      }
      return res;
    },
  };

  return res;
}

function createRegistrationRequest(body: unknown, origin = "http://localhost:3000") {
  return {
    body,
    headers: {},
    get(name: string) {
      return name.toLowerCase() === "origin" ? origin : undefined;
    },
  } as unknown as Request;
}

afterEach(() => {
  mock.restoreAll();
});

test("registration rejects a request from a different origin", async () => {
  const res = createMockResponse();

  await registerUser(
    createRegistrationRequest(validBody, "http://evil.example.com"),
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, {
    success: false,
    message: "Registration request origin is not allowed.",
  });
});

test("registration rejects invalid names, avatars, blood groups, and locations", async () => {
  const invalidBodies = [
    { ...validBody, name: "x".repeat(121) },
    { ...validBody, name: "   " },
    { ...validBody, avatar: "http://example.com/avatar.png" },
    { ...validBody, avatar: `https://example.com/${"a".repeat(2040)}` },
    { ...validBody, bloodGroup: "Z+" },
    { ...validBody, district: "Unknown District" },
    { ...validBody, upazila: "Dhaka Sadar" },
  ];

  for (const body of invalidBodies) {
    const res = createMockResponse();

    await registerUser(
      createRegistrationRequest(body),
      res as unknown as Response,
    );

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
      success: false,
      message: "Enter valid account and profile information.",
    });
  }
});

test("valid registration creates a donor profile and returns auth cookies", async () => {
  mock.method(fakeAuth.api, "signUpEmail", async () => ({
    ok: true,
    status: 200,
    json: async () => ({ user: { id: "auth-user-1" } }),
    headers: {
      getSetCookie: () => ["session=test-cookie; Path=/; HttpOnly"],
    },
  }));

  let savedProfile: Record<string, unknown> | undefined;
  mock.method(Profile, "findOneAndUpdate", (async (
    _filter: unknown,
    update: { $setOnInsert: Record<string, unknown> },
  ) => {
    savedProfile = update.$setOnInsert;
    return {
      authUserId: "auth-user-1",
      ...update.$setOnInsert,
    };
  }) as unknown as typeof Profile.findOneAndUpdate);

  const res = createMockResponse();

  await registerUser(
    createRegistrationRequest({
      ...validBody,
      name: "  Test User  ",
      avatar: "  https://example.com/avatar.png  ",
    }),
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, { success: true });
  assert.deepEqual(res.cookies, [
    "session=test-cookie; Path=/; HttpOnly",
  ]);
  assert.equal(savedProfile?.authUserId, "auth-user-1");
  assert.equal(savedProfile?.avatar, "https://example.com/avatar.png");
  assert.equal(savedProfile?.bloodGroup, "A+");
  assert.equal(savedProfile?.district, "Bagerhat");
  assert.equal(savedProfile?.upazila, "Bagerhat Sadar");
  assert.equal(savedProfile?.role, "donor");
  assert.equal(savedProfile?.status, "active");
});

test("registration removes the auth user when profile creation fails so the email can be retried", async () => {
  const firstUserId = "507f1f77bcf86cd799439011";
  const secondUserId = "507f1f77bcf86cd799439012";
  const signUpEmails: string[] = [];
  let signUpCount = 0;

  mock.method(fakeAuth.api, "signUpEmail", async (options: {
    body: { email: string };
  }) => {
    signUpEmails.push(options.body.email);
    signUpCount += 1;

    return {
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: signUpCount === 1 ? firstUserId : secondUserId },
      }),
      headers: {
        getSetCookie: () =>
          signUpCount === 1
            ? []
            : ["session=retry-cookie; Path=/; HttpOnly"],
      },
    };
  });

  let profileAttempts = 0;
  mock.method(Profile, "findOneAndUpdate", (async (
    _filter: unknown,
    update: { $setOnInsert: Record<string, unknown> },
  ) => {
    profileAttempts += 1;

    if (profileAttempts === 1) {
      throw new Error("Profile could not be created.");
    }

    return {
      authUserId: secondUserId,
      ...update.$setOnInsert,
    };
  }) as unknown as typeof Profile.findOneAndUpdate);

  let deletedCollection: string | undefined;
  let deletedUserId: string | undefined;
  mock.method(authDatabase, "collection", ((name: string) => ({
    deleteOne: async (filter: { _id: unknown }) => {
      deletedCollection = name;
      deletedUserId = String(filter._id);
      return { deletedCount: 1 };
    },
  })) as unknown as typeof authDatabase.collection);

  const failedRes = createMockResponse();

  await registerUser(
    createRegistrationRequest(validBody),
    failedRes as unknown as Response,
  );

  assert.equal(failedRes.statusCode, 500);
  assert.deepEqual(failedRes.body, {
    success: false,
    message: "Registration could not be completed. Please try again.",
  });
  assert.deepEqual(failedRes.cookies, []);
  assert.equal(deletedCollection, "user");
  assert.equal(deletedUserId, firstUserId);

  const retryRes = createMockResponse();

  await registerUser(
    createRegistrationRequest(validBody),
    retryRes as unknown as Response,
  );

  assert.equal(retryRes.statusCode, 201);
  assert.deepEqual(retryRes.body, { success: true });
  assert.deepEqual(retryRes.cookies, [
    "session=retry-cookie; Path=/; HttpOnly",
  ]);
  assert.equal(profileAttempts, 2);
  assert.deepEqual(signUpEmails, [
    "test@example.com",
    "test@example.com",
  ]);
});

test("shared location helpers accept valid pairs and reject invalid pairs", () => {
  assert.deepEqual(findDistrictByName("Bagerhat")?.name, "Bagerhat");
  assert.equal(findDistrictByName("Unknown District"), undefined);
  assert.equal(
    isValidDistrictAndUpazila("Bagerhat", "Bagerhat Sadar"),
    true,
  );
  assert.equal(
    isValidDistrictAndUpazila("Bagerhat", "Dhaka Sadar"),
    false,
  );
  assert.equal(
    isValidDistrictAndUpazila("Unknown District", "Bagerhat Sadar"),
    false,
  );
});

test("donor search accepts upazila names with parentheses", async () => {
  let capturedFilter: Record<string, unknown> | undefined;

  mock.method(Profile, "find", ((filter: Record<string, unknown>) => {
    capturedFilter = filter;

    const query = {
      select() {
        return query;
      },
      sort() {
        return query;
      },
      async lean() {
        return [];
      },
    };

    return query;
  }) as unknown as typeof Profile.find);

  const donors = await searchDonors({
    district: "Pirojpur",
    upazila: "Nesarabad (Swarupkati)",
  });

  assert.deepEqual(donors, []);
  assert.deepEqual(capturedFilter, {
    role: "donor",
    status: "active",
    searchVisible: { $ne: false },
    district: "Pirojpur",
    upazila: "Nesarabad (Swarupkati)",
  });

});

test("donor search does not expose contact information", async () => {
  const authUserId = "507f1f77bcf86cd799439021";
  mock.method(Profile, "find", (() => {
    const query = {
      select() {
        return query;
      },
      sort() {
        return query;
      },
      async lean() {
        return [
          {
            _id: "507f1f77bcf86cd799439030",
            authUserId,
            avatar: null,
            bloodGroup: "A+",
            district: "Pirojpur",
            upazila: "Nesarabad (Swarupkati)",
            contactInfo: "01700000000",
          },
        ];
      },
    };
    return query;
  }) as unknown as typeof Profile.find);
  mock.method(authDatabase, "collection", (() => ({
    find: () => ({
      toArray: async () => [
        { _id: authUserId, name: "Safe Donor" },
      ],
    }),
  })) as unknown as typeof authDatabase.collection);

  const donors = await searchDonors({
    district: "Pirojpur",
    upazila: "Nesarabad (Swarupkati)",
  });

  assert.deepEqual(donors, [
    {
      id: "507f1f77bcf86cd799439030",
      name: "Safe Donor",
      avatar: null,
      bloodGroup: "A+",
      district: "Pirojpur",
      upazila: "Nesarabad (Swarupkati)",
    },
  ]);
  assert.equal(donors[0].contactInfo, undefined);
});

test("public donor details enforce search visibility and active donor status", async () => {
  const donorId = "507f1f77bcf86cd799439031";
  const authUserId = "507f1f77bcf86cd799439032";
  let capturedFilter: Record<string, unknown> | undefined;

  mock.method(Profile, "findOne", ((filter: Record<string, unknown>) => {
    capturedFilter = filter;
    const query = {
      select() {
        return query;
      },
      async lean() {
        return null;
      },
    };
    return query;
  }) as unknown as typeof Profile.findOne);

  await assert.rejects(
    () => getPublicDonorProfile(donorId),
    (error: unknown) => {
      assert.ok(
        error instanceof Error &&
          error.message === "Donor profile not found.",
      );
      assert.equal((error as { statusCode?: number }).statusCode, 404);
      return true;
    },
  );

  assert.deepEqual(capturedFilter, {
    _id: donorId,
    role: "donor",
    status: "active",
  });

  await assert.rejects(
    () => getPublicDonorProfile("not-an-object-id"),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 404);
      return true;
    },
  );

  mock.method(Profile, "findOne", (() => {
    const query = {
      select() {
        return query;
      },
      async lean() {
        return {
          _id: donorId,
          authUserId,
          avatar: null,
          bloodGroup: "A+",
          district: "Pirojpur",
          upazila: "Nesarabad (Swarupkati)",
        };
      },
    };
    return query;
  }) as unknown as typeof Profile.findOne);
  mock.method(authDatabase, "collection", (() => ({
    find: () => ({
      toArray: async () => [{ _id: authUserId, name: "Visible Donor" }],
    }),
  })) as unknown as typeof authDatabase.collection);

  const donor = await getPublicDonorProfile(donorId);
  assert.deepEqual(donor, {
    id: donorId,
    name: "Visible Donor",
    avatar: null,
    bloodGroup: "A+",
    district: "Pirojpur",
    upazila: "Nesarabad (Swarupkati)",
  });
});

test("blood group and pagination helpers preserve existing validation", () => {
  assert.equal(isAllowedBloodGroup("AB-"), true);
  assert.equal(isAllowedBloodGroup("ab-"), false);
  assert.equal(isAllowedBloodGroup("Z+"), false);

  assert.equal(parsePositiveIntegerValue(undefined, "page", 1), 1);
  assert.equal(parsePositiveIntegerValue("3", "page", 1), 3);
  assert.equal(
    parsePositiveIntegerValue("0", "page", 1),
    "page must be a positive number.",
  );
  assert.equal(
    parsePositiveIntegerValue("51", "limit", 10, 50),
    "limit must be between 1 and 50.",
  );
  assert.equal(
    parsePositiveIntegerValue("abc", "page", 1),
    "Enter a valid page.",
  );
});
