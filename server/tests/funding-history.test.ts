import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import type { Request, Response } from "express";

import { authDatabase } from "../src/config/database.js";

let allFundings: Array<Record<string, unknown>> = [];

mock.module("../src/modules/funding/funding.service.js", {
  namedExports: {
    FundingServiceError: class FundingServiceError extends Error {},
    cancelFundingPayment: async () => ({ outcome: "canceled" }),
    createFundingCheckout: async () => ({ funding: {}, checkoutUrl: "" }),
    getFundingCheckoutStatus: async () => ({}),
    listAllFunding: async () => ({
      fundings: allFundings,
      pagination: {
        page: 1,
        limit: 10,
        total: allFundings.length,
        totalPages: 1,
      },
    }),
    listMyFunding: async () => ({
      fundings: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    }),
    processStripeWebhook: async () => undefined,
  },
});

const { handleListAllFunding } = await import(
  "../src/modules/funding/funding.controller.js"
);

function createFunding(index: number, authUserId: string, funderName: string) {
  return {
    _id: { toString: () => `funding-${index}` },
    funderAuthUserId: authUserId,
    funderName,
    amount: 100 + index,
    currency: "bdt",
    status: "completed",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  };
}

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

function getFunderNames(res: { body: unknown }) {
  const body = res.body as {
    data: { fundings: Array<{ funderName: string }> };
  };
  return body.data.fundings.map((funding) => funding.funderName);
}

afterEach(() => {
  mock.restoreAll();
});

test("admin funding history uses user names with safe fallbacks", async () => {
  const firstId = "507f1f77bcf86cd799439011";
  const secondId = "507f1f77bcf86cd799439012";
  const thirdId = "507f1f77bcf86cd799439013";
  allFundings = [
    createFunding(1, firstId, ""),
    createFunding(2, secondId, "Stored Funder"),
    createFunding(3, thirdId, ""),
  ];

  let capturedIds: string[] | undefined;
  mock.method(authDatabase, "collection", ((name: string) => {
    assert.equal(name, "user");

    return {
      find: (filter: { _id: { $in: Array<{ toString(): string }> } }) => {
        capturedIds = filter._id.$in.map((id) => id.toString());

        return {
          toArray: async () => [
            {
              _id: { toString: () => firstId },
              name: "  Current Funder  ",
            },
            {
              _id: { toString: () => secondId },
              name: "",
            },
          ],
        };
      },
    };
  }) as unknown as typeof authDatabase.collection);

  const res = createMockResponse();

  await handleListAllFunding(
    { query: {} } as unknown as Request,
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(getFunderNames(res), [
    "Current Funder",
    "Stored Funder",
    "",
  ]);
  assert.deepEqual(capturedIds, [firstId, secondId, thirdId]);
});

test("admin funding history keeps stored names when user lookup fails", async () => {
  const authUserId = "507f1f77bcf86cd799439011";
  allFundings = [createFunding(1, authUserId, "Stored Funder")];

  mock.method(authDatabase, "collection", (() => {
    throw new Error("User lookup is unavailable.");
  }) as unknown as typeof authDatabase.collection);

  const res = createMockResponse();

  await handleListAllFunding(
    { query: {} } as unknown as Request,
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(getFunderNames(res), ["Stored Funder"]);
});
