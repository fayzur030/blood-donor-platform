import type { Request, Response } from "express";

import {
  DonorSearchServiceError,
  searchDonors,
} from "./donors.service.js";

export async function handleSearchDonors(req: Request, res: Response) {
  try {
    const donors = await searchDonors(req.query);

    return res.status(200).json({
      success: true,
      data: { donors },
    });
  } catch (error) {
    if (error instanceof DonorSearchServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Donor search could not be completed. Please try again.",
    });
  }
}
