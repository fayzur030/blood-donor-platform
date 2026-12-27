import type {
  ReportReason,
  ReportStatus,
  ReportTargetType,
} from "../modules/reports/report.model.js";

export type ReportQuery = {
  status?: unknown;
  targetType?: unknown;
  page?: unknown;
  limit?: unknown;
};

export type ReportInput = {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
};

export type SafeReportRecord = {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminReportRecord = SafeReportRecord & {
  reporter: {
    id: string;
    name: string;
    email: string;
  };
};

export type ReportPage = {
  reports: AdminReportRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
