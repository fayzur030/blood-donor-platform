import express, {
  Router,
  type ErrorRequestHandler,
  type Request,
  type Response,
} from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../../config/better-auth.js";
import { Profile } from "./profile.model.js";
import {
  AVATAR_CONTENT_TYPES,
  AvatarUploadError,
  MAX_AVATAR_SIZE_BYTES,
  uploadAvatarToImageBB,
} from "./avatar.service.js";
import { registerUser } from "./registration.controller.js";

export const usersRouter = Router();

const handleAvatarBodyError: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 413
  ) {
    return res.status(413).json({
      success: false,
      message: "Avatar image must be 2 MB or smaller.",
    });
  }

  return next(error);
};

usersRouter.post(
  "/avatar",
  express.raw({
    type: [...AVATAR_CONTENT_TYPES],
    limit: MAX_AVATAR_SIZE_BYTES,
  }),
  handleAvatarBodyError,
  async (req: Request, res: Response) => {
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Upload a JPG, PNG, or WEBP image.",
      });
    }

    try {
      const avatar = await uploadAvatarToImageBB(
        req.body,
        req.header("content-type") ?? "",
      );

      return res.status(200).json({ success: true, data: { avatar } });
    } catch (error) {
      const statusCode = error instanceof AvatarUploadError ? error.statusCode : 502;
      const message =
        error instanceof AvatarUploadError
          ? error.message
          : "Avatar upload failed. Please try again.";

      return res.status(statusCode).json({ success: false, message });
    }
  },
);

usersRouter.post("/register", registerUser);

usersRouter.get("/profile", async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const profile = await Profile.findOne({
      authUserId: session.user.id,
    }).select("avatar bloodGroup district upazila role status -_id");

    return res.status(200).json({
      success: true,
      data: {
        avatar: profile?.avatar ?? null,
        bloodGroup: profile?.bloodGroup ?? null,
        district: profile?.district ?? null,
        upazila: profile?.upazila ?? null,
        role: profile?.role ?? "donor",
        status: profile?.status ?? "active",
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Profile information could not be loaded.",
    });
  }
});
