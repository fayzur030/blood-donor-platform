import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Footer } from './footer'

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Footer', () => {
  it('keeps the main navigation, contact, and donor actions available', () => {
    render(<Footer />)

    expect(screen.getByRole('navigation', { name: 'Quick Links' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Find a Donor' })).toHaveAttribute('href', '/search')
    expect(screen.getByRole('link', { name: 'Blood Requests' })).toHaveAttribute(
      'href',
      '/donation-requests'
    )
    expect(screen.getByRole('link', { name: 'support@bloodbridge.org' })).toHaveAttribute(
      'href',
      'mailto:support@bloodbridge.org'
    )
    expect(screen.getByRole('link', { name: '+880 1712-345678' })).toHaveAttribute(
      'href',
      'tel:+8801712345678'
    )
    expect(
      screen.getAllByRole('link', { name: 'Become a Donor' }).every((link) => link.getAttribute('href') === '/register')
    ).toBe(true)
  })
})
