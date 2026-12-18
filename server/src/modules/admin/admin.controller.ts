import type { Request, Response } from "express";

import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  AdminUserServiceError,
  listUsers,
  updateUserRole,
  updateUserStatus,
} from "./admin.service.js";

function sendAdminUserError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof AdminUserServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
}

export async function handleListUsers(req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const users = await listUsers(viewer);

    return res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (error) {
    return sendAdminUserError(
      res,
      error,
      "Users could not be loaded. Please try again.",
    );
  }
}

export async function handleUpdateUserStatus(req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const user = await updateUserStatus(
      viewer,
      req.params.userId,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message:
        user.status === "blocked"
          ? "User blocked successfully."
          : "User unblocked successfully.",
      data: user,
    });
  } catch (error) {
    return sendAdminUserError(
      res,
      error,
      "User status could not be updated. Please try again.",
    );
  }
}

export async function handleUpdateUserRole(req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser;
    const user = await updateUserRole(viewer, req.params.userId, req.body);

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: user,
    });
  } catch (error) {
    return sendAdminUserError(
      res,
      error,
      "User role could not be updated. Please try again.",
    );
  }
}
