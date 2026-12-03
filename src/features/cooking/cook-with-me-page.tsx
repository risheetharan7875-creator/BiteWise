import { ChefHat, Clock, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { PageHeader } from '@/components/common/page-header'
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
        <PageHeader
          title="Cook With Me"
          description="Follow a guided, one-step-at-a-time flow with a checkable ingredient list, timer, cooking tips and a measurement guide. Progress is saved so you can pause and resume."
          badgeLabel="Live"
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
      <PageHeader
        title="Cook With Me"
        description="Pick a saved recipe and cook it with guided steps, a checkable ingredient list, cooking tips and a timer."
        badgeLabel="Live"
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center gap-3 py-8">
            <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
            <p className="text-body-sm text-muted-foreground">Loading saved recipes…</p>
          </CardContent>
        </Card>
      ) : recipes.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-8 text-center">
            <p className="text-body-sm text-muted-foreground">
              You have no saved recipes to cook yet. Generate a recipe first. Then
              save it and start Cook With Me from the recipe page.
            </p>
            <Button asChild variant="outline">
              <Link to={ROUTES.recipes}>Go to the recipe generator</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {recipes.map((recipe) => (
            <Card key={recipe.id}>
              <CardContent className="flex items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
                    <h3 className="min-w-0 break-words text-h4 font-semibold text-ink">
                      {recipe.title}
                    </h3>
                    {recipe.allergens.length > 0 ? (
                      <Badge variant="warning" className="shrink-0">
                        {recipe.allergens.length} allergen{recipe.allergens.length > 1 ? 's' : ''}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-body-sm text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min ·{' '}
                    {recipe.steps.length} steps
                  </p>
                </div>
                <Button asChild className="shrink-0">
                  <Link to={`${ROUTES.cookIndex}/${recipe.id}`}>
                    <ChefHat aria-hidden="true" />
                    Start cooking
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
