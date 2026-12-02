import { Pencil } from 'lucide-react'
import { useParams } from 'react-router-dom'

import { PageHeader } from '@/components/common/page-header'

import { RecipeEditor } from './recipe-editor'

/** Recipe editor route: /recipes/:recipeId/edit (Phase 6 C). */
export default function RecipeEditorPage() {
  const { recipeId } = useParams<{ recipeId: string }>()

  return (
    <section className="space-y-6">
      <PageHeader
        title="Edit recipe"
        description="Replace an ingredient BiteWise cannot price or nutrition-track with a catalogue ingredient of your choosing. You pick the role and the replacement — every recomputed value comes from the trusted catalogue, never AI."
        badgeLabel="Live"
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
