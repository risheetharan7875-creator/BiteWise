import { Leaf } from 'lucide-react'
import { Link } from 'react-router-dom'

import { BRAND_NAME } from '@/lib/brand'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  to?: string
}

export function BrandMark({ className, to = '/' }: BrandMarkProps) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest',
        className,
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-forest text-white shadow-sm">
        <Leaf className="size-5" aria-hidden="true" />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight text-forest">
        {BRAND_NAME}
      </span>
    </Link>
  )
}
