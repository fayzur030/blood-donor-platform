import type { FundingDocument } from "../modules/funding/funding.model.js";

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
