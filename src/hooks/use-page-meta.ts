import { useLocation } from 'react-router-dom'

import { PAGE_META } from '@/app/navigation'
import { ROUTES } from '@/app/routes'
import { BRAND_NAME } from '@/lib/brand'
import type { PageMeta } from '@/types/navigation'

const FALLBACK_META: PageMeta = {
  title: BRAND_NAME,
  description: 'Eat Smart. Spend Less.',
}

/** Resolve route metadata once so the header and pages stay consistent. */
export function usePageMeta(): PageMeta {
  const { pathname } = useLocation()

  if (pathname.startsWith('/cook/')) {
    return PAGE_META[ROUTES.cookIndex] ?? FALLBACK_META
  }

  return PAGE_META[pathname] ?? FALLBACK_META
}
