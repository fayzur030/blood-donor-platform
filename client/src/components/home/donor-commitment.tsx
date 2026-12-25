import Image from 'next/image'
import { useTranslations } from 'next-intl'

/**
 * Donor commitment showcase.
 *
 * The center oval photo is the only asset in this section. To swap it, replace
 * `/public/images/blood-donation-photo.jpg` or change the `src` below. The frame
 * is a tall 3:4.6 oval, so use a vertical photo of a donor on a chair or bed.
 */
const IMAGE_SRC = '/images/blood-donation-photo.jpg'

export function DonorCommitment() {
  const t = useTranslations('Home.commitment')

  const leftBlocks = [
    {
      title: t('superDonorTitle'),
      body: t('superDonorBody'),
    },
    {
      title: t('braveDonorTitle'),
      body: t('braveDonorBody'),
    },
  ]
  const paragraphs = [t('paragraphOne'), t('paragraphTwo')]

  return (
    <section
      aria-labelledby='donor-commitment-title'
      className='border-t border-border/60 bg-background py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <h2 id='donor-commitment-title' className='sr-only'>
          {t('title')}
        </h2>

        <div className='grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8'>
          {/* Left: two donor promises */}
          <div className='home-reveal-stagger flex flex-col gap-10 lg:col-span-4'>
            {leftBlocks.map((block) => (
              <div key={block.title} className='home-reveal'>
                <h3 className='font-heading text-h4 font-semibold text-primary'>
                  {block.title}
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
                  src={IMAGE_SRC}
                  alt={t('imageAlt')}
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
              {t('headlineLine1')}
              <span className='block'>{t('headlineLine2')}</span>
            </h3>

            <div className='home-reveal-stagger mt-5 flex flex-col gap-4'>
              {paragraphs.map((paragraph) => (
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
