import { useState } from 'react'
import { sortByName } from '#/features/recipes/recipe'
import {
  Button,
  DismissButton,
  SegmentedControl,
  Sheet,
  useToast,
} from '#/components/primitives'
import type { MealSlot, Recipe } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import type { Day } from '../constants'
import { scopeIncludes } from '../week'
import type { CalendarWeekMenu, MealEdit } from '../week'
import { dayInSentence } from './plan-week/day-in-sentence'

export interface MealSelection {
  day: Day
  slot: MealSlot
  trigger: HTMLButtonElement
}

interface MealEditorProps {
  selection: MealSelection
  days: readonly Day[]
  menu: CalendarWeekMenu
  recipeNames: Record<string, string>
  recipes: readonly Recipe[]
  isWriting: boolean
  onSave: (edit: MealEdit) => Promise<boolean>
  onDismiss: () => void
}

export function MealEditor({
  selection,
  days,
  menu,
  recipeNames,
  recipes,
  isWriting,
  onSave,
  onDismiss,
}: MealEditorProps) {
  const { t, locale } = useI18n()
  const toast = useToast()
  const [mode, setMode] = useState<'day' | 'recipe'>('day')
  const [failed, setFailed] = useState(false)
  const { day, slot, trigger } = selection
  const field = slot === 'lunch' ? 'lunchRecipeId' : 'dinnerRecipeId'
  const previousId = menu.days[day][field]
  const title = t('planner.swapSlot', {
    day: t(`days.${day}`),
    slot: t(`slots.${slot}`).toLowerCase(),
  })
  const destinations = days.filter(
    (other) =>
      scopeIncludes(menu.days[other].scope, slot) &&
      menu.days[other][field] !== previousId,
  )
  const canMove = previousId !== null && destinations.length > 0
  const alternatives = sortByName(
    recipes.filter((r) => r.slots.includes(slot) && r.id !== previousId),
    locale,
  )

  async function save(recipeId: string | null, swapDay?: Day) {
    if (isWriting) return
    setFailed(false)
    if (
      await onSave({
        weekStart: menu.weekStart,
        day,
        slot,
        previousId,
        recipeId,
        swapDay,
      })
    ) {
      onDismiss()
      toast({ message: t('planner.mealUpdated'), tone: 'success' })
    } else setFailed(true)
  }

  return (
    <Sheet
      className="meal-editor"
      title={title}
      description={
        previousId ? recipeNames[previousId] : t('planner.aiPreviewNoRecipe')
      }
      returnFocusTo={trigger}
      onDismiss={onDismiss}
      dismissDisabled={isWriting}
      actions={
        <>
          {failed && <p role="alert">{t('planner.mealEditError')}</p>}
          <DismissButton variant="ghost" pending={isWriting}>
            {t('common.cancel')}
          </DismissButton>
        </>
      }
    >
      {canMove && (
        <SegmentedControl
          label={title}
          value={mode}
          onChange={setMode}
          options={[
            {
              value: 'day',
              label: t('planner.changeDay'),
              disabled: isWriting,
            },
            {
              value: 'recipe',
              label: t('planner.otherRecipe'),
              disabled: isWriting,
            },
          ]}
        />
      )}
      <div className="meal-options">
        {canMove && mode === 'day' ? (
          destinations.map((other) => {
            const id = menu.days[other][field]
            return (
              <Button
                key={other}
                variant="ghost"
                disabled={isWriting}
                onClick={() => void save(id, other)}
              >
                {t(id ? 'planner.swapWithDay' : 'planner.moveToDay', {
                  day: dayInSentence(t(`days.${other}`), locale),
                })}
                {id && <span>{recipeNames[id]}</span>}
              </Button>
            )
          })
        ) : (
          <>
            {previousId && (
              <Button
                variant="ghost"
                disabled={isWriting}
                onClick={() => void save(null)}
              >
                {t('planner.clearMeal')}
              </Button>
            )}
            {!previousId && !alternatives.length && (
              <p>
                {t(
                  slot === 'lunch'
                    ? 'planner.aiNoLunchRecipes'
                    : 'planner.aiNoDinnerRecipes',
                )}
              </p>
            )}
            {alternatives.map((recipe) => (
              <Button
                key={recipe.id}
                variant="ghost"
                disabled={isWriting}
                onClick={() => void save(recipe.id)}
              >
                {recipe.name}
              </Button>
            ))}
          </>
        )}
      </div>
    </Sheet>
  )
}
