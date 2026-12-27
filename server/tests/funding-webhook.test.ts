import assert from "node:assert/strict";
import { afterEach, test, mock } from "node:test";

import { stripe } from "../src/config/stripe.js";
import { Profile } from "../src/modules/users/profile.model.js";
import { Funding } from "../src/modules/funding/funding.model.js";
import {
  FundingServiceError,
  cancelFundingPayment,
  createFundingCheckout,
  getFundingCheckoutStatus,
  listAllFunding,
  listMyFunding,
  processStripeWebhook,
} from "../src/modules/funding/funding.service.js";

const funder = {
  authUserId: "donor-user-1",
  name: "Test Donor",
  email: "donor@example.com",
};

const fundingId = "507f1f77bcf86cd799439011";

function createFunding(overrides: Record<string, unknown> = {}) {
  return {
    _id: fundingId,
    funderAuthUserId: funder.authUserId,
    funderName: funder.name,
    amount: 350,
    currency: "bdt",
    status: "pending",
    stripeCheckoutSessionId: "cs_test_123",
    ...overrides,
  };
}

function createSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_test_123",
    currency: "bdt",
    amount_total: 35000,
    payment_status: "unpaid",
    status: "open",
    ...overrides,
  };
}

function stubProfile(profile: unknown) {
  mock.method(
    Profile,
    "findOne",
    (async () => profile) as unknown as typeof Profile.findOne,
  );
}

function mockWebhookEvent(event: unknown) {
  mock.method(stripe.webhooks, "constructEvent", (() =>
    event) as unknown as typeof stripe.webhooks.constructEvent);
}

afterEach(() => {
  mock.restoreAll();
});

test("only admins can list all funding history", async () => {
  stubProfile({ role: "donor", status: "active" });

  await assert.rejects(
    () => listAllFunding(funder),
    (error: unknown) => {
      assert.ok(error instanceof FundingServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "Only admins can view all funding history.");
      return true;
    },
  );
});

test("blocked users can view their funding history", async () => {
  stubProfile({ role: "donor", status: "blocked" });
  const records = [createFunding({ status: "completed" })];

  mock.method(Funding, "find", (() => ({
    select: () => ({
      sort: () => ({
        skip: () => ({
          limit: async () => records,
        }),
      }),
    }),
  })) as unknown as typeof Funding.find);
  mock.method(Funding, "countDocuments", (async () =>
    records.length) as unknown as typeof Funding.countDocuments);

  const result = await listMyFunding(funder);

  assert.equal(result.fundings.length, 1);
  assert.equal(result.pagination.total, 1);
});

test("blocked users cannot create, verify, or cancel funding payments", async () => {
  stubProfile({ role: "donor", status: "blocked" });

  for (const action of [
    () => createFundingCheckout(funder, { amount: 350 }),
    () => getFundingCheckoutStatus(funder, "cs_test_123"),
    () => cancelFundingPayment(funder, fundingId),
  ]) {
    await assert.rejects(
      action,
      (error: unknown) => {
        assert.ok(error instanceof FundingServiceError);
        assert.equal(error.statusCode, 403);
        return true;
      },
    );
  }
});

