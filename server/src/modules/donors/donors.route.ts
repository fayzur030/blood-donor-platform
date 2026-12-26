import { Router } from "express";

import { authenticateIfPresent } from "../../middlewares/authenticate.js";
import {
  handleGetPublicDonor,
  handleSearchDonors,
} from "./donors.controller.js";

export const donorsRouter = Router();

donorsRouter.get("/search", authenticateIfPresent, handleSearchDonors);
donorsRouter.get("/:donorId", authenticateIfPresent, handleGetPublicDonor);
