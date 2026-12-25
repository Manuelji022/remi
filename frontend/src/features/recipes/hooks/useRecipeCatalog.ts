import { useEffect, useRef, useState } from 'react'
import {
  createRecipe,
  deleteRecipe,
  listRecipes,
  updateRecipe,
} from '#/features/recipes/functions'
import type { Recipe, RecipeInput } from '#/features/recipes/recipe'

export function useRecipeCatalog({ userId }: { userId: string | undefined }) {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null)
  const [actionFailed, setActionFailed] = useState(false)
  const [isAddingRecipe, setIsAddingRecipe] = useState(false)
  const addingRecipe = useRef(false)

  useEffect(() => {
    if (!userId) {
      setRecipes(null)
      setActionFailed(false)
      return
    }

    let cancelled = false

    void listRecipes()
      .then((rows) => {
        if (cancelled) return
        setRecipes(rows)
        setActionFailed(false)
      })
      .catch(() => {
        if (!cancelled) setActionFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  function addRecipe(input: RecipeInput) {
    return write(
      () => createRecipe({ data: input }),
      (current, saved) => [...current, saved],
    )
  }

  function editRecipe(id: string, input: RecipeInput) {
    return write(
      () => updateRecipe({ data: { ...input, id } }),
      (current, saved) =>
        current.map((item) => (item.id === id ? saved : item)),
    )
  }

  /** One create or update at a time. Rejects when it was not saved. */
  async function write(
    request: () => Promise<Recipe>,
    merge: (current: Recipe[], saved: Recipe) => Recipe[],
  ) {
    if (addingRecipe.current) return

    addingRecipe.current = true
    setIsAddingRecipe(true)

    try {
      const recipe = await request()
      setRecipes((current) => merge(current ?? [], recipe))
    } finally {
      addingRecipe.current = false
      setIsAddingRecipe(false)
    }
  }

  /** Resolves true once the recipe is deleted. */
  async function deleteRecipeFromCatalog(recipeId: string) {
    try {
      await deleteRecipe({ data: { id: recipeId } })
      setRecipes(
        (current) =>
          current?.filter((recipe) => recipe.id !== recipeId) ?? null,
      )
      return true
    } catch {
      return false
    }
  }

  return {
    recipes,
    actionFailed,
    isAddingRecipe,
    addRecipe,
    editRecipe,
    deleteRecipe: deleteRecipeFromCatalog,
  }
}