test("blocked admins cannot list all funding history", async () => {
  stubProfile({ role: "admin", status: "blocked" });

  await assert.rejects(
    () => listAllFunding(funder),
    (error: unknown) => {
      assert.ok(error instanceof FundingServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(
        error.message,
        "Your account is blocked and cannot view all funding history.",
      );
      return true;
    },
  );
});

test("funding checkout rejects amounts below the minimum", async () => {
  stubProfile({ role: "donor", status: "active" });

  await assert.rejects(
    () => createFundingCheckout(funder, { amount: 10 }),
    (error: unknown) => {
      assert.ok(error instanceof FundingServiceError);
      assert.equal(error.statusCode, 400);
      assert.match(error.fieldErrors?.amount ?? "", /50/);
      return true;
    },
  );
});

test("users cannot cancel another user's funding payment", async () => {
  stubProfile({ role: "donor", status: "active" });
  mock.method(Funding, "findById", (async () =>
    createFunding({
      funderAuthUserId: "another-user",
    })) as unknown as typeof Funding.findById);

  await assert.rejects(
    () => cancelFundingPayment(funder, fundingId),
    (error: unknown) => {
      assert.ok(error instanceof FundingServiceError);
      assert.equal(error.statusCode, 403);
      assert.equal(error.message, "You can only cancel your own funding payments.");
      return true;
    },
  );
});

test("a pending funding payment is canceled when Stripe expires the session", async () => {
  const funding = createFunding();
  stubProfile({ role: "donor", status: "active" });
  mock.method(Funding, "findById", (async () =>
    funding) as unknown as typeof Funding.findById);
  mock.method(stripe.checkout.sessions, "retrieve", (async () =>
    createSession()) as unknown as typeof stripe.checkout.sessions.retrieve);
  mock.method(stripe.checkout.sessions, "expire", (async () =>
    createSession({
      status: "expired",
      payment_status: "unpaid",
    })) as unknown as typeof stripe.checkout.sessions.expire);

  let capturedFilter: unknown;
  let capturedUpdate: unknown;
  mock.method(Funding, "findOneAndUpdate", (async (
    filter: unknown,
    update: unknown,
  ) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return { ...funding, status: "canceled" };
  }) as unknown as typeof Funding.findOneAndUpdate);

  const result = await cancelFundingPayment(funder, fundingId);

  assert.equal(result.outcome, "canceled");
  assert.equal(result.funding.status, "canceled");
  assert.deepEqual(capturedFilter, {
    stripeCheckoutSessionId: funding.stripeCheckoutSessionId,
    status: "pending",
  });
  assert.deepEqual(capturedUpdate, { $set: { status: "canceled" } });
});

test("complete funding sessions with unpaid processing cannot be canceled", async () => {
  const funding = createFunding();
  stubProfile({ role: "donor", status: "active" });
  mock.method(Funding, "findById", (async () =>
    funding) as unknown as typeof Funding.findById);
  mock.method(stripe.checkout.sessions, "retrieve", (async () =>
    createSession({
      status: "complete",
      payment_status: "unpaid",
    })) as unknown as typeof stripe.checkout.sessions.retrieve);

  await assert.rejects(
    () => cancelFundingPayment(funder, fundingId),
    (error: unknown) => {
      assert.ok(error instanceof FundingServiceError);
      assert.equal(error.statusCode, 409);
      assert.equal(
        error.message,
        "The Checkout Session is complete and its payment is still processing, so it cannot be canceled.",
      );
      return true;
    },
  );
});

test("completed funding returns already_completed without calling Stripe", async () => {
  const funding = createFunding({ status: "completed" });
  stubProfile({ role: "donor", status: "active" });
  mock.method(Funding, "findById", (async () =>
    funding) as unknown as typeof Funding.findById);

  let stripeCalls = 0;
  mock.method(stripe.checkout.sessions, "retrieve", (async () => {
    stripeCalls += 1;
    return createSession();
  }) as unknown as typeof stripe.checkout.sessions.retrieve);

  const result = await cancelFundingPayment(funder, fundingId);

  assert.equal(result.outcome, "already_completed");
  assert.equal(stripeCalls, 0);
});

test("webhooks reject an invalid Stripe signature", async () => {
  mock.method(stripe.webhooks, "constructEvent", (() => {
    throw new Error("Invalid signature");
  }) as unknown as typeof stripe.webhooks.constructEvent);

  await assert.rejects(
    () => processStripeWebhook(Buffer.from("{}"), "invalid-signature"),
    (error: unknown) => {
      assert.ok(error instanceof FundingServiceError);
      assert.equal(error.statusCode, 400);
      assert.equal(error.message, "Invalid Stripe webhook signature.");
      return true;
    },
  );
});

