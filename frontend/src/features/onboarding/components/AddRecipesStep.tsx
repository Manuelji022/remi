import { useState } from 'react'
import { RecipeForm } from '#/features/recipes/components/RecipeForm'
import { RecipeSheet } from '#/features/recipes/components/RecipeSheet'
import { useRecipeForm } from '#/features/recipes/hooks/useRecipeForm'
import type { Recipe, RecipeInput } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import { captureBrowserEvent } from '#/shared/analytics/browser'
import { RecipePanel } from './RecipePanel'

interface AddRecipesStepProps {
  isSaving: boolean
  onAddRecipe: (recipe: RecipeInput) => Promise<void>
  onContinue: () => void
  onEditRecipe: (id: string, recipe: RecipeInput) => Promise<void>
  onDeleteRecipe: (id: string) => Promise<boolean>
  /** Oldest first, as the server lists them. */
  recipes: Recipe[]
}

export function AddRecipesStep({
  isSaving,
  onAddRecipe,
  onContinue,
  onEditRecipe,
  onDeleteRecipe,
  recipes,
}: AddRecipesStepProps) {
  const { t } = useI18n()
  const form = useRecipeForm(onAddRecipe)
  const newest = recipes.at(-1)
  // A sheet, so what is half typed in the page's form stays there.
  const [editing, setEditing] = useState<Recipe>()

  return (
    <div className="onboarding-card">
      <div className="add-recipes-main">
        <div className="onboarding-title">
          <h1>{t('onboarding.recipesTitle')}</h1>
          <p>
            <span className="onboarding-wide">
              {t('onboarding.recipesCopy')}
            </span>
            <span className="onboarding-narrow">
              {t('onboarding.recipesCopyShort')}
            </span>
          </p>
        </div>
        <RecipeForm autoFocus form={form} isSaving={isSaving} />
      </div>
      <RecipePanel
        justAddedId={newest?.name === form.saved?.name ? newest?.id : undefined}
        onContinue={onContinue}
        onEdit={(recipe) => {
          setEditing(recipe)
          captureBrowserEvent('recipe_viewed')
        }}
        recipes={recipes}
      />
      {editing && (
        <RecipeSheet
          isSaving={isSaving}
          onClose={() => setEditing(undefined)}
          onSave={(input) => onEditRecipe(editing.id, input)}
          onDelete={() => onDeleteRecipe(editing.id)}
          recipe={editing}
        />
      )}
    </div>
  )
}
