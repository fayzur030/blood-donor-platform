import { isValidObjectId } from 'mongoose'
import { ObjectId } from 'mongodb'

import { authDatabase } from '../../config/database.js'
import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import { Profile } from '../users/profile.model.js'
import {
  DONOR_RESPONSE_STATUSES,
  DonationRequest,
  type DonationRequestDocument,
  type DonorResponseStatus,
} from './donation.model.js'
import { DonationRequestServiceError } from './donation.service.js'
import {
  getCompatibleBloodGroups,
  loadDonorNames,
  type MatchedDonor,
} from './matching.service.js'

export type OwnDonorResponse = {
  status: DonorResponseStatus
  respondedAt: string
}

export type EmergencyDonorResponse = MatchedDonor & OwnDonorResponse & {
  donorId: string
}

function parseResponseStatus(body: unknown): DonorResponseStatus {
  const status =
    typeof body === 'object' && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).status
      : undefined

  if (
    typeof status !== 'string' ||
    !DONOR_RESPONSE_STATUSES.includes(status as DonorResponseStatus)
  ) {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      { status: 'Select accept or reject.' }
    )
  }

  return status as DonorResponseStatus
}

function parseDonationId(donationId: unknown): string {
  if (typeof donationId !== 'string' || !isValidObjectId(donationId)) {
    throw new DonationRequestServiceError(
      'Emergency donation request not found.',
      404
    )
  }

  return donationId
}

async function loadEmergencyRequest(
  donationId: unknown
): Promise<DonationRequestDocument> {
  const id = parseDonationId(donationId)
  const request = await DonationRequest.findById(id)

  if (!request || request.requestType !== 'emergency') {
    throw new DonationRequestServiceError(
      'Emergency donation request not found.',
      404
    )
  }

  return request
}

export async function getEmergencyRequestForNotification(
  donationId: unknown
): Promise<DonationRequestDocument> {
  return loadEmergencyRequest(donationId)
}

function assertRequestIsActive(
  request: DonationRequestDocument,
  now: Date
): void {
  if (request.status !== 'pending' && request.status !== 'inprogress') {
    throw new DonationRequestServiceError(
      'Only open emergency requests can receive donor responses.',
      400
    )
  }

  if (request.expiresAt && request.expiresAt.getTime() <= now.getTime()) {
    throw new DonationRequestServiceError(
      'This emergency request has expired.',
      400
    )
  }
}

async function assertCanRespond(
  donor: AuthenticatedUser,
  request: DonationRequestDocument
) {
  const profile = await Profile.findOne({ authUserId: donor.authUserId })

  if (!profile || profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Only active donors can respond to emergency requests.',
      403
    )
  }

  if (profile.role !== 'donor') {
    throw new DonationRequestServiceError(
      'Only donors can respond to emergency requests.',
      403
    )
  }

  if (request.requesterAuthUserId === donor.authUserId) {
    throw new DonationRequestServiceError(
      'You cannot respond to your own emergency request.',
      403
    )
  }

  const compatibleGroups = getCompatibleBloodGroups(request.bloodGroup)
  if (!profile.bloodGroup || !compatibleGroups.includes(profile.bloodGroup)) {
    throw new DonationRequestServiceError(
      'Only compatible donors can respond to this emergency request.',
      403
    )
  }

  return profile
}

function findOwnResponse(
  request: DonationRequestDocument,
  donorId: string
): OwnDonorResponse | null {
  const response = request.donorResponses?.find(
    (item) => item.donorId === donorId
  )

  if (!response) return null

  return {
    status: response.status,
    respondedAt: response.respondedAt.toISOString(),
  }
}

function getActiveExpiryFilter(now: Date) {
  return {
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  }
}

export async function submitEmergencyDonorResponse(
  donor: AuthenticatedUser,
  donationId: unknown,
  body: unknown,
  now = new Date()
): Promise<OwnDonorResponse> {
  const status = parseResponseStatus(body)
  const id = parseDonationId(donationId)
  const request = await loadEmergencyRequest(id)

  await assertCanRespond(donor, request)
  assertRequestIsActive(request, now)

  const responseEntry = {
    donorId: donor.authUserId,
    status,
    respondedAt: now,
  }
  const duplicateFilter = {
    'donorResponses.donorId': { $ne: donor.authUserId },
  }
  let updated

  if (status === 'accepted') {
    updated = await DonationRequest.findOneAndUpdate(
      {
        _id: id,
        requestType: 'emergency',
        status: 'pending',
        ...getActiveExpiryFilter(now),
        ...duplicateFilter,
      },
      {
        $set: { status: 'inprogress' },
        $push: { donorResponses: responseEntry },
      },
      { new: true, runValidators: true }
    )
  }

  if (!updated) {
    updated = await DonationRequest.findOneAndUpdate(
      {
        _id: id,
        requestType: 'emergency',
        status:
          status === 'accepted'
            ? 'inprogress'
            : { $in: ['pending', 'inprogress'] },
        ...getActiveExpiryFilter(now),
        ...duplicateFilter,
      },
      {
        $push: { donorResponses: responseEntry },
      },
      { new: true, runValidators: true }
    )
  }

  if (!updated) {
    throw new DonationRequestServiceError(
      'This response could not be saved. You may have already responded or the request is no longer active.',
      400
    )
  }

  const savedResponse = findOwnResponse(updated, donor.authUserId)
  if (!savedResponse) {
    throw new DonationRequestServiceError(
      'This response could not be saved. Please try again.',
      400
    )
  }

  return savedResponse
}

function parseDonorId(body: unknown): string {
  const donorId =
    typeof body === 'object' && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).donorId
      : undefined

  if (typeof donorId !== 'string' || !isValidObjectId(donorId)) {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      { donorId: 'Select a valid accepted donor.' }
    )
  }

  return donorId
}