test("a paid completed checkout marks funding as completed", async () => {
  const funding = createFunding();
  const session = createSession({
    payment_status: "paid",
    status: "complete",
    payment_intent: "pi_test_123",
  });

  mockWebhookEvent({
    type: "checkout.session.completed",
    data: { object: session },
  });
  mock.method(Funding, "findOne", (async () =>
    funding) as unknown as typeof Funding.findOne);

  let capturedFilter: unknown;
  let capturedUpdate: unknown;
  mock.method(Funding, "findOneAndUpdate", (async (
    filter: unknown,
    update: unknown,
  ) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return { ...funding, status: "completed" };
  }) as unknown as typeof Funding.findOneAndUpdate);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");

  assert.deepEqual(capturedFilter, {
    stripeCheckoutSessionId: session.id,
    status: { $ne: "completed" },
  });
  assert.deepEqual(capturedUpdate, {
    $set: {
      status: "completed",
      stripePaymentIntentId: "pi_test_123",
    },
  });
});

test("an unpaid completed checkout is ignored", async () => {
  mockWebhookEvent({
    type: "checkout.session.completed",
    data: {
      object: createSession({
        payment_status: "unpaid",
        status: "complete",
      }),
    },
  });

  let lookups = 0;
  mock.method(Funding, "findOne", (async () => {
    lookups += 1;
    return null;
  }) as unknown as typeof Funding.findOne);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");

  assert.equal(lookups, 0);
});

test("a failed async payment marks funding as failed", async () => {
  const funding = createFunding();
  const session = createSession({
    payment_status: "unpaid",
    status: "complete",
    payment_intent: { id: "pi_failed_123" },
  });

  mockWebhookEvent({
    type: "checkout.session.async_payment_failed",
    data: { object: session },
  });
  mock.method(Funding, "findOne", (async () =>
    funding) as unknown as typeof Funding.findOne);

  let capturedUpdate: unknown;
  mock.method(Funding, "findOneAndUpdate", (async (
    _filter: unknown,
    update: unknown,
  ) => {
    capturedUpdate = update;
    return funding;
  }) as unknown as typeof Funding.findOneAndUpdate);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");

  assert.deepEqual(capturedUpdate, {
    $set: {
      status: "failed",
      stripePaymentIntentId: "pi_failed_123",
    },
  });
});

test("an expired unpaid checkout marks funding as canceled", async () => {
  const funding = createFunding();
  const session = createSession({
    payment_status: "unpaid",
    status: "expired",
  });

  mockWebhookEvent({
    type: "checkout.session.expired",
    data: { object: session },
  });
  mock.method(Funding, "findOne", (async () =>
    funding) as unknown as typeof Funding.findOne);

  let capturedUpdate: unknown;
  mock.method(Funding, "findOneAndUpdate", (async (
    _filter: unknown,
    update: unknown,
  ) => {
    capturedUpdate = update;
    return { ...funding, status: "canceled" };
  }) as unknown as typeof Funding.findOneAndUpdate);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");

  assert.deepEqual(capturedUpdate, {
    $set: { status: "canceled" },
  });
});

test("a paid expired checkout and mismatched sessions are ignored", async () => {
  mockWebhookEvent({
    type: "checkout.session.expired",
    data: {
      object: createSession({
        payment_status: "paid",
        status: "expired",
      }),
    },
  });

  let lookups = 0;
  mock.method(Funding, "findOne", (async () => {
    lookups += 1;
    return null;
  }) as unknown as typeof Funding.findOne);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");
  assert.equal(lookups, 0);

  mockWebhookEvent({
    type: "checkout.session.expired",
    data: {
      object: createSession({
        payment_status: "unpaid",
        status: "expired",
        amount_total: 999,
      }),
    },
  });

  mock.method(Funding, "findOne", (async () =>
    createFunding()) as unknown as typeof Funding.findOne);

  let updates = 0;
  mock.method(Funding, "findOneAndUpdate", (async () => {
    updates += 1;
    return createFunding();
  }) as unknown as typeof Funding.findOneAndUpdate);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");
  assert.equal(updates, 0);
});

test("unsupported webhook events are ignored", async () => {
  mockWebhookEvent({
    type: "checkout.session.async_payment_succeeded_ignored",
    data: { object: createSession() },
  });

  let lookups = 0;
  mock.method(Funding, "findOne", (async () => {
    lookups += 1;
    return null;
  }) as unknown as typeof Funding.findOne);

  await processStripeWebhook(Buffer.from("{}"), "valid-signature");

  assert.equal(lookups, 0);
});
