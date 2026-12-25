import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import {
  handleConfirmDonationInterest,
  handleCreateDonationRequest,
  handleDeleteDonationRequest,
  handleGetDonationRequest,
  handleGetEmergencyRequestMatches,
  handleListAllDonationRequests,
  handleListEmergencyDonationRequests,
  handleListMyDonationRequests,
  handleListPendingDonationRequests,
  handleUpdateDonationRequest,
  handleUpdateDonationRequestStatus,
} from "./donation.controller.js";

export const donationsRouter = Router();

donationsRouter.get("/pending", handleListPendingDonationRequests);
donationsRouter.get("/emergency", handleListEmergencyDonationRequests);
donationsRouter.post("/", authenticate, handleCreateDonationRequest);
donationsRouter.get("/", authenticate, handleListAllDonationRequests);
donationsRouter.get("/my", authenticate, handleListMyDonationRequests);
donationsRouter.get(
  "/:donationId/matches",
  authenticate,
  handleGetEmergencyRequestMatches,
);
donationsRouter.get("/:donationId", authenticate, handleGetDonationRequest);
donationsRouter.post(
  "/:donationId/donors",
  authenticate,
  handleConfirmDonationInterest,
);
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
