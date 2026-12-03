import { describe, expect, it } from 'vitest'

import { cn } from '@/lib/utils'

const BUTTON_BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0'

describe('cn — custom font sizes vs text colours (2026-12-03 contrast bug)', () => {
  it('keeps text-white on a small default button (text-body-sm is a size, not a colour)', () => {
    const merged = cn(
      BUTTON_BASE +
        ' bg-primary-800 text-white hover:bg-primary-700 h-8 rounded-sm px-3 text-body-sm',
    )
    expect(merged).toContain('text-white')
    expect(merged).toContain('text-body-sm')
  })

  it('keeps the destructive variant colour alongside the sm size class', () => {
    const merged = cn(
      BUTTON_BASE + ' bg-danger text-white hover:bg-danger/90 h-8 rounded-sm px-3 text-body-sm',
    )
    expect(merged).toContain('text-white')
    expect(merged).toContain('text-body-sm')
  })

  it('keeps a badge caption size alongside its variant colour', () => {
    const merged = cn(
      'inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-transparent px-2.5 py-0.5 text-caption font-medium bg-primary-100 text-primary-900',
    )
    expect(merged).toContain('text-caption')
    expect(merged).toContain('text-primary-900')
  })

  it('still lets an explicit colour override a variant colour', () => {
    const merged = cn('bg-danger text-white hover:bg-danger/90', 'size-8 text-danger')
    expect(merged).toContain('text-danger')
    expect(merged).not.toContain('text-white')
  })

  it('still dedupes real colour conflicts (last wins)', () => {
    expect(cn('text-ink', 'text-danger')).toBe('text-danger')
    expect(cn('text-white', 'text-white')).toBe('text-white')
  })
})
