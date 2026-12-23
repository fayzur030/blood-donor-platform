import { Activity, Droplet, Heart, UsersRound } from 'lucide-react'

const DONATION_REASONS = [
  {
    title: 'Save Lives',
    description:
      'One donation can save up to three lives. Your contribution directly impacts patients in need.',
    icon: Heart,
  },
  {
    title: 'Always Needed',
    description:
      'Blood cannot be manufactured. Regular donations ensure hospitals have emergency supply.',
    icon: Droplet,
  },
  {
    title: 'Build Community',
    description:
      'Join a network of compassionate donors. Be part of something bigger than yourself.',
    icon: UsersRound,
  },
  {
    title: 'Health Benefits',
    description:
      'Regular donation can improve cardiovascular health and provide free health screenings.',
    icon: Activity,
  },
] as const

export function WhyDonateBlood() {
  return (
    <section
      aria-labelledby='why-donate-blood-title'
      className='border-t border-border/60 bg-muted/20 py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <div className='home-reveal text-center'>
          <h2
            id='why-donate-blood-title'
            className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'
          >
            Why Donate Blood?
          </h2>
          <p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base'>
            Every donation makes a real difference
          </p>
        </div>

        <div className='home-reveal-stagger mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-10'>
          {DONATION_REASONS.map(({ title, description, icon: Icon }) => (
            <article key={title} className='home-reveal home-hover-lift rounded-xl p-4 text-left'>
              <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-primary'>
                <Icon className='size-5' aria-hidden='true' />
              </span>
              <h3 className='mt-4 font-heading text-base font-semibold text-foreground'>
                {title}
              </h3>
              <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
