import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import {
  captureServerEvent,
  hasServerAnalyticsConsent,
} from '#/shared/analytics/server'
import { z } from 'zod'
import { authMiddleware } from '#/features/auth/middleware'
import {
  generateNextWeeklyMenuForHousehold,
  generateNextWeeklyMenuInputSchema,
} from '#/features/weekly-menu/generate-next-menu'
import {
  loadMenuWeekForHousehold,
  saveMenuWeekForHousehold,
} from '#/features/weekly-menu/store'
import {
  calendarWeekSchema,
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
  .validator(calendarWeekSchema.extend({ generationId: z.uuid().optional() }))
  .handler(async ({ data: { generationId, ...menu }, context }) => {
    const request = getRequest()
    const track = hasServerAnalyticsConsent(request)
    const { changedExistingMenu, ...week } = await saveMenuWeekForHousehold(
      context.householdId,
      menu,
      track,
    )
    if (track) {
      const recipeCount = new Set(
        Object.values(week.menu.days).flatMap((day) =>
          [day.lunchRecipeId, day.dinnerRecipeId].filter(Boolean),
        ),
      ).size
      if (generationId)
        captureServerEvent(request, context.userId, {
          event: 'plan_generated',
          uuid: generationId,
          properties: { recipe_count: recipeCount, attempt_id: generationId },
        })
      if (changedExistingMenu)
        captureServerEvent(request, context.userId, {
          event: 'plan_updated',
          properties: { recipe_count: recipeCount },
        })
    }
    return week
  })

export const generateNextWeeklyMenu = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(generateNextWeeklyMenuInputSchema)
  .handler(async ({ data, context }) => {
    const request = getRequest()
    const attemptId = crypto.randomUUID()
    const started = performance.now()
    const properties = () => ({
      attempt_id: attemptId,
      duration_ms: Math.round(performance.now() - started),
    })
    captureServerEvent(request, context.userId, {
      event: 'plan_generation_started',
      properties: { attempt_id: attemptId },
    })
    try {
      const result = await generateNextWeeklyMenuForHousehold(
        context.householdId,
        data,
      )
      if (!result.ok) {
        captureServerEvent(request, context.userId, {
          event: 'plan_generation_failed',
          properties: { ...properties(), error_category: 'stale_week' },
        })
        return result
      }
      captureServerEvent(request, context.userId, {
        event: 'plan_preview_generated',
        properties: properties(),
      })
      return { ...result, generationId: attemptId }
    } catch (error) {
      captureServerEvent(request, context.userId, {
        event: 'plan_generation_failed',
        properties: { ...properties(), error_category: 'unexpected' },
      })
      throw error
    }
  })
