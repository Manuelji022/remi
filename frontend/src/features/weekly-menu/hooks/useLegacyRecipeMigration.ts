import { useEffect } from 'react'
import { importLegacyRecipes } from '#/features/recipes/migrate'
import type { RecipeInput } from '#/features/recipes/recipe'

/** Imports recipes an older version kept in this browser into the signed-in
 *  account; re-runs when the account changes. A failed import stays in the
 *  browser and is tried again on the next visit. */
export function useLegacyRecipeMigration({
  userId,
  legacyCustomRecipes,
  onMigrated,
}: {
  userId: string | undefined
  legacyCustomRecipes: RecipeInput[]
  onMigrated: () => void
}) {
  useEffect(() => {
    if (!userId || legacyCustomRecipes.length === 0) return

    const controller = { cancelled: false }

    void importLegacyRecipes(legacyCustomRecipes, () => controller.cancelled)
      .then((imported) => {
        if (!imported || controller.cancelled) return
        onMigrated()
      })
      .catch(() => {
        // Kept in the browser; the next visit tries again.
      })

    return () => {
      controller.cancelled = true
    }
  }, [userId, legacyCustomRecipes, onMigrated])
}
