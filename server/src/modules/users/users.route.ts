import express, {
  Router,
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import {
  authenticate,
  authenticateIfPresent,
} from "../../middlewares/authenticate.js";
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

const AVATAR_UPLOAD_WINDOW_MS = 15 * 60 * 1000;
const AVATAR_UPLOAD_LIMIT = 10;
const MAX_AVATAR_UPLOAD_BUCKETS = 10_000;
const avatarUploadWindows = new Map<string, { count: number; resetAt: number }>();

function rateLimitAvatarUploads(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const bucketKey = res.locals.authUser?.authUserId
    ? `user:${res.locals.authUser.authUserId}`
    : `ip:${req.ip ?? req.socket.remoteAddress ?? "unknown"}`;
  let bucket = avatarUploadWindows.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    if (avatarUploadWindows.size >= MAX_AVATAR_UPLOAD_BUCKETS) {
      for (const [key, entry] of avatarUploadWindows) {
        if (entry.resetAt <= now) avatarUploadWindows.delete(key);
      }

      if (avatarUploadWindows.size >= MAX_AVATAR_UPLOAD_BUCKETS) {
        res.status(429).json({
          success: false,
          message: "Avatar upload limit reached. Try again later.",
        });
        return;
      }
    }

    bucket = { count: 0, resetAt: now + AVATAR_UPLOAD_WINDOW_MS };
    avatarUploadWindows.set(bucketKey, bucket);
  }

  if (bucket.count >= AVATAR_UPLOAD_LIMIT) {
    res.setHeader(
      "Retry-After",
      Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    );
    res.status(429).json({
      success: false,
      message: "Avatar upload limit reached. Try again later.",
    });
    return;
  }

  bucket.count += 1;
  next();
}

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
  rateLimitAvatarUploads,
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

usersRouter.get("/profile", authenticate, handleGetOwnProfile);
usersRouter.patch("/profile", authenticate, handleUpdateOwnProfile);
