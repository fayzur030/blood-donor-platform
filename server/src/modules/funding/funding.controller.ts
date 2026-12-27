import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { authDatabase } from "../../config/database.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import type {
  FundingCancellationOutcome,
  FundingHistoryQuery,
} from "../../types/funding.types.js";
import {
  FundingServiceError,
  cancelFundingPayment,
  createFundingCheckout,
  getFundingCheckoutStatus,
  listAllFunding,
  listMyFunding,
  processStripeWebhook,
} from "./funding.service.js";
import type { FundingDocument } from "./funding.model.js";

const CANCELLATION_MESSAGES: Record<FundingCancellationOutcome, string> = {
  canceled: "Funding payment canceled successfully.",
  already_completed: "Payment has already completed and cannot be canceled.",
  already_expired: "The Checkout Session has already expired.",
};

function formatFundingHistory(
  funding: FundingDocument,
  funderName = funding.funderName,
) {
  return {
    id: funding._id.toString(),
    funderName,
    amount: funding.amount,
    currency: funding.currency,
    status: funding.status,
    createdAt: funding.createdAt?.toISOString(),
  };
}

async function loadFunderNames(fundings: FundingDocument[]) {
  const namesById = new Map<string, string>();
  const objectIds = fundings
    .map((funding) => funding.funderAuthUserId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  if (objectIds.length === 0) {
    return namesById;
  }

  const users = await authDatabase
    .collection("user")
    .find(
      { _id: { $in: objectIds } },
      { projection: { _id: 1, name: 1 } },
    )
    .toArray();

  for (const user of users) {
    if (typeof user.name === "string" && user.name.trim()) {
      namesById.set(user._id.toString(), user.name.trim());
    }
  }

  return namesById;
}

function sendFundingError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof FundingServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
}

export async function handleCreateFundingCheckout(
  req: Request,
  res: Response,
) {
  try {
    const funder = res.locals.authUser as AuthenticatedUser;
    const { funding, checkoutUrl } = await createFundingCheckout(
      funder,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "Funding checkout session created successfully.",
      data: {
        fundingId: funding._id.toString(),
        checkoutUrl,
        amount: funding.amount,
        currency: funding.currency,
        status: funding.status,
      },
    });
  } catch (error) {
    return sendFundingError(
      res,
      error,
      "Funding checkout session could not be created. Please try again.",
    );
  }
}

export async function handleGetFundingCheckoutStatus(
  req: Request,
  res: Response,
) {
  try {
    const funder = res.locals.authUser as AuthenticatedUser;
    const funding = await getFundingCheckoutStatus(
      funder,
      req.query.session_id,
    );

    return res.status(200).json({
      success: true,
      data: {
        fundingId: funding._id.toString(),
        amount: funding.amount,
        currency: funding.currency,
        status: funding.status,
      },
    });
  } catch (error) {
    return sendFundingError(
      res,
      error,
      "Funding payment status could not be verified. Please try again.",
    );
  }
}

export async function handleCancelFunding(req: Request, res: Response) {
  try {
    const funder = res.locals.authUser as AuthenticatedUser;
    const result = await cancelFundingPayment(funder, req.params.fundingId);

    return res.status(200).json({
      success: true,
      message: CANCELLATION_MESSAGES[result.outcome],
      data: {
        fundingId: result.funding._id.toString(),
        outcome: result.outcome,
        status: result.funding.status,
      },
    });
  } catch (error) {
    return sendFundingError(
      res,
      error,
      "Funding payment could not be canceled. Please try again.",
    );
  }
}

export async function handleListMyFunding(req: Request, res: Response) {
  try {
    const funder = res.locals.authUser as AuthenticatedUser;
    const result = await listMyFunding(
      funder,
      req.query as FundingHistoryQuery,
    );

    return res.status(200).json({
      success: true,
      data: {
        fundings: result.fundings.map((funding) =>
          formatFundingHistory(funding),
        ),
        pagination: result.pagination,
      },
    });
  } catch (error) {
    return sendFundingError(
      res,
      error,
      "Funding history could not be loaded. Please try again.",
    );
  }
}

export async function handleListAllFunding(req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const result = await listAllFunding(
      viewer,
      req.query as FundingHistoryQuery,
    );

    let namesById = new Map<string, string>();
    try {
      namesById = await loadFunderNames(result.fundings);
    } catch {
      // Keep the stored funder names if user lookup is unavailable.
    }

    return res.status(200).json({
      success: true,
      data: {
        fundings: result.fundings.map((funding) =>
          formatFundingHistory(
            funding,
            namesById.get(funding.funderAuthUserId) || funding.funderName,
          ),
        ),
        pagination: result.pagination,
      },
    });
  } catch (error) {
    return sendFundingError(
      res,
      error,
      "Funding history could not be loaded. Please try again.",
    );
  }
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const rawBody = req.body;
  const signature = req.get("stripe-signature");

  if (!signature || !Buffer.isBuffer(rawBody)) {
    return res.status(400).json({
      success: false,
      message: "Invalid Stripe webhook payload or signature.",
    });
  }

  try {
    await processStripeWebhook(rawBody, signature);

    return res.status(200).json({
      success: true,
      message: "Stripe webhook received.",
    });
  } catch (error) {
    return sendFundingError(
      res,
      error,
      "Stripe webhook could not be processed.",
    );
  }
}
