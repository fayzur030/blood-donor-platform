import { ObjectId } from 'mongodb'
import { isValidObjectId } from 'mongoose'

import { authDatabase } from '../../config/database.js'
import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import { Profile } from '../users/profile.model.js'
import {
  DonationRequest,
  type DonationRequestDocument,
} from './donation.model.js'
import { DonationRequestServiceError } from './donation.service.js'

const COMPATIBLE_DONOR_GROUPS: Record<string, readonly string[]> = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
}

export type MatchedDonor = {
  name: string
  avatar: string | null
  bloodGroup: string | null
  district: string | null
  upazila: string | null
}

export function getCompatibleBloodGroups(bloodGroup: string): string[] {
  return [...(COMPATIBLE_DONOR_GROUPS[bloodGroup] ?? [])]
}

function getDonorMatchScore(
  donor: {
    bloodGroup?: string | null
    district?: string | null
    upazila?: string | null
  },
  request: DonationRequestDocument
): number {
  let score = 0

  if (donor.bloodGroup === request.bloodGroup) {
    score += 100
  }

  if (donor.upazila && donor.upazila === request.upazila) {
    score += 10
  } else if (donor.district && donor.district === request.district) {
    score += 5
  }

  return score
}

function parseEmergencyRequestId(donationId: unknown): string {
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
  const id = parseEmergencyRequestId(donationId)
  const request = await DonationRequest.findById(id)

  if (!request || request.requestType !== 'emergency') {
    throw new DonationRequestServiceError(
      'Emergency donation request not found.',
      404
    )
  }

  return request
}

async function assertCanViewMatches(
  viewer: AuthenticatedUser,
  request: DonationRequestDocument
) {
  const profile = await Profile.findOne({ authUserId: viewer.authUserId })

  if (!profile || profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'You do not have permission to view matched donors for this request.',
      403
    )
  }

  const isOwner = request.requesterAuthUserId === viewer.authUserId
  const canManageMatches =
    profile.role === 'admin' || profile.role === 'volunteer'

  if (!isOwner && !canManageMatches) {
    throw new DonationRequestServiceError(
      'You do not have permission to view matched donors for this request.',
      403
    )
  }
}

function assertRequestIsActive(
  request: DonationRequestDocument,
  now: Date
): void {
  if (request.status !== 'pending') {
    throw new DonationRequestServiceError(
      'Only pending emergency requests can be matched.',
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

function removeDuplicateDonors(
  profiles: Array<{
    authUserId: string
    avatar?: string | null
    bloodGroup?: string | null
    district?: string | null
    upazila?: string | null
  }>,
  requesterAuthUserId: string
) {
  const seenUserIds = new Set<string>()

  return profiles.filter((profile) => {
    if (
      !profile.authUserId ||
      profile.authUserId === requesterAuthUserId ||
      seenUserIds.has(profile.authUserId)
    ) {
      return false
    }

    seenUserIds.add(profile.authUserId)
    return true
  })
}

export async function loadDonorNames(authUserIds: string[]) {
  const objectIds = authUserIds
    .filter((authUserId) => ObjectId.isValid(authUserId))
    .map((authUserId) => new ObjectId(authUserId))

  if (objectIds.length === 0) {
    return new Map<string, string>()
  }

  const users = await authDatabase
    .collection('user')
    .find(
      { _id: { $in: objectIds } },
      { projection: { _id: 1, name: 1 } }
    )
    .toArray()

  return new Map(
    users.map((user) => [
      user._id.toString(),
      typeof user.name === 'string' ? user.name : 'Donor',
    ])
  )
}

async function findMatchedDonors(
  request: DonationRequestDocument
): Promise<MatchedDonor[]> {
  const compatibleGroups = getCompatibleBloodGroups(request.bloodGroup)

  if (compatibleGroups.length === 0) {
    return []
  }

  const profiles = await Profile.find({
    role: 'donor',
    status: 'active',
    searchVisible: { $ne: false },
    bloodGroup: { $in: compatibleGroups },
    authUserId: { $ne: request.requesterAuthUserId },
  })
    .select('authUserId avatar bloodGroup district upazila')
    .lean()

  const uniqueProfiles = removeDuplicateDonors(
    profiles,
    request.requesterAuthUserId
  )
  const namesById = await loadDonorNames(
    uniqueProfiles.map((profile) => profile.authUserId)
  )

  const rankedDonors = uniqueProfiles.map((profile) => ({
    name: namesById.get(profile.authUserId) ?? 'Donor',
    avatar: profile.avatar ?? null,
    bloodGroup: profile.bloodGroup ?? null,
    district: profile.district ?? null,
    upazila: profile.upazila ?? null,
    score: getDonorMatchScore(profile, request),
  }))

  rankedDonors.sort(
    (first, second) =>
      second.score - first.score ||
      first.name.localeCompare(second.name)
  )

  return rankedDonors.map(({ score: _score, ...donor }) => donor)
}

export async function getMatchedDonorsForEmergencyRequest(
  viewer: AuthenticatedUser,
  donationId: unknown,
  now = new Date()
): Promise<MatchedDonor[]> {
  const request = await loadEmergencyRequest(donationId)
  await assertCanViewMatches(viewer, request)
  assertRequestIsActive(request, now)

  return findMatchedDonors(request)
}
