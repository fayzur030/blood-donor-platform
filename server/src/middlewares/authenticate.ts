import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { auth } from "../config/better-auth.js";
import { env } from "../config/env.js";
import { Profile } from "../modules/users/profile.model.js";

export type AuthenticatedUser = {
  authUserId: string;
  name: string;
  email: string;
};

type JwtPayload = {
  sub?: unknown;
  name?: unknown;
  email?: unknown;
};

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== "string") return null;
  const parts = header.split(" ");
  if (parts.length < 2 || parts[0].toLowerCase() !== "bearer") return null;
  const token = parts.slice(1).join(" ").trim();
  return token.length > 0 ? token : null;
}

async function verifyJwt(token: string): Promise<JwtPayload> {
  const jwksUrl = new URL(`${env.authBasePath}/jwks`, env.betterAuthUrl);
  const jwks = createRemoteJWKSet(jwksUrl);
  const { payload } = await jwtVerify(token, jwks, {
    issuer: env.betterAuthUrl,
    audience: env.betterAuthUrl,
  });
  return payload as unknown as JwtPayload;
}

async function authorizeUser(
  authUserId: string,
  authenticatedUser: AuthenticatedUser,
  res: Response,
  next: NextFunction,
) {
  const profile = await Profile.findOne(
    { authUserId: authUserId },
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
}

async function authenticateSession(
  req: Request,
  res: Response,
  next: NextFunction,
  allowAnonymous: boolean,
) {
  try {
    // A Bearer token, when present, takes precedence over the session cookie.
    const bearerToken = getBearerToken(req);
    if (bearerToken) {
      let payload: JwtPayload;
      try {
        payload = await verifyJwt(bearerToken);
      } catch {
        res.status(401).json({
          success: false,
          message: "Invalid or expired authentication token.",
        });
        return;
      }

      const authUserId = typeof payload.sub === "string" ? payload.sub : null;
      if (!authUserId) {
        res.status(401).json({
          success: false,
          message: "Invalid or expired authentication token.",
        });
        return;
      }

      const authenticatedUser: AuthenticatedUser = {
        authUserId,
        name: typeof payload.name === "string" ? payload.name : "",
        email: typeof payload.email === "string" ? payload.email : "",
      };

      await authorizeUser(authUserId, authenticatedUser, res, next);
      return;
    }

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

    await authorizeUser(authenticatedUser.authUserId, authenticatedUser, res, next);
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
