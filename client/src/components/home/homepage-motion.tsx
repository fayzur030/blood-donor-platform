'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export function HomepageMotion({
  children,
  revealSelector,
}: {
  children: ReactNode
  revealSelector?: string
}) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return

    const markAutomaticReveals = (container: ParentNode) => {
      if (!revealSelector) return
      if (container instanceof HTMLElement && container.matches(revealSelector)) {
        container.classList.add('home-reveal')
      }
      container.querySelectorAll<HTMLElement>(revealSelector).forEach((item) => {
        item.classList.add('home-reveal')
      })

      const groups = new Map<HTMLElement, HTMLElement[]>()
      root.querySelectorAll<HTMLElement>(revealSelector).forEach((item) => {
        if (!item.parentElement) return
        const siblings = groups.get(item.parentElement) ?? []
        siblings.push(item)
        groups.set(item.parentElement, siblings)
      })
      groups.forEach((items, parent) => {
        if (items.length > 1) parent.classList.add('home-reveal-stagger')
      })
    }

    markAutomaticReveals(root)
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
          markAutomaticReveals(node)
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
  }, [revealSelector])

  return <div ref={rootRef} className='home-motion-root'>{children}</div>
}
