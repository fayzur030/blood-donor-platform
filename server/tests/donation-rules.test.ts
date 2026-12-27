import assert from "node:assert/strict";
import { afterEach, test, mock } from "node:test";
import type { Request, Response } from "express";

import { authDatabase } from "../src/config/database.js";
import { Profile } from "../src/modules/users/profile.model.js";
import { DonationRequest } from "../src/modules/donations/donation.model.js";
import {
  DonationRequestServiceError,
  confirmDonationInterest,
  createDonationRequest,
  deleteDonationRequest,
  getDonationRequest,
  listAllDonationRequests,
  listEmergencyDonationRequests,
  listMyDonationRequests,
  listPendingDonationRequests,
  updateDonationRequest,
  updateDonationRequestStatus,
} from "../src/modules/donations/donation.service.js";
import {
  handleConfirmEmergencyDonor,
  handleGetDonationRequest,
  handleListAllDonationRequests,
  handleListEmergencyDonationRequests,
  handleListPendingDonationRequests,
} from "../src/modules/donations/donation.controller.js";
import {
  getCompatibleBloodGroups,
  getMatchedDonorsForEmergencyRequest,
} from "../src/modules/donations/matching.service.js";
import {
  getEmergencyRequestResponses,
  getMyEmergencyMatch,
  submitEmergencyDonorResponse,
} from "../src/modules/donations/response.service.js";

const donor = {
  authUserId: "donor-user-1",
  name: "Test Donor",
  email: "donor@example.com",
};

const donationId = "507f1f77bcf86cd799439011";

function getFutureDate() {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function createValidDonationBody() {
  return {
    recipientName: "Test Recipient",
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    contactInfo: "01700000000",
    hospitalName: "Test Hospital",
    fullAddress: "Test Address",
    donationDate: getFutureDate(),
    donationTime: "10:30",
    requestMessage: "Please help.",
  };
}

function stubProfile(profile: unknown) {
  mock.method(
    Profile,
    "findOne",
    (async () => profile) as unknown as typeof Profile.findOne,
  );
}

function makeControllerResponse(authUser: {
  authUserId: string;
  name: string;
  email: string;
}) {
  const response = {
    statusCode: 0,
    body: undefined as unknown,
    locals: { authUser },
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    json(body: unknown) {
      response.body = body;
      return response;
    },
  };

  return response;
}

afterEach(() => {
  mock.restoreAll();
});

test("public pending requests include normal and legacy records, preserve Bangladesh time filters, and exclude expired requests", async () => {
  let capturedFilter: unknown;
  mock.method(DonationRequest, "find", ((filter: unknown) => {
    capturedFilter = filter;
    const query = {
      sort: () => query,
      skip: () => query,
      limit: async () => [],
    };
    return query;
  }) as unknown as typeof DonationRequest.find);
  mock.method(
    DonationRequest,
    "countDocuments",
    (async () => 0) as unknown as typeof DonationRequest.countDocuments,
  );

  await listPendingDonationRequests(
    { page: "1", limit: "10" },
    new Date("2026-12-24T18:00:00.000Z"),
  );

  assert.deepEqual(capturedFilter, {
    requestType: { $in: ["normal", null] },
    status: "pending",
    $or: [
      { donationDate: { $gt: new Date("2026-12-25T00:00:00.000Z") } },
      {
        donationDate: new Date("2026-12-25T00:00:00.000Z"),
        donationTime: { $gt: "00:00" },
      },
    ],
    $and: [
      {
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: new Date("2026-12-24T18:00:00.000Z") } },
        ],
      },
    ],
  });

});

test("public pending request listing hides contact information", async () => {
  const request = makeDetailRequest();
  mock.method(DonationRequest, "find", (() => {
    const query = {
      sort: () => query,
      skip: () => query,
      limit: async () => [request],
    };
    return query;
  }) as unknown as typeof DonationRequest.find);
  mock.method(
    DonationRequest,
    "countDocuments",
    (async () => 1) as unknown as typeof DonationRequest.countDocuments,
  );

  const response = makeControllerResponse({
    authUserId: "public-user",
    name: "Public",
    email: "public@example.com",
  });

  await handleListPendingDonationRequests(
    { query: {} } as unknown as Request,
    response as unknown as Response,
  );

  const body = response.body as {
    data: { requests: Array<Record<string, unknown>> };
  };
  assert.equal(body.data.requests[0].contactInfo, undefined);
  assert.equal(body.data.requests[0].requesterEmail, undefined);
  assert.equal(body.data.requests[0].donorEmail, undefined);
});

test("volunteer request listing hides contact information while admins can view it", async () => {
  const viewerId = "507f1f77bcf86cd799439026";
  const request = makeDetailRequest({
    requesterAuthUserId: "507f1f77bcf86cd799439022",
    donorAuthUserId: "507f1f77bcf86cd799439021",
  });

  mock.method(DonationRequest, "find", (() => {
    const query = {
      sort: () => query,
      skip: () => query,
      limit: async () => [request],
    };
    return query;
  }) as unknown as typeof DonationRequest.find);
  mock.method(
    DonationRequest,
    "countDocuments",
    (async () => 1) as unknown as typeof DonationRequest.countDocuments,
  );

  for (const role of ["volunteer", "admin"] as const) {
    stubProfile({ role, status: "active" });
    const response = makeControllerResponse({
      authUserId: viewerId,
      name: "Viewer",
      email: "viewer@example.com",
    });

    await handleListAllDonationRequests(
      { query: {} } as unknown as Request,
      response as unknown as Response,
    );

    assert.equal(response.statusCode, 200);
    const body = response.body as {
      data: { requests: Array<Record<string, unknown>> };
    };
    const listed = body.data.requests[0];
    if (role === "admin") {
      assert.equal(listed.contactInfo, "01700000000");
      assert.equal(listed.requesterEmail, "owner@example.com");
      assert.equal(listed.donorEmail, "confirmed@example.com");
    } else {
      assert.equal(listed.contactInfo, undefined);
      assert.equal(listed.requesterEmail, undefined);
      assert.equal(listed.donorEmail, undefined);
    }
  }
});

