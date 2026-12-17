import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../../config/better-auth.js";
import { createProfile } from "./profile.service.js";

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function provisionCurrentProfile(req: Request, res: Response) {
  let session;

  try {
    session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
  } catch {
    return res.status(503).json({
      success: false,
      message: "The account session could not be checked. Retry profile setup.",
    });
  }

  if (!session) {
    return res.status(401).json({
      success: false,
      message: "Sign in to finish setting up your profile.",
    });
  }

  const body: unknown = req.body;

  if (typeof body !== "object" || body === null) {
    return res.status(400).json({ success: false, message: "Invalid profile data." });
  }

  const profileData = body as Record<string, unknown>;
  const { avatar, bloodGroup, district, upazila } = profileData;

  if (
    !isNonEmptyString(avatar) ||
    !isNonEmptyString(bloodGroup) ||
    !isNonEmptyString(district) ||
    !isNonEmptyString(upazila)
  ) {
    return res.status(400).json({
      success: false,
      message: "Avatar, blood group, district, and upazila are required.",
    });
  }

  try {
    const profile = await createProfile({
      authUserId: session.user.id,
      avatar: avatar.trim(),
      bloodGroup: bloodGroup.trim(),
      district: district.trim(),
      upazila: upazila.trim(),
    });

    return res.status(200).json({
      success: true,
      data: {
        role: profile.role,
        status: profile.status,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Your account is created, but profile setup is incomplete. Retry profile setup.",
    });
  }
}
