import Image from 'next/image'

/**
 * Donor commitment showcase.
 *
 * The center oval photo is the only asset in this section. To swap it, replace
 * `/public/images/blood-donation-photo.jpg` or change the `src` below. The frame
 * is a tall 3:4.6 oval, so use a vertical photo of a donor on a chair or bed.
 */
const SECTION_CONTENT = {
  title: 'Donors who go the extra distance',
  left: [
    {
      lead: 'Super Donor',
      body: 'A blood donor who is ready to donate even in the dead of night—whether it is 12:00 AM or 3:00 AM—and of course, during the day. Those who stand ready to donate blood 24 hours a day are our true Super Donors.',
    },
    {
      lead: 'Brave Donor',
      body: 'A blood donor who is willing to travel to any corner of the country for a patient in critical need—whether 10 miles or 1,000 miles away. From one district to another, to familiar or unfamiliar places, their courage and determination know no distance. For someone driven to save a life, no distance is ever truly far.',
    },
  ],
  image: {
    src: '/images/blood-donation-photo.jpg',
    alt: 'A blood donor resting on a medical chair while blood travels through tubing into a collection bag.',
  },
  right: {
    headline: [
      'If two blood donors are ready ahead of time…',
      'An expectant mother’s life stays protected…',
    ],
    paragraphs: [
      'An expectant mother may need blood during delivery—and this is something you already know 9 months in advance. So take the time to find and arrange 2 blood donors well before the due date.',
      'Ask close friends and trusted donors to stay on standby so that in the event of any complication during pregnancy or delivery, they are the first to step forward.',
    ],
  },
} as const

export function DonorCommitment() {
  return (
    <section
      aria-labelledby='donor-commitment-title'
      className='border-t border-border/60 bg-background py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <h2 id='donor-commitment-title' className='sr-only'>
          {SECTION_CONTENT.title}
        </h2>

        <div className='grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8'>
          {/* Left: two donor promises */}
          <div className='home-reveal-stagger flex flex-col gap-10 lg:col-span-4'>
            {SECTION_CONTENT.left.map((block) => (
              <div key={block.lead} className='home-reveal'>
                <h3 className='font-heading text-h4 font-semibold text-primary'>
                  {block.lead}
                </h3>
                <p className='mt-3 text-body text-pretty text-muted-foreground'>
                  {block.body}
                </p>
              </div>
            ))}
          </div>

          {/* Center: oval donor photo */}
          <figure className='home-reveal home-commitment-image mx-auto w-full max-w-76 sm:max-w-84 lg:col-span-4 lg:max-w-88' data-home-delay='1'>
            <div className='rounded-full border border-primary/25 p-2 sm:p-3'>
              <div className='relative aspect-[3/4.6] w-full overflow-hidden rounded-full bg-muted'>
                <Image
                  src={SECTION_CONTENT.image.src}
                  alt={SECTION_CONTENT.image.alt}
                  fill
                  sizes='(max-width: 640px) 80vw, (max-width: 1024px) 60vw, 22rem'
                  className='home-commitment-photo object-cover object-center'
                />
              </div>
            </div>
          </figure>

          {/* Right: maternal blood readiness callout */}
          <div className='lg:col-span-4'>
            <h3 className='home-reveal font-heading text-h3 font-semibold text-balance text-primary'>
              {SECTION_CONTENT.right.headline[0]}
              <span className='block'>{SECTION_CONTENT.right.headline[1]}</span>
            </h3>

            <div className='home-reveal-stagger mt-5 flex flex-col gap-4'>
              {SECTION_CONTENT.right.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className='home-reveal text-body text-pretty text-muted-foreground'
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