test("obsolete manual emergency confirmation endpoint is disabled", async () => {
  const response = makeControllerResponse({
    authUserId: "507f1f77bcf86cd799439022",
    name: "Owner",
    email: "owner@example.com",
  });

  await handleConfirmEmergencyDonor(
    {} as unknown as Request,
    response as unknown as Response,
  );

  assert.equal(response.statusCode, 400);
  const body = response.body as { message: string };
  assert.equal(
    body.message,
    "Emergency donors are confirmed automatically when the first donor accepts.",
  );
});

test("creating a donation request uses pending status and valid input", async () => {
  stubProfile({ role: "donor", status: "active" });

  let createdData: Record<string, unknown> | undefined;
  mock.method(DonationRequest, "create", (async (
    data: Record<string, unknown>,
  ) => {
    createdData = data;
    return data;
  }) as unknown as typeof DonationRequest.create);

  const result = await createDonationRequest(donor, createValidDonationBody());

  assert.equal(result.status, "pending");
  assert.equal(createdData?.requesterAuthUserId, donor.authUserId);
  assert.equal(createdData?.requesterName, donor.name);
  assert.equal(createdData?.bloodGroup, "A+");
  assert.equal(createdData?.status, "pending");
  assert.equal(createdData?.requestType, "normal");
  assert.equal(createdData?.urgencyLevel, "normal");
  assert.equal(createdData?.contactInfo, "01700000000");
});

test("normal donation confirmation keeps the existing pending workflow", async () => {
  stubProfile({ role: "donor", status: "active" });
  mock.method(DonationRequest, "findById", (async () => ({
    requesterAuthUserId: "507f1f77bcf86cd799439022",
    status: "pending",
    requestType: "normal",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })) as unknown as typeof DonationRequest.findById);
  mock.method(DonationRequest, "findOneAndUpdate", (async () => ({
    status: "inprogress",
  })) as unknown as typeof DonationRequest.findOneAndUpdate);

  const result = await confirmDonationInterest(donor, donationId);

  assert.equal(result.status, "inprogress");
});

test("donation dates use Bangladesh timezone", async () => {
  stubProfile({ role: "donor", status: "active" });
  const body = createValidDonationBody();
  body.donationDate = "2026-12-24";

  await assert.rejects(
    () =>
      createDonationRequest(
        donor,
        body,
        new Date("2026-12-24T18:00:00.000Z"),
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.fieldErrors?.donationDate,
        "Donation date must be today or a future date.",
      );
      return true;
    },
  );
});

test("creating an emergency request stores urgency and expiration", async () => {
  stubProfile({ role: "donor", status: "active" });

  let createdData: Record<string, unknown> | undefined;
  mock.method(DonationRequest, "create", (async (
    data: Record<string, unknown>,
  ) => {
    createdData = data;
    return data;
  }) as unknown as typeof DonationRequest.create);

  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  await createDonationRequest(donor, {
    ...createValidDonationBody(),
    requestType: "emergency",
    urgencyLevel: "critical",
    expiresAt,
    requiredUnits: 3,
    contactInfo: "01700000000",
  });

  assert.equal(createdData?.requestType, "emergency");
  assert.equal(createdData?.urgencyLevel, "critical");
  assert.ok(createdData?.expiresAt instanceof Date);
  assert.equal(createdData?.requiredUnits, 3);
  assert.equal(createdData?.contactInfo, "01700000000");
});

test("donation request fields reject invalid required units and contact info", async () => {
  stubProfile({ role: "donor", status: "active" });

  await assert.rejects(
    () =>
      createDonationRequest(donor, {
        ...createValidDonationBody(),
        requestType: "emergency",
        urgencyLevel: "urgent",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        requiredUnits: 0,
        contactInfo: "",
      }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.fieldErrors?.requiredUnits,
        "Enter a valid number of required blood units.",
      );
      assert.equal(
        error.fieldErrors?.contactInfo,
        "Enter valid contact information.",
      );
      return true;
    },
  );
});

test("emergency requests reject invalid type, urgency, and past expiration", async () => {
  stubProfile({ role: "donor", status: "active" });

  await assert.rejects(
    () =>
      createDonationRequest(donor, {
        ...createValidDonationBody(),
        requestType: "urgent-now",
        urgencyLevel: "extreme",
        expiresAt: new Date(Date.now() - 60 * 1000).toISOString(),
      }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.fieldErrors?.requestType,
        "Select a valid request type.",
      );
      assert.equal(
        error.fieldErrors?.urgencyLevel,
        "Select a valid urgency level.",
      );
      assert.equal(
        error.fieldErrors?.expiresAt,
        "Expiration date must be in the future.",
      );
      return true;
    },
  );
});

test("legacy confirmation rejects emergency requests", async () => {
  stubProfile({ role: "donor", status: "active" });

  mock.method(DonationRequest, "findById", (async () => ({
    requesterAuthUserId: "507f1f77bcf86cd799439022",
    status: "pending",
    requestType: "emergency",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })) as unknown as typeof DonationRequest.findById);

  let updateCalled = false;
  mock.method(DonationRequest, "findOneAndUpdate", (async () => {
    updateCalled = true;
    return null;
  }) as unknown as typeof DonationRequest.findOneAndUpdate);

  await assert.rejects(
    () => confirmDonationInterest(donor, donationId),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.message,
        "Emergency requests must be handled through the emergency response flow.",
      );
      return true;
    },
  );
  assert.equal(updateCalled, false);
});

test("blocked donors cannot create donation requests", async () => {
  stubProfile({ role: "donor", status: "blocked" });

  let createCalled = false;
  mock.method(DonationRequest, "create", (async () => {
    createCalled = true;
    return {};
  }) as unknown as typeof DonationRequest.create);

  await assert.rejects(
    () => createDonationRequest(donor, createValidDonationBody()),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(
        error.message,
        "Your account is blocked and cannot create donation requests.",
      );
      return true;
    },
  );

  assert.equal(createCalled, false);
});

test("blocked donors cannot update or delete donation requests", async () => {
  stubProfile({ role: "donor", status: "blocked" });

  await assert.rejects(
    () => updateDonationRequest(donor, donationId, createValidDonationBody()),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      return true;
    },
  );

  await assert.rejects(
    () => deleteDonationRequest(donor, donationId),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      return true;
    },
  );
});

