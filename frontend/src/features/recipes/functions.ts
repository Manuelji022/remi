import { createServerFn } from '@tanstack/react-start'
import { authMiddleware } from '#/features/auth/middleware'
import {
  parseRecipeId,
  parseRecipeInput,
  parseRecipeUpdate,
} from '#/features/recipes/recipe'
import {
  createRecipeForHousehold,
  deleteRecipeForHousehold,
  listRecipesForHousehold,
  updateRecipeForHousehold,
} from '#/features/recipes/store'

export const listRecipes = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    return listRecipesForHousehold(context.householdId)
  })

export const createRecipe = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseRecipeInput)
  .handler(async ({ data, context }) => {
    return createRecipeForHousehold(context.householdId, context.userId, data)
  })

export const updateRecipe = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseRecipeUpdate)
  .handler(async ({ data, context }) => {
    return updateRecipeForHousehold(context.householdId, data)
  })

export const deleteRecipe = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseRecipeId)
  .handler(async ({ data, context }) => {
    return deleteRecipeForHousehold(context.householdId, data.id)
  })
