import { ObjectId } from "mongodb";
import { isValidObjectId } from "mongoose";

import { authDatabase } from "../../config/database.js";
import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { parsePositiveIntegerValue } from "../../utils/pagination.js";
import type {
  AdminReportRecord,
  ReportInput,
  ReportPage,
  ReportQuery,
} from "../../types/report.types.js";
import { DonationRequest } from "../donations/donation.model.js";
import { Profile } from "../users/profile.model.js";
import {
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  Report,
  type ReportDocument,
  type ReportReason,
  type ReportStatus,
  type ReportTargetType,
} from "./report.model.js";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const ALLOWED_STATUS_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  pending: ["reviewed", "resolved", "dismissed"],
  reviewed: ["resolved", "dismissed"],
  resolved: ["reviewed"],
  dismissed: ["reviewed"],
};

export class ReportServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ReportServiceError";
  }
}

function parsePositiveInteger(
  value: unknown,
  field: string,
  fallback: number,
  max?: number,
): number {
  const result = parsePositiveIntegerValue(value, field, fallback, max);

  if (typeof result === "string") {
    throw new ReportServiceError("Please correct the highlighted fields.", 400, {
      [field]: result,
    });
  }

  return result;
}

function parseTargetType(value: unknown): ReportTargetType {
  if (
    typeof value !== "string" ||
    !REPORT_TARGET_TYPES.includes(value as ReportTargetType)
  ) {
    throw new ReportServiceError("Please correct the highlighted fields.", 400, {
      targetType: "Select a valid report target.",
    });
  }

  return value as ReportTargetType;
}

function parseReason(value: unknown): ReportReason {
  if (
    typeof value !== "string" ||
    !REPORT_REASONS.includes(value as ReportReason)
  ) {
    throw new ReportServiceError("Please correct the highlighted fields.", 400, {
      reason: "Select a valid report reason.",
    });
  }

  return value as ReportReason;
}

function parseReportInput(body: unknown): ReportInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ReportServiceError("Enter valid report information.", 400);
  }

  const input = body as Record<string, unknown>;
  const allowedFields = new Set(["targetType", "targetId", "reason", "details"]);
  const unknownField = Object.keys(input).find(
    (field) => !allowedFields.has(field),
  );

  if (unknownField) {
    throw new ReportServiceError(
      `The ${unknownField} field is not allowed.`,
      400,
    );
  }

  const targetType = parseTargetType(input.targetType);
  const reason = parseReason(input.reason);

  if (typeof input.targetId !== "string" || input.targetId.trim().length === 0) {
    throw new ReportServiceError("Please correct the highlighted fields.", 400, {
      targetId: "Select an item to report.",
    });
  }

  if (
    input.details !== undefined &&
    (typeof input.details !== "string" || input.details.length > 1000)
  ) {
    throw new ReportServiceError("Please correct the highlighted fields.", 400, {
      details: "Report details must be 1000 characters or fewer.",
    });
  }

  return {
    targetType,
    targetId: input.targetId.trim(),
    reason,
    ...(typeof input.details === "string" && input.details.trim()
      ? { details: input.details.trim() }
      : {}),
  };
}

async function assertActiveReporter(authUserId: string) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile || profile.status !== "active") {
    throw new ReportServiceError(
      "Only active accounts can submit reports.",
      403,
    );
  }

  return profile;
}

async function assertAdmin(authUserId: string) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile || profile.status !== "active" || profile.role !== "admin") {
    throw new ReportServiceError("Only admins can manage reports.", 403);
  }

  return profile;
}

async function assertValidTarget(
  reporterAuthUserId: string,
  input: ReportInput,
): Promise<void> {
  if (input.targetType === "donor_profile") {
    if (reporterAuthUserId === input.targetId) {
      throw new ReportServiceError(
        "You cannot report your own donor profile.",
        403,
      );
    }

    const targetProfile = await Profile.findOne({
      authUserId: input.targetId,
      role: "donor",
      status: "active",
    });

    if (!targetProfile) {
      throw new ReportServiceError("Donor profile not found.", 404);
    }

    return;
  }

  if (!isValidObjectId(input.targetId)) {
    throw new ReportServiceError("Donation request not found.", 404);
  }

  const request = await DonationRequest.findById(input.targetId);

  if (!request) {
    throw new ReportServiceError("Donation request not found.", 404);
  }

  if (
    request.requesterAuthUserId === reporterAuthUserId ||
    request.donorAuthUserId === reporterAuthUserId
  ) {
    throw new ReportServiceError(
      "You cannot report a donation request you are involved in.",
      403,
    );
  }
}

async function assertNoPendingReport(
  reporterAuthUserId: string,
  input: ReportInput,
): Promise<void> {
  const existing = await Report.findOne({
    reporterAuthUserId,
    targetType: input.targetType,
    targetId: input.targetId,
    status: "pending",
  });

  if (existing) {
    throw new ReportServiceError(
      "You already have a pending report for this item.",
      409,
    );
  }
}

