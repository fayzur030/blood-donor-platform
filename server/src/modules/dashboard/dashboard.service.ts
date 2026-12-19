import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { Profile } from "../users/profile.model.js";
import {
  DONATION_REQUEST_STATUSES,
  DonationRequest,
  type DonationRequestStatus,
} from "../donations/donation.model.js";

export class DashboardServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "DashboardServiceError";
  }
}

export type VolunteerDashboardData = {
  totalFunding: null;
  totalDonors: number;
  totalDonationRequests: number;
  requestStatusDistribution: Array<{
    status: DonationRequestStatus;
    count: number;
  }>;
  requestCreationByMonth: Array<{
    year: number;
    month: number;
    count: number;
  }>;
};

async function assertActiveVolunteer(authUserId: string) {
  const profile = await Profile.findOne({ authUserId });

  if (!profile) {
    throw new DashboardServiceError(
      "Your volunteer profile could not be found.",
      403,
    );
  }

  if (profile.status !== "active") {
    throw new DashboardServiceError(
      "Your account is blocked and cannot access the volunteer dashboard.",
      403,
    );
  }

  if (profile.role !== "volunteer") {
    throw new DashboardServiceError(
      "Only volunteers can access the volunteer dashboard.",
      403,
    );
  }

  return profile;
}

export async function getVolunteerDashboard(
  viewer: AuthenticatedUser,
): Promise<VolunteerDashboardData> {
  await assertActiveVolunteer(viewer.authUserId);

  const [totalDonors, totalDonationRequests, groupedStatuses, groupedCreationMonths] =
    await Promise.all([
      Profile.countDocuments({ role: "donor" }),
      DonationRequest.countDocuments(),
      DonationRequest.aggregate<{
        _id: DonationRequestStatus;
        count: number;
      }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      DonationRequest.aggregate<{
        _id: { year: number; month: number };
        count: number;
      }>([
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
    ]);

  const statusCounts = new Map(
    groupedStatuses.map(({ _id, count }) => [_id, count]),
  );

  return {
    // Funding is not implemented yet; keep this unavailable rather than
    // fabricating a total.
    totalFunding: null,
    totalDonors,
    totalDonationRequests,
    requestStatusDistribution: DONATION_REQUEST_STATUSES.flatMap((status) => {
      const count = statusCounts.get(status) ?? 0;
      return count > 0 ? [{ status, count }] : [];
    }),
    requestCreationByMonth: groupedCreationMonths.map(({ _id, count }) => ({
      year: _id.year,
      month: _id.month,
      count,
    })),
  };
}
