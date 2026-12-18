import type { Request, Response } from "express";

import type { AuthenticatedUser } from "../../middlewares/authenticate.js";
import {
  DonationRequestServiceError,
  createDonationRequest,
} from "./donation.service.js";

export async function handleCreateDonationRequest(
  req: Request,
  res: Response,
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser;
    const created = await createDonationRequest(donor, req.body);

    return res.status(201).json({
      success: true,
      message: "Donation request created successfully.",
      data: {
        id: created._id.toString(),
        requesterName: created.requesterName,
        requesterEmail: created.requesterEmail,
        recipientName: created.recipientName,
        bloodGroup: created.bloodGroup,
        district: created.district,
        upazila: created.upazila,
        hospitalName: created.hospitalName,
        fullAddress: created.fullAddress,
        donationDate: created.donationDate.toISOString().slice(0, 10),
        donationTime: created.donationTime,
        requestMessage: created.requestMessage,
        status: created.status,
        createdAt: created.createdAt?.toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof DonationRequestServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Donation request could not be created. Please try again.",
    });
  }
}
