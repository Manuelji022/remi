import { aiMockScenarioSchema } from '#/features/weekly-menu/ai-mock'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
} from 'react'
import { generateNextWeeklyMenu, loadWeeklyMenu } from '../functions'
import type { MenuPlanResult } from '../menu-planner'
import {
  nextCalendarWeekStart,
  targetScheduleFromPreferences,
} from '../ai-schedule'
import { DAYS } from '../constants'
import type { Day } from '../constants'
import type { MealSlot, Recipe } from '#/features/recipes/recipe'
import type { DayContext, PlanningScope, Preferences } from '../types'
import {
  updateScheduleDayContext,
  updateSchedulePlanningScope,
} from '../schedule-domain'
import type { CalendarWeekMenu } from '../week'
import { scheduleFromMenu } from '../week'

// Highest `variant` the server accepts.
const MAX_VARIANT = 999

export type AiPreview = {
  userId: string
  weekStart: string
  /** The server result as generated; manual recipe edits never change it. */
  generatedMenu: CalendarWeekMenu
  /** The target week already has a saved menu that accepting replaces. */
  replacesSavedMenu: boolean
} & MenuPlanResult

export function hasManualEdits(preview: AiPreview): boolean {
  return DAYS.some((day) => {
    const shown = preview.menu.days[day]
    const generated = preview.generatedMenu.days[day]
    return (
      shown.lunchRecipeId !== generated.lunchRecipeId ||
      shown.dinnerRecipeId !== generated.dinnerRecipeId
    )
  })
}
export type AiGenerationState =
  | { phase: 'idle' }
  | {
      phase: 'preparing'
      userId: string
      targetWeekStart: string
      mode: 'new' | 'edit'
    }
  | {
      phase: 'confirming'
      userId: string
      targetWeekStart: string
      mode: 'new' | 'edit'
      draft: Preferences
      replacesSavedMenu: boolean
      preview?: AiPreview
      originalPreview?: AiPreview
    }
  | {
      phase: 'generating'
      userId: string
      targetWeekStart: string
      draft: Preferences
      replacesSavedMenu: boolean
      preview?: AiPreview
    }
  | {
      phase: 'preview'
      preview: AiPreview
      retry?: { targetWeekStart: string; draft: Preferences }
    }
  | { phase: 'saving'; preview: AiPreview }
  | {
      phase: 'error'
      userId: string
      targetWeekStart: string
      reason:
        | 'prepare'
        | 'generate'
        | 'stale-week'
        | 'rate-limited'
        | 'in-progress'
        | 'save'
      expectedTargetWeekStart?: string
      retry?: { targetWeekStart: string; draft: Preferences }
      preview?: AiPreview
      /** The failed request was a "Generate another". */
      another?: boolean
    }

type Action =
  | { type: 'reset' }
  | {
      type: 'preparing'
      userId: string
      targetWeekStart: string
      mode: 'new' | 'edit'
    }
  | {
      type: 'confirm'
      userId: string
      targetWeekStart: string
      mode: 'new' | 'edit'
      draft: Preferences
      replacesSavedMenu: boolean
      preview?: AiPreview
    }
  | { type: 'draft'; draft: Preferences; invalidatePreview?: boolean }
  | { type: 'update-context'; day: Day; context: DayContext }
  | { type: 'update-scope'; day: Day; scope: PlanningScope }
  | {
      type: 'update-recipe'
      day: Day
      slot: MealSlot
      recipeId: string | null
      recipes: readonly Recipe[]
    }
  | {
      type: 'generating'
      userId: string
      targetWeekStart: string
      draft: Preferences
      replacesSavedMenu: boolean
      preview?: AiPreview
    }
  | {
      type: 'preview'
      preview: AiPreview
      retry: { targetWeekStart: string; draft: Preferences }
    }
  | { type: 'failure'; state: Extract<AiGenerationState, { phase: 'error' }> }
  | { type: 'saving'; preview: AiPreview }
  | { type: 'accepted' }
  | { type: 'restore-preview'; preview: AiPreview }