test("blocked users cannot update donation request statuses", async () => {
  stubProfile({ role: "volunteer", status: "blocked" });

  await assert.rejects(
    () =>
      updateDonationRequestStatus(
        { authUserId: "volunteer-1", name: "Volunteer", email: "v@example.com" },
        donationId,
        { status: "done" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      return true;
    },
  );
});

test("blocked donors can view their own donation requests", async () => {
  stubProfile({ role: "donor", status: "blocked" });
  let capturedFilter: Record<string, unknown> | undefined;
  const request = { _id: donationId, status: "done" };

  mock.method(DonationRequest, "find", ((filter: Record<string, unknown>) => {
    capturedFilter = filter;
    const query = {
      sort: () => query,
      skip: () => query,
      limit: async () => [request],
    };
    return query;
  }) as unknown as typeof DonationRequest.find);
  mock.method(
    DonationRequest,
    "countDocuments",
    (async () => 1) as unknown as typeof DonationRequest.countDocuments,
  );

  const result = await listMyDonationRequests(donor, { page: "1", limit: "10" });

  assert.equal(capturedFilter?.requesterAuthUserId, donor.authUserId);
  assert.equal(result.requests.length, 1);
});

test("blocked donors cannot confirm donation interest", async () => {
  stubProfile({ role: "donor", status: "blocked" });

  let updateCalled = false;
  mock.method(DonationRequest, "findOneAndUpdate", (async () => {
    updateCalled = true;
    return { status: "inprogress" };
  }) as unknown as typeof DonationRequest.findOneAndUpdate);

  await assert.rejects(
    () => confirmDonationInterest(donor, donationId),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(
        error.message,
        "Your account is blocked and cannot confirm donations.",
      );
      return true;
    },
  );
  assert.equal(updateCalled, false);
});

test("blocked volunteers and admins cannot list all donation requests", async () => {
  for (const role of ["volunteer", "admin"] as const) {
    stubProfile({ role, status: "blocked" });

    await assert.rejects(
      () =>
        listAllDonationRequests(
          { authUserId: `${role}-1`, name: "Blocked Viewer", email: "blocked@example.com" },
          {},
        ),
      (error: unknown) => {
        assert.ok(error instanceof DonationRequestServiceError);
        assert.equal(error.statusCode, 403);
        assert.equal(
          error.message,
          "Your account is blocked and cannot view all donation requests.",
        );
        return true;
      },
    );
  }
});

test("blocked admins cannot view contact information or unsupported request details", async () => {
  const viewer = {
    authUserId: "blocked-admin",
    name: "Blocked Admin",
    email: "admin@example.com",
  };
  const pendingRequest = makeDetailRequest({
    requesterAuthUserId: "owner-1",
    donorAuthUserId: "confirmed-1",
    status: "pending",
  });
  const completedRequest = makeDetailRequest({
    requesterAuthUserId: "owner-1",
    donorAuthUserId: "confirmed-1",
    status: "done",
  });

  stubProfile({ role: "admin", status: "blocked" });
  mock.method(DonationRequest, "findById", (async () =>
    pendingRequest) as unknown as typeof DonationRequest.findById);

  const pendingResponse = makeControllerResponse(viewer);
  await handleGetDonationRequest(
    { params: { donationId } } as unknown as Request,
    pendingResponse as unknown as Response,
  );
  assert.equal(pendingResponse.statusCode, 200);
  const pendingBody = pendingResponse.body as {
    data: Record<string, unknown>;
  };
  assert.equal(pendingBody.data.contactInfo, undefined);

  mock.method(DonationRequest, "findById", (async () =>
    completedRequest) as unknown as typeof DonationRequest.findById);
  const completedResponse = makeControllerResponse(viewer);
  await handleGetDonationRequest(
    { params: { donationId } } as unknown as Request,
    completedResponse as unknown as Response,
  );
  assert.equal(completedResponse.statusCode, 404);
});

test("blocked donors can still view their own non-pending request details", async () => {
  stubProfile({ role: "donor", status: "blocked" });
  const ownRequest = makeDetailRequest({
    requesterAuthUserId: donor.authUserId,
    donorAuthUserId: "confirmed-1",
    status: "done",
  });
  mock.method(DonationRequest, "findById", (async () =>
    ownRequest) as unknown as typeof DonationRequest.findById);

  const result = await getDonationRequest(donor, donationId);

  assert.equal(result, ownRequest);
});

test("donation requests reject invalid location, date, time, and blood group", async () => {
  stubProfile({ role: "donor", status: "active" });

  await assert.rejects(
    () =>
      createDonationRequest(donor, {
        ...createValidDonationBody(),
        bloodGroup: "Z+",
        district: "Bagerhat",
        upazila: "Dhaka Sadar",
        donationDate: "2000-01-01",
        donationTime: "99:99",
      }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.fieldErrors?.bloodGroup,
        "Select a valid blood group.",
      );
      assert.equal(
        error.fieldErrors?.upazila,
        "Select a valid upazila for the selected district.",
      );
      assert.equal(
        error.fieldErrors?.donationDate,
        "Donation date must be today or a future date.",
      );
      assert.equal(
        error.fieldErrors?.donationTime,
        "Enter a valid donation time.",
      );
      return true;
    },
  );
});

test("admins cannot update donation request statuses", async () => {
  stubProfile({ role: "admin", status: "active" });

  await assert.rejects(
    () =>
      updateDonationRequestStatus(
        { authUserId: "admin-1", name: "Admin", email: "admin@example.com" },
        donationId,
        { status: "done" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(
        error.message,
        "Admins cannot update donation request statuses.",
      );
      return true;
    },
  );
});

test("donors cannot update requests they do not own", async () => {
  stubProfile({ role: "donor", status: "active" });

  let capturedFilter: unknown;
  mock.method(DonationRequest, "findOne", (async (filter: unknown) => {
    capturedFilter = filter;
    return null;
  }) as unknown as typeof DonationRequest.findOne);

  await assert.rejects(
    () =>
      updateDonationRequestStatus(donor, donationId, { status: "done" }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 404);
      return true;
    },
  );

  assert.deepEqual(capturedFilter, {
    _id: donationId,
    requesterAuthUserId: donor.authUserId,
  });
});

