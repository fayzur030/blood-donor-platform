import type { Request, Response } from "express";

import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  DashboardServiceError,
  getVolunteerDashboard,
} from "./dashboard.service.js";

function sendDashboardError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof DashboardServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
}

export async function handleGetVolunteerDashboard(
  _req: Request,
  res: Response,
) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const dashboard = await getVolunteerDashboard(viewer);

    return res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    return sendDashboardError(
      res,
      error,
      "Volunteer dashboard statistics could not be loaded. Please try again.",
    );
  }
}