function reducer(state: AiGenerationState, action: Action): AiGenerationState {
  switch (action.type) {
    case 'reset':
    case 'accepted':
      return { phase: 'idle' }
    case 'restore-preview':
      return { phase: 'preview', preview: action.preview }
    case 'preparing':
      return { phase: 'preparing', ...action }
    case 'confirm':
      return { phase: 'confirming', ...action }
    case 'draft':
      return state.phase === 'confirming'
        ? {
            ...state,
            draft: action.draft,
            ...(action.invalidatePreview
              ? {
                  preview: undefined,
                  originalPreview: state.originalPreview ?? state.preview,
                }
              : {}),
          }
        : state
    case 'update-context': {
      if (state.phase !== 'confirming') return state
      const nextWithContext = updateScheduleDayContext(
        state.draft,
        action.day,
        action.context,
      )
      return {
        ...state,
        draft: nextWithContext,
        ...(state.mode === 'edit' && nextWithContext !== state.draft
          ? {
              preview: undefined,
              originalPreview: state.originalPreview ?? state.preview,
            }
          : {}),
      }
    }
    case 'update-scope': {
      if (state.phase !== 'confirming') return state
      const nextWithScope = updateSchedulePlanningScope(
        state.draft,
        action.day,
        action.scope,
      )
      if (nextWithScope === state.draft) return state
      return {
        ...state,
        draft: nextWithScope,
        ...(state.mode === 'edit'
          ? {
              preview: undefined,
              originalPreview: state.originalPreview ?? state.preview,
            }
          : {}),
      }
    }
    case 'generating':
      return { phase: 'generating', ...action }
    case 'preview':
      return { phase: 'preview', preview: action.preview, retry: action.retry }
    case 'failure':
      return action.state
    case 'saving':
      return { phase: 'saving', preview: action.preview }
    case 'update-recipe': {
      if (!(
        state.phase === 'preview' ||
        (state.phase === 'error' && state.preview)
      ))
        return state
      const currentPreview =
        state.phase === 'preview' ? state.preview : state.preview!
      const selected = action.recipes.find(
        (recipe) => recipe.id === action.recipeId,
      )
      const plan = currentPreview.menu.days[action.day]
      const field = action.slot === 'lunch' ? 'lunchRecipeId' : 'dinnerRecipeId'
      return {
        ...state,
        preview: {
          ...currentPreview,
          menu: {
            ...currentPreview.menu,
            days: {
              ...currentPreview.menu.days,
              [action.day]: { ...plan, [field]: action.recipeId },
            },
          },
          recipeNames: selected
            ? { ...currentPreview.recipeNames, [selected.id]: selected.name }
            : currentPreview.recipeNames,
        },
      }
    }
  }
}

