import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Button, Icon, Input, Select } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import {
  INGREDIENT_UNITS,
  INGREDIENT_NAME_MAX_LENGTH,
} from '#/features/recipes/recipe'
import {
  getEmptyRecipeIngredient,
  isNamelessIngredient,
  parseRecipeQuantity,
} from './recipe-form-utils'
import type { RecipeIngredientDraft } from './recipe-form-utils'

interface RecipeIngredientFieldsProps {
  hasInvalidQuantity: boolean
  hasNamelessIngredient: boolean
  ingredients: RecipeIngredientDraft[]
  ingredientsTooLong: boolean[]
  /** Only the phone layout collapses; wider screens always show the rows. */
  isOpen: boolean
  onChange: (ingredients: RecipeIngredientDraft[]) => void
  onOpen: () => void
}

export function RecipeIngredientFields({
  hasInvalidQuantity,
  hasNamelessIngredient,
  ingredients,
  ingredientsTooLong,
  isOpen,
  onChange,
  onOpen,
}: RecipeIngredientFieldsProps) {
  const { locale, t } = useI18n()
  const firstRowRef = useRef<HTMLInputElement>(null)
  const wasOpen = useRef(isOpen)

  // The button that opened the rows is gone, so focus moves into them.
  useEffect(() => {
    if (isOpen && !wasOpen.current) firstRowRef.current?.focus()
    wasOpen.current = isOpen
  }, [isOpen])

  function update(index: number, changes: Partial<RecipeIngredientDraft>) {
    onChange(
      ingredients.map((ingredient, position) =>
        position === index ? { ...ingredient, ...changes } : ingredient,
      ),
    )
  }

  function remove(index: number) {
    onChange(
      ingredients.length === 1
        ? [getEmptyRecipeIngredient()]
        : ingredients.filter((_, position) => position !== index),
    )
  }

  const optional = (
    <span className="recipe-form-optional">{t('recipeForm.optional')}</span>
  )

  return (
    <div className="recipe-ingredients" data-open={isOpen || undefined}>
      <button
        aria-expanded={isOpen}
        className="recipe-ingredients-reveal"
        onClick={onOpen}
        type="button"
      >
        <span className="recipe-ingredients-reveal-icon">
          <Icon name="add" size="sm" />
        </span>
        <span>
          <span className="recipe-form-label">
            {t('recipeForm.addIngredients')} {optional}
          </span>
          <span className="recipe-form-help">
            {t('recipeForm.ingredientsShortHelp')}
          </span>
        </span>
      </button>

      <fieldset className="recipe-form-group recipe-ingredients-body">
        <legend className="recipe-form-label">
          {t('recipeForm.ingredients')} {optional}
        </legend>
        <p className="recipe-form-help">{t('recipeForm.ingredientsHelp')}</p>
        {ingredients.map((ingredient, index) => {
          const row = { number: index + 1 }
          const isFilled = Boolean(
            ingredient.name || ingredient.quantity || ingredient.unit,
          )

          return (
            // react-doctor-disable-next-line react-doctor/no-array-index-as-key -- Fully controlled rows with no identity of their own.
            <div className="recipe-ingredient-row" key={index}>
              <Input
                ref={index === 0 ? firstRowRef : undefined}
                aria-invalid={
                  ingredientsTooLong[index] || isNamelessIngredient(ingredient)
                }
                aria-label={t('recipeForm.ingredientName', row)}
                autoComplete="off"
                className="recipe-ingredient-name"
                maxLength={INGREDIENT_NAME_MAX_LENGTH}
                onChange={(event) =>
                  update(index, { name: event.target.value })
                }
                placeholder={t('recipeForm.ingredientPlaceholder')}
                type="text"
                value={ingredient.name}
              />
              <Input
                aria-invalid={Number.isNaN(
                  parseRecipeQuantity(ingredient, locale),
                )}
                aria-label={t('recipeForm.ingredientQuantity', row)}
                autoComplete="off"
                enterKeyHint="done"
                inputMode="decimal"
                onChange={(event) =>
                  update(index, { quantity: event.target.value })
                }
                placeholder={t('recipeForm.quantityPlaceholder')}
                type="text"
                value={ingredient.quantity}
              />
              <Select
                aria-label={t('recipeForm.ingredientUnit', row)}
                onChange={(event) =>
                  update(index, {
                    unit: event.target.value as RecipeIngredientDraft['unit'],
                  })
                }
                value={ingredient.unit}
              >
                <option value="">{t('recipeForm.unitPlaceholder')}</option>
                {INGREDIENT_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {t(`units.${unit}`)}
                  </option>
                ))}
              </Select>
              {/* An empty row keeps the slot, so the columns line up. */}
              {isFilled ? (
                <Button
                  aria-label={t('recipeForm.removeIngredient', row)}
                  icon="close"
                  iconOnly
                  onClick={() => remove(index)}
                  variant="ghost"
                />
              ) : (
                <span />
              )}
            </div>
          )
        })}
        {hasNamelessIngredient && (
          <RowError>{t('recipeForm.ingredientNameMissing')}</RowError>
        )}
        {hasInvalidQuantity && (
          <RowError>{t('recipeForm.invalidQuantity')}</RowError>
        )}
        {ingredientsTooLong.includes(true) && (
          <RowError>
            {t('recipeForm.ingredientTooLong', {
              max: INGREDIENT_NAME_MAX_LENGTH,
            })}
          </RowError>
        )}
        <Button
          className="recipe-ingredients-add"
          leadingIcon="add"
          onClick={() => onChange([...ingredients, getEmptyRecipeIngredient()])}
          variant="ghost"
        >
          {t('recipeForm.anotherIngredient')}
        </Button>
      </fieldset>
    </div>
  )
}

/** An error about the rows as a whole, drawn like a `Field` error. */
function RowError({ children }: { children: ReactNode }) {
  return (
    <p className="field-message field-error" role="alert">
      <Icon name="error" size="sm" />
      {children}
    </p>
  )
}
