import { ObjectId } from "mongodb";

import {
  findDistrictByName,
  isValidDistrictAndUpazila,
} from "../../shared/bangladesh-locations.js";
import { authDatabase } from "../../config/database.js";
import type { FieldErrors } from "../../types/common.types.js";
import { isAllowedBloodGroup } from "../../utils/blood-groups.js";
import { Profile } from "../users/profile.model.js";

type DonorSearchQuery = {
  bloodGroup?: unknown;
  district?: unknown;
  upazila?: unknown;
};

type DonorSearchFilters = {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
};

export type DonorSearchResult = {
  name: string;
  avatar: string | null;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
};

export class DonorSearchServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "DonorSearchServiceError";
  }
}

function parseOptionalLocation(value: unknown, field: string) {
  if (value === undefined || value === "") return undefined;

  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.trim().length > 100 ||
    // Allow parentheses because some valid upazila names use them,
    // such as "Nesarabad (Swarupkati)".
    !/^[\p{L}\p{M} .'()-]+$/u.test(value.trim())
  ) {
    throw new DonorSearchServiceError(
      "Select valid donor search filters.",
      400,
      { [field]: "Select a valid location." },
    );
  }

  return value.trim();
}

function parseDonorSearchFilters(query: DonorSearchQuery): DonorSearchFilters {
  const supportedKeys = new Set(["bloodGroup", "district", "upazila"]);
  const unsupportedKey = Object.keys(query).find((key) => !supportedKeys.has(key));

  if (unsupportedKey) {
    throw new DonorSearchServiceError(
      "Search contains an unsupported filter.",
      400,
      { [unsupportedKey]: "This filter is not supported." },
    );
  }

  let bloodGroup: string | undefined;

  if (query.bloodGroup !== undefined && query.bloodGroup !== "") {
    if (!isAllowedBloodGroup(query.bloodGroup)) {
      throw new DonorSearchServiceError(
        "Select valid donor search filters.",
        400,
        { bloodGroup: "Select a valid blood group." },
      );
    }
    bloodGroup = query.bloodGroup;
  }

  const district = parseOptionalLocation(query.district, "district");
  const upazila = parseOptionalLocation(query.upazila, "upazila");

  if (district && !findDistrictByName(district)) {
    throw new DonorSearchServiceError(
      "Select a valid district.",
      400,
      { district: "Select a district from the list." },
    );
  }

  if (!bloodGroup && !district && !upazila) {
    throw new DonorSearchServiceError(
      "Choose at least one filter before searching.",
      400,
      { filters: "Choose a blood group, district, or upazila." },
    );
  }

  if (upazila && !district) {
    throw new DonorSearchServiceError(
      "Select a district before selecting an upazila.",
      400,
      { upazila: "Select a district first." },
    );
  }

  if (
    upazila &&
    district &&
    !isValidDistrictAndUpazila(district, upazila)
  ) {
    throw new DonorSearchServiceError(
      "Select a valid upazila for the selected district.",
      400,
      { upazila: "Select an upazila from the selected district." },
    );
  }

  return { bloodGroup, district, upazila };
}

export async function searchDonors(query: DonorSearchQuery) {
  const filters = parseDonorSearchFilters(query);
  const profileFilter: Record<string, unknown> = {
    role: "donor",
    status: "active",
  };

  if (filters.bloodGroup) profileFilter.bloodGroup = filters.bloodGroup;
  if (filters.district) profileFilter.district = filters.district;
  if (filters.upazila) profileFilter.upazila = filters.upazila;

  const profiles = await Profile.find(profileFilter)
    .select("authUserId avatar bloodGroup district upazila")
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  const authUserIds = profiles
    .map(({ authUserId }) => authUserId)
    .filter(ObjectId.isValid)
    .map((authUserId) => new ObjectId(authUserId));

  const users =
    authUserIds.length > 0
      ? await authDatabase
          .collection("user")
          .find(
            { _id: { $in: authUserIds } },
            { projection: { _id: 1, name: 1 } },
          )
          .toArray()
      : [];

  const namesById = new Map(
    users.map((user) => [
      user._id.toString(),
      typeof user.name === "string" ? user.name : "Donor",
    ]),
  );

  return profiles.map((profile) => ({
    name: namesById.get(profile.authUserId) ?? "Donor",
    avatar: profile.avatar ?? null,
    bloodGroup: profile.bloodGroup ?? null,
    district: profile.district ?? null,
    upazila: profile.upazila ?? null,
  } satisfies DonorSearchResult));
}
