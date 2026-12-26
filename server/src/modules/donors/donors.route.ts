import { Router } from "express";

import {
  handleGetPublicDonor,
  handleSearchDonors,
} from "./donors.controller.js";

export const donorsRouter = Router();

donorsRouter.get("/search", handleSearchDonors);
donorsRouter.get("/:donorId", handleGetPublicDonor);
