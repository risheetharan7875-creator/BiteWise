import { foodImageForRecipe } from '@/lib/food-images'
import { cn } from '@/lib/utils'

interface FoodImageProps {
  /** Recipe (or meal) name used to pick the matching photograph. */
  recipeName?: string | null
  /** Accessible description of the dish shown. */
  alt: string
  className?: string
  /** Load eagerly (above-the-fold heroes) instead of lazily. */
  eager?: boolean
}

/**
 * Real, locally hosted food photograph matched to a recipe name.
 * Always an `<img>` with object-cover styling provided by `className`.
 * Representative of the dish type - never AI-generated, never claimed to
 * be a photograph of the user's own cooking.
 */
export function FoodImage({ recipeName, alt, className, eager = false }: FoodImageProps) {
  return (
    <img
      src={foodImageForRecipe(recipeName)}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('bg-primary-100 object-cover', className)}
    />
  )
}
