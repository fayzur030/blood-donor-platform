import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import { handleGetVolunteerDashboard } from "./dashboard.controller.js";

export const dashboardRouter = Router();

dashboardRouter.get("/volunteer", authenticate, handleGetVolunteerDashboard);
