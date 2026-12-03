import { ChefHat, Clock, LoaderCircle, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { AppHeroHeader } from '@/components/common/app-hero-header'
import { FoodImage } from '@/components/common/food-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { loadRecipes } from '@/services/recipe-store'

import { CookSession } from './cook-session'

export default function CookWithMePage() {
  const { recipeId } = useParams<{ recipeId: string }>()

  if (recipeId) {
    return (
      <section>
        <AppHeroHeader
          eyebrow="Guided cooking"
          title="Cook With Me"
          description="Follow a guided, one-step-at-a-time flow with a checkable ingredient list, timer, cooking tips and a measurement guide. Progress is saved so you can pause and resume."
        />
        <CookSession recipeId={recipeId} />
      </section>
    )
  }

  return <CookIndex />
}

function CookIndex() {
  const { user, guestData } = useAuth()
  const [recipes, setRecipes] = useState<Awaited<ReturnType<typeof loadRecipes>>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      try {
        const loaded = await loadRecipes({ user, guestData })
        if (!cancelled) {
          setRecipes(loaded)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [user, guestData])

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="BiteWise kitchen"
        title="Cook With Me"
        description="Pick a saved recipe and cook it with guided steps, a checkable ingredient list, cooking tips and a timer."
      />

      {loading ? (
        <Card className="rounded-2xl">
          <CardContent className="flex items-center gap-3 py-8">
            <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
            <p className="text-body-sm text-muted-foreground">Loading saved recipes…</p>
          </CardContent>
        </Card>
      ) : recipes.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="space-y-3 py-8 text-center">
            <p className="text-body-sm text-muted-foreground">
              You have no saved recipes to cook yet. Generate a recipe first. Then
              save it and start Cook With Me from the recipe page.
            </p>
            <Button asChild variant="chilli">
              <Link to={ROUTES.recipes}>Go to the recipe generator</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {recipes.map((recipe) => (
            <Card key={recipe.id} className="overflow-hidden rounded-2xl">
              <FoodImage
                recipeName={recipe.title}
                alt={`Photograph of ${recipe.title}`}
                className="h-32 w-full object-cover sm:h-40"
              />
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="min-w-0 break-words text-h4 font-semibold text-ink">
                      {recipe.title}
                    </h3>
                    {recipe.allergens.length > 0 ? (
                      <div className="mt-1">
                        <Badge variant="warning">
                          {recipe.allergens.length} allergen
                          {recipe.allergens.length > 1 ? 's' : ''}
                        </Badge>
                      </div>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-turmeric-100 px-2.5 py-0.5 text-caption font-medium text-turmeric-600">
                        <Clock className="size-3" aria-hidden="true" />
                        {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-caption font-medium text-primary-700">
                        <Users className="size-3" aria-hidden="true" />
                        {recipe.servings} servings
                      </span>
                      <span className="inline-flex items-center rounded-full bg-primary-50 px-2.5 py-0.5 text-caption font-medium text-primary-700">
                        {recipe.steps.length} steps
                      </span>
                    </div>
                  </div>
                  <Button asChild variant="chilli" className="shrink-0">
                    <Link to={`${ROUTES.cookIndex}/${recipe.id}`}>
                      <ChefHat aria-hidden="true" />
                      Start cooking
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
