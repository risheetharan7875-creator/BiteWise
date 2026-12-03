import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface AppHeroHeaderProps {
  /** Small red label above the title (e.g. "Recipe generator"). */
  eyebrow: string
  title: string
  description: string
  /** Optional actions rendered on the right (buttons, badges, filters). */
  children?: ReactNode
  className?: string
}

/**
 * Bold, food-tech page header shared by the seven internal app pages.
 *
 * Warm yellow/orange decorative shapes sit behind the title block, matching
 * the approved BiteWise reference design. The title renders as the page's
 * single h1 (the same role and text position the simpler PageHeader used).
 */
export function AppHeroHeader({
  eyebrow,
  title,
  description,
  children,
  className,
}: AppHeroHeaderProps) {
  return (
    <div
      className={cn(
        'relative mb-6 flex flex-col gap-4 overflow-hidden sm:mb-8 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      {/* Decorative warm shapes (purely visual, kept behind the text). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-6 -top-10 size-32 rounded-full bg-turmeric-300/50 blur-[2px]" />
        <div className="absolute -left-10 top-6 size-16 rounded-full bg-mango/25" />
        <div className="absolute right-1/3 -top-14 hidden size-24 rounded-organic bg-turmeric-200/60 sm:block" />
        <div className="absolute right-4 -top-8 size-10 rounded-full bg-chilli-500/20" />
        <div className="absolute bottom-2 right-1/4 hidden size-3 rounded-full bg-chilli-500/30 sm:block" />
      </div>

      <div className="min-w-0">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-chilli-50 px-3 py-1 text-caption font-semibold uppercase tracking-wide text-chilli-700">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-h1 font-bold tracking-tight text-forest">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-body-sm text-muted-foreground">{description}</p>
      </div>

      {children ? <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  )
}
