import assert from "node:assert/strict";
import { afterEach, beforeEach, test, mock } from "node:test";
import type { AddressInfo } from "node:net";
import express from "express";

import { authDatabase } from "../src/config/database.js";
import { Profile } from "../src/modules/users/profile.model.js";

const ownerAuthUserId = "507f1f77bcf86cd799439011";
const otherAuthUserId = "507f1f77bcf86cd799439012";
const volunteerAuthUserId = "507f1f77bcf86cd799439013";
const adminAuthUserId = "507f1f77bcf86cd799439014";
const blockedAdminAuthUserId = "507f1f77bcf86cd799439015";
const donorProfileId = "507f1f77bcf86cd799439021";
const visibleDonorProfileId = "507f1f77bcf86cd799439041";
const hiddenDonorProfileId = "507f1f77bcf86cd799439042";
const blockedDonorProfileId = "507f1f77bcf86cd799439043";
const visibleDonorAuthUserId = "507f1f77bcf86cd799439051";
const hiddenDonorAuthUserId = "507f1f77bcf86cd799439052";
const blockedDonorAuthUserId = "507f1f77bcf86cd799439053";

type ViewerProfile = {
  _id: string;
  authUserId: string;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
};

const fakeAuth = {
  api: {
    getSession: async (_options: unknown): Promise<unknown> => null,
  },
};

mock.module("../src/config/better-auth.js", {
  namedExports: { auth: fakeAuth },
});

const { donorsRouter } = await import(
  "../src/modules/donors/donors.route.js"
);

const viewerProfiles = new Map<string, ViewerProfile>([
  [
    ownerAuthUserId,
    {
      _id: "507f1f77bcf86cd799439031",
      authUserId: ownerAuthUserId,
      role: "donor",
      status: "active",
    },
  ],
  [
    otherAuthUserId,
    {
      _id: "507f1f77bcf86cd799439032",
      authUserId: otherAuthUserId,
      role: "donor",
      status: "active",
    },
  ],
  [
    volunteerAuthUserId,
    {
      _id: "507f1f77bcf86cd799439033",
      authUserId: volunteerAuthUserId,
      role: "volunteer",
      status: "active",
    },
  ],
  [
    adminAuthUserId,
    {
      _id: "507f1f77bcf86cd799439034",
      authUserId: adminAuthUserId,
      role: "admin",
      status: "active",
    },
  ],
  [
    blockedAdminAuthUserId,
    {
      _id: "507f1f77bcf86cd799439035",
      authUserId: blockedAdminAuthUserId,
      role: "admin",
      status: "blocked",
    },
  ],
]);

function createDonorProfile(searchVisible: boolean) {
  return {
    _id: donorProfileId,
    authUserId: ownerAuthUserId,
    avatar: null,
    bloodGroup: "A+",
    district: "Dhaka",
    upazila: "Savar",
    role: "donor" as const,
    status: "active" as const,
    searchVisible,
  };
}

function installProfileLookup(searchVisible: boolean) {
  const calls: Array<Record<string, unknown>> = [];
  const target = createDonorProfile(searchVisible);

  mock.method(Profile, "findOne", ((filter: Record<string, unknown>) => {
    calls.push(filter);

    let result: Record<string, unknown> | null = null;

    if ("_id" in filter) {
      result =
        filter._id === donorProfileId &&
        filter.role === "donor" &&
        filter.status === "active"
          ? target
          : null;
    } else if (filter.role === "admin") {
      const viewer = viewerProfiles.get(String(filter.authUserId));
      result =
        viewer?.role === "admin" &&
        viewer.status === filter.status
          ? { _id: viewer._id }
          : null;
    } else if (typeof filter.authUserId === "string") {
      result = viewerProfiles.get(filter.authUserId) ?? null;
    }

    const query = {
      select() {
        return query;
      },
      async lean() {
        return result;
      },
    };

    return query;
  }) as unknown as typeof Profile.findOne);

  return calls;
}

function installSessionLookup() {
  mock.method(fakeAuth.api, "getSession", async (options: unknown) => {
    const headers = (options as { headers: Headers }).headers;
    const cookie = headers.get("cookie") ?? "";
    const match = /(?:^|;\s*)session=([^;]+)/.exec(cookie);
    const authUserId = match?.[1];
    const profile = authUserId ? viewerProfiles.get(authUserId) : undefined;

    if (!authUserId || !profile) return null;

    return {
      user: {
        id: profile.authUserId,
        name: `Viewer ${profile.role}`,
        email: `${profile.role}@example.com`,
      },
    };
  });
}