test("donors cannot mark a pending request as done", async () => {
  stubProfile({ role: "donor", status: "active" });

  let saved = false;
  mock.method(DonationRequest, "findOne", (async () => ({
    status: "pending",
    save: async () => {
      saved = true;
    },
  })) as unknown as typeof DonationRequest.findOne);

  await assert.rejects(
    () =>
      updateDonationRequestStatus(donor, donationId, { status: "done" }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.message,
        "Only inprogress donation requests can be marked as done or canceled.",
      );
      return true;
    },
  );

  assert.equal(saved, false);
});

test("donors can mark their inprogress request as done", async () => {
  stubProfile({ role: "donor", status: "active" });

  let saved = false;
  const request = {
    status: "inprogress",
    save: async () => {
      saved = true;
      return request;
    },
  };
  mock.method(
    DonationRequest,
    "findOne",
    (async () => request) as unknown as typeof DonationRequest.findOne,
  );

  const result = await updateDonationRequestStatus(donor, donationId, {
    status: "done",
  });

  assert.equal(saved, true);
  assert.equal(result.status, "done");
});

test("volunteers can update any donation request status", async () => {
  stubProfile({ role: "volunteer", status: "active" });

  let capturedFilter: unknown;
  const request = {
    status: "pending",
    save: async () => request,
  };
  mock.method(DonationRequest, "findOne", (async (filter: unknown) => {
    capturedFilter = filter;
    return request;
  }) as unknown as typeof DonationRequest.findOne);

  const result = await updateDonationRequestStatus(
    {
      authUserId: "volunteer-1",
      name: "Volunteer",
      email: "volunteer@example.com",
    },
    donationId,
    { status: "inprogress" },
  );

  assert.equal(result.status, "inprogress");
  assert.deepEqual(capturedFilter, { _id: donationId });
});

test("donation request update uses the owner filter for donors", async () => {
  stubProfile({ role: "donor", status: "active" });

  let capturedFilter: unknown;
  mock.method(DonationRequest, "findOne", (async (filter: unknown) => {
    capturedFilter = filter;
    return null;
  }) as unknown as typeof DonationRequest.findOne);

  await assert.rejects(
    () =>
      updateDonationRequest(donor, donationId, createValidDonationBody()),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 404);
      return true;
    },
  );

  assert.deepEqual(capturedFilter, {
    _id: donationId,
    requesterAuthUserId: donor.authUserId,
  });
});

test("emergency request listing filters emergency pending requests and excludes expired ones", async () => {
  const captured: { filter?: unknown; pipeline?: unknown[] } = {};

  mock.method(DonationRequest, "aggregate", ((pipeline: unknown[]) => {
    captured.pipeline = pipeline;
    captured.filter = (pipeline[0] as { $match: unknown }).$match;
    return Promise.resolve([]);
  }) as unknown as typeof DonationRequest.aggregate);
  mock.method(
    DonationRequest,
    "countDocuments",
    (async () => 0) as unknown as typeof DonationRequest.countDocuments,
  );

  const now = new Date("2026-12-25T00:00:00.000Z");
  const result = await listEmergencyDonationRequests(
    {
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
      urgencyLevel: "urgent",
      page: "2",
      limit: "5",
    },
    now,
  );

  assert.deepEqual(captured.filter, {
    requestType: "emergency",
    status: "pending",
    bloodGroup: "A+",
    urgencyLevel: "urgent",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  });
  assert.deepEqual(captured.pipeline?.[1], {
    $addFields: {
      urgencyOrder: {
        $switch: {
          branches: [
            { case: { $eq: ["$urgencyLevel", "critical"] }, then: 0 },
            { case: { $eq: ["$urgencyLevel", "urgent"] }, then: 1 },
          ],
          default: 2,
        },
      },
    },
  });
  assert.deepEqual(captured.pipeline?.[2], {
    $sort: { urgencyOrder: 1, createdAt: -1, _id: -1 },
  });
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 5,
    total: 0,
    totalPages: 1,
  });
});

test("emergency request listing rejects invalid filters", async () => {
  await assert.rejects(
    () =>
      listEmergencyDonationRequests({
        bloodGroup: "Z+",
        district: "Invalid District",
        urgencyLevel: "extreme",
      }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(error.fieldErrors?.bloodGroup, "Select a valid blood group.");
      assert.equal(error.fieldErrors?.district, "Select a valid district.");
      assert.equal(
        error.fieldErrors?.urgencyLevel,
        "Select a valid urgency level.",
      );
      return true;
    },
  );

  await assert.rejects(
    () =>
      listEmergencyDonationRequests({
        district: "Bagerhat",
        upazila: "Dhaka Sadar",
      }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(
        error.fieldErrors?.upazila,
        "Select a valid upazila for the selected district.",
      );
      return true;
    },
  );

  await assert.rejects(
    () => listEmergencyDonationRequests({ upazila: "Bagerhat Sadar" }),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(
        error.fieldErrors?.upazila,
        "Select a district before selecting an upazila.",
      );
      return true;
    },
  );
});

test("public emergency listing does not expose private donor contact information", async () => {
  mock.method(DonationRequest, "aggregate", (() =>
    Promise.resolve([
      {
        _id: "507f1f77bcf86cd799439011",
        recipientName: "Test Recipient",
        bloodGroup: "A+",
        district: "Bagerhat",
        upazila: "Bagerhat Sadar",
        donationDate: new Date("2026-12-26T00:00:00.000Z"),
        donationTime: "10:30",
        requestType: "emergency",
        urgencyLevel: "critical",
        expiresAt: new Date("2026-12-26T12:00:00.000Z"),
        status: "pending",
        contactInfo: "01700000000",
        requesterEmail: "requester@example.com",
        requesterName: "Requester",
        donorName: "Donor",
        donorEmail: "donor@example.com",
      },
    ])) as unknown as typeof DonationRequest.aggregate);
  mock.method(
    DonationRequest,
    "countDocuments",
    (async () => 1) as unknown as typeof DonationRequest.countDocuments,
  );

  const response = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    json(body: unknown) {
      response.body = body;
      return response;
    },
  };

  await handleListEmergencyDonationRequests(
    { query: {} } as unknown as Request,
    response as unknown as Response,
  );

  assert.equal(response.statusCode, 200);
  const body = response.body as {
    data: { requests: Array<Record<string, unknown>> };
  };
  const publicRequest = body.data.requests[0];
  assert.equal(publicRequest.requestType, "emergency");
  assert.equal(publicRequest.urgencyLevel, "critical");
  assert.equal(publicRequest.requesterEmail, undefined);
  assert.equal(publicRequest.donorEmail, undefined);
  assert.equal(publicRequest.contactInfo, undefined);
});

