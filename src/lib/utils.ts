import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * Merge conditional class names without duplicate Tailwind utilities.
 *
 * tailwind-merge only knows the default Tailwind scale, so the project's
 * custom font-size utilities (text-h1 … text-caption, text-body-sm, …)
 * must be registered as font sizes. Without this they fall into the
 * text-COLOUR group (unknown `text-*` classes match its catch-all), so a
 * size class like `text-body-sm` wrongly "overrode" a real colour such as
 * `text-white` — the sm default buttons lost their white text and badges
 * lost their caption size (2026-12-03 contrast bug).
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'hero',
            'section',
            'display',
            'h1',
            'h2',
            'h3',
            'h4',
            'body',
            'body-sm',
            'label',
            'caption',
            'number-lg',
            'number-md',
          ],
        },
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
