import { useState } from 'react'
import {
  Banner,
  Button,
  Dialog,
  DismissButton,
  Sheet,
} from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import type { Recipe, RecipeInput } from '#/features/recipes/recipe'
import { useRecipeForm } from '../hooks/useRecipeForm'
import { RecipeForm } from './RecipeForm'

interface RecipeSheetProps {
  isSaving: boolean
  recipe: Recipe
  onSave: (recipe: RecipeInput) => Promise<void>
  /** Resolves false when the recipe was not deleted. */
  onDelete: () => Promise<boolean>
  onClose: () => void
}

/** Edits a recipe in a sheet, which closes once saved. */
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
    onClose()
  }, recipe)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)
  const [deleteState, setDeleteState] = useState<
    'closed' | 'confirming' | 'deleting' | 'failed'
  >('closed')
  const isDeleting = deleteState === 'deleting'

  async function confirmDelete() {
    if (isDeleting) return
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
        title={t('recipeForm.editTitle')}
        dismissDisabled={isSaving || isDeleting}
        onDismiss={requestClose}
        actions={
          <>
            <Button
              disabled={isSaving || isDeleting}
              leadingIcon="remove"
              onClick={() => setDeleteState('confirming')}
              variant="ghost"
            >
              {t('recipeForm.delete')}
            </Button>
            <DismissButton disabled={isSaving || isDeleting} variant="ghost">
              {t(form.isDirty ? 'common.cancel' : 'common.close')}
            </DismissButton>
          </>
        }
      >
        <RecipeForm form={form} isSaving={isSaving} />
      </Sheet>
      {deleteState !== 'closed' && (
        <Dialog
          tone="destructive"
          title={t('recipeForm.deleteTitle', { name: recipe.name })}
          description={t('recipeForm.deleteBody')}
          dismissDisabled={isDeleting}
          onDismiss={() => setDeleteState('closed')}
          actions={
            <>
              <DismissButton disabled={isDeleting}>
                {t('recipeForm.keepRecipe')}
              </DismissButton>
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
              <DismissButton>
                {t('preferences.keepEditingRecipe')}
              </DismissButton>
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
