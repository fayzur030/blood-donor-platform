import type { Request, Response as ExpressResponse } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";

import { auth } from "../../config/better-auth.js";
import { authDatabase } from "../../config/database.js";
import { env } from "../../config/env.js";
import { isValidDistrictAndUpazila } from "../../shared/bangladesh-locations.js";
import { isAllowedBloodGroup } from "../../utils/blood-groups.js";
import { createProfile } from "./profile.service.js";

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

async function deleteAuthUser(userId: string) {
  if (!ObjectId.isValid(userId)) {
    return;
  }

  await authDatabase.collection("user").deleteOne({
    _id: new ObjectId(userId),
  });
}

export async function registerUser(req: Request, res: ExpressResponse) {
  if (req.get("origin") !== env.clientUrl) {
    return res.status(403).json({
      success: false,
      message: "Registration request origin is not allowed.",
    });
  }

  const body: unknown = req.body;

  if (typeof body !== "object" || body === null) {
    return res.status(400).json({ success: false, message: "Invalid registration data." });
  }

  const registration = body as Record<string, unknown>;
  const { name, email, password, avatar, bloodGroup, district, upazila } = registration;

  if (
    !isNonEmptyString(name) ||
    name.trim().length > 120 ||
    !isNonEmptyString(email) ||
    !isNonEmptyString(password) ||
    !isNonEmptyString(avatar) ||
    avatar.trim().length > 2048 ||
    !isNonEmptyString(bloodGroup) ||
    !isNonEmptyString(district) ||
    !isNonEmptyString(upazila) ||
    !isAllowedBloodGroup(bloodGroup.trim()) ||
    !isValidDistrictAndUpazila(district.trim(), upazila.trim()) ||
    !isHttpsUrl(avatar.trim())
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter valid account and profile information.",
    });
  }

  let authResponse: globalThis.Response;

  try {
    authResponse = await auth.api.signUpEmail({
      body: {
        name: name.trim(),
        email: email.trim(),
        password,
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Registration could not be completed. Please try again.",
    });
  }

  if (!authResponse.ok) {
    const authError: unknown = await authResponse.json().catch(() => null);
    const message =
      typeof authError === "object" &&
      authError !== null &&
      "message" in authError &&
      typeof authError.message === "string"
        ? authError.message
        : "Could not create your account.";

    return res.status(authResponse.status).json({ success: false, message });
  }

  const authResult: unknown = await authResponse.json().catch(() => null);
  const userId =
    typeof authResult === "object" &&
    authResult !== null &&
    "user" in authResult &&
    typeof authResult.user === "object" &&
    authResult.user !== null &&
    "id" in authResult.user &&
    typeof authResult.user.id === "string"
      ? authResult.user.id
      : null;

  if (!userId) {
    return res.status(500).json({
      success: false,
      message: "Registration could not be completed. Please try again.",
    });
  }

  try {
    await createProfile({
      authUserId: userId,
      avatar: avatar.trim(),
      bloodGroup: bloodGroup.trim(),
      district: district.trim(),
      upazila: upazila.trim(),
    });
  } catch {
    try {
      await deleteAuthUser(userId);
    } catch {
      // Keep the original registration error if cleanup also fails.
    }

    return res.status(500).json({
      success: false,
      message: "Registration could not be completed. Please try again.",
    });
  }

  for (const cookie of authResponse.headers.getSetCookie()) {
    res.append("Set-Cookie", cookie);
  }

  return res.status(201).json({ success: true });
}
