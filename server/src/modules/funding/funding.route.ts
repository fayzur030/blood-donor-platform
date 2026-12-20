import express, { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import {
  handleCancelFunding,
  handleCreateFundingCheckout,
  handleListAllFunding,
  handleListMyFunding,
  handleStripeWebhook,
} from "./funding.controller.js";

export const fundingRouter = Router();

fundingRouter.get("/", authenticate, handleListAllFunding);
fundingRouter.get("/my", authenticate, handleListMyFunding);
fundingRouter.post("/checkout", authenticate, handleCreateFundingCheckout);
fundingRouter.post("/:fundingId/cancel", authenticate, handleCancelFunding);

export const fundingWebhookRouter = Router();

fundingWebhookRouter.post(
  "/stripe",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);
