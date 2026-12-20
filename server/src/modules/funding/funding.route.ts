import express, { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import {
  handleCreateFundingCheckout,
  handleStripeWebhook,
} from "./funding.controller.js";

export const fundingRouter = Router();

fundingRouter.post("/checkout", authenticate, handleCreateFundingCheckout);

export const fundingWebhookRouter = Router();

fundingWebhookRouter.post(
  "/stripe",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);