async function requestDonor(
  path: string,
  sessionAuthUserId?: string,
): Promise<{ status: number; body: unknown }> {
  const app = express();
  app.use("/api/v1/donors", donorsRouter);

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const listeningServer = app.listen(0, "127.0.0.1", () => {
      resolve(listeningServer);
    });
  });

  try {
    const { port } = server.address() as AddressInfo;
    const headers: Record<string, string> = {};
    if (sessionAuthUserId) {
      headers.cookie = `session=${sessionAuthUserId}`;
    }

    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      headers,
    });

    return {
      status: response.status,
      body: await response.json(),
    };
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

type SearchableDonorProfile = {
  _id: string;
  authUserId: string;
  avatar: string | null;
  bloodGroup: string;
  district: string;
  upazila: string;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
  searchVisible: boolean;
};

function installSearchProfileFind(profiles: SearchableDonorProfile[]) {
  const calls: Array<Record<string, unknown>> = [];

  mock.method(Profile, "find", ((filter: Record<string, unknown>) => {
    calls.push(filter);
    const matched = profiles.filter((profile) => {
      if (filter.role && profile.role !== filter.role) return false;
      if (filter.status && profile.status !== filter.status) return false;
      if (filter.bloodGroup && profile.bloodGroup !== filter.bloodGroup) {
        return false;
      }
      if (filter.district && profile.district !== filter.district) return false;
      if (filter.upazila && profile.upazila !== filter.upazila) return false;

      if ("searchVisible" in filter) {
        const searchVisibleFilter = filter.searchVisible as
          | { $ne?: boolean }
          | undefined;
        if (
          searchVisibleFilter?.$ne !== undefined &&
          profile.searchVisible === searchVisibleFilter.$ne
        ) {
          return false;
        }
      }

      return true;
    });

    const query = {
      select() {
        return query;
      },
      sort() {
        return query;
      },
      async lean() {
        return matched;
      },
    };

    return query;
  }) as unknown as typeof Profile.find);

  return calls;
}

function createSearchableDonor(
  overrides: Partial<SearchableDonorProfile> = {},
): SearchableDonorProfile {
  return {
    _id: visibleDonorProfileId,
    authUserId: visibleDonorAuthUserId,
    avatar: null,
    bloodGroup: "A+",
    district: "Dhaka",
    upazila: "Savar",
    role: "donor",
    status: "active",
    searchVisible: true,
    ...overrides,
  };
}

async function loadDonor(
  profileId: string,
  sessionAuthUserId?: string,
): Promise<{ status: number; body: unknown }> {
  installSessionLookup();
  return requestDonor(`/api/v1/donors/${profileId}`, sessionAuthUserId);
}

const authUserNames: Record<string, string> = {
  [ownerAuthUserId]: "Hidden Donor",
  [visibleDonorAuthUserId]: "Visible Donor",
  [hiddenDonorAuthUserId]: "Hidden Search Donor",
  [blockedDonorAuthUserId]: "Blocked Donor",
};

beforeEach(() => {
  mock.method(authDatabase, "collection", (() => ({
    find: () => ({
      toArray: async () =>
        Object.entries(authUserNames).map(([id, name]) => ({ _id: id, name })),
    }),
  })) as unknown as typeof authDatabase.collection);
});

afterEach(() => {
  mock.restoreAll();
});

test("anonymous visitors can view a visible donor profile", async () => {
  const calls = installProfileLookup(true);

  const response = await loadDonor(donorProfileId);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    data: {
      donor: {
        id: donorProfileId,
        name: "Hidden Donor",
        avatar: null,
        bloodGroup: "A+",
        district: "Dhaka",
        upazila: "Savar",
      },
    },
  });
  assert.deepEqual(
    calls.find((filter) => "_id" in filter),
    { _id: donorProfileId, role: "donor", status: "active" },
  );
});

test("anonymous visitors cannot view a hidden donor profile", async () => {
  const calls = installProfileLookup(false);

  const response = await loadDonor(donorProfileId);

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    success: false,
    message: "Donor profile not found.",
  });
  assert.equal(
    calls.some((filter) => filter.authUserId === ownerAuthUserId),
    false,
  );
});

