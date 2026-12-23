export interface VolunteerDashboardData {
  totalFunding: number | null
  totalDonors: number
  totalDonationRequests: number
  requestStatusDistribution: Array<{
    status: 'pending' | 'inprogress' | 'done' | 'canceled'
    count: number
  }>
  requestCreationByMonth: Array<{
    year: number
    month: number
    count: number
  }>
}
