'use client'

import { useId } from 'react'
import { HeartPulse, Info, MessageCircle, Send, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const SUGGESTED_QUESTIONS = [
  'Who can donate blood?',
  'What should I do before donating?',
  'What happens during blood donation?',
  'What should I do after donating?',
] as const

interface ChatbotPanelProps {
  onClose: () => void
  className?: string
}

export function ChatbotPanel({ onClose, className }: ChatbotPanelProps) {
  const topicsHeadingId = useId()
  const messageInputId = useId()

  return (
    <div
      className={cn(
        'flex min-h-0 flex-col bg-popover text-popover-foreground',
        className
      )}
    >
      <header className='relative shrink-0 overflow-hidden bg-secondary px-5 pt-4 pb-5 text-secondary-foreground'>
        <svg
          viewBox='0 0 128 32'
          fill='none'
          aria-hidden='true'
          className='pointer-events-none absolute right-4 bottom-1 h-6 w-24 text-secondary-foreground/20'
        >
          <path
            d='M0 18h30l5-9 7 18 6-13 5 4h75'
            stroke='currentColor'
            strokeWidth='1.5'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
        </svg>

        <div className='relative flex items-start justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-3'>
            <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary-foreground/10 ring-1 ring-secondary-foreground/20'>
              <HeartPulse
                className='size-5'
                strokeWidth={1.75}
                aria-hidden='true'
              />
            </span>
            <div className='min-w-0'>
              <h2 className='font-heading text-base leading-tight font-semibold text-secondary-foreground'>
                Ask RoktoBondhu
              </h2>
              <p className='mt-1 text-xs leading-snug text-secondary-foreground'>
                Blood donation guide
              </p>
            </div>
          </div>

          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={onClose}
            aria-label='Close chat'
            className='-mt-1 -mr-1 size-11 shrink-0 rounded-lg text-secondary-foreground hover:bg-secondary-foreground/10 hover:text-secondary-foreground focus-visible:border-secondary-foreground focus-visible:ring-secondary-foreground/50 sm:size-10'
          >
            <X className='size-5' strokeWidth={1.75} aria-hidden='true' />
          </Button>
        </div>
      </header>

      <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4'>
        <p className='flex items-start gap-2.5 rounded-lg border border-border bg-muted/60 px-3.5 py-2.5 text-xs leading-relaxed text-foreground'>
          <Info
            className='mt-0.5 size-4 shrink-0 text-muted-foreground'
            strokeWidth={1.75}
            aria-hidden='true'
          />
          <span>General donation information, not medical advice.</span>
        </p>

        <div className='mt-5 flex items-start gap-2.5'>
          <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground'>
            <HeartPulse
              className='size-4'
              strokeWidth={1.75}
              aria-hidden='true'
            />
          </span>
          <div className='min-w-0 rounded-2xl rounded-tl-sm border border-border bg-muted/50 px-4 py-3 text-sm leading-relaxed text-foreground'>
            Hello. I can help you learn about blood donation. Start with one of
            the topics below.
          </div>
        </div>

        <section aria-labelledby={topicsHeadingId} className='mt-5'>
          <h3
            id={topicsHeadingId}
            className='font-heading text-sm font-semibold text-foreground'
          >
            Suggested questions
          </h3>
          <ul className='mt-2.5 grid gap-2'>
            {SUGGESTED_QUESTIONS.map((question) => (
              <li
                key={question}
                className='flex items-start gap-2.5 rounded-lg border border-secondary/25 bg-secondary/10 px-3.5 py-2.5 text-sm leading-snug text-foreground'
              >
                <MessageCircle
                  className='mt-0.5 size-4 shrink-0 text-muted-foreground'
                  strokeWidth={1.75}
                  aria-hidden='true'
                />
                <span>{question}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className='shrink-0 border-t border-border bg-muted/30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]'>
        <label htmlFor={messageInputId} className='sr-only'>
          Ask about blood donation
        </label>
        <div className='flex items-center gap-2'>
          <Input
            id={messageInputId}
            type='text'
            placeholder='Ask about blood donation'
            disabled
            className='h-10 bg-background text-sm'
          />
          <Button
            type='button'
            variant='secondary'
            size='icon'
            disabled
            aria-label='Send message'
            className='size-10 shrink-0'
          >
            <Send className='size-4' strokeWidth={1.75} aria-hidden='true' />
          </Button>
        </div>
        <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
          Chat is not connected yet. AI answers will be available in a later
          phase.
        </p>
      </div>
    </div>
  )
}
