import type { Request, Response } from "express";

import {
  DonorSearchServiceError,
  getPublicDonorProfile,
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

export async function handleGetPublicDonor(req: Request, res: Response) {
  try {
    const donor = await getPublicDonorProfile(req.params.donorId);

    return res.status(200).json({
      success: true,
      data: { donor },
    });
  } catch (error) {
    if (error instanceof DonorSearchServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Donor profile could not be loaded. Please try again.",
    });
  }
}
