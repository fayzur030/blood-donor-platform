import { EmergencyRequestDetails } from '@/features/donations/components/emergency-request-details'

interface EmergencyRequestPageProps {
  params: Promise<{ locale: string; id: string }>
}

export default async function Page({ params }: EmergencyRequestPageProps) {
  const { id } = await params
  return <EmergencyRequestDetails donationId={id} />
}
