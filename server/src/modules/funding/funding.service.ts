import { isValidObjectId } from "mongoose";
import type Stripe from "stripe";

import { env } from "../../config/env.js";
import { stripe } from "../../config/stripe.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { Profile } from "../users/profile.model.js";
import {
  FUNDING_CURRENCY,
  FUNDING_STATUSES,
  MIN_FUNDING_AMOUNT,
  Funding,
  type FundingDocument,
  type FundingStatus,
} from "./funding.model.js";

const BDT_MINOR_UNIT_FACTOR = 100;

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

type FieldErrors = Record<string, string>;

export type FundingHistoryQuery = {
  status?: unknown;
  page?: unknown;
  limit?: unknown;
};

export type FundingHistoryResult = {
  fundings: FundingDocument[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export async function getTotalCompletedFunding(): Promise<number> {
  const [result] = await Funding.aggregate<{ _id: null; total: number }>([
    { $match: { status: "completed" } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  const total = result?.total ?? 0;
  return Math.round(total * 100) / 100;
}

export class FundingServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "FundingServiceError";
  }
}

export type FundingCheckoutResult = {
  funding: FundingDocument;
  checkoutUrl: string;
};

export type FundingCancellationOutcome =
  | "canceled"
  | "already_completed"
  | "already_expired";

export type FundingCancellationResult = {
  outcome: FundingCancellationOutcome;
  funding: FundingDocument;
};

function parseCheckoutSessionId(sessionId: unknown): string {
  if (typeof sessionId !== "string" || sessionId.trim().length === 0) {
    throw new FundingServiceError(
      "A valid Stripe Checkout Session is required.",
      400,
    );
  }

  return sessionId.trim();
}

async function assertActiveFundingRole(
  authUserId: string,
  action: "create" | "cancel" | "verify",
) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new FundingServiceError(
      "Your profile could not be found.",
      403,
    );
  }

  if (profile.status !== "active") {
    const blockedMessages = {
      create: "Your account is blocked and cannot create funding payments.",
      cancel: "Your account is blocked and cannot cancel funding payments.",
      verify: "Your account is blocked and cannot verify funding payments.",
    };

    throw new FundingServiceError(blockedMessages[action], 403);
  }

  if (
    profile.role !== "admin" &&
    profile.role !== "donor" &&
    profile.role !== "volunteer"
  ) {
    const roleMessages = {
      create: "Your role cannot create funding payments.",
      cancel: "Your role cannot cancel funding payments.",
      verify: "Your role cannot verify funding payments.",
    };

    throw new FundingServiceError(roleMessages[action], 403);
  }
}

function parseFundingId(fundingId: unknown): string {
  if (typeof fundingId !== "string" || !isValidObjectId(fundingId)) {
    throw new FundingServiceError("Funding record not found.", 404);
  }

  return fundingId;
}

function parsePositiveInteger(
  value: unknown,
  field: string,
  fallback: number,
  max?: number,
): number {
  if (value === undefined) return fallback;

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new FundingServiceError(
      "Please correct the highlighted fields.",
      400,
      { [field]: `Enter a valid ${field}.` },
    );
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1 || (max && parsed > max)) {
    throw new FundingServiceError(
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

function parseFundingHistoryQuery(query: FundingHistoryQuery) {
  const statusValue = query.status;
  let status: FundingStatus | undefined;

  if (statusValue !== undefined && statusValue !== "" && statusValue !== "all") {
    if (
      typeof statusValue !== "string" ||
      !FUNDING_STATUSES.includes(statusValue as FundingStatus)
    ) {
      throw new FundingServiceError(
        "Please correct the highlighted fields.",
        400,
        { status: "Select a valid payment status." },
      );
    }

    status = statusValue as FundingStatus;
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

async function assertActiveFundingViewer(
  authUserId: string,
  access: "own" | "all",
) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new FundingServiceError(
      "Your profile could not be found.",
      403,
    );
  }

  if (profile.status !== "active") {
    throw new FundingServiceError(
      access === "own"
        ? "Your account is blocked and cannot view funding history."
        : "Your account is blocked and cannot view all funding history.",
      403,
    );
  }

  const canViewOwn =
    profile.role === "admin" ||
    profile.role === "donor" ||
    profile.role === "volunteer";

  if ((access === "own" && !canViewOwn) || (access === "all" && profile.role !== "admin")) {
    throw new FundingServiceError(
      access === "own"
        ? "Your role cannot view funding history."
        : "Only admins can view all funding history.",
      403,
    );
  }
}

async function listFundingRecords(
  filter: Record<string, unknown>,
  query: FundingHistoryQuery,
): Promise<FundingHistoryResult> {
  const { status, page, limit } = parseFundingHistoryQuery(query);

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [fundings, total] = await Promise.all([
    Funding.find(filter)
      .select("funderName amount currency status createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Funding.countDocuments(filter),
  ]);

  return {
    fundings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listMyFunding(
  funder: AuthenticatedUser,
  query: FundingHistoryQuery = {},
): Promise<FundingHistoryResult> {
  await assertActiveFundingViewer(funder.authUserId, "own");

  return listFundingRecords(
    { funderAuthUserId: funder.authUserId },
    query,
  );
}

export async function listAllFunding(
  viewer: AuthenticatedUser,
  query: FundingHistoryQuery = {},
): Promise<FundingHistoryResult> {
  await assertActiveFundingViewer(viewer.authUserId, "all");

  return listFundingRecords({}, query);
}

function validateFundingAmount(body: unknown): number {
  const amount =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).amount
      : undefined;

  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new FundingServiceError(
      "Please correct the highlighted fields.",
      400,
      { amount: "Enter a valid funding amount." },
    );
  }

  if (amount < MIN_FUNDING_AMOUNT) {
    throw new FundingServiceError(
      "Please correct the highlighted fields.",
      400,
      { amount: "Funding amount must be at least ৳50." },
    );
  }

  const stripeAmount = Math.round(amount * BDT_MINOR_UNIT_FACTOR);

  if (
    !Number.isSafeInteger(stripeAmount) ||
    Number(amount.toFixed(2)) !== amount
  ) {
    throw new FundingServiceError(
      "Please correct the highlighted fields.",
      400,
      { amount: "Enter a valid BDT amount with up to 2 decimal places." },
    );
  }

  return amount;
}

export async function createFundingCheckout(
  funder: AuthenticatedUser,
  body: unknown,
): Promise<FundingCheckoutResult> {
  await assertActiveFundingRole(funder.authUserId, "create");

  const amount = validateFundingAmount(body);
  const stripeAmount = Math.round(amount * BDT_MINOR_UNIT_FACTOR);
  const successUrl = `${env.clientUrl}/dashboard/funding/success?session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${env.clientUrl}/dashboard/funding/canceled`;

  const session = await stripe.checkout.sessions
    .create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: FUNDING_CURRENCY,
            product_data: {
              name: "RoktoBondhu Funding",
            },
            unit_amount: stripeAmount,
          },
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
    })
    .catch(() => {
      throw new FundingServiceError(
        "A checkout session could not be created. Please try again.",
        502,
      );
    });

  if (!session.url) {
    throw new FundingServiceError(
      "A checkout session could not be created. Please try again.",
      502,
    );
  }

  const funding = await Funding.create({
    funderAuthUserId: funder.authUserId,
    funderName: funder.name,
    amount,
    currency: FUNDING_CURRENCY,
    status: "pending",
    stripeCheckoutSessionId: session.id,
  });

  return {
    funding,
    checkoutUrl: session.url,
  };
}

function getPaymentIntentId(session: Stripe.Checkout.Session) {
  if (typeof session.payment_intent === "string") {
    return session.payment_intent;
  }

  if (session.payment_intent && typeof session.payment_intent === "object") {
    return session.payment_intent.id;
  }

  return undefined;
}

function sessionMatchesFunding(
  session: Stripe.Checkout.Session,
  funding: FundingDocument,
) {
  const expectedStripeAmount = Math.round(
    funding.amount * BDT_MINOR_UNIT_FACTOR,
  );

  return (
    funding.stripeCheckoutSessionId === session.id &&
    funding.currency === session.currency &&
    expectedStripeAmount === session.amount_total
  );
}

async function markFundingCompleted(
  session: Stripe.Checkout.Session,
  funding: FundingDocument,
) {
  const paymentIntentId = getPaymentIntentId(session);
  const update: { status: "completed"; stripePaymentIntentId?: string } = {
    status: "completed",
  };

  if (paymentIntentId) {
    update.stripePaymentIntentId = paymentIntentId;
  }

  return Funding.findOneAndUpdate(
    {
      stripeCheckoutSessionId: funding.stripeCheckoutSessionId,
      status: { $ne: "completed" },
    },
    { $set: update },
    { new: true, runValidators: true },
  );
}

async function reloadFunding(funding: FundingDocument) {
  return (
    (await Funding.findOne({
      stripeCheckoutSessionId: funding.stripeCheckoutSessionId,
    })) ?? funding
  );
}

async function retrieveFundingSession(funding: FundingDocument) {
  try {
    const session = await stripe.checkout.sessions.retrieve(
      funding.stripeCheckoutSessionId,
    );

    if (!sessionMatchesFunding(session, funding)) {
      throw new FundingServiceError(
        "The Stripe Checkout Session details could not be verified.",
        409,
      );
    }

    return session;
  } catch (error) {
    if (error instanceof FundingServiceError) {
      throw error;
    }

    throw new FundingServiceError(
      "The Stripe Checkout Session could not be retrieved. Please try again.",
      502,
    );
  }
}

export async function getFundingCheckoutStatus(
  funder: AuthenticatedUser,
  sessionId: unknown,
): Promise<FundingDocument> {
  await assertActiveFundingRole(funder.authUserId, "verify");

  const checkoutSessionId = parseCheckoutSessionId(sessionId);
  const funding = await Funding.findOne({
    stripeCheckoutSessionId: checkoutSessionId,
    funderAuthUserId: funder.authUserId,
  });

  if (!funding) {
    throw new FundingServiceError("Funding record not found.", 404);
  }

  const session = await retrieveFundingSession(funding);

  if (session.payment_status === "paid") {
    return (
      (await markFundingCompleted(session, funding)) ??
      (await reloadFunding(funding))
    );
  }

  if (funding.status === "completed") {
    return funding;
  }

  if (funding.status === "failed" || funding.status === "canceled") {
    return funding;
  }

  if (session.status === "expired") {
    const updated = await Funding.findOneAndUpdate(
      {
        stripeCheckoutSessionId: funding.stripeCheckoutSessionId,
        status: "pending",
      },
      { $set: { status: "canceled" } },
      { new: true, runValidators: true },
    );

    return updated ?? (await reloadFunding(funding));
  }

  if (session.status === "open" || session.status === "complete") {
    return funding;
  }

  throw new FundingServiceError(
    "The Stripe Checkout Session is in an unsupported state.",
    502,
  );
}

export async function processStripeWebhook(
  rawBody: Buffer,
  signature: string,
): Promise<void> {
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.stripeWebhookSecret,
    );
  } catch {
    throw new FundingServiceError("Invalid Stripe webhook signature.", 400);
  }

  let session: Stripe.Checkout.Session;
  let targetStatus: FundingStatus;

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;

      if (checkoutSession.payment_status !== "paid") {
        return;
      }

      session = checkoutSession;
      targetStatus = "completed";
      break;
    }
    case "checkout.session.async_payment_failed": {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;

      if (checkoutSession.payment_status === "paid") {
        return;
      }

      session = checkoutSession;
      targetStatus = "failed";
      break;
    }
    case "checkout.session.expired": {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;

      if (checkoutSession.payment_status === "paid") {
        return;
      }

      session = checkoutSession;
      targetStatus = "canceled";
      break;
    }
    default:
      return;
  }

  if (typeof session.id !== "string" || session.id.length === 0) {
    return;
  }

  const funding = await Funding.findOne({
    stripeCheckoutSessionId: session.id,
  });

  if (!funding || !sessionMatchesFunding(session, funding)) {
    return;
  }

  if (targetStatus === "completed") {
    await markFundingCompleted(session, funding);
    return;
  }

  const paymentIntentId = getPaymentIntentId(session);
  const update: { status: FundingStatus; stripePaymentIntentId?: string } = {
    status: targetStatus,
  };

  if (paymentIntentId) {
    update.stripePaymentIntentId = paymentIntentId;
  }

  await Funding.findOneAndUpdate(
    {
      stripeCheckoutSessionId: session.id,
      status: "pending",
    },
    { $set: update },
    { runValidators: true },
  );
}

