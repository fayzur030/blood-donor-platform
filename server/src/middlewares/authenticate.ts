import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../config/better-auth.js";

export type AuthenticatedUser = {
  authUserId: string;
  name: string;
  email: string;
};

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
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

    res.locals.authUser = authenticatedUser;
    next();
  } catch {
    res.status(500).json({
      success: false,
      message: "Authentication could not be verified. Please try again.",
    });
  }
}