test("the profile owner can view their hidden donor profile", async () => {
  const calls = installProfileLookup(false);

  const response = await loadDonor(donorProfileId, ownerAuthUserId);

  assert.equal(response.status, 200);
  assert.equal(
    (
      response.body as {
        data?: { donor?: { id?: string; name?: string } };
      }
    ).data?.donor?.id,
    donorProfileId,
  );
  assert.equal(
    calls.some((filter) => filter.role === "admin"),
    false,
  );
});

test("an active admin can view a hidden donor profile", async () => {
  const calls = installProfileLookup(false);

  const response = await loadDonor(donorProfileId, adminAuthUserId);

  assert.equal(response.status, 200);
  assert.equal(
    (
      response.body as {
        data?: { donor?: { id?: string; name?: string } };
      }
    ).data?.donor?.name,
    "Hidden Donor",
  );
  assert.deepEqual(
    calls.find((filter) => filter.role === "admin"),
    {
      authUserId: adminAuthUserId,
      role: "admin",
      status: "active",
    },
  );
});

test("other donors and volunteers cannot view a hidden donor profile", async () => {
  installProfileLookup(false);

  for (const authUserId of [otherAuthUserId, volunteerAuthUserId]) {
    const response = await loadDonor(donorProfileId, authUserId);

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, {
      success: false,
      message: "Donor profile not found.",
    });
  }
});

test("a blocked admin cannot view a hidden donor profile", async () => {
  installProfileLookup(false);

  const response = await loadDonor(donorProfileId, blockedAdminAuthUserId);

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    success: false,
    message: "Donor profile not found.",
  });
});

test("active admins can search active donors including hidden search profiles", async () => {
  installSessionLookup();
  const profileCalls = installProfileLookup(true);
  const searchCalls = installSearchProfileFind([
    createSearchableDonor(),
    createSearchableDonor({
      _id: hiddenDonorProfileId,
      authUserId: hiddenDonorAuthUserId,
      searchVisible: false,
    }),
    createSearchableDonor({
      _id: blockedDonorProfileId,
      authUserId: blockedDonorAuthUserId,
      status: "blocked",
    }),
  ]);

  const response = await requestDonor(
    "/api/v1/donors/search?bloodGroup=A%2B&district=Dhaka&upazila=Savar",
    adminAuthUserId,
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    data: {
      donors: [
        {
          id: visibleDonorProfileId,
          name: "Visible Donor",
          avatar: null,
          bloodGroup: "A+",
          district: "Dhaka",
          upazila: "Savar",
        },
        {
          id: hiddenDonorProfileId,
          name: "Hidden Search Donor",
          avatar: null,
          bloodGroup: "A+",
          district: "Dhaka",
          upazila: "Savar",
        },
      ],
    },
  });
  assert.deepEqual(searchCalls, [
    {
      role: "donor",
      status: "active",
      bloodGroup: "A+",
      district: "Dhaka",
      upazila: "Savar",
    },
  ]);
  assert.equal("searchVisible" in (searchCalls[0] ?? {}), false);
  assert.deepEqual(
    profileCalls.find((filter) => filter.role === "admin"),
    {
      authUserId: adminAuthUserId,
      role: "admin",
      status: "active",
    },
  );
});

test("donors, volunteers, anonymous visitors, and blocked admins only search visible active donors", async () => {
  installSessionLookup();
  installProfileLookup(true);
  const searchCalls = installSearchProfileFind([
    createSearchableDonor(),
    createSearchableDonor({
      _id: hiddenDonorProfileId,
      authUserId: hiddenDonorAuthUserId,
      searchVisible: false,
    }),
    createSearchableDonor({
      _id: blockedDonorProfileId,
      authUserId: blockedDonorAuthUserId,
      status: "blocked",
    }),
  ]);
  const viewers = [
    undefined,
    ownerAuthUserId,
    otherAuthUserId,
    volunteerAuthUserId,
    blockedAdminAuthUserId,
  ];

  for (const [index, viewerAuthUserId] of viewers.entries()) {
    const response = await requestDonor(
      "/api/v1/donors/search?bloodGroup=A%2B&district=Dhaka&upazila=Savar",
      viewerAuthUserId,
    );

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      data: {
        donors: [
          {
            id: visibleDonorProfileId,
            name: "Visible Donor",
            avatar: null,
            bloodGroup: "A+",
            district: "Dhaka",
            upazila: "Savar",
          },
        ],
      },
    });
    assert.deepEqual(searchCalls[index], {
      role: "donor",
      status: "active",
      searchVisible: { $ne: false },
      bloodGroup: "A+",
      district: "Dhaka",
      upazila: "Savar",
    });
  }
});
