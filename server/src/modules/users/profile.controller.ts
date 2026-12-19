import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  getOwnProfile,
  ProfileServiceError,
  updateOwnProfile,
} from "./profile.service.js";

function sendProfileError(res: Response, error: unknown, fallback: string) {
  if (error instanceof ProfileServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({ success: false, message: fallback });
}

export async function handleGetOwnProfile(_req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const profile = await getOwnProfile(viewer);

    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    return sendProfileError(
      res,
      error,
      "Profile information could not be loaded.",
    );
  }
}

export async function handleUpdateOwnProfile(req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const result = await updateOwnProfile(
      viewer,
      req.body,
      fromNodeHeaders(req.headers),
    );

    for (const cookie of result.setCookies) {
      res.append("Set-Cookie", cookie);
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: result.profile,
    });
  } catch (error) {
    return sendProfileError(
      res,
      error,
      "Profile could not be updated. Please try again.",
    );
  }
}
