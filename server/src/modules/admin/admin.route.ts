import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import {
  handleListUsers,
  handleUpdateUserRole,
  handleUpdateUserStatus,
} from "./admin.controller.js";

export const adminRouter = Router();

adminRouter.get("/users", authenticate, handleListUsers);
adminRouter.patch("/users/:userId/status", authenticate, handleUpdateUserStatus);
adminRouter.patch("/users/:userId/role", authenticate, handleUpdateUserRole);
