'use client'

import { useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import { Droplet, Heart, Search } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from 'cn'

interface HeroStat {
  value: string
  label: string
}

const HERO_STATS: HeroStat[] = [
  { value: '10K+', label: 'Active Donors' },
  { value: '25K+', label: 'Blood Donations' },
  { value: '50K+', label: 'Lives Saved' },
]

interface FloatingHeartConfig {
  id: string
  positionClass: string
  sizeClass: string
  floatY: number
  duration: number
  delay: number
  opacityClass: string
}

const FLOATING_HEARTS: FloatingHeartConfig[] = [
  {
    id: 'heart-top-left',
    positionClass: 'top-[10%] left-[6%]',
    sizeClass: 'size-5 text-[#FF334F]',
    floatY: -10,
    duration: 5.2,
    delay: 0.2,
    opacityClass: 'opacity-80',
  },
  {
    id: 'heart-top-right',
    positionClass: 'top-[14%] right-[8%]',
    sizeClass: 'size-4 text-[#E60023]',
    floatY: -12,
    duration: 6.0,
    delay: 0.8,
    opacityClass: 'opacity-70',
  },
  {
    id: 'heart-bottom-left',
    positionClass: 'bottom-[16%] left-[4%]',
    sizeClass: 'size-4 text-[#FF334F]',
    floatY: 10,
    duration: 5.8,
    delay: 1.2,
    opacityClass: 'opacity-75',
  },
]

export function HeroBanner() {
  const sectionRef = useRef<HTMLElement>(null)
  const shouldReduceMotion = Boolean(useReducedMotion())

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)

  const springConfig = { stiffness: 110, damping: 24, mass: 0.8 }
  const smoothX = useSpring(pointerX, springConfig)
  const smoothY = useSpring(pointerY, springConfig)

  const artRotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6])
  const artRotateX = useTransform(smoothY, [-0.5, 0.5], [5, -5])
  const artTranslateX = useTransform(smoothX, [-0.5, 0.5], [-10, 10])
  const artTranslateY = useTransform(smoothY, [-0.5, 0.5], [-8, 8])

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (shouldReduceMotion || !sectionRef.current) return
    const rect = sectionRef.current.getBoundingClientRect()
    const nx = (event.clientX - rect.left) / rect.width - 0.5
    const ny = (event.clientY - rect.top) / rect.height - 0.5
    pointerX.set(Math.max(-0.5, Math.min(0.5, nx)))
    pointerY.set(Math.max(-0.5, Math.min(0.5, ny)))
  }

  function handlePointerLeave() {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-labelledby='hero-heading'
      className='relative overflow-hidden bg-white dark:bg-background'
    >
      {/* Subtle ambient background washes */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_60%_at_80%_45%,#FFF5F6_0%,transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_60%_at_80%_45%,rgba(230,0,35,0.08)_0%,transparent_70%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-28 -left-28 size-[420px] rounded-full bg-[#FFF5F6]/80 blur-3xl dark:bg-[#E60023]/5'
      />

      <div className='relative mx-auto max-w-[1320px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20'>
        <div className='grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10'>
          {/* Left Column: Badge, Headline, Description, CTAs & Statistics */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className='flex flex-col items-start text-left lg:col-span-6'
          >
            {/* Glassmorphic Badge */}
            <div className='inline-flex items-center gap-2 rounded-full border border-[#FF334F]/20 bg-[#FFF5F6]/90 px-4 py-1.5 text-sm font-medium text-[#E60023] shadow-[0_4px_20px_-4px_rgba(230,0,35,0.12)] backdrop-blur-md dark:border-[#FF334F]/30 dark:bg-[#E60023]/10 dark:text-[#FF334F]'>
              <span aria-hidden='true'>❤️</span>
              <span>Give Blood • Save Lives</span>
            </div>

            {/* Headline with Red Gradient Highlight */}
            <h1
              id='hero-heading'
              className='mt-6 font-heading text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.08] font-bold tracking-tight text-[#0F172A] dark:text-foreground'
            >
              Donate Blood,{' '}
              <span className='bg-gradient-to-r from-[#E60023] to-[#FF334F] bg-clip-text text-transparent'>
                Save Lives
              </span>
            </h1>

            {/* Description */}
            <p className='mt-5 max-w-[50ch] text-base leading-relaxed text-[#0F172A]/70 sm:text-lg dark:text-muted-foreground'>
              Your little kindness can make a big difference. Be a hero. Donate
              blood and help those in need.
            </p>

            {/* Primary & Secondary CTA Buttons */}
            <div className='mt-8 flex flex-wrap items-center gap-4'>
              <Link
                href='/register'
                className={cn(
                  buttonVariants({ variant: 'default', size: 'lg' }),
                  'h-12 rounded-xl border-0 bg-gradient-to-r from-[#E60023] to-[#FF334F] px-7 text-[15px] font-semibold text-white shadow-[0_12px_28px_-6px_rgba(230,0,35,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-6px_rgba(230,0,35,0.55)]'
                )}
              >
                <Droplet className='size-4 fill-white/25' aria-hidden='true' />
                Donate Blood
              </Link>

              <Link
                href='/search'
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'h-12 rounded-xl border-[1.5px] border-[#E60023] bg-white px-7 text-[15px] font-semibold text-[#E60023] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFF5F6] hover:text-[#E60023] dark:bg-card dark:text-[#FF334F] dark:border-[#FF334F] dark:hover:bg-[#E60023]/10'
                )}
              >
                <Search className='size-4' aria-hidden='true' />
                Find Blood
              </Link>
            </div>

            {/* Three Key Impact Statistics */}
            <div className='mt-10 grid w-full max-w-[520px] grid-cols-3 gap-3 rounded-2xl border border-[#FF334F]/12 bg-white/80 p-4 shadow-[0_10px_35px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md sm:gap-5 sm:p-5 dark:border-border dark:bg-card/80'>
              {HERO_STATS.map((stat, index) => (
                <div
                  key={stat.label}
                  className={cn(
                    'flex flex-col',
                    index > 0 &&
                      'border-l border-[#0F172A]/10 pl-3 sm:pl-5 dark:border-border'
                  )}
                >
                  <span className='font-heading text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums sm:text-[28px] dark:text-foreground'>
                    {stat.value}
                  </span>
                  <span className='mt-0.5 text-xs font-medium text-[#0F172A]/65 sm:text-sm dark:text-muted-foreground'>
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: 3D Blood Donation Illustration + Soft Circular Backdrop + ECG Line */}
          <div className='relative flex items-center justify-center lg:col-span-6'>
            <div className='relative flex aspect-square w-full max-w-[460px] items-center justify-center sm:max-w-[520px] lg:max-w-[560px] [perspective:1200px]'>
              {/* Soft Pink Circular Background Decorations */}
              <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-[6%] rounded-full bg-[#FFF5F6] dark:bg-[#E60023]/10'
              />
              <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-[14%] rounded-full border border-[#FF334F]/15 bg-gradient-to-br from-white/80 to-[#FFF5F6]/90 shadow-[inset_0_0_40px_rgba(255,51,79,0.06)] dark:border-[#FF334F]/20 dark:from-card/40 dark:to-[#E60023]/10'
              />
              <div
                aria-hidden='true'
                className='pointer-events-none absolute -top-2 right-[14%] size-20 rounded-full bg-[#FF334F]/10 blur-xl'
              />
              <div
                aria-hidden='true'
                className='pointer-events-none absolute bottom-[8%] left-[10%] size-24 rounded-full bg-[#E60023]/10 blur-2xl'
              />

              {/* Elegant ECG Heartbeat Line */}
              <svg
                aria-hidden='true'
                viewBox='0 0 500 120'
                fill='none'
                className='pointer-events-none absolute inset-x-0 bottom-[14%] z-10 w-full opacity-55'
              >
                <defs>
                  <linearGradient
                    id='hero-ecg-gradient'
                    x1='0%'
                    y1='0%'
                    x2='100%'
                    y2='0%'
                  >
                    <stop offset='0%' stopColor='#FF334F' stopOpacity='0' />
                    <stop offset='25%' stopColor='#FF334F' stopOpacity='0.55' />
                    <stop offset='50%' stopColor='#E60023' stopOpacity='0.95' />
                    <stop offset='75%' stopColor='#FF334F' stopOpacity='0.55' />
                    <stop offset='100%' stopColor='#FF334F' stopOpacity='0' />
                  </linearGradient>
                </defs>
                <motion.path
                  d='M 0 68 L 115 68 L 138 68 L 154 46 L 168 86 L 188 18 L 208 102 L 226 52 L 240 68 L 305 68 L 322 54 L 336 80 L 352 34 L 368 92 L 384 68 L 500 68'
                  stroke='url(#hero-ecg-gradient)'
                  strokeWidth='2.5'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  initial={
                    shouldReduceMotion
                      ? undefined
                      : { pathLength: 0.25, pathOffset: 0 }
                  }
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : { pathLength: [0.3, 1, 0.3], pathOffset: [0, 0.15, 0] }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: 5.5,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                />
              </svg>

              {/* Subtle Floating Heart Elements */}
              {FLOATING_HEARTS.map((heart) => (
                <motion.div
                  key={heart.id}
                  aria-hidden='true'
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          y: [0, heart.floatY, 0],
                          scale: [1, 1.08, 1],
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: heart.duration,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: heart.delay,
                        }
                  }
                  className={cn(
                    'pointer-events-none absolute z-30 flex items-center justify-center rounded-full bg-white/85 p-2 shadow-[0_8px_20px_-4px_rgba(230,0,35,0.2)] backdrop-blur-sm dark:bg-card/85',
                    heart.positionClass,
                    heart.opacityClass
                  )}
                >
                  <Heart className={cn(heart.sizeClass, 'fill-current')} />
                </motion.div>
              ))}

              {/* Main 3D Blood Donation Illustration */}
              <motion.div
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        rotateX: artRotateX,
                        rotateY: artRotateY,
                        x: artTranslateX,
                        y: artTranslateY,
                        transformStyle: 'preserve-3d',
                      }
                }
                initial={
                  shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className='relative z-20 w-[86%] max-w-[460px] will-change-transform'
              >
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          y: [0, -8, 0],
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: 6,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                  className='relative aspect-square w-full overflow-hidden rounded-[36px] border border-white/80 bg-white/75 p-3 shadow-[0_28px_60px_-15px_rgba(230,0,35,0.16),0_12px_28px_-8px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-border dark:bg-card/90'
                >
                  <div className='relative h-full w-full overflow-hidden rounded-[26px] bg-white'>
                    <Image
                      src='/images/hero-blood-donation-3d.jpg'
                      alt='3D blood donation bag connected to a donor arm with a glowing red heart'
                      fill
                      priority
                      sizes='(max-width: 640px) 360px, (max-width: 1024px) 440px, 460px'
                      className='object-contain'
                    />
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
