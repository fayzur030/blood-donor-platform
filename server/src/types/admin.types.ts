import type { DonationRequestStatus } from "../modules/donations/donation.model.js";
import type {
  ProfileRole,
  ProfileStatus,
} from "../modules/users/profile.model.js";

export type AdminUsersQuery = {
  status?: unknown;
  search?: unknown;
  q?: unknown;
  page?: unknown;
  limit?: unknown;
};

export type AdminUsersPage = {
  users: AdminUserRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type AdminUserRecord = {
  id: string;
  profileId: string;
  name: string;
  email: string;
  avatar: string | null;
  bloodGroup: string | null;
  role: ProfileRole;
  status: ProfileStatus;
};

export type AdminDashboardStats = {
  totalUsers: number;
  totalDonationRequests: number;
  requestStatusDistribution: Array<{
    status: DonationRequestStatus;
    count: number;
  }>;
  requestCreationByMonth: Array<{
    year: number;
    month: number;
    count: number;
  }>;
  totalFunding: number;
};
