'use client'

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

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
  const [open, setOpen] = useState(false)
  const isMobile = useIsMobileViewport()
  const panelId = useId()
  const launcherRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const closePanel = () => {
    setOpen(false)
    if (!isMobile) {
      launcherRef.current?.focus()
    }
  }

  useEffect(() => {
    if (!open || isMobile) {
      return
    }

    panelRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        launcherRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, isMobile])

  return (
    <>
      <ChatbotLauncher
        buttonRef={launcherRef}
        open={open}
        controlsId={panelId}
        onClick={() => {
          if (open) {
            closePanel()
          } else {
            setOpen(true)
          }
        }}
      />

      {open && !isMobile && (
        <div
          ref={panelRef}
          id={panelId}
          role='dialog'
          aria-modal='false'
          aria-label='Ask RoktoBondhu'
          tabIndex={-1}
          className={cn(
            'fixed right-6 bottom-24 z-50 flex h-[min(600px,calc(100dvh-13rem))] w-[400px] flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg outline-none motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200'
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
          className='max-h-[85dvh] gap-0 overflow-hidden rounded-t-2xl border-border bg-popover p-0'
        >
          <SheetTitle className='sr-only'>Ask RoktoBondhu</SheetTitle>
          <SheetDescription className='sr-only'>
            General blood donation information, not medical advice.
          </SheetDescription>
          <ChatbotPanel onClose={closePanel} className='min-h-0 flex-1' />
        </SheetContent>
      </Sheet>
    </>
  )
}
