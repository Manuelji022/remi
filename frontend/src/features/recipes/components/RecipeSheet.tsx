import { useState } from 'react'
import { Banner, Button, Dialog, Sheet } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import type { Recipe, RecipeInput } from '#/features/recipes/recipe'
import { useRecipeForm } from '../hooks/useRecipeForm'
import { RecipeForm } from './RecipeForm'

interface RecipeSheetProps {
  isSaving: boolean
  /** The recipe to edit. Leave it out to add new ones. */
  recipe?: Recipe
  onSave: (recipe: RecipeInput) => Promise<void>
  /** Offered when editing. Resolves false when the recipe was not deleted. */
  onDelete?: () => Promise<boolean>
  onClose: () => void
}

/** The recipe form in a sheet. After adding it stays open for the next one;
 *  after editing it closes. */
export function RecipeSheet({
  isSaving,
  recipe,
  onSave,
  onDelete,
  onClose,
}: RecipeSheetProps) {
  const { t } = useI18n()
  const form = useRecipeForm(async (input) => {
    await onSave(input)
    if (recipe) onClose()
  }, recipe)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)
  const [deleteState, setDeleteState] = useState<
    'closed' | 'confirming' | 'deleting' | 'failed'
  >('closed')
  const isDeleting = deleteState === 'deleting'

  async function confirmDelete() {
    if (!onDelete || isDeleting) return
    setDeleteState('deleting')
    if (await onDelete()) onClose()
    else setDeleteState('failed')
  }

  // Unsaved input is never dropped by a stray tap on the scrim.
  function requestClose() {
    if (form.isDirty) setConfirmingDiscard(true)
    else onClose()
  }

  return (
    <>
      <Sheet
        title={t(recipe ? 'recipeForm.editTitle' : 'preferences.newRecipe')}
        dismissDisabled={isSaving || isDeleting}
        onDismiss={requestClose}
        actions={
          <>
            {recipe && onDelete && (
              <Button
                disabled={isSaving || isDeleting}
                leadingIcon="remove"
                onClick={() => setDeleteState('confirming')}
                variant="ghost"
              >
                {t('recipeForm.delete')}
              </Button>
            )}
            <Button
              disabled={isSaving || isDeleting}
              onClick={requestClose}
              variant="ghost"
            >
              {t(form.isDirty ? 'common.cancel' : 'common.close')}
            </Button>
          </>
        }
      >
        <RecipeForm form={form} isSaving={isSaving} />
      </Sheet>
      {recipe && deleteState !== 'closed' && (
        <Dialog
          tone="destructive"
          title={t('recipeForm.deleteTitle', { name: recipe.name })}
          description={t('recipeForm.deleteBody')}
          dismissDisabled={isDeleting}
          onDismiss={() => setDeleteState('closed')}
          actions={
            <>
              <Button
                disabled={isDeleting}
                onClick={() => setDeleteState('closed')}
              >
                {t('recipeForm.keepRecipe')}
              </Button>
              <Button
                variant="danger"
                disabled={isDeleting}
                onClick={() => void confirmDelete()}
              >
                {t('recipeForm.confirmDelete')}
              </Button>
            </>
          }
        >
          {deleteState === 'failed' && (
            <Banner announce tone="error">
              {t('recipeForm.deleteError')}
            </Banner>
          )}
        </Dialog>
      )}
      {confirmingDiscard && (
        <Dialog
          title={t('preferences.discardRecipeTitle')}
          description={t('preferences.discardRecipeBody')}
          onDismiss={() => setConfirmingDiscard(false)}
          actions={
            <>
              <Button onClick={() => setConfirmingDiscard(false)}>
                {t('preferences.keepEditingRecipe')}
              </Button>
              <Button variant="danger" onClick={onClose}>
                {t('preferences.discardRecipe')}
              </Button>
            </>
          }
        />
      )}
    </>
  )
}
