import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import { handleCreateDonationRequest } from "./donation.controller.js";

export const donationsRouter = Router();

donationsRouter.post("/", authenticate, handleCreateDonationRequest);
