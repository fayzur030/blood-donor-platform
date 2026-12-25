'use client'

import type { Ref } from 'react'
import { useTranslations } from 'next-intl'
import { MessageCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChatbotLauncherProps {
  open: boolean
  controlsId: string
  onClick: () => void
  buttonRef?: Ref<HTMLButtonElement>
  className?: string
}

export function ChatbotLauncher({
  open,
  controlsId,
  onClick,
  buttonRef,
  className,
}: ChatbotLauncherProps) {
  const t = useTranslations('Chatbot')

  return (
    <Button
      ref={buttonRef}
      type='button'
      variant='outline'
      onClick={onClick}
      aria-expanded={open}
      aria-controls={open ? controlsId : undefined}
      aria-haspopup='dialog'
      data-chatbot-launcher='true'
      className={cn(
        'pointer-events-auto fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[60] h-11 touch-manipulation gap-2 rounded-full border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-md transition-[background-color,border-color,box-shadow,transform] duration-150 hover:border-secondary/40 hover:bg-muted/60 hover:text-foreground hover:shadow-lg active:translate-y-px aria-expanded:border-secondary/40 aria-expanded:bg-muted/60 aria-expanded:text-foreground aria-expanded:shadow-lg focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none md:right-6 md:bottom-6 md:h-10 md:px-4 dark:bg-card dark:hover:border-secondary/50 dark:hover:bg-muted/60',
        className
      )}
    >
      <MessageCircle
        className='size-4 text-secondary dark:text-chart-2'
        strokeWidth={1.5}
        aria-hidden='true'
      />
      <span className='sm:hidden'>{t('launcherShort')}</span>
      <span className='hidden sm:inline'>{t('launcher')}</span>
    </Button>
  )
}
