'use client'

import { useState } from 'react'
import { PlusCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import RoleGuard from '@/components/auth/RoleGuard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@/features/auth/data/bangladesh-locations'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'

function CreateDonationRequestContent() {
  const { user } = useDashboard()
  const [district, setDistrict] = useState('')
  const [upazila, setUpazila] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')

  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === district)?.upazilas ?? []

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    toast.info(
      'Donation request submission will be connected when the donations API is added.'
    )
  }

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          Create Donation Request
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          Provide recipient and hospital details to request an urgent blood
          donation.
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>
            Request Details
          </CardTitle>
          <CardDescription>
            Requester information is automatically linked to your account.
          </CardDescription>
        </CardHeader>

        <CardContent className='pt-6'>
          <form onSubmit={handleSubmit} className='space-y-5'>
            <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='requester-name'>Requester Name</Label>
                <Input
                  id='requester-name'
                  value={user?.name ?? ''}
                  disabled
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='requester-email'>Requester Email</Label>
                <Input
                  id='requester-email'
                  value={user?.email ?? ''}
                  disabled
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='recipient-name'>Recipient Name</Label>
                <Input
                  id='recipient-name'
                  placeholder='Enter patient or recipient name'
                  required
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='req-blood-group'>Blood Group</Label>
                <Select
                  value={bloodGroup}
                  onValueChange={(val) => setBloodGroup(val ?? '')}
                >
                  <SelectTrigger id='req-blood-group'>
                    <SelectValue placeholder='Select blood group' />
                  </SelectTrigger>
                  <SelectContent>
                    {BLOOD_GROUPS.map((bg) => (
                      <SelectItem key={bg} value={bg}>
                        {bg}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='req-district'>Recipient District</Label>
                <Select
                  value={district}
                  onValueChange={(val) => {
                    setDistrict(val ?? '')
                    setUpazila('')
                  }}
                >
                  <SelectTrigger id='req-district'>
                    <SelectValue placeholder='Select district' />
                  </SelectTrigger>
                  <SelectContent>
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <SelectItem key={d.name} value={d.name}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='req-upazila'>Recipient Upazila</Label>
                <Select
                  value={upazila}
                  onValueChange={(val) => setUpazila(val ?? '')}
                  disabled={!district}
                >
                  <SelectTrigger id='req-upazila'>
                    <SelectValue placeholder='Select upazila' />
                  </SelectTrigger>
                  <SelectContent>
                    {availableUpazilas.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='hospital-name'>Hospital Name</Label>
                <Input
                  id='hospital-name'
                  placeholder='e.g. Dhaka Medical College Hospital'
                  required
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='full-address'>Full Address Line</Label>
                <Input
                  id='full-address'
                  placeholder='Ward, road, or street address'
                  required
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donation-date'>Donation Date</Label>
                <Input id='donation-date' type='date' required />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donation-time'>Donation Time</Label>
                <Input id='donation-time' type='time' required />
              </div>

              <div className='space-y-2 sm:col-span-2'>
                <Label htmlFor='request-message'>Request Message</Label>
                <textarea
                  id='request-message'
                  rows={3}
                  placeholder='Share why blood is needed and any helpful instructions for the donor…'
                  className='w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'
                  required
                />
              </div>
            </div>

            <div className='flex justify-end border-t border-border/60 pt-4'>
              <Button type='submit' size='lg' className='gap-2'>
                <PlusCircle className='size-4' aria-hidden='true' />
                Submit Request
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function CreateDonationRequestPage() {
  return (
    <RoleGuard allowedRoles={['donor']}>
      <CreateDonationRequestContent />
    </RoleGuard>
  )
}
