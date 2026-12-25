export type NavLinkItem = {
  href: '/' | '/donation-requests' | '/emergency-requests' | '/search'
  labelKey:
    | 'home'
    | 'bloodDonationRequests'
    | 'emergencyRequests'
    | 'findDonor'
}

export const NAV_LINKS: NavLinkItem[] = [
  { href: '/', labelKey: 'home' },
  { href: '/donation-requests', labelKey: 'bloodDonationRequests' },
  { href: '/emergency-requests', labelKey: 'emergencyRequests' },
  { href: '/search', labelKey: 'findDonor' },
]

export const CONTACT_PHONE = '+880 1712-345678'
export const CONTACT_EMAIL = 'support@bloodbridge.org'
export const CONTACT_PHONE_HREF = `tel:${CONTACT_PHONE.replace(/[^+\d]/g, '')}`
export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`

export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