function formatOwnReport(report: ReportDocument) {
  return {
    id: report._id.toString(),
    status: report.status,
    createdAt: report.createdAt?.toISOString() ?? null,
  };
}

function formatAdminReport(
  report: ReportDocument,
  reporter: { name: string; email: string },
): AdminReportRecord {
  return {
    id: report._id.toString(),
    targetType: report.targetType,
    targetId: report.targetId,
    reason: report.reason,
    details: report.details ?? null,
    status: report.status,
    createdAt: report.createdAt?.toISOString() ?? null,
    updatedAt: report.updatedAt?.toISOString() ?? null,
    reporter: {
      id: report.reporterAuthUserId,
      name: reporter.name,
      email: reporter.email,
    },
  };
}

async function loadReporterSummaries(authUserIds: string[]) {
  const objectIds = authUserIds
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  if (objectIds.length === 0) return new Map<string, { name: string; email: string }>();

  const users = await authDatabase
    .collection("user")
    .find(
      { _id: { $in: objectIds } },
      { projection: { _id: 1, name: 1, email: 1 } },
    )
    .toArray();

  return new Map(
    users.map((user) => [
      user._id.toString(),
      {
        name: typeof user.name === "string" ? user.name : "",
        email: typeof user.email === "string" ? user.email : "",
      },
    ]),
  );
}

export async function createReport(
  reporter: AuthenticatedUser,
  body: unknown,
) {
  const input = parseReportInput(body);
  await assertActiveReporter(reporter.authUserId);
  await assertValidTarget(reporter.authUserId, input);
  await assertNoPendingReport(reporter.authUserId, input);

  try {
    const report = await Report.create({
      reporterAuthUserId: reporter.authUserId,
      ...input,
      status: "pending",
    });

    return formatOwnReport(report);
  } catch (error) {
    const isDuplicate =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000;

    if (isDuplicate) {
      throw new ReportServiceError(
        "You already have a pending report for this item.",
        409,
      );
    }

    throw error;
  }
}

export async function listReports(
  viewer: AuthenticatedUser,
  query: ReportQuery,
): Promise<ReportPage> {
  await assertAdmin(viewer.authUserId);

  const statusValue = query.status;
  let status: ReportStatus | undefined;

  if (statusValue !== undefined && statusValue !== "" && statusValue !== "all") {
    if (
      typeof statusValue !== "string" ||
      !REPORT_STATUSES.includes(statusValue as ReportStatus)
    ) {
      throw new ReportServiceError("Please correct the highlighted fields.", 400, {
        status: "Select a valid report status.",
      });
    }
    status = statusValue as ReportStatus;
  }

  const targetTypeValue = query.targetType;
  let targetType: ReportTargetType | undefined;

  if (
    targetTypeValue !== undefined &&
    targetTypeValue !== "" &&
    targetTypeValue !== "all"
  ) {
    targetType = parseTargetType(targetTypeValue);
  }

  const page = parsePositiveInteger(query.page, "page", DEFAULT_PAGE);
  const limit = parsePositiveInteger(query.limit, "limit", DEFAULT_LIMIT, MAX_LIMIT);
  const filter: Record<string, unknown> = {
    ...(status ? { status } : {}),
    ...(targetType ? { targetType } : {}),
  };
  const skip = (page - 1) * limit;

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Report.countDocuments(filter),
  ]);

  const reporters = await loadReporterSummaries(
    reports.map((report) => report.reporterAuthUserId),
  );

  return {
    reports: reports.map((report) =>
      formatAdminReport(
        report,
        reporters.get(report.reporterAuthUserId) ?? { name: "", email: "" },
      ),
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

function parseReportId(id: unknown): string {
  if (typeof id !== "string" || !isValidObjectId(id)) {
    throw new ReportServiceError("Report not found.", 404);
  }

  return id;
}

function parseStatusUpdate(body: unknown): ReportStatus {
  const status =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).status
      : undefined;

  if (
    typeof status !== "string" ||
    !REPORT_STATUSES.includes(status as ReportStatus)
  ) {
    throw new ReportServiceError("Please correct the highlighted fields.", 400, {
      status: "Select a valid report status.",
    });
  }

  return status as ReportStatus;
}

export async function updateReportStatus(
  viewer: AuthenticatedUser,
  id: unknown,
  body: unknown,
) {
  await assertAdmin(viewer.authUserId);

  const reportId = parseReportId(id);
  const report = await Report.findById(reportId);

  if (!report) {
    throw new ReportServiceError("Report not found.", 404);
  }

  const nextStatus = parseStatusUpdate(body);

  if (!ALLOWED_STATUS_TRANSITIONS[report.status].includes(nextStatus)) {
    throw new ReportServiceError(
      `Cannot change a ${report.status} report to ${nextStatus}.`,
      400,
      { status: "Select a valid status transition." },
    );
  }

  report.status = nextStatus;
  await report.save();

  const reporters = await loadReporterSummaries([report.reporterAuthUserId]);
  return formatAdminReport(
    report,
    reporters.get(report.reporterAuthUserId) ?? { name: "", email: "" },
  );
}
