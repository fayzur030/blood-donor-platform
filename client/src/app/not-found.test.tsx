import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import NotFound from './not-found'

describe('NotFound page', () => {
  it('shows the requested message and navigation actions', () => {
    render(<NotFound />)

    expect(screen.getByRole('heading', { name: 'Oops! Page Not Found' })).toBeInTheDocument()
    expect(screen.getByText("The page you're looking for doesn't exist or may have been moved.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Explore Blood Requests' })).toHaveAttribute(
      'href',
      '/donation-requests'
    )
  })
})
