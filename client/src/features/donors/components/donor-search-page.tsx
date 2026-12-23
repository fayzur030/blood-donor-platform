'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, MapPin, Search, Users } from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { cn } from '@/lib/utils'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { BANGLADESH_DISTRICTS } from '@shared/bangladesh-locations'
import type {
  DonorSearchFilters,
  DonorSearchResult,
} from '@/types/donor'
import {
  DonorSearchApiError,
  searchDonors,
} from '@/features/donors/services/donors'
import { BLOOD_GROUPS } from '@/lib/blood-groups'

const FILTER_KEYS = ['bloodGroup', 'district', 'upazila'] as const

function formatSearchUrl(pathname: string, filters: DonorSearchFilters) {
  const params = new URLSearchParams()
  if (filters.bloodGroup) params.set('bloodGroup', filters.bloodGroup)
  if (filters.district) params.set('district', filters.district)
  if (filters.upazila) params.set('upazila', filters.upazila)
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

function donorDetailsHref(
  donor: DonorSearchResult,
  searchFilters: DonorSearchFilters,
) {
  const params = new URLSearchParams()
  params.set('name', donor.name)
  if (donor.avatar) params.set('avatar', donor.avatar)
  if (donor.bloodGroup) params.set('bloodGroup', donor.bloodGroup)
  if (donor.district) params.set('district', donor.district)
  if (donor.upazila) params.set('upazila', donor.upazila)
  const returnTo = formatSearchUrl('/search', searchFilters)
  params.set('returnTo', returnTo)

  const slug = donor.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'donor'

  return `/donors/${encodeURIComponent(slug)}?${params.toString()}`
}

export function DonorSearchPage() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchParamsKey = searchParams.toString()
  const [bloodGroup, setBloodGroup] = useState('')
  const [district, setDistrict] = useState('')
  const [upazila, setUpazila] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const [results, setResults] = useState<DonorSearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [canRetry, setCanRetry] = useState(false)
  const [filterError, setFilterError] = useState<string | null>(null)
  const [lastSearch, setLastSearch] = useState<DonorSearchFilters | null>(null)
  const [reloadTrigger, setReloadTrigger] = useState(0)

  const availableUpazilas = useMemo(
    () => BANGLADESH_DISTRICTS.find((item) => item.name === district)?.upazilas ?? [],
    [district],
  )

  useEffect(() => {
    const params = new URLSearchParams(searchParamsKey)
    const allowedKeys = new Set<string>(FILTER_KEYS)
    const unsupportedKey = [...params.keys()].find((key) => !allowedKeys.has(key))

    if (unsupportedKey) {
      // Keep the controlled filters in sync when browser navigation reaches an invalid URL.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBloodGroup('')
      setDistrict('')
      setUpazila('')
      setHasSearched(false)
      setResults([])
      setError(`Unsupported search parameter: ${unsupportedKey}.`)
      setCanRetry(false)
      setFilterError(null)
      return
    }

    const values = Object.fromEntries(
      FILTER_KEYS.map((key) => [key, params.getAll(key)]),
    ) as Record<(typeof FILTER_KEYS)[number], string[]>
    const duplicateKey = FILTER_KEYS.find((key) => values[key].length > 1)

    if (duplicateKey) {
      setHasSearched(false)
      setResults([])
      setError(`Use only one ${duplicateKey} value.`)
      setCanRetry(false)
      setFilterError(null)
      return
    }

    const rawFilters = {
      bloodGroup: values.bloodGroup[0] ?? '',
      district: values.district[0] ?? '',
      upazila: values.upazila[0] ?? '',
    }
    const hasEmptyValue = FILTER_KEYS.some(
      (key) => values[key].length === 1 && values[key][0] === '',
    )

    if (hasEmptyValue) {
      setCanRetry(false)
      const canonicalFilters = {
        ...(rawFilters.bloodGroup ? { bloodGroup: rawFilters.bloodGroup } : {}),
        ...(rawFilters.district ? { district: rawFilters.district } : {}),
        ...(rawFilters.upazila ? { upazila: rawFilters.upazila } : {}),
      }
      router.replace(formatSearchUrl(pathname, canonicalFilters), { scroll: false })
      return
    }

    const bloodGroupIsValid =
      !rawFilters.bloodGroup ||
      (BLOOD_GROUPS as readonly string[]).includes(rawFilters.bloodGroup)
    const districtEntry = BANGLADESH_DISTRICTS.find(
      (item) => item.name === rawFilters.district,
    )
    const districtIsValid = !rawFilters.district || Boolean(districtEntry)
    const upazilaIsValid =
      !rawFilters.upazila ||
      Boolean(
        districtEntry?.upazilas.includes(rawFilters.upazila),
      )

    setBloodGroup(bloodGroupIsValid ? rawFilters.bloodGroup : '')
    setDistrict(districtIsValid ? rawFilters.district : '')
    setUpazila(upazilaIsValid ? rawFilters.upazila : '')
    setFilterError(null)

    if (!bloodGroupIsValid || !districtIsValid || !upazilaIsValid) {
      setHasSearched(false)
      setResults([])
      setError('The search URL contains an invalid blood group or location.')
      setCanRetry(false)
      return
    }

    const filters: DonorSearchFilters = {
      ...(rawFilters.bloodGroup ? { bloodGroup: rawFilters.bloodGroup } : {}),
      ...(rawFilters.district ? { district: rawFilters.district } : {}),
      ...(rawFilters.upazila ? { upazila: rawFilters.upazila } : {}),
    }

    if (Object.keys(filters).length === 0) {
      setHasSearched(false)
      setResults([])
      setIsLoading(false)
      setError(null)
      setCanRetry(false)
      return
    }

    const controller = new AbortController()
    setHasSearched(true)
    setIsLoading(true)
    setError(null)
    setCanRetry(false)
    setLastSearch(filters)

    searchDonors(filters, controller.signal)
      .then(setResults)
      .catch((searchError: unknown) => {
        if (
          searchError instanceof DOMException &&
          searchError.name === 'AbortError'
        ) {
          return
        }
        setResults([])
        setError(
          searchError instanceof DonorSearchApiError
            ? searchError.message
            : 'Donor search could not be completed. Please try again.',
        )
        setCanRetry(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [pathname, reloadTrigger, router, searchParamsKey])

  function clearSearchState() {
    setHasSearched(false)
    setResults([])
    setError(null)
    setCanRetry(false)
    setFilterError(null)
  }

  function handleBloodGroupChange(value: string | null) {
    setBloodGroup(!value || value === '__any__' ? '' : value)
    clearSearchState()
  }

  function handleDistrictChange(value: string | null) {
    setDistrict(!value || value === '__any__' ? '' : value)
    setUpazila('')
    clearSearchState()
  }

  function handleUpazilaChange(value: string | null) {
    setUpazila(!value || value === '__any__' ? '' : value)
    clearSearchState()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const filters: DonorSearchFilters = {
      ...(bloodGroup ? { bloodGroup } : {}),
      ...(district ? { district } : {}),
      ...(upazila ? { upazila } : {}),
    }

    if (Object.keys(filters).length === 0) {
      setFilterError('Choose at least one filter to search for donors.')
      setHasSearched(false)
      setResults([])
      setError(null)
      setCanRetry(false)
      const cleanPath = formatSearchUrl(pathname, {})
      if (cleanPath !== `${pathname}${searchParamsKey ? `?${searchParamsKey}` : ''}`) {
        router.push(cleanPath, { scroll: false })
      }
      return
    }

    const targetUrl = formatSearchUrl(pathname, filters)
    const currentUrl = `${pathname}${searchParamsKey ? `?${searchParamsKey}` : ''}`
    if (targetUrl === currentUrl) {
      setReloadTrigger((trigger) => trigger + 1)
      return
    }

    router.push(targetUrl, { scroll: false })
  }

  return (
    <HomepageMotion>
    <div className='mx-auto w-full max-w-6xl space-y-8'>
      <header className='home-reveal max-w-2xl'>
        <p className='mb-2 text-sm font-semibold text-primary'>Community donor directory</p>
        <h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          Find a Blood Donor
        </h1>
        <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
          Search active donor profiles by blood group and location. Donor email
          addresses and account identifiers are not shown in results.
        </p>
      </header>

      <Card className='home-reveal overflow-hidden border-border/80 bg-card shadow-sm'>
        <CardHeader className='border-b border-border/60 bg-muted/20 pb-5'>
          <CardTitle className='font-heading text-lg font-semibold'>
            Search filters
          </CardTitle>
          <CardDescription>
            Choose one or more filters, then search.
          </CardDescription>
        </CardHeader>
        <CardContent className='pt-6'>
          <form onSubmit={handleSubmit} className='space-y-5'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label htmlFor='donor-search-blood-group'>Blood group</Label>
                <Select
                  value={bloodGroup}
                  onValueChange={handleBloodGroupChange}
                >
                  <SelectTrigger
                    id='donor-search-blood-group'
                    className='min-h-11 w-full'
                  >
                    <SelectValue placeholder='Any blood group' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__any__'>Any blood group</SelectItem>
                    {BLOOD_GROUPS.map((group) => (
                      <SelectItem key={group} value={group}>
                        {group}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donor-search-district'>District</Label>
                <Select value={district} onValueChange={handleDistrictChange}>
                  <SelectTrigger
                    id='donor-search-district'
                    className='min-h-11 w-full'
                  >
                    <SelectValue placeholder='Any district' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__any__'>Any district</SelectItem>
                    {BANGLADESH_DISTRICTS.map((item) => (
                      <SelectItem key={item.name} value={item.name}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donor-search-upazila'>Upazila</Label>
                <Select
                  value={upazila}
                  onValueChange={handleUpazilaChange}
                  disabled={!district}
                >
                  <SelectTrigger
                    id='donor-search-upazila'
                    className='min-h-11 w-full'
                  >
                    <SelectValue
                      placeholder={
                        district ? 'Any upazila' : 'Select a district first'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__any__'>Any upazila</SelectItem>
                    {availableUpazilas.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filterError && (
              <p role='alert' className='text-sm text-destructive'>
                {filterError}
              </p>
            )}

            <div className='flex justify-end border-t border-border/60 pt-4'>
              <Button
                type='submit'
                size='lg'
                className='home-hover-button min-h-11 w-full gap-2 sm:w-auto'
                disabled={isLoading}
                aria-busy={isLoading}
              >
                <Search className='size-4' aria-hidden='true' />
                {isLoading ? 'Searching…' : 'Search Donors'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <section
        aria-labelledby='donor-results-title'
        aria-live='polite'
        aria-busy={isLoading}
      >
        <div className='home-reveal mb-4'>
          <h2
            id='donor-results-title'
            className='font-heading text-xl font-semibold text-foreground'
          >
            Donor Results
          </h2>
          {hasSearched && !isLoading && !error && (
            <p className='mt-1 text-sm text-muted-foreground'>
              {results.length} {results.length === 1 ? 'donor' : 'donors'} found
            </p>
          )}
        </div>

        {isLoading ? (
          <div
            role='status'
            aria-label='Searching donors'
            className='home-reveal-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
          >
            {[0, 1, 2].map((item) => (
              <Card key={item} className='home-reveal border-border/80 bg-card shadow-none'>
                <CardContent className='space-y-3 pt-5'>
                  <Skeleton className='h-5 w-36' />
                  <Skeleton className='h-4 w-24' />
                  <Skeleton className='h-4 w-48' />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <div
            role='alert'
            className='home-reveal rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive'
          >
            <p>{error}</p>
            {canRetry && lastSearch && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='home-hover-button mt-3'
                onClick={() => setReloadTrigger((trigger) => trigger + 1)}
              >
                Try again
              </Button>
            )}
          </div>
        ) : !hasSearched ? (
          <div className='home-reveal rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center'>
            <Search
              className='mx-auto size-7 text-muted-foreground'
              aria-hidden='true'
            />
            <p className='mt-3 font-medium text-foreground'>
              Choose a filter to begin
            </p>
            <p className='mt-1 text-sm text-muted-foreground'>
              Donor results will appear after you select Search.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className='home-reveal rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center'>
            <Users
              className='mx-auto size-7 text-muted-foreground'
              aria-hidden='true'
            />
            <p className='mt-3 font-medium text-foreground'>
              No matching donors found
            </p>
            <p className='mt-1 text-sm text-muted-foreground'>
              Try another blood group or location.
            </p>
          </div>
        ) : (
          <ul key={`${searchParamsKey}-${reloadTrigger}`} className='home-reveal-stagger grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3'>
            {results.map((donor, index) => (
              <li
                key={`${donor.name}-${donor.bloodGroup}-${donor.district}-${donor.upazila}-${index}`}
              >
                <Card className='home-reveal home-hover-lift h-full border-border/80 bg-card shadow-none hover:border-primary/40'>
                  <CardContent className='flex h-full flex-col gap-4 p-5'>
                    <div className='flex items-center gap-3'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <Avatar size='lg' className='size-14 shrink-0 ring-2 ring-primary/10'>
                          <AvatarImage
                            src={donor.avatar ?? undefined}
                            alt={`${donor.name} profile`}
                          />
                          <AvatarFallback>
                            {donor.name.slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className='min-w-0'>
                          <p className='truncate font-heading text-base font-semibold text-foreground'>
                            {donor.name}
                          </p>
                          <p className='mt-1 text-xs text-muted-foreground'>
                            Public donor profile
                          </p>
                        </div>
                      </div>
                    </div>
                    {donor.bloodGroup && (
                      <div className='flex items-center justify-between rounded-xl border border-primary/15 bg-primary/5 px-3 py-2.5'>
                        <span className='text-xs font-medium text-muted-foreground'>Blood group</span>
                        <BloodGroupChip value={donor.bloodGroup} className='px-3 py-1 text-sm' />
                      </div>
                    )}
                    {(donor.upazila || donor.district) && (
                      <div className='flex items-start gap-2 text-sm text-muted-foreground'>
                        <MapPin className='mt-0.5 size-4 shrink-0 text-primary' aria-hidden='true' />
                        <span>{[donor.upazila, donor.district].filter(Boolean).join(', ')}</span>
                      </div>
                    )}
                    <div className='mt-auto border-t border-border/60 pt-4'>
                      <Link
                        href={donorDetailsHref(donor, lastSearch ?? {})}
                        className={cn(buttonVariants({ variant: 'outline' }), 'home-hover-button w-full justify-center gap-2 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground py-4.5')}
                      >
                        View Details <ArrowRight className='size-4' aria-hidden='true' />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
    </HomepageMotion>
  )
}
