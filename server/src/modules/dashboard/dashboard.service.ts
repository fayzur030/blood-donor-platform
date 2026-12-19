import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  DonationRequest,
  type DonationRequestStatus,
} from "../donations/donation.model.js";
import { Profile } from "../users/profile.model.js";

const RECENT_REQUESTS_LIMIT = 6;

export class DashboardServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "DashboardServiceError";
  }
}

export type VolunteerRecentRequest = {
  id: string;
  recipientName: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  hospitalName: string;
  donationDate: string;
  donationTime: string;
  status: DonationRequestStatus;
};

export type VolunteerDashboardData = {
  totalRequests: number;
  pendingReview: number;
  inProgress: number;
  totalFunding: null;
  recentRequests: VolunteerRecentRequest[];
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

  const [totalRequests, pendingReview, inProgress, recentRequests] =
    await Promise.all([
      DonationRequest.countDocuments(),
      DonationRequest.countDocuments({ status: "pending" }),
      DonationRequest.countDocuments({ status: "inprogress" }),
      DonationRequest.find()
        .sort({ createdAt: -1, _id: -1 })
        .limit(RECENT_REQUESTS_LIMIT),
    ]);

  return {
    totalRequests,
    pendingReview,
    inProgress,
    // Funding is not implemented yet; keep this unavailable rather than
    // fabricating a total.
    totalFunding: null,
    recentRequests: recentRequests.map((request) => ({
      id: request._id.toString(),
      recipientName: request.recipientName,
      bloodGroup: request.bloodGroup,
      district: request.district,
      upazila: request.upazila,
      hospitalName: request.hospitalName,
      donationDate: request.donationDate.toISOString().slice(0, 10),
      donationTime: request.donationTime,
      status: request.status,
    })),
  };
}
