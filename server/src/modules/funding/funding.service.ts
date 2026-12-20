import type Stripe from "stripe";

import { env } from "../../config/env.js";
import { stripe } from "../../config/stripe.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { Profile } from "../users/profile.model.js";
import {
  FUNDING_CURRENCY,
  MIN_FUNDING_AMOUNT,
  Funding,
  type FundingDocument,
  type FundingStatus,
} from "./funding.model.js";

const BDT_MINOR_UNIT_FACTOR = 100;

type FieldErrors = Record<string, string>;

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

async function assertActiveDonor(authUserId: string) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new FundingServiceError(
      "Your donor profile could not be found.",
      403,
    );
  }

  if (profile.status !== "active") {
    throw new FundingServiceError(
      "Your account is blocked and cannot create funding payments.",
      403,
    );
  }

  if (profile.role !== "donor") {
    throw new FundingServiceError(
      "Only donors can create funding payments.",
      403,
    );
  }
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
  await assertActiveDonor(funder.authUserId);

  const amount = validateFundingAmount(body);
  const stripeAmount = Math.round(amount * BDT_MINOR_UNIT_FACTOR);
  const fundingPageUrl = `${env.clientUrl}/funding`;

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
      success_url: `${fundingPageUrl}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${fundingPageUrl}?checkout=canceled`,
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

  if (!funding) {
    return;
  }

  const expectedStripeAmount = Math.round(
    funding.amount * BDT_MINOR_UNIT_FACTOR,
  );

  if (
    funding.stripeCheckoutSessionId !== session.id ||
    funding.currency !== session.currency ||
    expectedStripeAmount !== session.amount_total
  ) {
    return;
  }

  const paymentIntentId = getPaymentIntentId(session);
  const update: { status: FundingStatus; stripePaymentIntentId?: string } = {
    status: targetStatus,
  };

  if (paymentIntentId) {
    update.stripePaymentIntentId = paymentIntentId;
  }

  if (targetStatus === "completed") {
    await Funding.findOneAndUpdate(
      {
        stripeCheckoutSessionId: session.id,
        status: { $ne: "completed" },
      },
      { $set: update },
      { runValidators: true },
    );
    return;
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
