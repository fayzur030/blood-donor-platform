'use client'

import { useState } from 'react'
import { Droplet, MapPin, Pencil, Save, User, X } from 'lucide-react'
import { toast } from 'sonner'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import RoleGuard from '@/components/auth/RoleGuard'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AccountStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { ROLE_META } from '@/features/dashboards/nav-config'
import {
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@/features/auth/data/bangladesh-locations'

function DashboardProfileContent() {
  const { user, profile, role } = useDashboard()
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [bloodGroup, setBloodGroup] = useState(profile.bloodGroup ?? '')
  const [district, setDistrict] = useState(profile.district ?? '')
  const [upazila, setUpazila] = useState(profile.upazila ?? '')

  if (role === null) return null

  const roleMeta = ROLE_META[role]
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === district)?.upazilas ?? []

  function startEditing() {
    setName(user?.name ?? '')
    setBloodGroup(profile.bloodGroup ?? '')
    setDistrict(profile.district ?? '')
    setUpazila(profile.upazila ?? '')
    setIsEditing(true)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    toast.info('Profile update endpoint will be connected in the next phase.')
    setIsEditing(false)
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
            Profile
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            View and manage your personal blood donation profile information.
          </p>
        </div>

        {!isEditing && (
          <Button onClick={startEditing} className='gap-2 self-start sm:self-auto'>
            <Pencil className='size-4' aria-hidden='true' />
            Edit Profile
          </Button>
        )}
      </div>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        {/* Profile Summary Card */}
        <Card className='border-border/80 bg-card shadow-none lg:col-span-4'>
          <CardContent className='flex flex-col items-center p-6 text-center'>
            <Avatar className='size-24 border-2 border-primary/25'>
              <AvatarImage src={profile.avatar ?? undefined} alt='' />
              <AvatarFallback>
                <User className='size-10' aria-hidden='true' />
              </AvatarFallback>
            </Avatar>

            <h2 className='mt-4 font-heading text-xl font-semibold text-foreground'>
              {user?.name ?? 'User'}
            </h2>
            <p className='mt-0.5 text-sm text-muted-foreground'>
              {user?.email ?? 'No email available'}
            </p>

            <div className='mt-4 flex flex-wrap items-center justify-center gap-2'>
              <Badge variant='outline' className={roleMeta.badgeClassName}>
                {roleMeta.label}
              </Badge>
              <AccountStatusBadge status={profile.status} />
            </div>

            <div className='mt-6 w-full space-y-2.5 border-t border-border/60 pt-5 text-left text-sm'>
              <div className='flex items-center justify-between'>
                <span className='inline-flex items-center gap-1.5 text-muted-foreground'>
                  <Droplet className='size-4 text-primary' aria-hidden='true' />
                  Blood Group
                </span>
                <span className='font-heading font-semibold text-foreground'>
                  {profile.bloodGroup ?? 'Not set'}
                </span>
              </div>
              <div className='flex items-center justify-between'>
                <span className='inline-flex items-center gap-1.5 text-muted-foreground'>
                  <MapPin className='size-4' aria-hidden='true' />
                  Location
                </span>
                <span className='font-medium text-foreground'>
                  {[profile.upazila, profile.district].filter(Boolean).join(', ') ||
                    'Not set'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Details / Edit Form */}
        <Card className='border-border/80 bg-card shadow-none lg:col-span-8'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='font-heading text-lg font-semibold'>
              Account Details
            </CardTitle>
            <CardDescription>
              Email address and account role are managed securely by the system.
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-6'>
            <form onSubmit={handleSave} className='space-y-5'>
              <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='profile-name'>Full Name</Label>
                  <Input
                    id='profile-name'
                    value={isEditing ? name : (user?.name ?? '')}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!isEditing}
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='profile-email'>Email Address</Label>
                  <Input
                    id='profile-email'
                    value={user?.email ?? ''}
                    disabled
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='profile-blood-group'>Blood Group</Label>
                  {isEditing ? (
                    <Select
                      value={bloodGroup}
                      onValueChange={(val) => setBloodGroup(val ?? '')}
                    >
                      <SelectTrigger id='profile-blood-group'>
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
                  ) : (
                    <Input
                      id='profile-blood-group'
                      value={profile.bloodGroup ?? 'Not set'}
                      disabled
                    />
                  )}
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='profile-district'>District</Label>
                  {isEditing ? (
                    <Select
                      value={district}
                      onValueChange={(val) => {
                        setDistrict(val ?? '')
                        setUpazila('')
                      }}
                    >
                      <SelectTrigger id='profile-district'>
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
                  ) : (
                    <Input
                      id='profile-district'
                      value={profile.district ?? 'Not set'}
                      disabled
                    />
                  )}
                </div>

                <div className='space-y-2 sm:col-span-2'>
                  <Label htmlFor='profile-upazila'>Upazila</Label>
                  {isEditing ? (
                    <Select
                      value={upazila}
                      onValueChange={(val) => setUpazila(val ?? '')}
                      disabled={!district}
                    >
                      <SelectTrigger id='profile-upazila'>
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
                  ) : (
                    <Input
                      id='profile-upazila'
                      value={profile.upazila ?? 'Not set'}
                      disabled
                    />
                  )}
                </div>
              </div>

              {isEditing && (
                <div className='flex flex-wrap items-center justify-end gap-3 border-t border-border/60 pt-4'>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setIsEditing(false)}
                    className='gap-1.5'
                  >
                    <X className='size-4' aria-hidden='true' />
                    Cancel
                  </Button>
                  <Button type='submit' className='gap-1.5'>
                    <Save className='size-4' aria-hidden='true' />
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function DashboardProfilePage() {
  return (
    <RoleGuard allowedRoles={['admin', 'donor', 'volunteer']}>
      <DashboardProfileContent />
    </RoleGuard>
  )
}
