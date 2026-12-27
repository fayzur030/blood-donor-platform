import type { Request, Response } from 'express'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import type {
  EmergencyDonationRequestsQuery,
  MyDonationRequestsQuery,
} from '../../types/donation.types.js'
import {
  DonationRequestServiceError,
  canViewDonationRequestContactInfo,
  confirmDonationInterest,
  createDonationRequest,
  deleteDonationRequest,
  getDonationRequest,
  listAllDonationRequests,
  listEmergencyDonationRequests,
  listMyDonationRequests,
  listPendingDonationRequests,
  updateDonationRequest,
  updateDonationRequestStatus,
} from './donation.service.js'
import { getMatchedDonorsForEmergencyRequest } from './matching.service.js'
import {
  createEmergencyResponseNotifications,
  createNormalResponseNotification,
} from '../notifications/notification.service.js'
import {
  getEmergencyRequestResponses,
  getEmergencyRequestForNotification,
  getMyEmergencyMatch,
  submitEmergencyDonorResponse,
} from './response.service.js'
import type { DonationRequestDocument } from './donation.model.js'

function formatDonationRequest(
  request: DonationRequestDocument,
  includeContactInfo = false
) {
  return {
    id: request._id.toString(),
    requesterName: request.requesterName,
    ...(includeContactInfo
      ? {
          requesterEmail: request.requesterEmail,
          contactInfo: request.contactInfo,
          donorEmail: request.donorEmail,
        }
      : {}),
    recipientName: request.recipientName,
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    donationDate: request.donationDate.toISOString().slice(0, 10),
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
    requestType: request.requestType ?? 'normal',
    urgencyLevel: request.urgencyLevel ?? 'normal',
    expiresAt: request.expiresAt?.toISOString() ?? null,
    requiredUnits: request.requiredUnits,
    status: request.status,
    createdAt: request.createdAt?.toISOString(),
    updatedAt: request.updatedAt?.toISOString(),
    donorName: request.donorName,
  }
}

function formatPublicDonationRequest(request: DonationRequestDocument) {
  return {
    id: request._id.toString(),
    recipientName: request.recipientName,
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    donationDate: request.donationDate.toISOString().slice(0, 10),
    donationTime: request.donationTime,
    requestType: request.requestType ?? 'normal',
    urgencyLevel: request.urgencyLevel ?? 'normal',
    expiresAt: request.expiresAt?.toISOString() ?? null,
    status: request.status,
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
      data: formatDonationRequest(created, true),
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
        requests: result.requests.map((request) =>
          formatDonationRequest(request, true)
        ),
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

export async function handleListEmergencyDonationRequests(
  req: Request,
  res: Response
) {
  try {
    const result = await listEmergencyDonationRequests(
      req.query as EmergencyDonationRequestsQuery
    )

    return res.status(200).json({
      success: true,
      data: {
        requests: result.requests.map(formatPublicDonationRequest),
        pagination: result.pagination,
      },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Emergency donation requests could not be loaded. Please try again.'
    )
  }
}

export async function handleListPendingDonationRequests(
  req: Request,
  res: Response
) {
  try {
    const result = await listPendingDonationRequests(
      req.query as MyDonationRequestsQuery
    )

    return res.status(200).json({
      success: true,
      data: {
        requests: result.requests.map(formatPublicDonationRequest),
        pagination: result.pagination,
      },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Pending donation requests could not be loaded. Please try again.'
    )
  }
}

export async function handleGetEmergencyRequestMatches(
  req: Request,
  res: Response
) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser
    const donors = await getMatchedDonorsForEmergencyRequest(
      viewer,
      req.params.donationId
    )

    return res.status(200).json({
      success: true,
      data: { donors },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Matched donors could not be loaded. Please try again.'
    )
  }
}

export async function handleSubmitEmergencyDonorResponse(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const response = await submitEmergencyDonorResponse(
      donor,
      req.params.donationId,
      req.body
    )

    try {
      const request = await getEmergencyRequestForNotification(
        req.params.donationId
      )
      await createEmergencyResponseNotifications(
        request,
        donor,
        response.status
      )
    } catch (notificationError) {
      console.error(
        'Emergency response was saved but notification creation failed.',
        notificationError
      )
    }

    return res.status(201).json({
      success: true,
      message: 'Your response has been saved.',
      data: { response },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Your response could not be saved. Please try again.'
    )
  }
}

export async function handleGetMyEmergencyMatch(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const match = await getMyEmergencyMatch(donor, req.params.donationId)

    return res.status(200).json({
      success: true,
      data: match,
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Your emergency match could not be loaded. Please try again.'
    )
  }
}

export async function handleGetEmergencyRequestResponses(
  req: Request,
  res: Response
) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser
    const responses = await getEmergencyRequestResponses(
      viewer,
      req.params.donationId
    )

    return res.status(200).json({
      success: true,
      data: { responses },
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donor responses could not be loaded. Please try again.'
    )
  }
}

export async function handleConfirmEmergencyDonor(
  _req: Request,
  res: Response
) {
  return sendDonationRequestError(
    res,
    new DonationRequestServiceError(
      'Emergency donors are confirmed automatically when the first donor accepts.',
      400
    ),
    'The emergency donor could not be confirmed. Please try again.'
  )
}

export async function handleGetDonationRequest(req: Request, res: Response) {
  try {
    const viewer = res.locals.authUser as AuthenticatedUser
    const request = await getDonationRequest(viewer, req.params.donationId)
    const canViewContactInfo =
      await canViewDonationRequestContactInfo(viewer, request)

    return res.status(200).json({
      success: true,
      data: formatDonationRequest(request, canViewContactInfo),
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation request details could not be loaded. Please try again.'
    )
  }
}

export async function handleConfirmDonationInterest(
  req: Request,
  res: Response
) {
  try {
    const donor = res.locals.authUser as AuthenticatedUser
    const updated = await confirmDonationInterest(
      donor,
      req.params.donationId
    )

    try {
      await createNormalResponseNotification(updated, donor)
    } catch (notificationError) {
      console.error(
        'Donation interest was confirmed but notification creation failed.',
        notificationError
      )
    }

    return res.status(200).json({
      success: true,
      message: 'Your donation interest has been confirmed.',
      data: formatDonationRequest(updated, true),
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Your donation interest could not be confirmed. Please try again.'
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
        requests: await Promise.all(
          result.requests.map(async (request) => {
            const canViewContactInfo =
              await canViewDonationRequestContactInfo(viewer, request)
            return formatDonationRequest(request, canViewContactInfo)
          })
        ),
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
      data: formatDonationRequest(updated, true),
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
    const canViewContactInfo =
      await canViewDonationRequestContactInfo(donor, updated)

    return res.status(200).json({
      success: true,
      message: 'Donation request status updated successfully.',
      data: formatDonationRequest(updated, canViewContactInfo),
    })
  } catch (error) {
    return sendDonationRequestError(
      res,
      error,
      'Donation request status could not be updated. Please try again.'
    )
  }
}
