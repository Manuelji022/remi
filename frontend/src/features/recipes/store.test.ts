import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { RecipeNotFoundError } from '#/features/recipes/recipe'
import type { RecipeInput } from '#/features/recipes/recipe'

const describeWithDatabase = describe.skipIf(
  process.env.RECIPE_DATABASE_TESTS !== '1',
)

describeWithDatabase('recipe store', () => {
  it('creates, lists, updates, and deletes only the owner rows', async () => {
    const { db, schema } = await import('#/shared/db')
    const {
      createRecipeForHousehold,
      deleteRecipeForHousehold,
      listRecipesForHousehold,
      updateRecipeForHousehold,
    } = await import('#/features/recipes/store')
    const ownerId = crypto.randomUUID()
    const otherId = crypto.randomUUID()
    const authorId = crypto.randomUUID()

    const pasta: RecipeInput = {
      name: 'Lemon pasta',
      slots: ['dinner'],
      ingredients: [
        { name: 'Pasta', quantity: 200, unit: 'g' },
        { name: 'Lemon', quantity: 1, unit: 'unit' },
      ],
    }

    try {
      await db.insert(schema.organization).values(
        [ownerId, otherId].map((id) => ({
          id,
          name: 'Recipe tester',
          slug: id,
          createdAt: new Date(),
        })),
      )
      await db.insert(schema.user).values({
        id: authorId,
        name: 'Recipe author',
        email: `${authorId}@example.com`,
      })

      const created = await createRecipeForHousehold(ownerId, authorId, pasta)

      expect(created.name).toBe('Lemon pasta')
      expect(created.slots).toEqual(['dinner'])
      expect(
        created.ingredients.map(({ name, quantity, unit, position }) => ({
          name,
          quantity,
          unit,
          position,
        })),
      ).toEqual([
        { name: 'Pasta', quantity: 200, unit: 'g', position: 0 },
        { name: 'Lemon', quantity: 1, unit: 'unit', position: 1 },
      ])

      const soup = await createRecipeForHousehold(ownerId, authorId, {
        name: 'Soup',
        slots: ['lunch'],
        ingredients: [{ name: 'Stock', quantity: null, unit: null }],
      })

      await db
        .update(schema.recipe)
        .set({ createdAt: new Date('2020-01-01T00:00:00Z') })
        .where(eq(schema.recipe.id, created.id))
      await db
        .update(schema.recipe)
        .set({ createdAt: new Date('2020-01-02T00:00:00Z') })
        .where(eq(schema.recipe.id, soup.id))

      expect(
        (await listRecipesForHousehold(ownerId)).map((recipe) => recipe.id),
      ).toEqual([created.id, soup.id])
      expect(await listRecipesForHousehold(otherId)).toEqual([])

      const updated = await updateRecipeForHousehold(ownerId, {
        id: created.id,
        name: 'Lemon pasta',
        slots: ['lunch', 'dinner'],
        ingredients: [{ name: 'Pasta', quantity: 180, unit: 'g' }],
      })

      expect(updated.slots).toEqual(['lunch', 'dinner'])
      expect(
        updated.ingredients.map(({ name, quantity, unit, position }) => ({
          name,
          quantity,
          unit,
          position,
        })),
      ).toEqual([{ name: 'Pasta', quantity: 180, unit: 'g', position: 0 }])

      await expect(
        updateRecipeForHousehold(otherId, {
          id: created.id,
          name: 'Stolen',
          slots: ['dinner'],
          ingredients: [],
        }),
      ).rejects.toBeInstanceOf(RecipeNotFoundError)
      expect(
        (await listRecipesForHousehold(ownerId)).find(
          (recipe) => recipe.id === created.id,
        )?.name,
      ).toBe('Lemon pasta')

      await expect(
        deleteRecipeForHousehold(otherId, soup.id),
      ).rejects.toBeInstanceOf(RecipeNotFoundError)
      expect(await deleteRecipeForHousehold(ownerId, created.id)).toEqual({
        id: created.id,
      })
      const remaining = await listRecipesForHousehold(ownerId)
      expect(remaining.map((recipe) => recipe.id)).toEqual([soup.id])
      expect(
        remaining[0].ingredients.map(({ name, quantity, unit, position }) => ({
          name,
          quantity,
          unit,
          position,
        })),
      ).toEqual([{ name: 'Stock', quantity: null, unit: null, position: 0 }])
    } finally {
      await db
        .delete(schema.organization)
        .where(eq(schema.organization.id, ownerId))
      await db
        .delete(schema.organization)
        .where(eq(schema.organization.id, otherId))
      await db.delete(schema.user).where(eq(schema.user.id, authorId))
    }
  })
})