test("donation request deletion uses owner filters for donors and admins", async () => {
  let currentProfile = { role: "donor", status: "active" };
  mock.method(Profile, "findOne", (async () =>
    currentProfile) as unknown as typeof Profile.findOne);

  const capturedFilters: unknown[] = [];
  mock.method(DonationRequest, "findOneAndDelete", (async (
    filter: unknown,
  ) => {
    capturedFilters.push(filter);
    return { _id: donationId };
  }) as unknown as typeof DonationRequest.findOneAndDelete);

  await deleteDonationRequest(donor, donationId);

  currentProfile = { role: "admin", status: "active" };
  await deleteDonationRequest(
    { authUserId: "admin-1", name: "Admin", email: "admin@example.com" },
    donationId,
  );

  assert.deepEqual(capturedFilters, [
    { _id: donationId, requesterAuthUserId: donor.authUserId },
    { _id: donationId },
  ]);
});

function stubMatchingProfiles(profiles: Array<Record<string, unknown>>) {
  let capturedFilter: Record<string, unknown> | undefined;

  mock.method(Profile, "find", ((filter: Record<string, unknown>) => {
    capturedFilter = filter;
    const query = {
      select() {
        return query;
      },
      async lean() {
        return profiles;
      },
    };
    return query;
  }) as unknown as typeof Profile.find);

  return {
    getFilter: () => capturedFilter,
  };
}

function stubViewerProfiles(
  profilesByUserId: Record<string, Record<string, unknown>>,
) {
  mock.method(Profile, "findOne", (async (query: { authUserId: string }) =>
    profilesByUserId[query.authUserId] ?? null) as unknown as typeof Profile.findOne);
}

function stubAuthUserNames(names: Record<string, string>) {
  mock.method(authDatabase, "collection", (() => ({
    find: () => ({
      toArray: async () =>
        Object.entries(names).map(([id, name]) => ({ _id: id, name })),
    }),
  })) as unknown as typeof authDatabase.collection);
}

test("blood compatibility returns only medically compatible donor groups", () => {
  assert.deepEqual(getCompatibleBloodGroups("A+"), [
    "O-",
    "O+",
    "A-",
    "A+",
  ]);
  assert.equal(getCompatibleBloodGroups("A+").includes("B+"), false);
  assert.deepEqual(getCompatibleBloodGroups("Z+"), []);
});

test("emergency matching ranks exact blood group and location matches safely", async () => {
  const ownerId = "507f1f77bcf86cd799439020";
  const exactUpazilaId = "507f1f77bcf86cd799439012";
  const exactDistrictId = "507f1f77bcf86cd799439013";
  const compatibleUpazilaId = "507f1f77bcf86cd799439014";
  const compatibleOtherId = "507f1f77bcf86cd799439015";

  const profiles = [
    {
      authUserId: exactUpazilaId,
      avatar: "https://example.com/1.png",
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
    },
    {
      authUserId: exactDistrictId,
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Mollahat",
      contactInfo: "01800000000",
    },
    {
      authUserId: compatibleUpazilaId,
      bloodGroup: "O+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
    },
    {
      authUserId: compatibleOtherId,
      bloodGroup: "O-",
      district: "Khulna",
      upazila: "Dumuria",
    },
    {
      authUserId: exactUpazilaId,
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
    },
    {
      authUserId: ownerId,
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
    },
  ];

  const profileStub = stubMatchingProfiles(profiles);
  stubViewerProfiles({
    [ownerId]: { role: "donor", status: "active" },
  });
  stubAuthUserNames({
    [ownerId]: "Requester",
    [exactUpazilaId]: "Exact Upazila",
    [exactDistrictId]: "Exact District",
    [compatibleUpazilaId]: "Compatible Upazila",
    [compatibleOtherId]: "Compatible Other",
  });

  mock.method(DonationRequest, "findById", (async () => ({
    requesterAuthUserId: ownerId,
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    status: "pending",
    requestType: "emergency",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })) as unknown as typeof DonationRequest.findById);

  const donors = await getMatchedDonorsForEmergencyRequest(
    { authUserId: ownerId, name: "Requester", email: "r@example.com" },
    donationId,
  );

  assert.deepEqual(
    donors.map((donor) => donor.name),
    [
      "Exact Upazila",
      "Exact District",
      "Compatible Upazila",
      "Compatible Other",
    ],
  );
  assert.equal(donors.length, 4);
  assert.deepEqual(Object.keys(donors[0]).sort(), [
    "avatar",
    "bloodGroup",
    "district",
    "name",
    "upazila",
  ]);
  assert.deepEqual(profileStub.getFilter(), {
    role: "donor",
    status: "active",
    searchVisible: { $ne: false },
    bloodGroup: { $in: ["O-", "O+", "A-", "A+"] },
    authUserId: { $ne: ownerId },
  });
});

test("emergency matching permissions allow owners, admins, and volunteers only", async () => {
  const profiles = {
    owner: { role: "donor", status: "active" },
    admin: { role: "admin", status: "active" },
    volunteer: { role: "volunteer", status: "active" },
    otherDonor: { role: "donor", status: "active" },
    blockedAdmin: { role: "admin", status: "blocked" },
  };

  stubMatchingProfiles([]);
  stubViewerProfiles(profiles);

  mock.method(DonationRequest, "findById", (async () => ({
    requesterAuthUserId: "owner",
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    status: "pending",
    requestType: "emergency",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })) as unknown as typeof DonationRequest.findById);

  for (const userId of ["owner", "admin", "volunteer"]) {
    const donors = await getMatchedDonorsForEmergencyRequest(
      { authUserId: userId, name: userId, email: `${userId}@example.com` },
      donationId,
    );
    assert.deepEqual(donors, []);
  }

  for (const userId of ["otherDonor", "blockedAdmin"]) {
    await assert.rejects(
      () =>
        getMatchedDonorsForEmergencyRequest(
          { authUserId: userId, name: userId, email: `${userId}@example.com` },
          donationId,
        ),
      (error: unknown) => {
        assert.ok(error instanceof DonationRequestServiceError);
        assert.equal(error.statusCode, 403);
        return true;
      },
    );
  }
});

