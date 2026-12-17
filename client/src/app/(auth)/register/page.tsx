import type { Metadata } from 'next'
import { Droplet, HeartHandshake, MapPinned } from 'lucide-react'

import { RegisterForm } from '@/features/auth/components/register-form'

export const metadata: Metadata = {
  title: 'Create Account | Blood Donation Platform',
  description:
    'Register as a blood donor to connect with people in need and support life-saving donation requests.',
}

const HIGHLIGHTS = [
  {
    icon: Droplet,
    title: 'Be ready to help',
    description:
      'Create your donor profile with blood group and location details.',
  },
  {
    icon: MapPinned,
    title: 'Local donor matching',
    description:
      'District and upazila information helps people find nearby donors.',
  },
  {
    icon: HeartHandshake,
    title: 'Community impact',
    description:
      'A simple registration can make a life-saving connection possible.',
  },
] as const

export default function RegisterPage() {
  return (
    <main className='relative overflow-hidden bg-background'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_70%_60%_at_50%_-10%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_72%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute top-24 -left-24 size-72 rounded-full bg-primary/5 blur-3xl'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute top-40 -right-24 size-72 rounded-full bg-secondary/5 blur-3xl'
      />

      <div className='relative mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16'>
        <div className='grid items-start gap-10  lg:gap-12 xl:gap-16'>
          <div className='mx-auto w-full max-w-2xl lg:mx-0'>
            <RegisterForm />
          </div>
        </div>
      </div>
    </main>
  )
}
