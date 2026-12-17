export type NavLinkItem = {
  href: '/' | '/donation-requests' | '/search'
  label: string
}

export type LanguageOption = {
  value: 'en' | 'bn'
  label: string
}

export type Language = LanguageOption['value']

export const NAV_LINKS: NavLinkItem[] = [
  { href: '/', label: 'Home' },
  { href: '/donation-requests', label: 'Blood Donation Requests' },
  { href: '/search', label: 'Find a Donor' },
]

export const LANGUAGES: LanguageOption[] = [
  { value: 'en', label: 'English' },
  { value: 'bn', label: 'Bangla' },
]

export const CONTACT_PHONE = '+880 1712-345678'
export const CONTACT_EMAIL = 'support@bloodbridge.org'
export const CONTACT_PHONE_HREF = `tel:${CONTACT_PHONE.replace(/[^+\d]/g, '')}`
export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`

export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