test("emergency matching rejects expired requests", async () => {
  stubViewerProfiles({ owner: { role: "donor", status: "active" } });
  mock.method(DonationRequest, "findById", (async () => ({
    requesterAuthUserId: "owner",
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    status: "pending",
    requestType: "emergency",
    expiresAt: new Date(Date.now() - 60 * 1000),
  })) as unknown as typeof DonationRequest.findById);

  await assert.rejects(
    () =>
      getMatchedDonorsForEmergencyRequest(
        { authUserId: "owner", name: "Owner", email: "owner@example.com" },
        donationId,
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(error.message, "This emergency request has expired.");
      return true;
    },
  );
});

test("emergency matching rejects canceled and completed requests", async () => {
  stubViewerProfiles({ owner: { role: "donor", status: "active" } });

  for (const status of ["canceled", "done", "inprogress"]) {
    mock.method(DonationRequest, "findById", (async () => ({
      requesterAuthUserId: "owner",
      bloodGroup: "A+",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
      status,
      requestType: "emergency",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    })) as unknown as typeof DonationRequest.findById);

    await assert.rejects(
      () =>
        getMatchedDonorsForEmergencyRequest(
          { authUserId: "owner", name: "Owner", email: "owner@example.com" },
          donationId,
        ),
      (error: unknown) => {
        assert.ok(error instanceof DonationRequestServiceError);
        assert.equal(error.statusCode, 400);
        assert.equal(
          error.message,
          "Only pending emergency requests can be matched.",
        );
        return true;
      },
    );
  }
});

test("emergency matching rejects invalid and missing request ids", async () => {
  stubViewerProfiles({ owner: { role: "donor", status: "active" } });

  await assert.rejects(
    () =>
      getMatchedDonorsForEmergencyRequest(
        { authUserId: "owner", name: "Owner", email: "owner@example.com" },
        "invalid-id",
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 404);
      return true;
    },
  );

  mock.method(
    DonationRequest,
    "findById",
    (async () => null) as unknown as typeof DonationRequest.findById,
  );

  await assert.rejects(
    () =>
      getMatchedDonorsForEmergencyRequest(
        { authUserId: "owner", name: "Owner", email: "owner@example.com" },
        donationId,
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 404);
      return true;
    },
  );
});

function makeResponseRequest(overrides: Record<string, unknown> = {}) {
  return {
    requesterAuthUserId: "507f1f77bcf86cd799439022",
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    status: "pending",
    requestType: "emergency",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    donorResponses: [] as Array<Record<string, unknown>>,
    ...overrides,
  };
}

function makeDetailRequest(overrides: Record<string, unknown> = {}) {
  return {
    _id: { toString: () => donationId },
    requesterAuthUserId: "507f1f77bcf86cd799439022",
    requesterName: "Request Owner",
    requesterEmail: "owner@example.com",
    recipientName: "Patient One",
    bloodGroup: "A+",
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
    hospitalName: "Test Hospital",
    fullAddress: "Test Address",
    donationDate: new Date("2030-01-01T00:00:00.000Z"),
    donationTime: "10:30",
    requestMessage: "Please help.",
    requestType: "normal",
    urgencyLevel: "normal",
    status: "pending",
    contactInfo: "01700000000",
    donorAuthUserId: "507f1f77bcf86cd799439021",
    donorName: "Confirmed Donor",
    donorEmail: "confirmed@example.com",
    ...overrides,
  };
}

test("private request details expose contact info only to allowed viewers", async () => {
  const ownerId = "507f1f77bcf86cd799439022";
  const confirmedDonorId = "507f1f77bcf86cd799439021";
  const otherDonorId = "507f1f77bcf86cd799439023";
  const adminId = "507f1f77bcf86cd799439024";
  const volunteerId = "507f1f77bcf86cd799439025";
  const request = makeDetailRequest({
    requesterAuthUserId: ownerId,
    donorAuthUserId: confirmedDonorId,
    status: "pending",
  });

  stubViewerProfiles({
    [ownerId]: { role: "donor", status: "active" },
    [confirmedDonorId]: { role: "donor", status: "active" },
    [otherDonorId]: { role: "donor", status: "active" },
    [adminId]: { role: "admin", status: "active" },
    [volunteerId]: { role: "volunteer", status: "active" },
  });
  mock.method(DonationRequest, "findById", (async () =>
    request) as unknown as typeof DonationRequest.findById);

  const cases = [
    { authUserId: ownerId, canView: true },
    { authUserId: confirmedDonorId, canView: true },
    { authUserId: adminId, canView: true },
    { authUserId: volunteerId, canView: false },
    { authUserId: otherDonorId, canView: false },
  ];

  for (const testCase of cases) {
    const response = makeControllerResponse({
      authUserId: testCase.authUserId,
      name: "Viewer",
      email: "viewer@example.com",
    });
    await handleGetDonationRequest(
      { params: { donationId } } as unknown as Request,
      response as unknown as Response,
    );

    const body = response.body as {
      data: Record<string, unknown>;
    };
    assert.equal(
      body.data.contactInfo,
      testCase.canView ? "01700000000" : undefined,
      testCase.authUserId,
    );
    assert.equal(
      body.data.requesterEmail,
      testCase.canView ? "owner@example.com" : undefined,
      testCase.authUserId,
    );
    assert.equal(
      body.data.donorEmail,
      testCase.canView ? "confirmed@example.com" : undefined,
      testCase.authUserId,
    );
    if (testCase.authUserId === ownerId) {
      assert.equal(body.data.donorName, "Confirmed Donor");
    }
  }
});

