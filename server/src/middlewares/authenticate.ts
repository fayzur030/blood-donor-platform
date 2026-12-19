import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../config/better-auth.js";
import { Profile } from "../modules/users/profile.model.js";

export type AuthenticatedUser = {
  authUserId: string;
  name: string;
  email: string;
};

async function authenticateSession(
  req: Request,
  res: Response,
  next: NextFunction,
  allowAnonymous: boolean,
) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      if (allowAnonymous) {
        next();
        return;
      }

      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    const authenticatedUser: AuthenticatedUser = {
      authUserId: session.user.id,
      name: session.user.name,
      email: session.user.email,
    };

    const profile = await Profile.findOne(
      { authUserId: authenticatedUser.authUserId },
      { status: 1 },
    ).lean();

    if (!profile) {
      res.status(403).json({
        success: false,
        message: "Your profile could not be found.",
      });
      return;
    }

    if (profile.status !== "active") {
      res.status(403).json({
        success: false,
        message: "Your account is blocked and cannot access this resource.",
      });
      return;
    }

    res.locals.authUser = authenticatedUser;
    next();
  } catch {
    res.status(500).json({
      success: false,
      message: "Authentication could not be verified. Please try again.",
    });
  }
}

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  return authenticateSession(req, res, next, false);
}

export function authenticateIfPresent(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  return authenticateSession(req, res, next, true);
}
