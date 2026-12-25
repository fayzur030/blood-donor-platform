'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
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
import {
  getDistrictDisplayName,
  getLocationDisplayName,
  getUpazilaDisplayName,
} from '@/features/auth/data/bangladesh-locations-bn'
import { formatNumber } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import { BLOOD_GROUPS } from '@/lib/blood-groups'

const FILTER_KEYS = ['bloodGroup', 'district', 'upazila'] as const
type FilterKey = (typeof FILTER_KEYS)[number]

type DonorSearchError =
  | { kind: 'unsupportedParam'; key: string }
  | { kind: 'duplicateKey'; field: FilterKey }
  | { kind: 'invalidUrl' }
  | { kind: 'api'; message: string | null }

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
  const locale = useLocale() as AppLocale
  const t = useTranslations('DonorSearch')
  const [bloodGroup, setBloodGroup] = useState('')
  const [district, setDistrict] = useState('')
  const [upazila, setUpazila] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const [results, setResults] = useState<DonorSearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<DonorSearchError | null>(null)
  const [canRetry, setCanRetry] = useState(false)
  const [showFilterError, setShowFilterError] = useState(false)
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
      setError({ kind: 'unsupportedParam', key: unsupportedKey })
      setCanRetry(false)
      setShowFilterError(false)
      return
    }

    const values = Object.fromEntries(
      FILTER_KEYS.map((key) => [key, params.getAll(key)]),
    ) as Record<(typeof FILTER_KEYS)[number], string[]>
    const duplicateKey = FILTER_KEYS.find((key) => values[key].length > 1)

    if (duplicateKey) {
      setHasSearched(false)
      setResults([])
      setError({ kind: 'duplicateKey', field: duplicateKey })
      setCanRetry(false)
      setShowFilterError(false)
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
    setShowFilterError(false)

    if (!bloodGroupIsValid || !districtIsValid || !upazilaIsValid) {
      setHasSearched(false)
      setResults([])
      setError({ kind: 'invalidUrl' })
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
            ? { kind: 'api', message: searchError.message }
            : { kind: 'api', message: null },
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
    setShowFilterError(false)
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
      setShowFilterError(true)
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

  function getErrorMessage(searchError: DonorSearchError): string {
    switch (searchError.kind) {
      case 'unsupportedParam':
        return t('errorUnsupportedParam', { key: searchError.key })
      case 'duplicateKey':
        return t('errorDuplicateKey', { field: t(searchError.field) })
      case 'invalidUrl':
        return t('errorInvalidUrl')
      case 'api':
        return searchError.message ?? t('errorFallback')
    }
  }

  return (
    <HomepageMotion>
    <div className='mx-auto w-full max-w-6xl space-y-8'>
      <header className='home-reveal max-w-2xl'>
        <p className='mb-2 text-sm font-semibold text-primary'>{t('eyebrow')}</p>
        <h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          {t('title')}
        </h1>
        <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
          {t('description')}
        </p>
      </header>

      <Card className='home-reveal overflow-hidden border-border/80 bg-card shadow-sm'>
        <CardHeader className='border-b border-border/60 bg-muted/20 pb-5'>
          <CardTitle className='font-heading text-lg font-semibold'>
            {t('filtersTitle')}
          </CardTitle>
          <CardDescription>
            {t('filtersDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className='pt-6'>
          <form onSubmit={handleSubmit} className='space-y-5'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label htmlFor='donor-search-blood-group'>{t('bloodGroup')}</Label>
                <Select
                  value={bloodGroup}
                  onValueChange={handleBloodGroupChange}
                >
                  <SelectTrigger
                    id='donor-search-blood-group'
                    className='min-h-11 w-full'
                  >
                    <SelectValue placeholder={t('anyBloodGroup')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__any__'>{t('anyBloodGroup')}</SelectItem>
                    {BLOOD_GROUPS.map((group) => (
                      <SelectItem key={group} value={group}>
                        {group}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donor-search-district'>{t('district')}</Label>
                <Select value={district} onValueChange={handleDistrictChange}>
                  <SelectTrigger
                    id='donor-search-district'
                    className='min-h-11 w-full'
                  >
                    <SelectValue placeholder={t('anyDistrict')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__any__'>{t('anyDistrict')}</SelectItem>
                    {BANGLADESH_DISTRICTS.map((item) => (
                      <SelectItem key={item.name} value={item.name}>
                        {getDistrictDisplayName(item.name, locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donor-search-upazila'>{t('upazila')}</Label>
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
                        district ? t('anyUpazila') : t('selectDistrictFirst')
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__any__'>{t('anyUpazila')}</SelectItem>
                    {availableUpazilas.map((item) => (
                      <SelectItem key={item} value={item}>
                        {getUpazilaDisplayName(item, locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {showFilterError && (
              <p role='alert' className='text-sm text-destructive'>
                {t('chooseFilterError')}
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
                {isLoading ? t('searching') : t('search')}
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
            {t('resultsTitle')}
          </h2>
          {hasSearched && !isLoading && !error && (
            <p className='mt-1 text-sm text-muted-foreground'>
              {t(results.length === 1 ? 'resultCountOne' : 'resultCountOther', {
                count: formatNumber(results.length, locale),
              })}
            </p>
          )}
        </div>

        {isLoading ? (
          <div
            role='status'
            aria-label={t('searchingAria')}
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
            <p>{getErrorMessage(error)}</p>
            {canRetry && lastSearch && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='home-hover-button mt-3'
                onClick={() => setReloadTrigger((trigger) => trigger + 1)}
              >
                {t('tryAgain')}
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
              {t('chooseFilterTitle')}
            </p>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('chooseFilterDescription')}
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className='home-reveal rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center'>
            <Users
              className='mx-auto size-7 text-muted-foreground'
              aria-hidden='true'
            />
            <p className='mt-3 font-medium text-foreground'>
              {t('noResultsTitle')}
            </p>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('noResultsDescription')}
            </p>
          </div>
        ) : (
          <ul key={`${searchParamsKey}-${reloadTrigger}`} className='home-reveal-stagger grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3'>
            {results.map((donor, index) => {
              const location = getLocationDisplayName(
                donor.upazila,
                donor.district,
                locale
              )

              return (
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
                              alt={t('profileAlt', { name: donor.name })}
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
                              {t('publicProfile')}
                            </p>
                          </div>
                        </div>
                      </div>
                      {donor.bloodGroup && (
                        <div className='flex items-center justify-between rounded-xl border border-primary/15 bg-primary/5 px-3 py-2.5'>
                          <span className='text-xs font-medium text-muted-foreground'>
                            {t('bloodGroup')}
                          </span>
                          <BloodGroupChip
                            value={donor.bloodGroup}
                            locale={locale}
                            className='px-3 py-1 text-sm'
                          />
                        </div>
                      )}
                      {location && (
                        <div className='flex items-start gap-2 text-sm text-muted-foreground'>
                          <MapPin className='mt-0.5 size-4 shrink-0 text-primary' aria-hidden='true' />
                          <span>{location}</span>
                        </div>
                      )}
                      <div className='mt-auto border-t border-border/60 pt-4'>
                        <Link
                          href={donorDetailsHref(donor, lastSearch ?? {})}
                          className={cn(buttonVariants({ variant: 'outline' }), 'home-hover-button w-full justify-center gap-2 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground py-4.5')}
                        >
                          {t('viewDetails')} <ArrowRight className='size-4' aria-hidden='true' />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
    </HomepageMotion>
  )
}
