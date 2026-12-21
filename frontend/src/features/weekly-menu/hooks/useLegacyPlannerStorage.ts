import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import { getDefaultPreferences } from '#/features/weekly-menu/types'
import type { RecipeInput } from '#/features/recipes/recipe'
import {
  getBrowserStorage,
  readWeeklyMenuPlannerState,
  writeWeeklyMenuPlannerState,
} from '#/features/weekly-menu/planner-storage'

const subscribeToHydration = () => () => {}
const getClientHydrated = () => true
const getServerHydrated = () => false

// Recipes an older version kept in this browser's localStorage, which the
// server cannot read, waiting to be imported into an account. `isHydrated` is
// false on the server and during hydration, so the first client render matches
// the server; it flips to true right after.
export function useLegacyPlannerStorage() {
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrated,
    getServerHydrated,
  )
  const defaultPreferences = useMemo(() => getDefaultPreferences(), [])
  // Read storage once, on the first hydrated render. A finished import is
  // kept in the override below and persisted by the write-back effect.
  const stored = useMemo(
    () => (isHydrated ? readWeeklyMenuPlannerState(getBrowserStorage()) : null),
    [isHydrated],
  )
  const [recipesOverride, setLegacyCustomRecipes] = useState<
    RecipeInput[] | null
  >(null)
  // Saved by older versions for guests; kept as is so the stored format stays.
  const savedPreferences = stored?.savedPreferences ?? defaultPreferences
  const legacyCustomRecipes =
    recipesOverride ?? stored?.legacyCustomRecipes ?? NO_RECIPES

  const clearLegacyCustomRecipes = useCallback(
    () => setLegacyCustomRecipes([]),
    [],
  )

  useEffect(() => {
    if (!isHydrated) return
    writeWeeklyMenuPlannerState(getBrowserStorage(), {
      savedPreferences,
      legacyCustomRecipes,
    })
  }, [isHydrated, legacyCustomRecipes, savedPreferences])

  return {
    isHydrated,
    legacyCustomRecipes,
    clearLegacyCustomRecipes,
  }
}

const NO_RECIPES: RecipeInput[] = []
