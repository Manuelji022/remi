import { Button } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { recipeSlotLabel } from '#/features/recipes/recipe'
import type { Recipe } from '#/features/recipes/recipe'
import { formatRecipeIngredient } from '../format'

interface RecipeCardProps {
  recipe: Recipe
  onDelete: () => void
}

export function RecipeCard({ recipe, onDelete }: RecipeCardProps) {
  const { t } = useI18n()
  const { ingredients } = recipe

  return (
    <article className="panel-recipe-card">
      <div className="panel-recipe-copy">
        <h4>{recipe.name}</h4>
        <p className="panel-recipe-slot">
          {t(`slots.${recipeSlotLabel(recipe)}`)}
        </p>
        {ingredients.length > 0 ? (
          <ul className="panel-ingredient-list">
            {ingredients.map((ingredient) => (
              <li className="panel-ingredient-chip" key={ingredient.id}>
                {formatRecipeIngredient(ingredient, (unit) =>
                  t(`units.${unit}`),
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>{t('preferences.noRecipeIngredients')}</p>
        )}
      </div>

      <Button
        iconOnly
        icon="remove"
        variant="ghost"
        aria-label={t('preferences.deleteRecipe', { name: recipe.name })}
        onClick={onDelete}
      />
    </article>
  )
}
