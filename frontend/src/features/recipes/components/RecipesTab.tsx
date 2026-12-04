import { useState } from 'react'
import { Button, EmptyState, Icon, TextLink } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { authClient } from '#/features/auth/auth-client'
import { useRecipeCatalog } from '#/features/recipes/hooks/useRecipeCatalog'
import type { Recipe, RecipeInput } from '#/features/recipes/recipe'
import { RecipeCard } from './RecipeCard'
import { RecipeSheet } from './RecipeSheet'

interface RecipesTabProps {
  legacyPending: boolean
  migrationFailed: boolean
  onRecipeMutation: () => Promise<void>
  onRecipeMutationPendingChange: (pending: boolean) => void
}

export function RecipesTab({
  legacyPending,
  migrationFailed,
  onRecipeMutation,
  onRecipeMutationPendingChange,
}: RecipesTabProps) {
  const { t } = useI18n()
  const { data: session, isPending } = authClient.useSession()
  const sessionPending = isPending
  const userId = session?.user.id
  const {
    recipes,
    actionFailed,
    isAddingRecipe,
    addRecipe,
    deleteRecipe,
    editRecipe,
  } = useRecipeCatalog({
    userId,
    legacyPending,
    onRecipeMutation,
    onRecipeMutationPendingChange,
  })

  return (
    <section
      aria-labelledby="preferences-recipes-title"
      className="panel-section"
      id="preferences-recipes-panel"
      role="tabpanel"
    >
      <div className="panel-section-copy">
        <p className="panel-section-kicker">
          <Icon name="add" size="sm" />
          {t('preferences.recipesKicker')}
        </p>
        <h3 id="preferences-recipes-title">{t('preferences.recipesTitle')}</h3>
        <p>{t('preferences.recipesBody')}</p>
        {userId && <p>{t('preferences.recipeChangesImmediate')}</p>}
      </div>
      <RecipeCatalogContent
        error={actionFailed || migrationFailed}
        isAddingRecipe={isAddingRecipe}
        onAddRecipe={addRecipe}
        onDeleteRecipe={deleteRecipe}
        onEditRecipe={editRecipe}
        recipes={recipes}
        sessionPending={sessionPending}
        userId={userId}
      />
    </section>
  )
}

interface RecipeCatalogContentProps {
  error: boolean
  isAddingRecipe: boolean
  onAddRecipe: (input: RecipeInput) => Promise<void>
  onDeleteRecipe: (recipeId: string) => Promise<boolean>
  onEditRecipe: (recipeId: string, input: RecipeInput) => Promise<void>
  recipes: Recipe[] | null
  sessionPending: boolean
  userId: string | undefined
}

function RecipeCatalogContent({
  error,
  isAddingRecipe,
  onAddRecipe,
  onDeleteRecipe,
  onEditRecipe,
  recipes,
  sessionPending,
  userId,
}: RecipeCatalogContentProps) {
  const { t } = useI18n()

  if (sessionPending) return <p>{t('preferences.recipesLoading')}</p>

  if (!userId) {
    return (
      <EmptyState
        variant="compact"
        headingLevel={3}
        icon="recipes"
        title={t('preferences.signInToSaveRecipes')}
        action={<TextLink to="/login">{t('auth.login')}</TextLink>}
      />
    )
  }

  if (recipes === null) {
    return error ? (
      <p className="panel-field-error">{t('preferences.recipesError')}</p>
    ) : (
      <p>{t('preferences.recipesLoading')}</p>
    )
  }

  return (
    <RecipeCatalogList
      error={error}
      isAddingRecipe={isAddingRecipe}
      onAddRecipe={onAddRecipe}
      onDeleteRecipe={onDeleteRecipe}
      onEditRecipe={onEditRecipe}
      recipes={recipes}
    />
  )
}

interface RecipeCatalogListProps {
  error: boolean
  isAddingRecipe: boolean
  onAddRecipe: (input: RecipeInput) => Promise<void>
  onDeleteRecipe: (recipeId: string) => Promise<boolean>
  onEditRecipe: (recipeId: string, input: RecipeInput) => Promise<void>
  recipes: Recipe[]
}

function RecipeCatalogList({
  error,
  isAddingRecipe,
  onAddRecipe,
  onDeleteRecipe,
  onEditRecipe,
  recipes,
}: RecipeCatalogListProps) {
  const { t } = useI18n()
  const [form, setForm] = useState<'add' | Recipe | null>(null)

  return (
    <>
      {error && (
        <p className="panel-field-error">{t('preferences.recipesError')}</p>
      )}
      <Button
        block
        variant="secondary"
        leadingIcon="add"
        onClick={() => setForm('add')}
      >
        {t('preferences.addRecipe')}
      </Button>
      {form && (
        <RecipeSheet
          isSaving={isAddingRecipe}
          onSave={
            form === 'add'
              ? onAddRecipe
              : (input) => onEditRecipe(form.id, input)
          }
          onClose={() => setForm(null)}
          recipe={form === 'add' ? undefined : form}
        />
      )}
      {recipes.length === 0 ? (
        <EmptyState
          variant="compact"
          headingLevel={3}
          icon="recipes"
          title={t('preferences.emptyRecipes')}
        />
      ) : (
        <div className="panel-recipe-list">
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onEdit={() => setForm(recipe)}
              onDelete={() => {
                void onDeleteRecipe(recipe.id)
              }}
            />
          ))}
        </div>
      )}
    </>
  )
}
