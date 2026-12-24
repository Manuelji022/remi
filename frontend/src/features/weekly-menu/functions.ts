import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { authMiddleware } from '#/features/auth/middleware'
import {
  generateNextWeeklyMenuForHousehold,
  generateNextWeeklyMenuInputSchema,
} from '#/features/weekly-menu/generate-next-menu'
import {
  editMenuMealForHousehold,
  loadMenuWeekForHousehold,
  saveMenuWeekForHousehold,
} from '#/features/weekly-menu/store'
import {
  mealEditSchema,
  parseCalendarWeek,
  weekStartSchema,
} from '#/features/weekly-menu/week'

export const loadWeeklyMenu = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.object({ weekStart: weekStartSchema }))
  .handler(async ({ data, context }) => {
    return loadMenuWeekForHousehold(context.householdId, data.weekStart)
  })

export const saveWeeklyMenu = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseCalendarWeek)
  .handler(async ({ data, context }) => {
    return saveMenuWeekForHousehold(context.householdId, data)
  })

export const editWeeklyMeal = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(mealEditSchema)
  .handler(({ data, context }) =>
    editMenuMealForHousehold(context.householdId, data),
  )

export const generateNextWeeklyMenu = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(generateNextWeeklyMenuInputSchema)
  .handler(({ data, context }) =>
    generateNextWeeklyMenuForHousehold(context.householdId, data),
  )
