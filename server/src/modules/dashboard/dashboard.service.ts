import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import { Profile } from "../users/profile.model.js";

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

  return {
    // Funding is not implemented yet; keep this unavailable rather than
    // fabricating a total.
    totalFunding: null,
  };
}