export function useAiMenuGeneration({
  userId,
  timeZone,
  onPreviewWeek,
}: {
  userId?: string
  timeZone: string
  onPreviewWeek: (weekStart: string) => void
}) {
  const [state, dispatch] = useReducer(reducer, { phase: 'idle' })
  const identityRef = useRef(userId)
  const epochRef = useRef(0)
  const generationInFlightRef = useRef(false)
  const scheduleOpenInFlightRef = useRef(false)
  // Variant of the last successful generation in this flow. Only success moves
  // it, so a failed request is retried with the same number.
  const variantRef = useRef<{ weekStart: string; variant: number } | null>(null)
  useLayoutEffect(() => {
    identityRef.current = userId
  }, [userId])
  useEffect(() => {
    ++epochRef.current
    generationInFlightRef.current = false
    dispatch({ type: 'reset' })
    return () => {
      ++epochRef.current
    }
  }, [userId])

  const preview =
    state.phase === 'preview' || state.phase === 'saving'
      ? state.preview
      : state.phase === 'error' || state.phase === 'generating'
        ? state.preview
        : state.phase === 'confirming'
          ? state.preview
          : null
  const hasUnsavedPreview = Boolean(
    userId &&
    (preview?.userId === userId ||
      (state.phase === 'confirming' &&
        state.userId === userId &&
        state.originalPreview?.userId === userId)),
  )
  useEffect(() => {
    if (state.phase === 'idle') variantRef.current = null
  }, [state.phase])
  const openSchedule = useCallback(
    async (
      options: {
        targetWeekStart?: string
        mode?: 'new' | 'edit'
        preferences?: Preferences
        preview?: AiPreview
      } = {},
    ) => {
      const requester = identityRef.current
      if (!requester || scheduleOpenInFlightRef.current) return
      const target =
        options.targetWeekStart ?? nextCalendarWeekStart(new Date(), timeZone)
      const mode = options.mode ?? 'new'
      if (variantRef.current?.weekStart !== target) variantRef.current = null
      const epoch = ++epochRef.current
      const current = () =>
        epoch === epochRef.current && requester === identityRef.current
      if (
        mode === 'edit' &&
        options.preview?.userId === requester &&
        options.preview.weekStart === target
      ) {
        dispatch({
          type: 'confirm',
          userId: requester,
          targetWeekStart: target,
          mode,
          draft: options.preferences ?? scheduleFromMenu(options.preview.menu),
          replacesSavedMenu: options.preview.replacesSavedMenu,
          preview: options.preview,
        })
        return
      }
      scheduleOpenInFlightRef.current = true
      dispatch({
        type: 'preparing',
        userId: requester,
        targetWeekStart: target,
        mode,
      })
      try {
        const week = await loadWeeklyMenu({ data: { weekStart: target } })
        if (!current()) return
        dispatch({
          type: 'confirm',
          userId: requester,
          targetWeekStart: target,
          mode,
          draft:
            options.preferences ??
            (week.hasSavedMenu
              ? scheduleFromMenu(week.menu)
              : { dayContexts: {}, planningScopes: {} }),
          replacesSavedMenu: week.hasSavedMenu,
        })
      } catch {
        if (current())
          dispatch({
            type: 'failure',
            state: {
              phase: 'error',
              userId: requester,
              targetWeekStart: target,
              reason: 'prepare',
            },
          })
      } finally {
        scheduleOpenInFlightRef.current = false
      }
    },
    [timeZone],
  )

  const updateContext = (day: Day, context: DayContext) => {
    dispatch({ type: 'update-context', day, context })
  }

  const updateScope = (day: Day, scope: PlanningScope) => {
    dispatch({ type: 'update-scope', day, scope })
  }

  // Shared generation core: epoch/identity/in-flight guards, error mapping and
  // preview creation. Callers check their own phase preconditions first.
  const runGeneration = useCallback(
    async ({
      requester,
      target,
      draft,
      replacesSavedMenu,
      previousPreview,
      previousMenu,
      another = false,
    }: {
      requester: string
      target: string
      draft: Preferences
      replacesSavedMenu: boolean
      previousPreview?: AiPreview
      previousMenu?: CalendarWeekMenu
      /** "Generate another": ask for the variant after the last one. */
      another?: boolean
    }) => {
      generationInFlightRef.current = true
      const epoch = ++epochRef.current
      const current = () =>
        epoch === epochRef.current && requester === identityRef.current
      const last =
        variantRef.current?.weekStart === target ? variantRef.current : null
      const variant = last
        ? Math.min(last.variant + (another ? 1 : 0), MAX_VARIANT)
        : 0
      dispatch({
        type: 'generating',
        userId: requester,
        targetWeekStart: target,
        draft,
        replacesSavedMenu,
        preview: previousPreview,
      })
      try {
        const parsedMock = aiMockScenarioSchema.safeParse(
          new URLSearchParams(window.location.search).get('mock'),
        )
        const result = await generateNextWeeklyMenu({
          data: {
            targetWeekStart: target,
            timeZone,
            schedule: targetScheduleFromPreferences(draft),
            variant,
            ...(previousMenu ? { previousMenu } : {}),
            ...(parsedMock.success ? { mockScenario: parsedMock.data } : {}),
          },
        })
        if (!current()) return
        if (!result.ok) {
          if (result.reason === 'stale-week')
            dispatch({
              type: 'failure',
              state: {
                phase: 'error',
                userId: requester,
                targetWeekStart: target,
                reason: 'stale-week',
                expectedTargetWeekStart: result.expectedTargetWeekStart,
                preview: previousPreview,
              },
            })
          else
            dispatch({
              type: 'failure',
              state: {
                phase: 'error',
                userId: requester,
                targetWeekStart: target,
                reason: result.reason,
                retry: { targetWeekStart: target, draft },
                preview: previousPreview,
                another,
              },
            })
          return
        }
        const generated: AiPreview = {
          userId: requester,
          weekStart: target,
          menu: result.menu,
          generatedMenu: result.menu,
          replacesSavedMenu,
          recipeNames: result.recipeNames,
          unavailableSlots: result.unavailableSlots,
        }
        variantRef.current = { weekStart: target, variant }
        dispatch({
          type: 'preview',
          preview: generated,
          retry: { targetWeekStart: target, draft },
        })
        onPreviewWeek(target)
      } catch {
        if (current())
          dispatch({
            type: 'failure',
            state: {
              phase: 'error',
              userId: requester,
              targetWeekStart: target,
              reason: 'generate',
              retry: { targetWeekStart: target, draft },
              preview: previousPreview,
              another,
            },
          })
      } finally {
        if (epoch === epochRef.current) generationInFlightRef.current = false
      }
    },
    [timeZone, onPreviewWeek],
  )

  const confirm = async () => {
    if (
      state.phase !== 'confirming' ||
      !identityRef.current ||
      generationInFlightRef.current
    )
      return
    await runGeneration({
      requester: state.userId,
      target: state.targetWeekStart,
      draft: state.draft,
      replacesSavedMenu: state.replacesSavedMenu,
      previousPreview: state.preview,
    })
  }

  // A rate limit has no retry button, so "Generate another" stays available to
  // ask again later.
  const canRegenerate =
    state.phase === 'preview' ||
    (state.phase === 'error' &&
      Boolean(state.preview) &&
      (state.reason === 'generate' ||
        state.reason === 'in-progress' ||
        (state.reason === 'rate-limited' && state.another === true)))

  // Regeneration and its retry retain the proposal until another succeeds.
  const regenerate = async () => {
    const previousPreview =
      state.phase === 'preview' || state.phase === 'error'
        ? state.preview
        : undefined
    if (
      !canRegenerate ||
      !previousPreview ||
      !identityRef.current ||
      previousPreview.userId !== identityRef.current ||
      generationInFlightRef.current
    )
      return
    await runGeneration({
      requester: previousPreview.userId,
      target: previousPreview.weekStart,
      draft: scheduleFromMenu(previousPreview.menu),
      replacesSavedMenu: previousPreview.replacesSavedMenu,
      previousPreview,
      previousMenu: previousPreview.menu,
      another: true,
    })
  }

  const retry = async () => {
    if (state.phase !== 'error') return
    // With a proposal still on screen, retry repeats the request that failed.
    if (
      state.preview &&
      state.retry &&
      (state.reason === 'generate' ||
        state.reason === 'in-progress' ||
        state.reason === 'rate-limited')
    ) {
      if (state.another) {
        await regenerate()
        return
      }
      if (
        state.preview.userId !== identityRef.current ||
        generationInFlightRef.current
      )
        return
      await runGeneration({
        requester: state.preview.userId,
        target: state.retry.targetWeekStart,
        draft: state.retry.draft,
        replacesSavedMenu: state.preview.replacesSavedMenu,
        previousPreview: state.preview,
      })
      return
    }
    if (state.reason === 'stale-week' && state.expectedTargetWeekStart) {
      await openSchedule({
        targetWeekStart: state.expectedTargetWeekStart,
        mode: 'new',
      })
      return
    }
    if (state.reason === 'prepare') {
      await openSchedule({
        targetWeekStart: state.targetWeekStart,
        mode: 'new',
      })
      return
    }
    const target = nextCalendarWeekStart(new Date(), timeZone)
    const savedDraft =
      state.retry?.targetWeekStart === target ? state.retry.draft : undefined
    await openSchedule({
      targetWeekStart: target,
      mode: 'new',
      preferences: savedDraft,
    })
  }

  const updateRecipe = (
    day: Day,
    slot: MealSlot,
    recipeId: string | null,
    recipes: readonly Recipe[],
  ) => {
    dispatch({
      type: 'update-recipe',
      day,
      slot,
      recipeId,
      recipes,
    })
  }

  const accept = useCallback(
    async (
      persist: (menu: CalendarWeekMenu, preview: AiPreview) => Promise<boolean>,
    ) => {
      if (
        !(
          state.phase === 'preview' ||
          (state.phase === 'error' && state.preview)
        ) ||
        generationInFlightRef.current
      )
        return false
      const currentPreview =
        state.phase === 'preview' ? state.preview : state.preview!
      generationInFlightRef.current = true
      const epoch = ++epochRef.current
      const requester = currentPreview.userId
      dispatch({ type: 'saving', preview: currentPreview })
      try {
        const saved = await persist(currentPreview.menu, currentPreview)
        if (epoch !== epochRef.current || requester !== identityRef.current)
          return false
        if (saved) {
          dispatch({ type: 'accepted' })
          return true
        }
        dispatch({
          type: 'failure',
          state: {
            phase: 'error',
            userId: requester,
            targetWeekStart: currentPreview.weekStart,
            reason: 'save',
            preview: currentPreview,
          },
        })
        return false
      } finally {
        if (epoch === epochRef.current) generationInFlightRef.current = false
      }
    },
    [state],
  )

  const discard = useCallback(() => {
    if (state.phase === 'generating' || state.phase === 'saving') return
    dispatch({ type: 'reset' })
  }, [state.phase])

  const dismiss = useCallback(() => {
    const originalPreview =
      state.phase === 'confirming'
        ? (state.originalPreview ?? state.preview)
        : undefined
    if (originalPreview) {
      dispatch({ type: 'restore-preview', preview: originalPreview })
    } else if (state.phase !== 'generating' && state.phase !== 'saving') {
      dispatch({ type: 'reset' })
    }
  }, [state])
  return {
    state,
    preview,
    hasUnsavedPreview,
    openSchedule,
    updateContext,
    updateScope,
    confirm,
    regenerate,
    canRegenerate,
    retry,
    updateRecipe,
    accept,
    discard,
    dismiss,
    isPreparing: state.phase === 'preparing',
    isGenerating: state.phase === 'generating',
    isSaving: state.phase === 'saving',
  }
}