async function reconcileCompletedFundingSession(
  session: Stripe.Checkout.Session,
  funding: FundingDocument,
): Promise<FundingCancellationResult> {
  const updated = await markFundingCompleted(session, funding);

  return {
    outcome: "already_completed",
    funding: updated ?? (await reloadFunding(funding)),
  };
}

async function reconcileExpiredFundingSession(
  funding: FundingDocument,
): Promise<FundingCancellationResult> {
  const updated = await Funding.findOneAndUpdate(
    {
      stripeCheckoutSessionId: funding.stripeCheckoutSessionId,
      status: "pending",
    },
    { $set: { status: "canceled" } },
    { new: true, runValidators: true },
  );

  if (updated) {
    return { outcome: "already_expired", funding: updated };
  }

  const latest = await reloadFunding(funding);

  if (latest.status === "completed") {
    return { outcome: "already_completed", funding: latest };
  }

  if (latest.status === "failed") {
    throw new FundingServiceError(
      "Failed funding payments cannot be canceled.",
      409,
    );
  }

  return { outcome: "already_expired", funding: latest };
}

async function cancelOpenFundingSession(
  funding: FundingDocument,
): Promise<FundingCancellationResult> {
  let expiredSession: Stripe.Checkout.Session;

  try {
    expiredSession = await stripe.checkout.sessions.expire(
      funding.stripeCheckoutSessionId,
    );
  } catch {
    const refreshedSession = await retrieveFundingSession(funding);

    if (refreshedSession.status === "complete") {
      if (refreshedSession.payment_status === "paid") {
        return reconcileCompletedFundingSession(refreshedSession, funding);
      }

      throw new FundingServiceError(
        "The Checkout Session is complete and its payment is still processing, so it cannot be canceled.",
        409,
      );
    }

    if (refreshedSession.status === "expired") {
      if (refreshedSession.payment_status === "paid") {
        return reconcileCompletedFundingSession(refreshedSession, funding);
      }

      return reconcileExpiredFundingSession(funding);
    }

    throw new FundingServiceError(
      "The Stripe Checkout Session could not be canceled. Please try again.",
      502,
    );
  }

  if (
    expiredSession.status !== "expired" ||
    expiredSession.payment_status === "paid"
  ) {
    throw new FundingServiceError(
      "Stripe did not confirm the Checkout Session expiration.",
      502,
    );
  }

  const updated = await Funding.findOneAndUpdate(
    {
      stripeCheckoutSessionId: funding.stripeCheckoutSessionId,
      status: "pending",
    },
    { $set: { status: "canceled" } },
    { new: true, runValidators: true },
  );

  if (updated) {
    return { outcome: "canceled", funding: updated };
  }

  const latest = await reloadFunding(funding);

  if (latest.status === "completed") {
    return { outcome: "already_completed", funding: latest };
  }

  if (latest.status === "failed") {
    throw new FundingServiceError(
      "Failed funding payments cannot be canceled.",
      409,
    );
  }

  return { outcome: "canceled", funding: latest };
}

