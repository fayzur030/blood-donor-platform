'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { HeartPulse, Info, MessageCircle, Send, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { sendChatbotMessage } from '../services/chatbot'

const SUGGESTED_QUESTIONS = [
  'Who can donate blood?',
  'What should I do before donating?',
  'What happens during blood donation?',
  'What should I do after donating?',
] as const

interface SentQuestion {
  id: number
  text: string
}

interface ChatbotPanelProps {
  onClose: () => void
  className?: string
}

export function ChatbotPanel({ onClose, className }: ChatbotPanelProps) {
  const topicsHeadingId = useId()
  const messageInputId = useId()
  const messageHelpId = useId()
  const nextQuestionId = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState('')
  const [sentQuestions, setSentQuestions] = useState<SentQuestion[]>([])
  const [replies, setReplies] = useState<SentQuestion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const hasSentQuestions = sentQuestions.length > 0

  useEffect(() => {
    if (!hasSentQuestions) {
      return
    }

    const container = scrollContainerRef.current
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }, [hasSentQuestions, sentQuestions, replies])

  const sendQuestion = async (question: string) => {
    const text = question.trim()
    if (!text || isLoading || text.length > 500) {
      return
    }

    setIsLoading(true)
    setSentQuestions((current) => [
      ...current,
      { id: nextQuestionId.current++, text },
    ])
    setDraft('')
    try {
      const reply = await sendChatbotMessage(text)
      setReplies((current) => [...current, { id: nextQuestionId.current++, text: reply }])
    } catch {
      setReplies((current) => [...current, { id: nextQuestionId.current++, text: 'Sorry, I could not get an answer right now. Please try again.' }])
    } finally {
      setIsLoading(false)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft.trim()) {
      return
    }

    void sendQuestion(draft)
  }

  return (
    <div
      className={cn(
        'flex min-h-0 flex-col bg-popover text-popover-foreground',
        className
      )}
    >
      <header className='relative shrink-0 overflow-hidden bg-secondary px-4 pt-3.5 pb-4 text-secondary-foreground sm:px-5'>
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
                strokeWidth={1.5}
                aria-hidden='true'
              />
            </span>
            <div className='min-w-0'>
              <h2 className='font-heading text-base leading-tight font-semibold text-balance text-secondary-foreground'>
                Ask RoktoBondhu
              </h2>
              <Badge
                variant='outline'
                className='mt-1 h-5 border-secondary-foreground/20 bg-secondary-foreground/10 px-2 text-caption font-medium text-secondary-foreground'
              >
                <span
                  className='size-1.5 rounded-full bg-secondary-foreground/70'
                  aria-hidden='true'
                />
                Blood donation help
              </Badge>
            </div>
          </div>

          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={onClose}
            aria-label='Close chat'
            className='-mt-1 -mr-1 size-11 shrink-0 touch-manipulation rounded-lg text-secondary-foreground transition-[background-color,border-color,color,transform] duration-150 hover:bg-secondary-foreground/10 hover:text-secondary-foreground active:translate-y-px focus-visible:border-secondary-foreground focus-visible:ring-secondary-foreground/50 motion-reduce:transition-none sm:size-10'
          >
            <X className='size-5' strokeWidth={1.5} aria-hidden='true' />
          </Button>
        </div>
      </header>

      <div
        ref={scrollContainerRef}
        role='region'
        aria-label='Chat conversation'
        tabIndex={0}
        className='min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-2 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring/50 sm:px-5'
      >
        <p className='flex items-start gap-2.5 rounded-lg border border-border bg-muted/60 px-3.5 py-1.5 text-caption text-pretty text-foreground'>
          <Info
            className='mt-0.5 size-4 shrink-0 text-muted-foreground'
            strokeWidth={1.5}
            aria-hidden='true'
          />
          <span>General donation information, not medical advice.</span>
        </p>

        <div className='mt-3 flex items-start gap-2.5'>
          <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground'>
            <HeartPulse
              className='size-4'
              strokeWidth={1.5}
              aria-hidden='true'
            />
          </span>
          <div className='min-w-0 rounded-2xl rounded-tl-sm border border-border bg-muted/50 px-4 py-2 text-body-sm text-pretty text-foreground'>
            <p>
              Hi there. I can help you learn about blood donation in a simple,
              friendly way.
            </p>
            <p className='mt-1 text-muted-foreground'>
              Pick a question below or type your own.
            </p>
          </div>
        </div>

        <section aria-labelledby={topicsHeadingId} className='mt-3'>
          <h3
            id={topicsHeadingId}
            className='font-heading text-label font-semibold text-foreground'
          >
            Suggested questions
          </h3>
          <div className='mt-2 grid gap-2 min-[380px]:grid-cols-2'>
            {SUGGESTED_QUESTIONS.map((question) => (
              <Button
                key={question}
                type='button'
                variant='outline'
                onClick={() => void sendQuestion(question)}
                disabled={isLoading}
                className='h-auto min-h-11 w-full touch-manipulation items-start justify-start gap-2 rounded-lg border-secondary/25 bg-secondary/10 px-3 py-2 text-left text-label font-medium whitespace-normal text-pretty text-foreground transition-[background-color,border-color,color,transform] duration-150 hover:border-secondary/40 hover:bg-secondary/15 hover:text-foreground active:translate-y-px motion-reduce:transition-none dark:border-secondary/40 dark:bg-secondary/15 dark:hover:bg-secondary/25 sm:min-h-10 sm:py-1'
              >
                <MessageCircle
                  className='mt-0.5 size-4 shrink-0 text-secondary dark:text-chart-2'
                  strokeWidth={1.5}
                  aria-hidden='true'
                />
                <span>{question}</span>
              </Button>
            ))}
          </div>
        </section>

        {replies.map((reply) => (
          <div key={reply.id} className='mt-2 flex items-start gap-2.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[120ms]'>
            <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground'><HeartPulse className='size-4' aria-hidden='true' /></span>
            <p className='max-w-[85%] rounded-2xl rounded-tl-sm border border-border bg-muted/50 px-4 py-2.5 text-body-sm break-words text-pretty text-foreground'>{reply.text}</p>
          </div>
        ))}
        {isLoading && <p role='status' className='mt-3 text-caption text-muted-foreground'>RoktoBondhu is preparing a reply…</p>}
        {hasSentQuestions && (
          <ol
            aria-label='Your questions'
            aria-live='polite'
            className='mt-4 grid gap-2.5'
          >
            {sentQuestions.map((question) => (
              <li
                key={question.id}
                className='flex justify-end motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[120ms]'
              >
                <p className='max-w-[85%] rounded-2xl rounded-br-sm bg-secondary px-4 py-2.5 text-body-sm break-words text-pretty text-secondary-foreground'>
                  {question.text}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className='shrink-0 border-t border-border bg-muted/30 px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5'
      >
        <label htmlFor={messageInputId} className='sr-only'>
          Ask about blood donation
        </label>
        <div className='flex items-center gap-2'>
          <Input
            ref={inputRef}
            id={messageInputId}
            name='message'
            type='text'
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={500}
            disabled={isLoading}
            placeholder='Ask about blood donation'
            autoComplete='off'
            enterKeyHint='send'
            aria-describedby={messageHelpId}
            className='h-11 min-w-0 flex-1 bg-background sm:h-10'
          />
          <Button
            type='submit'
            variant='secondary'
            size='icon'
            disabled={!draft.trim() || isLoading}
            aria-label='Send message'
            className='size-11 shrink-0 touch-manipulation transition-[background-color,transform] duration-150 active:translate-y-px motion-reduce:transition-none sm:size-10'
          >
            <Send className='size-4' strokeWidth={1.5} aria-hidden='true' />
          </Button>
        </div>
        <p
          id={messageHelpId}
          className='mt-1.5 text-caption text-pretty text-muted-foreground'
        >
          Ask about eligibility, preparation, donation, or aftercare.
        </p>
      </form>
    </div>
  )
}
