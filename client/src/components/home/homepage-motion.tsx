'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export function HomepageMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return

    const items = root.querySelectorAll<HTMLElement>('.home-reveal')
    if (items.length === 0) return

    root.classList.add('home-motion-ready')

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('home-revealed')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    )

    items.forEach((item) => observer.observe(item))
    const addedItems = new MutationObserver((changes) => {
      changes.forEach((change) => {
        change.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return
          if (node.matches('.home-reveal')) observer.observe(node)
          node.querySelectorAll<HTMLElement>('.home-reveal').forEach((item) => {
            observer.observe(item)
          })
        })
      })
    })
    addedItems.observe(root, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      addedItems.disconnect()
      root.classList.remove('home-motion-ready')
    }
  }, [])

  return <div ref={rootRef} className='home-motion-root'>{children}</div>
}