export async function cancelFundingPayment(
  funder: AuthenticatedUser,
  fundingId: unknown,
): Promise<FundingCancellationResult> {
  await assertActiveFundingRole(funder.authUserId, "cancel");

  const id = parseFundingId(fundingId);
  const funding = await Funding.findById(id);

  if (!funding) {
    throw new FundingServiceError("Funding record not found.", 404);
  }

  if (funding.funderAuthUserId !== funder.authUserId) {
    throw new FundingServiceError(
      "You can only cancel your own funding payments.",
      403,
    );
  }

  if (funding.status === "completed") {
    return { outcome: "already_completed", funding };
  }

  const session = await retrieveFundingSession(funding);

  switch (session.status) {
    case "open":
      return cancelOpenFundingSession(funding);
    case "complete":
      if (session.payment_status === "paid") {
        return reconcileCompletedFundingSession(session, funding);
      }

      throw new FundingServiceError(
        "The Checkout Session is complete and its payment is still processing, so it cannot be canceled.",
        409,
      );
    case "expired":
      if (session.payment_status === "paid") {
        return reconcileCompletedFundingSession(session, funding);
      }

      return reconcileExpiredFundingSession(funding);
    default:
      throw new FundingServiceError(
        "The Stripe Checkout Session is in an unsupported state.",
        502,
      );
  }
}