function activeDonorProfile(bloodGroup = "A+") {
  return {
    role: "donor",
    status: "active",
    bloodGroup,
    avatar: null,
    district: "Bagerhat",
    upazila: "Bagerhat Sadar",
  };
}

function stubResponseNames(names: Record<string, string>) {
  mock.method(authDatabase, "collection", (() => ({
    find: () => ({
      toArray: async () =>
        Object.entries(names).map(([id, name]) => ({ _id: id, name })),
    }),
  })) as unknown as typeof authDatabase.collection);
}

test("donor can submit an accepted emergency response", async () => {
  stubViewerProfiles({ "507f1f77bcf86cd799439021": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest()) as unknown as typeof DonationRequest.findById);

  let capturedFilter: Record<string, unknown> | undefined;
  let capturedUpdate: Record<string, unknown> | undefined;
  const now = new Date("2026-12-25T10:00:00.000Z");

  mock.method(DonationRequest, "findOneAndUpdate", (async (
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
  ) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return makeResponseRequest({
      donorResponses: [
        { donorId: "507f1f77bcf86cd799439021", status: "accepted", respondedAt: now },
      ],
    });
  }) as unknown as typeof DonationRequest.findOneAndUpdate);

  const response = await submitEmergencyDonorResponse(
    { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
    donationId,
    { status: "accepted" },
    now,
  );

  assert.deepEqual(response, {
    status: "accepted",
    respondedAt: now.toISOString(),
  });
  assert.deepEqual(capturedFilter?.["donorResponses.donorId"], { $ne: "507f1f77bcf86cd799439021" });
  assert.equal(capturedFilter?.status, "pending");
  assert.deepEqual(capturedFilter?.donorAuthUserId, { $in: [null] });
  assert.ok(capturedUpdate?.$push);
  assert.deepEqual(capturedUpdate?.$set, {
    status: "inprogress",
    donorAuthUserId: "507f1f77bcf86cd799439021",
    donorName: "Donor",
    donorEmail: "donor@example.com",
  });
});

test("a second donor cannot accept after the first donor", async () => {
  stubViewerProfiles({ "507f1f77bcf86cd799439021": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest({ status: "inprogress" })) as unknown as typeof DonationRequest.findById);

  let updateCalled = false;
  mock.method(DonationRequest, "findOneAndUpdate", (async (
    _filter: Record<string, unknown>,
  ) => {
    updateCalled = true;
    return null;
  }) as unknown as typeof DonationRequest.findOneAndUpdate);

  await assert.rejects(
    () =>
      submitEmergencyDonorResponse(
        { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
        donationId,
        { status: "accepted" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      return true;
    },
  );

  assert.equal(updateCalled, true);
});

test("simultaneous acceptance allows only one donor", async () => {
  stubViewerProfiles({
    "507f1f77bcf86cd799439021": activeDonorProfile(),
    "507f1f77bcf86cd799439023": activeDonorProfile(),
  });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest()) as unknown as typeof DonationRequest.findById);

  let updateCalls = 0;
  mock.method(DonationRequest, "findOneAndUpdate", (async (
    _filter: Record<string, unknown>,
  ) => {
    updateCalls += 1;
    if (updateCalls === 1) {
      return makeResponseRequest({
        status: "inprogress",
        donorAuthUserId: "507f1f77bcf86cd799439021",
        donorName: "First Donor",
        donorEmail: "first@example.com",
        donorResponses: [
          {
            donorId: "507f1f77bcf86cd799439021",
            status: "accepted",
            respondedAt: new Date(),
          },
        ],
      });
    }
    return null;
  }) as unknown as typeof DonationRequest.findOneAndUpdate);

  const results = await Promise.allSettled([
    submitEmergencyDonorResponse(
      {
        authUserId: "507f1f77bcf86cd799439021",
        name: "First Donor",
        email: "first@example.com",
      },
      donationId,
      { status: "accepted" },
    ),
    submitEmergencyDonorResponse(
      {
        authUserId: "507f1f77bcf86cd799439023",
        name: "Second Donor",
        email: "second@example.com",
      },
      donationId,
      { status: "accepted" },
    ),
  ]);

  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  assert.equal(updateCalls, 2);
});

