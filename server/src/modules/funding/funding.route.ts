import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import { handleCreateFundingCheckout } from "./funding.controller.js";

export const fundingRouter = Router();

fundingRouter.post("/checkout", authenticate, handleCreateFundingCheckout);
