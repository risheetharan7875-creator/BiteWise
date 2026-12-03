import { Pencil } from 'lucide-react'
import { useParams } from 'react-router-dom'

import { AppHeroHeader } from '@/components/common/app-hero-header'

import { RecipeEditor } from './recipe-editor'

/** Recipe editor route: /recipes/:recipeId/edit (Phase 6 C). */
export default function RecipeEditorPage() {
  const { recipeId } = useParams<{ recipeId: string }>()

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="Recipe editor"
        title="Edit recipe"
        description="Replace an ingredient BiteWise cannot price or nutrition-track with a catalogue ingredient of your choosing. You pick the role and the replacement. Every recomputed value comes from the trusted catalogue, never AI."
      />
      {recipeId ? (
        <RecipeEditor recipeId={recipeId} />
      ) : (
        <p className="text-body-sm text-muted-foreground">
          <Pencil className="mr-1 inline size-3.5" aria-hidden="true" />
          No recipe selected.
        </p>
      )}
    </section>
  )
}
