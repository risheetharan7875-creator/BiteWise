import type { ReactNode } from 'react'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

interface EditorialFeatureProps {
  index: string
  eyebrow: string
  title: string
  description: string
  points: string[]
  imageSrc: string
  imageAlt: string
  visual?: ReactNode
  reverse?: boolean
}

/** Reusable editorial row pairing art-directed photography with product intent. */
export function EditorialFeature({
  index,
  eyebrow,
  title,
  description,
  points,
  imageSrc,
  imageAlt,
  visual,
  reverse = false,
}: EditorialFeatureProps) {
  return (
    <article className="grid items-center gap-12 rounded-[2.25rem] border border-forest/10 bg-white p-4 shadow-card sm:p-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 lg:p-8">
      <div
        className={cn(
          'relative order-1',
          reverse ? 'lg:order-2' : 'lg:order-1',
        )}
      >
        <div className="relative aspect-[4/3] rounded-[1.75rem] bg-sage-light lg:aspect-[5/4]">
          <div className="size-full overflow-hidden rounded-[1.75rem]">
            <img
              src={imageSrc}
              alt={imageAlt}
              width={1400}
              height={1050}
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
          {visual ? <div className="pointer-events-none absolute inset-0 z-10">{visual}</div> : null}
        </div>
      </div>

      <div className={cn('order-2 lg:max-w-lg', reverse ? 'lg:order-1' : 'lg:order-2')}>
        <div className="flex items-center gap-4">
          <span className="font-display text-4xl font-semibold text-sage-deep/60">{index}</span>
          <span className="h-px w-10 bg-terracotta/60" />
          <span className="text-caption font-semibold uppercase tracking-[0.18em] text-terracotta-deep">
            {eyebrow}
          </span>
        </div>
        <h3 className="mt-5 font-display text-section font-semibold text-forest">{title}</h3>
        <p className="mt-4 text-body-sm leading-relaxed text-charcoal/75 sm:text-body">
          {description}
        </p>
        <ul className="mt-6 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-body-sm text-charcoal/80">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sage-light text-forest">
                <Check className="size-3" aria-hidden="true" />
              </span>
              {point}
            </li>
          ))}
        </ul>
        <p className="mt-6 border-t border-forest/10 pt-4 text-caption text-charcoal/55">
          Planned workflow — no feature data is loaded or saved.
        </p>
      </div>
    </article>
  )
}
