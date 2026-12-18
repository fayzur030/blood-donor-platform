import type { Request, Response } from 'express'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import {
  DonationRequestServiceError,
  createDonationRequest,
  deleteDonationRequest,
  listAllDonationRequests,
  listMyDonationRequests,
  updateDonationRequest,
  updateDonationRequestStatus,
  type MyDonationRequestsQuery,
} from './donation.service.js'
import type { DonationRequestDocument } from './donation.model.js'

function formatDonationRequest(request: DonationRequestDocument) {
  return {
    id: request._id.toString(),
    requesterName: request.requesterName,
    requesterEmail: request.requesterEmail,
    recipientName: request.recipientName,
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    donationDate: request.donationDate.toISOString().slice(0, 10),
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
    status: request.status,
    createdAt: request.createdAt?.toISOString(),
    updatedAt: request.updatedAt?.toISOString(),
  }
}

function sendDonationRequestError(
  res: Response,
  error: unknown,
  fallbackMessage: string
) {
  if (error instanceof DonationRequestServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
    })
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  })
}

export async function handleCreateDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const created = await createDonationRequest(donor, req.body)

    return res.status(201).json({
      success: true,
      message: 'Donation request created successfully.',
      data: formatDonationRequest(created),
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation request could not be created. Please try again.'
    )
  }
}

export async function handleListMyDonationRequests(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const result = await listMyDonationRequests(
      donor,
      req.query as MyDonationRequestsQuery
    )

    return res.status(200).json({
      success: true,
      data: {
        requests: result.requests.map(formatDonationRequest),
        pagination: result.pagination,
      },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation requests could not be loaded. Please try again.'
    )
  }
}

export async function handleListAllDonationRequests(
  req: Request,
  res: Response
) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser
    const result = await listAllDonationRequests(
      viewer,
      req.query as MyDonationRequestsQuery
    )

    return res.status(200).json({
      success: true,
      data: {
        requests: result.requests.map(formatDonationRequest),
        pagination: result.pagination,
      },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation requests could not be loaded. Please try again.'
    )
  }
}

export async function handleUpdateDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const updated = await updateDonationRequest(
      donor,
      req.params.donationId,
      req.body
    )

    return res.status(200).json({
      success: true,
      message: 'Donation request updated successfully.',
      data: formatDonationRequest(updated),
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation request could not be updated. Please try again.'
    )
  }
}

export async function handleDeleteDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    await deleteDonationRequest(donor, req.params.donationId)

    return res.status(200).json({
      success: true,
      message: 'Donation request deleted successfully.',
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation request could not be deleted. Please try again.'
    )
  }
}

export async function handleUpdateDonationRequestStatus(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const updated = await updateDonationRequestStatus(
      donor,
      req.params.donationId,
      req.body
    )

    return res.status(200).json({
      success: true,
      message: 'Donation request status updated successfully.',
      data: formatDonationRequest(updated),
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation request status could not be updated. Please try again.'
    )
  }
}