async function assertCanConfirmEmergencyDonor(
  owner: AuthenticatedUser,
  request: DonationRequestDocument
) {
  const profile = await Profile.findOne({ authUserId: owner.authUserId })

  if (!profile || profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Only active request owners can confirm emergency donors.',
      403
    )
  }

  if (request.requesterAuthUserId !== owner.authUserId) {
    throw new DonationRequestServiceError(
      'Only the request owner can confirm an emergency donor.',
      403
    )
  }
}

async function loadDonorDetails(donorId: string) {
  const donor = await authDatabase.collection('user').findOne(
    { _id: new ObjectId(donorId) },
    { projection: { name: 1, email: 1 } }
  )

  if (
    !donor ||
    typeof donor.name !== 'string' ||
    typeof donor.email !== 'string'
  ) {
    throw new DonationRequestServiceError('Accepted donor not found.', 404)
  }

  return { name: donor.name, email: donor.email }
}

export async function confirmEmergencyDonor(
  owner: AuthenticatedUser,
  donationId: unknown,
  body: unknown,
  now = new Date()
): Promise<DonationRequestDocument> {
  const id = parseDonationId(donationId)
  const donorId = parseDonorId(body)
  const request = await loadEmergencyRequest(id)

  await assertCanConfirmEmergencyDonor(owner, request)

  if (request.status !== 'inprogress') {
    throw new DonationRequestServiceError(
      'An emergency donor can only be confirmed for an inprogress request.',
      400
    )
  }

  if (request.expiresAt && request.expiresAt.getTime() <= now.getTime()) {
    throw new DonationRequestServiceError(
      'This emergency request has expired.',
      400
    )
  }

  if (request.donorAuthUserId) {
    throw new DonationRequestServiceError(
      'An emergency donor has already been confirmed.',
      400
    )
  }

  const acceptedResponse = request.donorResponses?.find(
    (response) => response.donorId === donorId && response.status === 'accepted'
  )

  if (!acceptedResponse) {
    throw new DonationRequestServiceError(
      'Only an accepted donor can be confirmed.',
      400
    )
  }

  const donor = await loadDonorDetails(donorId)
  const updated = await DonationRequest.findOneAndUpdate(
    {
      _id: id,
      requestType: 'emergency',
      status: 'inprogress',
      donorAuthUserId: { $in: [null] },
      donorResponses: {
        $elemMatch: { donorId, status: 'accepted' },
      },
      ...getActiveExpiryFilter(now),
    },
    {
      $set: {
        donorAuthUserId: donorId,
        donorName: donor.name,
        donorEmail: donor.email,
      },
    },
    { new: true, runValidators: true }
  )

  if (!updated) {
    throw new DonationRequestServiceError(
      'This donor could not be confirmed. Another donor may already be confirmed.',
      400
    )
  }

  return updated
}

export async function getMyEmergencyMatch(
  donor: AuthenticatedUser,
  donationId: unknown
): Promise<{
  donor: MatchedDonor | null
  response: OwnDonorResponse | null
}> {
  const request = await loadEmergencyRequest(donationId)
  const profile = await assertCanRespond(donor, request)
  const response = findOwnResponse(request, donor.authUserId)
  const compatibleGroups = getCompatibleBloodGroups(request.bloodGroup)

  if (!profile.bloodGroup || !compatibleGroups.includes(profile.bloodGroup)) {
    return { donor: null, response }
  }

  const namesById = await loadDonorNames([donor.authUserId])

  return {
    donor: {
      name: namesById.get(donor.authUserId) ?? 'Donor',
      avatar: profile.avatar ?? null,
      bloodGroup: profile.bloodGroup,
      district: profile.district ?? null,
      upazila: profile.upazila ?? null,
    },
    response,
  }
}

async function assertCanViewResponses(
  viewer: AuthenticatedUser,
  request: DonationRequestDocument
) {
  const profile = await Profile.findOne({ authUserId: viewer.authUserId })

  if (!profile || profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'You do not have permission to view donor responses.',
      403
    )
  }

  const isOwner = request.requesterAuthUserId === viewer.authUserId
  const canManage =
    profile.role === 'admin' || profile.role === 'volunteer'

  if (!isOwner && !canManage) {
    throw new DonationRequestServiceError(
      'You do not have permission to view donor responses.',
      403
    )
  }
}

export async function getEmergencyRequestResponses(
  viewer: AuthenticatedUser,
  donationId: unknown
): Promise<EmergencyDonorResponse[]> {
  const request = await loadEmergencyRequest(donationId)
  await assertCanViewResponses(viewer, request)

  const storedResponses = request.donorResponses ?? []
  if (storedResponses.length === 0) return []

  const donorIds = [...new Set(storedResponses.map((item) => item.donorId))]
  const profiles = await Profile.find({
    authUserId: { $in: donorIds },
  })
    .select('authUserId avatar bloodGroup district upazila')
    .lean()
  const namesById = await loadDonorNames(donorIds)
  const profilesById = new Map(profiles.map((profile) => [profile.authUserId, profile]))

  return storedResponses.flatMap((response) => {
    const profile = profilesById.get(response.donorId)
    if (!profile) return []

    return [
      {
        donorId: response.donorId,
        status: response.status,
        respondedAt: response.respondedAt.toISOString(),
        name: namesById.get(response.donorId) ?? 'Donor',
        avatar: profile.avatar ?? null,
        bloodGroup: profile.bloodGroup ?? null,
        district: profile.district ?? null,
        upazila: profile.upazila ?? null,
      },
    ]
  })
}
