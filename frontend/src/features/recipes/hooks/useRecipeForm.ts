import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  INGREDIENT_NAME_MAX_LENGTH,
  MEAL_SLOTS,
  RECIPE_NAME_MAX_LENGTH,
  recipeInputSchema,
} from '#/features/recipes/recipe'
import type { MealSlot, Recipe, RecipeInput } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import {
  buildRecipeIngredients,
  getEmptyRecipeIngredient,
  isNamelessIngredient,
  parseRecipeQuantity,
  toRecipeIngredientDrafts,
} from '../components/recipe-form-utils'
import type { RecipeIngredientDraft } from '../components/recipe-form-utils'

const DEFAULT_SLOTS: MealSlot[] = ['dinner']

/** The recipe form's draft: a new recipe, or the one in `recipe`. It lives
 *  outside the form so a wrapper can ask whether anything would be lost. */
export function useRecipeForm(
  onSave: (recipe: RecipeInput) => Promise<void>,
  recipe?: Recipe,
) {
  const { locale } = useI18n()
  const [initial] = useState(() => ({
    name: recipe?.name ?? '',
    slots: recipe?.slots ?? DEFAULT_SLOTS,
    ingredients: toRecipeIngredientDrafts(recipe?.ingredients ?? [], locale),
  }))
  const [name, setName] = useState(initial.name)
  const [slots, setSlots] = useState(initial.slots)
  const [ingredients, setIngredients] = useState(initial.ingredients)
  const [saved, setSaved] = useState<{ name: string } | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [ingredientsOpen, setIngredientsOpen] = useState(
    Boolean(recipe?.ingredients.length),
  )
  const submissionInFlight = useRef(false)
  const hasInvalidQuantity = ingredients.some((row) =>
    Number.isNaN(parseRecipeQuantity(row, locale)),
  )
  const hasNamelessIngredient = ingredients.some(isNamelessIngredient)
  // maxLength only limits typing: an older name can arrive over the limit.
  const nameTooLong = name.trim().length > RECIPE_NAME_MAX_LENGTH
  const ingredientsTooLong = ingredients.map(
    (row) => row.name.trim().length > INGREDIENT_NAME_MAX_LENGTH,
  )

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (
      submissionInFlight.current ||
      hasInvalidQuantity ||
      hasNamelessIngredient
    )
      return
    const input = recipeInputSchema.safeParse({
      name,
      slots,
      ingredients: buildRecipeIngredients(ingredients, locale),
    })
    if (!input.success) return

    submissionInFlight.current = true
    setSaveFailed(false)
    try {
      await onSave(input.data)
      // The meal stays: people tend to add several dinners in a row.
      setName('')
      setIngredients([getEmptyRecipeIngredient()])
      setIngredientsOpen(false)
      setSaved({ name: input.data.name })
    } catch {
      setSaveFailed(true)
    } finally {
      submissionInFlight.current = false
    }
  }

  return {
    name,
    setName,
    slots,
    toggleSlot: (slot: MealSlot) =>
      setSlots((current) =>
        MEAL_SLOTS.filter(
          (option) => (option === slot) !== current.includes(option),
        ),
      ),
    ingredients,
    setIngredients,
    ingredientsOpen,
    openIngredients: () => setIngredientsOpen(true),
    /** A new object after each save, even of the same name. */
    saved,
    saveFailed,
    hasInvalidQuantity,
    hasNamelessIngredient,
    nameTooLong,
    ingredientsTooLong,
    canSave:
      name.trim() !== '' &&
      slots.length > 0 &&
      !hasInvalidQuantity &&
      !hasNamelessIngredient &&
      !nameTooLong &&
      !ingredientsTooLong.includes(true),
    isEditing: recipe !== undefined,
    // On a new recipe the meal alone is not worth asking about.
    isDirty:
      draftKey({ name, slots: recipe ? slots : initial.slots, ingredients }) !==
      draftKey(initial),
    submit,
  }
}

function draftKey(draft: {
  name: string
  slots: MealSlot[]
  ingredients: RecipeIngredientDraft[]
}) {
  const rows = draft.ingredients.filter((row) =>
    Object.values(row).some(Boolean),
  )
  return JSON.stringify([draft.name.trim(), draft.slots, rows])
}
