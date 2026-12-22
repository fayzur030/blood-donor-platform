import express, {
  Router,
  type ErrorRequestHandler,
  type Request,
  type Response,
} from "express";
import {
  authenticate,
  authenticateIfPresent,
} from "../../middlewares/authenticate.js";
import { createRateLimiter } from "../../middlewares/rateLimit.js";
import {
  handleGetOwnProfile,
  handleUpdateOwnProfile,
} from "./profile.controller.js";
import {
  AVATAR_CONTENT_TYPES,
  AvatarUploadError,
  MAX_AVATAR_SIZE_BYTES,
  uploadAvatarToImageBB,
} from "./avatar.service.js";
import { registerUser } from "./registration.controller.js";

export const usersRouter = Router();

const avatarUploadRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: "Avatar upload limit reached. Try again later.",
  keyPrefix: "ip",
  useAuthenticatedUser: true,
});

const registrationRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: "Too many registration attempts. Please try again later.",
  keyPrefix: "ip",
});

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
  authenticateIfPresent,
  avatarUploadRateLimit,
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

usersRouter.post("/register", registrationRateLimit, registerUser);

usersRouter.get("/profile", authenticate, handleGetOwnProfile);
usersRouter.patch("/profile", authenticate, handleUpdateOwnProfile);