test("duplicate donor responses are prevented atomically", async () => {
  stubViewerProfiles({ "507f1f77bcf86cd799439021": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest()) as unknown as typeof DonationRequest.findById);
  mock.method(
    DonationRequest,
    "findOneAndUpdate",
    (async () => null) as unknown as typeof DonationRequest.findOneAndUpdate,
  );

  await assert.rejects(
    () =>
      submitEmergencyDonorResponse(
        { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
        donationId,
        { status: "rejected" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      return true;
    },
  );
});

test("rejected donor responses are saved", async () => {
  stubViewerProfiles({ "507f1f77bcf86cd799439021": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest({ status: "inprogress" })) as unknown as typeof DonationRequest.findById);
  const now = new Date("2026-12-25T10:00:00.000Z");
  let capturedFilter: Record<string, unknown> | undefined;
  mock.method(DonationRequest, "findOneAndUpdate", (async (
    filter: Record<string, unknown>,
  ) => {
    capturedFilter = filter;
    return (
    makeResponseRequest({
      status: "inprogress",
      donorResponses: [
        { donorId: "507f1f77bcf86cd799439021", status: "rejected", respondedAt: now },
      ],
    })
    );
  }) as unknown as typeof DonationRequest.findOneAndUpdate);

  const response = await submitEmergencyDonorResponse(
    { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
    donationId,
    { status: "rejected" },
    now,
  );

  assert.equal(response.status, "rejected");
  assert.deepEqual(capturedFilter?.status, { $in: ["pending", "inprogress"] });
});

test("inactive, blocked, incompatible, and own-request donors cannot respond", async () => {
  const testCases = [
    {
      name: "missing profile",
      viewerId: "507f1f77bcf86cd799439021",
      profile: null,
      request: makeResponseRequest(),
    },
    {
      name: "blocked donor",
      viewerId: "507f1f77bcf86cd799439021",
      profile: { ...activeDonorProfile(), status: "blocked" },
      request: makeResponseRequest(),
    },
    {
      name: "incompatible donor",
      viewerId: "507f1f77bcf86cd799439021",
      profile: activeDonorProfile("B+"),
      request: makeResponseRequest(),
    },
    {
      name: "request owner",
      viewerId: "507f1f77bcf86cd799439022",
      profile: activeDonorProfile("A+"),
      request: makeResponseRequest(),
    },
  ];

  for (const testCase of testCases) {
    stubViewerProfiles(
      testCase.profile ? { [testCase.viewerId]: testCase.profile } : {},
    );
    mock.method(DonationRequest, "findById", (async () =>
      testCase.request) as unknown as typeof DonationRequest.findById);
    let updateCalled = false;
    mock.method(DonationRequest, "findOneAndUpdate", (async () => {
      updateCalled = true;
      return testCase.request;
    }) as unknown as typeof DonationRequest.findOneAndUpdate);

    await assert.rejects(
      () =>
        submitEmergencyDonorResponse(
          {
            authUserId: testCase.viewerId,
            name: "User",
            email: "user@example.com",
          },
          donationId,
          { status: "accepted" },
        ),
      (error: unknown) => {
        assert.ok(error instanceof DonationRequestServiceError);
        assert.equal(error.statusCode, 403);
        return true;
      },
      testCase.name,
    );
    assert.equal(updateCalled, false, testCase.name);
  }
});

test("expired, canceled, and completed emergency requests do not accept responses", async () => {
  stubViewerProfiles({ "507f1f77bcf86cd799439021": activeDonorProfile() });

  for (const request of [
    makeResponseRequest({ expiresAt: new Date(Date.now() - 60 * 1000) }),
    makeResponseRequest({ status: "canceled" }),
    makeResponseRequest({ status: "done" }),
  ]) {
    mock.method(DonationRequest, "findById", (async () =>
      request) as unknown as typeof DonationRequest.findById);

    await assert.rejects(
      () =>
        submitEmergencyDonorResponse(
          { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
          donationId,
          { status: "accepted" },
        ),
      (error: unknown) => {
        assert.ok(error instanceof DonationRequestServiceError);
        assert.equal(error.statusCode, 400);
        return true;
      },
    );
  }
});




test("response status validation accepts only accepted or rejected", async () => {
  await assert.rejects(
    () =>
      submitEmergencyDonorResponse(
        { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
        donationId,
        { status: "maybe" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(
        error.fieldErrors?.status,
        "Select accept or reject.",
      );
      return true;
    },
  );
});

test("request owner can view safe donor responses", async () => {
  const now = new Date("2026-12-25T10:00:00.000Z");
  const request = makeResponseRequest({
    donorResponses: [
      { donorId: "507f1f77bcf86cd799439021", status: "accepted", respondedAt: now },
    ],
  });

  stubViewerProfiles({ "507f1f77bcf86cd799439022": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    request) as unknown as typeof DonationRequest.findById);
  stubResponseNames({ "507f1f77bcf86cd799439021": "Safe Donor" });
  mock.method(Profile, "find", ((filter: Record<string, unknown>) => {
    assert.deepEqual(filter, { authUserId: { $in: ["507f1f77bcf86cd799439021"] } });
    const query = {
      select: () => query,
      async lean() {
        return [
          {
            authUserId: "507f1f77bcf86cd799439021",
            avatar: "https://example.com/avatar.png",
            bloodGroup: "A+",
            district: "Bagerhat",
            upazila: "Bagerhat Sadar",
          },
        ];
      },
    };
    return query;
  }) as unknown as typeof Profile.find);

  const responses = await getEmergencyRequestResponses(
    {
      authUserId: "507f1f77bcf86cd799439022",
      name: "Requester",
      email: "requester@example.com",
    },
    donationId,
  );

  assert.equal(responses.length, 1);
  assert.equal(responses[0].name, "Safe Donor");
  assert.equal(responses[0].status, "accepted");
  assert.equal(responses[0].respondedAt, now.toISOString());
  assert.equal(responses[0].donorId, "507f1f77bcf86cd799439021");
  assert.equal(responses[0].email, undefined);
  assert.equal(responses[0].phone, undefined);
});

test("admins and volunteers can view donor responses", async () => {
  for (const role of ["admin", "volunteer"] as const) {
    stubViewerProfiles({
      [`${role}-1`]: { role, status: "active" },
    });
    mock.method(DonationRequest, "findById", (async () =>
      makeResponseRequest()) as unknown as typeof DonationRequest.findById);

    const responses = await getEmergencyRequestResponses(
      {
        authUserId: `${role}-1`,
        name: role,
        email: `${role}@example.com`,
      },
      donationId,
    );

    assert.deepEqual(responses, [], role);
  }
});

test("unauthorized users cannot view donor responses", async () => {
  stubViewerProfiles({ "507f1f77bcf86cd799439023": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest()) as unknown as typeof DonationRequest.findById);

  await assert.rejects(
    () =>
      getEmergencyRequestResponses(
        { authUserId: "507f1f77bcf86cd799439023", name: "Donor", email: "donor@example.com" },
        donationId,
      ),
    (error: unknown) => {
      assert.ok(error instanceof DonationRequestServiceError);
      assert.equal(error.statusCode, 403);
      return true;
    },
  );
});

test("matched donor can view their own match and saved response", async () => {
  const now = new Date("2026-12-25T10:00:00.000Z");
  stubViewerProfiles({ "507f1f77bcf86cd799439021": activeDonorProfile() });
  mock.method(DonationRequest, "findById", (async () =>
    makeResponseRequest({
      donorResponses: [
        { donorId: "507f1f77bcf86cd799439021", status: "accepted", respondedAt: now },
      ],
    })) as unknown as typeof DonationRequest.findById);
  stubResponseNames({ "507f1f77bcf86cd799439021": "Matched Donor" });

  const result = await getMyEmergencyMatch(
    { authUserId: "507f1f77bcf86cd799439021", name: "Donor", email: "donor@example.com" },
    donationId,
  );

  assert.equal(result.donor?.name, "Matched Donor");
  assert.equal(result.response?.status, "accepted");
  assert.equal(result.response?.respondedAt, now.toISOString());
});
