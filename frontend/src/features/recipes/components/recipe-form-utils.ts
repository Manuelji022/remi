import { recipeQuantityDraftSchema } from '../recipe'
import type { IngredientUnit, RecipeIngredientInput } from '../recipe'
import type { Locale } from '#/shared/i18n'

export type RecipeIngredientDraft = {
  name: string
  quantity: string
  unit: IngredientUnit | ''
  /** The quantity as a saved recipe first showed it. */
  savedQuantity?: string
}

const EMPTY_RECIPE_INGREDIENT: RecipeIngredientDraft = {
  name: '',
  quantity: '',
  unit: '',
}

export function getEmptyRecipeIngredient(): RecipeIngredientDraft {
  return { ...EMPTY_RECIPE_INGREDIENT }
}

/** Digits with up to three decimals after one separator, "," or ".". */
const DECIMAL_QUANTITY = /^(\d+([.,]\d{0,3})?|[.,]\d{1,3})$/

/** What a row's quantity means: null when empty, NaN when invalid. An untouched
 *  saved quantity stays valid, however many decimals it already has. */
export function parseRecipeQuantity({
  quantity,
  savedQuantity,
}: RecipeIngredientDraft): number | null {
  const value = quantity.trim()
  if (value === '') return null
  if (value !== savedQuantity && !DECIMAL_QUANTITY.test(value)) {
    return Number.NaN
  }

  const decimal = value.replace(',', '.')
  return recipeQuantityDraftSchema.safeParse(decimal).success
    ? Number(decimal)
    : Number.NaN
}

/** Saved ingredients as form rows; one empty row when there are none. */
export function toRecipeIngredientDrafts(
  ingredients: readonly RecipeIngredientInput[],
  locale: Locale,
): RecipeIngredientDraft[] {
  if (ingredients.length === 0) return [getEmptyRecipeIngredient()]

  // The locale's decimal separator, without grouping or exponent notation.
  // 17 significant digits keep any stored number exact: an older one with more
  // than three decimals shows in full instead of being rounded unnoticed.
  const format = new Intl.NumberFormat(locale, {
    maximumSignificantDigits: 17,
    useGrouping: false,
  })

  return ingredients.map(({ name, quantity, unit }) => {
    const shown = quantity === null ? '' : format.format(quantity)
    return { name, quantity: shown, savedQuantity: shown, unit: unit ?? '' }
  })
}

export function buildRecipeIngredients(
  recipeIngredients: RecipeIngredientDraft[],
): RecipeIngredientInput[] {
  return recipeIngredients.flatMap((ingredient) => {
    const name = ingredient.name.trim()

    if (!name) return []

    return [
      {
        name,
        quantity: parseRecipeQuantity(ingredient),
        unit: ingredient.unit === '' ? null : ingredient.unit,
      },
    ]
  })
}
