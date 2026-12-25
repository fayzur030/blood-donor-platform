'use client'

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useTranslations } from 'next-intl'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { ChatbotLauncher } from './chatbot-launcher'
import { ChatbotPanel } from './chatbot-panel'

const MOBILE_QUERY = '(max-width: 639.98px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const PANEL_ANIMATION_MS = 180

function subscribeToMobileQuery(onStoreChange: () => void) {
  const mediaQuery = window.matchMedia(MOBILE_QUERY)
  mediaQuery.addEventListener('change', onStoreChange)
  return () => mediaQuery.removeEventListener('change', onStoreChange)
}

function getMobileSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches
}

function getServerMobileSnapshot() {
  return false
}

function useIsMobileViewport() {
  return useSyncExternalStore(
    subscribeToMobileQuery,
    getMobileSnapshot,
    getServerMobileSnapshot
  )
}

export function ChatbotWidget() {
  const t = useTranslations('Chatbot')
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [sheetDragOffset, setSheetDragOffset] = useState(0)
  const isMobile = useIsMobileViewport()
  const panelId = useId()
  const launcherRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const sheetDragStartRef = useRef<{ pointerId: number; y: number } | null>(null)
  const exitTimerRef = useRef<number | null>(null)

  const clearExitTimer = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }
  }, [])

  const closePanel = useCallback(() => {
    setOpen(false)
    clearExitTimer()

    if (isMobile) {
      setClosing(false)
      return
    }

    launcherRef.current?.focus()

    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      setClosing(false)
      return
    }

    setClosing(true)
    exitTimerRef.current = window.setTimeout(() => {
      setClosing(false)
      exitTimerRef.current = null
    }, PANEL_ANIMATION_MS)
  }, [clearExitTimer, isMobile])

  const openPanel = useCallback(() => {
    clearExitTimer()
    setClosing(false)
    setSheetDragOffset(0)
    setOpen(true)
  }, [clearExitTimer])

  const handleSheetPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return

    sheetDragStartRef.current = {
      pointerId: event.pointerId,
      y: event.clientY,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleSheetPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = sheetDragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return

    setSheetDragOffset(Math.max(0, event.clientY - start.y))
  }

  const handleSheetPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = sheetDragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return

    const shouldClose = event.clientY - start.y > 88
    sheetDragStartRef.current = null
    setSheetDragOffset(0)

    if (shouldClose) closePanel()
  }

  const handleSheetPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (sheetDragStartRef.current?.pointerId !== event.pointerId) return

    sheetDragStartRef.current = null
    setSheetDragOffset(0)
  }

  useEffect(() => {
    return () => clearExitTimer()
  }, [clearExitTimer])

  useEffect(() => {
    if (!open || isMobile) {
      return
    }

    panelRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePanel()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, isMobile, closePanel])

  const showDesktopPanel = !isMobile && (open || closing)

  return (
    <>
      <ChatbotLauncher
        buttonRef={launcherRef}
        open={open}
        controlsId={panelId}
        className={cn(isMobile && open && 'hidden')}
        onClick={() => {
          if (open) {
            closePanel()
          } else {
            openPanel()
          }
        }}
      />

      {showDesktopPanel && (
        <div
          ref={panelRef}
          id={panelId}
          role='dialog'
          aria-modal='false'
          aria-label={t('title')}
          aria-hidden={!open}
          inert={!open}
          tabIndex={-1}
          className={cn(
            'fixed right-6 bottom-[4.75rem] z-50 flex h-[min(600px,calc(100dvh-12rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg outline-none ease-[cubic-bezier(0.2,0,0,1)]',
            closing
              ? 'pointer-events-none motion-safe:animate-out motion-safe:fade-out-0 motion-safe:zoom-out-98 motion-safe:slide-out-to-bottom-2 motion-safe:fill-mode-forwards motion-safe:duration-[180ms]'
              : 'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-98 motion-safe:slide-in-from-bottom-2 motion-safe:duration-[180ms]'
          )}
        >
          <ChatbotPanel onClose={closePanel} className='min-h-0 flex-1' />
        </div>
      )}

      <Sheet
        open={open && isMobile}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            closePanel()
          }
        }}
      >
        <SheetContent
          id={panelId}
          side='bottom'
          showCloseButton={false}
          className={cn(
            'data-[side=bottom]:h-[min(85dvh,640px)] gap-0 overflow-hidden rounded-t-2xl border-border bg-popover p-0 shadow-lg ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none',
            sheetDragOffset === 0 &&
              'motion-safe:transition-[translate] motion-safe:duration-150'
          )}
          style={{ translate: `0 ${sheetDragOffset}px` }}
        >
          <SheetTitle className='sr-only'>{t('title')}</SheetTitle>
          <SheetDescription className='sr-only'>
            {t('disclaimer')}
          </SheetDescription>
          <div
            aria-hidden='true'
            className='flex h-6 shrink-0 touch-none items-center justify-center'
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerEnd}
            onPointerCancel={handleSheetPointerCancel}
          >
            <span className='h-1 w-10 rounded-full bg-muted-foreground/35' />
          </div>
          <ChatbotPanel onClose={closePanel} className='min-h-0 flex-1' />
        </SheetContent>
      </Sheet>
    </>
  )
}
