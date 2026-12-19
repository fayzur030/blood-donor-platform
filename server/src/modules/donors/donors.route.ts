import { Router } from "express";

import { handleSearchDonors } from "./donors.controller.js";

export const donorsRouter = Router();

donorsRouter.get("/search", handleSearchDonors);
