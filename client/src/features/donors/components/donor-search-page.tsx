'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, Users } from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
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
  const [filterError, setFilterError] = useState<string | null>(null)
  const [lastSearch, setLastSearch] = useState<DonorSearchFilters | null>(null)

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
      return
    }

    const controller = new AbortController()
    setHasSearched(true)
    setIsLoading(true)
    setError(null)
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
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [pathname, router, searchParamsKey])

  function clearSearchState() {
    setHasSearched(false)
    setResults([])
    setError(null)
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

  function executeSearch(filters: DonorSearchFilters) {
    setHasSearched(true)
    setIsLoading(true)
    setError(null)
    setFilterError(null)
    setLastSearch(filters)

    void searchDonors(filters)
      .then(setResults)
      .catch((searchError: unknown) => {
        setResults([])
        setError(
          searchError instanceof DonorSearchApiError
            ? searchError.message
            : 'Donor search could not be completed. Please try again.',
        )
      })
      .finally(() => setIsLoading(false))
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
      const cleanPath = formatSearchUrl(pathname, {})
      if (cleanPath !== `${pathname}${searchParamsKey ? `?${searchParamsKey}` : ''}`) {
        router.push(cleanPath, { scroll: false })
      }
      return
    }

    const targetUrl = formatSearchUrl(pathname, filters)
    const currentUrl = `${pathname}${searchParamsKey ? `?${searchParamsKey}` : ''}`
    if (targetUrl === currentUrl) {
      executeSearch(filters)
      return
    }

    router.push(targetUrl, { scroll: false })
  }

  return (
    <div className='mx-auto w-full max-w-6xl space-y-8'>
      <header className='max-w-2xl'>
        <h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          Find a Blood Donor
        </h1>
        <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
          Search active donor profiles by blood group and location. Donor email
          addresses and account identifiers are not shown in results.
        </p>
      </header>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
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
                    className='min-h-11 w-full sm:min-h-8'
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
                    className='min-h-11 w-full sm:min-h-8'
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
                    className='min-h-11 w-full sm:min-h-8'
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
                className='min-h-11 gap-2'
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
        <div className='mb-4'>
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
            className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
          >
            {[0, 1, 2].map((item) => (
              <Card key={item} className='border-border/80 shadow-none'>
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
            className='rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive'
          >
            <p>{error}</p>
            {lastSearch && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='mt-3'
                onClick={() => executeSearch(lastSearch)}
              >
                Try again
              </Button>
            )}
          </div>
        ) : !hasSearched ? (
          <div className='rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center'>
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
          <div className='rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center'>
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
          <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {results.map((donor, index) => (
              <li
                key={`${donor.name}-${donor.bloodGroup}-${donor.district}-${donor.upazila}-${index}`}
              >
                <Card className='h-full border-border/80 bg-card shadow-none'>
                  <CardContent className='flex h-full flex-col gap-4 pt-5'>
                    <div className='flex items-start justify-between gap-3'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <Avatar size='lg' className='shrink-0'>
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
                            Active donor
                          </p>
                        </div>
                      </div>
                      {donor.bloodGroup && (
                        <BloodGroupChip value={donor.bloodGroup} />
                      )}
                    </div>
                    <div className='mt-auto border-t border-border/60 pt-3 text-sm text-muted-foreground'>
                      {[donor.upazila, donor.district]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
