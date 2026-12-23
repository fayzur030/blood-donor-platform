'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { API_BASE_URL } from '@/config/env'
import { authClient } from '@/lib/auth-client'
import { apiFetch } from '@/lib/api'
import type {
  DashboardProfile,
  DashboardRole,
  DashboardUser,
} from '@/types/user'

interface DashboardContextValue {
  user: DashboardUser | null
  profile: DashboardProfile
  role: DashboardRole | null
  isAuthenticated: boolean
  isLoading: boolean
  updateProfile: (profile: Partial<DashboardProfile>) => void
  handleLogout: () => Promise<void>
}

const DEFAULT_PROFILE: DashboardProfile = {
  avatar: null,
  bloodGroup: null,
  district: null,
  upazila: null,
  role: null,
  status: 'active',
}

const DashboardContext = createContext<DashboardContextValue | null>(null)

export function DashboardProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [loadedProfile, setLoadedProfile] = useState<{
    userId: string
    data: DashboardProfile
  } | null>(null)

  const sessionUser = session?.user
  const userId = sessionUser?.id

  useEffect(() => {
    if (!userId) return

    const controller = new AbortController()
    const apiBase = API_BASE_URL.replace(/\/$/, '')

    apiFetch(`${apiBase}/users/profile`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null
        return (await response.json()) as {
          data?: Partial<DashboardProfile>
        }
      })
      .then((result) => {
        if (controller.signal.aborted) return
        const data = result?.data
        const resolvedRole: DashboardRole | null =
          data?.role === 'admin' ||
          data?.role === 'volunteer' ||
          data?.role === 'donor'
            ? data.role
            : null

        setLoadedProfile({
          userId,
          data: {
            name: data?.name ?? null,
            avatar: data?.avatar ?? null,
            bloodGroup: data?.bloodGroup ?? null,
            district: data?.district ?? null,
            upazila: data?.upazila ?? null,
            role: resolvedRole,
            status: data?.status === 'blocked' ? 'blocked' : 'active',
          },
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadedProfile({ userId, data: DEFAULT_PROFILE })
        }
      })

    return () => controller.abort()
  }, [userId])

  const isProfileLoading = Boolean(userId) && loadedProfile?.userId !== userId
  const profile =
    userId && loadedProfile?.userId === userId
      ? loadedProfile.data
      : DEFAULT_PROFILE

  const user: DashboardUser | null = sessionUser
    ? {
        id: sessionUser.id,
        name: profile.name ?? sessionUser.name ?? 'User',
        email: sessionUser.email ?? '',
      }
    : null

  function updateProfile(profileUpdates: Partial<DashboardProfile>) {
    if (!userId) return

    setLoadedProfile((current) => ({
      userId,
      data: {
        ...(current?.userId === userId ? current.data : DEFAULT_PROFILE),
        ...profileUpdates,
      },
    }))
  }

  const handleLogout = async () => {
    try {
      const result = await authClient.signOut()
      if (result.error) {
        toast.error('Unable to log out. Please try again.')
        return
      }
      toast.success('You have been logged out.')
      router.replace('/')
      router.refresh()
    } catch {
      toast.error('Unable to log out. Please try again.')
    }
  }

  return (
    <DashboardContext.Provider
      value={{
        user,
        profile,
        role: profile.role,
        isAuthenticated: Boolean(sessionUser),
        isLoading: isPending || isProfileLoading,
        updateProfile,
        handleLogout,
      }}
    >
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboard() {
  const ctx = useContext(DashboardContext)
  if (!ctx) {
    throw new Error('useDashboard must be used within a DashboardProvider')
  }
  return ctx
}
