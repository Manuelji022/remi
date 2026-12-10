import { describe, expect, it } from 'vitest'
import {
  parseRecipeId,
  parseRecipeInput,
  parseRecipeUpdate,
  readRecipeInput,
  readRecipeUpdate,
  readStoredIngredientUnit,
  readStoredMealSlots,
  recipesMissingFromCatalog,
  RecipeInputError,
} from './recipe'
import type { Recipe, RecipeInput } from './recipe'

const pasta: RecipeInput = {
  name: 'Lemon pasta',
  slots: ['dinner'],
  ingredients: [{ name: 'Pasta', quantity: 200, unit: 'g' }],
}

describe('recipe input', () => {
  it('parses a recipe and fills missing quantity and unit with null', () => {
    expect(
      parseRecipeInput({
        name: '  Soup  ',
        slots: ['dinner', 'lunch'],
        ingredients: [{ name: '  Stock  ' }, { name: 'Salt', quantity: 0 }],
      }),
    ).toEqual({
      name: 'Soup',
      slots: ['lunch', 'dinner'],
      ingredients: [
        { name: 'Stock', quantity: null, unit: null },
        { name: 'Salt', quantity: 0, unit: null },
      ],
    })
  })

  it.each([
    {
      field: 'recipe',
      limit: 80,
      message: 'Recipe name must be 80 characters or fewer',
    },
    {
      field: 'ingredient',
      limit: 60,
      message: 'Ingredient name must be 60 characters or fewer',
    },
  ])(
    'limits $field names after trimming for creates and updates',
    ({ field, limit, message }) => {
      for (const read of [readRecipeInput, readRecipeUpdate]) {
        for (const length of [limit, limit + 1]) {
          const name = 'x'.repeat(length)
          const input = {
            ...pasta,
            id: 'recipe-1',
            ...(field === 'recipe'
              ? { name: `  ${name}  ` }
              : { ingredients: [{ name: `  ${name}  ` }] }),
          }
          const result = read(input)
          if (length > limit) {
            expect(result).toEqual({ ok: false, error: message })
          } else {
            expect(result.ok).toBe(true)
            if (result.ok) {
              expect(
                field === 'recipe'
                  ? result.value.name
                  : result.value.ingredients[0].name,
              ).toBe(name)
            }
          }
        }
      }
    },
  )

  it('rejects a blank name, a bad slot, and a missing ingredient list', () => {
    expect(
      readRecipeInput({ name: ' ', slots: ['lunch'], ingredients: [] }),
    ).toEqual({ ok: false, error: 'Recipe name is required' })
    for (const slots of [[], ['lunch', 'lunch'], ['breakfast']]) {
      expect(readRecipeInput({ name: 'Soup', slots, ingredients: [] })).toEqual(
        {
          ok: false,
          error: 'Recipe meals must include lunch, dinner, or both',
        },
      )
    }
    expect(readRecipeInput({ name: 'Soup', slots: ['lunch'] })).toEqual({
      ok: false,
      error: 'Recipe ingredients must be a list',
    })
  })

  it('rejects a blank ingredient, a bad quantity, and a bad unit', () => {
    expect(
      readRecipeInput({
        name: 'Soup',
        slots: ['lunch'],
        ingredients: [{ name: ' ' }],
      }),
    ).toEqual({ ok: false, error: 'Ingredient name is required' })
    expect(
      readRecipeInput({
        name: 'Soup',
        slots: ['lunch'],
        ingredients: [{ name: 'Salt', quantity: -1 }],
      }),
    ).toEqual({
      ok: false,
      error:
        'Ingredient quantity must be a number greater than or equal to zero',
    })
    expect(
      readRecipeInput({
        name: 'Soup',
        slots: ['lunch'],
        ingredients: [{ name: 'Salt', quantity: '1' }],
      }),
    ).toEqual({
      ok: false,
      error:
        'Ingredient quantity must be a number greater than or equal to zero',
    })
    expect(
      readRecipeInput({
        name: 'Soup',
        slots: ['lunch'],
        ingredients: [{ name: 'Salt', unit: 'cup' }],
      }),
    ).toEqual({ ok: false, error: 'Ingredient unit is invalid' })
  })

  it('parses an update and an id', () => {
    expect(parseRecipeUpdate({ id: ' recipe-1 ', ...pasta })).toEqual({
      id: 'recipe-1',
      ...pasta,
    })
    expect(parseRecipeId({ id: ' recipe-1 ' })).toEqual({ id: 'recipe-1' })
    expect(() => parseRecipeId({})).toThrow(RecipeInputError)
    expect(() => parseRecipeId({})).toThrow('Recipe id is required')
  })

  it('reads stored slot and unit text', () => {
    expect(readStoredMealSlots(['dinner'])).toEqual(['dinner'])
    expect(() => readStoredMealSlots(['breakfast'])).toThrow(
      'Invalid recipe slots',
    )
    expect(readStoredIngredientUnit(null)).toBeNull()
    expect(readStoredIngredientUnit('tbsp')).toBe('tbsp')
    expect(() => readStoredIngredientUnit('cup')).toThrow(
      'Invalid ingredient unit',
    )
  })
})

describe('legacy recipe migration', () => {
  it('returns legacy recipes that are not already in the catalog', () => {
    const catalog: Recipe[] = [
      {
        id: 'saved',
        name: 'Lemon pasta',
        slots: ['dinner'],
        ingredients: [
          {
            id: 'ingredient',
            name: 'Pasta',
            quantity: 200,
            unit: 'g',
            position: 0,
          },
        ],
      },
    ]
    const soup: RecipeInput = {
      name: 'Soup',
      slots: ['lunch'],
      ingredients: [],
    }

    expect(recipesMissingFromCatalog(catalog, [pasta, soup, pasta])).toEqual([
      soup,
      pasta,
    ])
    expect(recipesMissingFromCatalog(catalog, [pasta])).toEqual([])
  })
})
