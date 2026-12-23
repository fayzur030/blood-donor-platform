'use client'

import { useState } from 'react'
import {
  Handshake,
  HeartPulse,
  Search,
  UserRoundPlus,
} from 'lucide-react'

import { cn } from '@/lib/utils'

const HOW_IT_WORKS_STEPS = [
  {
    title: 'Create Your Account',
    description:
      'Join RoktoBondhu by creating your donor account and providing your basic information.',
    icon: UserRoundPlus,
  },
  {
    title: 'Find a Donation Request',
    description:
      'Explore blood donation requests and find someone who needs your blood group.',
    icon: Search,
  },
  {
    title: 'Connect & Confirm',
    description:
      'Review the request details and coordinate with the requester to confirm your donation.',
    icon: Handshake,
  },
  {
    title: 'Donate & Save Lives',
    description:
      'Visit the agreed donation center, donate blood, and make a real difference.',
    icon: HeartPulse,
  },
] as const

export function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0)
  const activeItem = HOW_IT_WORKS_STEPS[activeStep]
  const ActiveIcon = activeItem.icon

  return (
    <section
      aria-labelledby='how-it-works-title'
      className='border-t border-border/60 bg-muted/20 py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <div className='home-reveal text-center'>
          <h2
            id='how-it-works-title'
            className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'
          >
            How It Works
          </h2>
          <p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base'>
            Your journey to saving lives starts with a few simple steps.
          </p>
        </div>

        <div className='mt-10 rounded-2xl border border-border/70 bg-card px-5 py-8 shadow-sm sm:px-8 sm:py-10 lg:px-10'>
          <div className='relative'>
            <div
              aria-hidden='true'
              className='absolute top-10 left-[12.5%] right-[12.5%] hidden h-px bg-border md:block'
            >
              <div
                className='h-full bg-primary transition-[width] duration-300 motion-reduce:transition-none'
                style={{
                  width: `${(activeStep / (HOW_IT_WORKS_STEPS.length - 1)) * 100}%`,
                }}
              />
            </div>

            <div
              role='group'
              aria-label='Donation journey steps'
              className='home-reveal-stagger grid gap-3 md:grid-cols-4 md:gap-5'
            >
              {HOW_IT_WORKS_STEPS.map(
                ({ title, icon: Icon }, index) => {
                  const isActive = activeStep === index

                  return (
                    <div
                      key={title}
                      className={cn(
                        'home-reveal relative pb-5 last:pb-0 md:pb-0',
                        index < HOW_IT_WORKS_STEPS.length - 1 &&
                          'after:absolute after:top-10 after:bottom-0 after:left-5 after:w-px after:bg-border md:after:hidden'
                      )}
                    >
                      {index < activeStep && (
                        <span
                          aria-hidden='true'
                          className='absolute top-10 bottom-0 left-5 w-px bg-primary md:hidden'
                        />
                      )}

                      <button
                        type='button'
                        aria-current={isActive ? 'step' : undefined}
                        aria-controls='how-it-works-description'
                        onClick={() => setActiveStep(index)}
                        className={cn(
                          'group relative z-10 flex w-full cursor-pointer items-center gap-4 rounded-xl px-3 py-3 text-left transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-accent/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transform-none md:flex-col md:gap-3 md:px-2 md:py-4 md:text-center',
                          isActive && 'bg-accent/70 shadow-sm'
                        )}
                      >
                        <span
                          aria-hidden='true'
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card font-heading text-sm font-semibold text-muted-foreground transition-[background-color,border-color,color,box-shadow,transform] duration-200 group-hover:scale-105 motion-reduce:transform-none md:size-10',
                            isActive &&
                              'border-primary/40 bg-primary text-primary-foreground shadow-[0_8px_24px_-12px_var(--primary)]'
                          )}
                        >
                          {index + 1}
                        </span>

                        <span
                          className={cn(
                            'flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary transition-[background-color,color,box-shadow,transform] duration-200 group-hover:scale-105 motion-reduce:transform-none md:size-12',
                            isActive &&
                              'bg-primary text-primary-foreground shadow-[0_8px_24px_-12px_var(--primary)]'
                          )}
                        >
                          <Icon className='size-5 md:size-5.5' aria-hidden='true' />
                        </span>

                        <span
                          className={cn(
                            'font-heading text-sm font-semibold leading-snug text-foreground transition-colors md:text-base',
                            isActive && 'text-primary'
                          )}
                        >
                          {title}
                        </span>
                      </button>
                    </div>
                  )
                }
              )}
            </div>
          </div>

          <div
            id='how-it-works-description'
            aria-live='polite'
            aria-atomic='true'
            className='mt-8 border-t border-border/60 pt-6'
          >
            <div
              key={activeStep}
              className='mx-auto flex max-w-7xl items-start gap-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'
            >
              <span
                aria-hidden='true'
                className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary'
              >
                <ActiveIcon className='size-5' />
              </span>
              <div>
                <p className='text-xs font-semibold tracking-wide text-primary'>
                  Step {activeStep + 1} of {HOW_IT_WORKS_STEPS.length}
                </p>
                <h3 className='mt-1 font-heading text-lg font-semibold text-foreground'>
                  {activeItem.title}
                </h3>
                <p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base'>
                  {activeItem.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
