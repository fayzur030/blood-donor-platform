import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import {
  handleCreateDonationRequest,
  handleDeleteDonationRequest,
  handleListAllDonationRequests,
  handleListMyDonationRequests,
  handleUpdateDonationRequest,
  handleUpdateDonationRequestStatus,
} from "./donation.controller.js";

export const donationsRouter = Router();

donationsRouter.post("/", authenticate, handleCreateDonationRequest);
donationsRouter.get("/", authenticate, handleListAllDonationRequests);
donationsRouter.get("/my", authenticate, handleListMyDonationRequests);
donationsRouter.patch(
  "/:donationId/status",
  authenticate,
  handleUpdateDonationRequestStatus,
);
donationsRouter.patch(
  "/:donationId",
  authenticate,
  handleUpdateDonationRequest,
);
donationsRouter.delete(
  "/:donationId",
  authenticate,
  handleDeleteDonationRequest,
);
