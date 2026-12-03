/**
 * Pure, deterministic weekly menu allocation: same context and seed, same menu.
 * Only home-planned slots are filled, with catalog recipes that fit the slot.
 * It starts by using the recipes as evenly as the slots allow, improves by small
 * moves, and finally moves away from an identical previous proposal. `Cost`
 * defines the soft priorities. The search is a heuristic: it can stop short of
 * the best possible week, mostly on spacing.
 */
import { MEAL_SLOTS } from '#/features/recipes/recipe'
import type { Recipe, MealSlot } from '#/features/recipes/recipe'
import { DAYS } from './constants'
import type { Day } from './constants'
import { menuForTargetSchedule } from './ai-schedule'
import type { TargetWeekSchedule } from './ai-schedule'
import { scopeIncludes } from './week'
import type { CalendarWeekMenu } from './week'

export type MenuPlanContext = {
  targetWeekStart: string
  schedule: TargetWeekSchedule
  recipes: Recipe[]
  history: CalendarWeekMenu[]
  previousProposal?: CalendarWeekMenu
}
export type MenuPlanResult = {
  menu: CalendarWeekMenu
  recipeNames: Record<string, string>
  unavailableSlots: MealSlot[]
}

/** Recipe ids that fit each slot, in the seeded order that breaks ties. */
type Pools = Record<MealSlot, string[]>

type PlannedMeal = {
  day: Day
  slot: MealSlot
  /** Position of the meal in the week: Monday lunch is 0, Sunday dinner 13. */
  time: number
  pool: string[]
  proposedId: string | null
}

/** One recipe id per planned meal, in the same order as the meals. */
type Allocation = string[]
const UNFILLED = ''

/** Soft priorities, most important first. Lower is better. */
type Cost = {
  /** Pairs of meals sharing a recipe. */
  duplicates: number
  /** Grows as the two meals of each such pair get closer. */
  proximity: number
  /** Such pairs falling on the same day. */
  sameDay: number
  /** Weighted appearances of the chosen recipes in recent weeks. */
  history: number
  /** Meals repeating the previous proposal. */
  proposalMatches: number
}

type Search = {
  meals: PlannedMeal[]
  /** Meal indexes, smallest pool first; the order in which moves are tried. */
  scarceFirst: number[]
  costOf: (allocation: Allocation) => Cost
}

const MEALS_PER_WEEK = DAYS.length * MEAL_SLOTS.length
/** Weight of one appearance in a past week, newest week first. */
const HISTORY_WEIGHTS = [100, 40, 15, 5]
/** Safety cap on accepted moves, many times what random weeks have needed. */
const MAX_REFINEMENT_MOVES = MEALS_PER_WEEK * 10

export function planWeeklyMenu(
  context: MenuPlanContext,
  seed: string,
): MenuPlanResult {
  const menu = menuForTargetSchedule(context.targetWeekStart, context.schedule)
  const catalog = uniqueRecipes(context.recipes)
  const pools = catalogPools(catalog, seed)
  const meals = plannedMeals(menu, pools, context.previousProposal)
  const weights = historyWeights(context.history)
  const search: Search = {
    meals,
    scarceFirst: meals
      .map((_, i) => i)
      .sort((a, b) => meals[a].pool.length - meals[b].pool.length || a - b),
    costOf: (allocation) => allocationCost(allocation, meals, weights),
  }

  const refined = refine(initialAllocation(search), search)
  const allocation = escapeProposal(refined, search)
  meals.forEach((meal, i) => {
    menu.days[meal.day][recipeField(meal.slot)] = allocation[i]
  })

  return {
    menu,
    recipeNames: Object.fromEntries(catalog.map((r) => [r.id, r.name])),
    unavailableSlots: MEAL_SLOTS.filter(
      (slot) =>
        pools[slot].length === 0 &&
        DAYS.some((day) => scopeIncludes(menu.days[day].scope, slot)),
    ),
  }
}

/** One recipe per id, sorted by id, regardless of the incoming order. */
function uniqueRecipes(recipes: Recipe[]): Recipe[] {
  const byId = new Map<string, Recipe>()
  for (const recipe of recipes) {
    const kept = byId.get(recipe.id)
    // Conflicting copies of an id are settled by content, not by position.
    if (!kept || JSON.stringify(recipe) > JSON.stringify(kept))
      byId.set(recipe.id, recipe)
  }
  return [...byId.values()].sort((a, b) => compareText(a.id, b.id))
}

function catalogPools(catalog: Recipe[], seed: string): Pools {
  const seededIds = (slot: MealSlot) =>
    catalog
      .filter((recipe) => recipe.slots.includes(slot))
      .map((recipe) => recipe.id)
      .sort(
        (a, b) =>
          seededRank(seed, a) - seededRank(seed, b) || compareText(a, b),
      )
  return { lunch: seededIds('lunch'), dinner: seededIds('dinner') }
}

/** The meals to fill, in week order: planned at home and with some recipe. */
function plannedMeals(
  menu: CalendarWeekMenu,
  pools: Pools,
  proposal: CalendarWeekMenu | undefined,
): PlannedMeal[] {
  const meals: PlannedMeal[] = []
  DAYS.forEach((day, dayIndex) => {
    MEAL_SLOTS.forEach((slot, slotIndex) => {
      const pool = pools[slot]
      if (!scopeIncludes(menu.days[day].scope, slot) || pool.length === 0)
        return
      meals.push({
        day,
        slot,
        time: dayIndex * MEAL_SLOTS.length + slotIndex,
        pool,
        proposedId: proposal?.days[day][recipeField(slot)] ?? null,
      })
    })
  })
  return meals
}

function historyWeights(history: CalendarWeekMenu[]): Map<string, number> {
  const weights = new Map<string, number>()
  history.slice(0, HISTORY_WEIGHTS.length).forEach((week, age) => {
    for (const day of DAYS)
      for (const slot of MEAL_SLOTS) {
        const id = week.days[day][recipeField(slot)]
        if (id) weights.set(id, (weights.get(id) ?? 0) + HISTORY_WEIGHTS[age])
      }
  })
  return weights
}

function allocationCost(
  allocation: Allocation,
  meals: PlannedMeal[],
  weights: Map<string, number>,
): Cost {
  const cost: Cost = {
    duplicates: 0,
    proximity: 0,
    sameDay: 0,
    history: 0,
    proposalMatches: 0,
  }
  for (let i = 0; i < allocation.length; i++) {
    const id = allocation[i]
    cost.history += weights.get(id) ?? 0
    if (meals[i].proposedId === id) cost.proposalMatches++
    for (let earlier = 0; earlier < i; earlier++) {
      if (allocation[earlier] !== id) continue
      const gap = meals[i].time - meals[earlier].time
      cost.duplicates++
      cost.proximity += (MEALS_PER_WEEK - gap) ** 2
      if (meals[i].day === meals[earlier].day) cost.sameDay++
    }
  }
  return cost
}

/** Strictly lexicographic: a priority only matters when all above it tie. */
function compareCost(a: Cost, b: Cost): number {
  return (
    a.duplicates - b.duplicates ||
    a.proximity - b.proximity ||
    a.sameDay - b.sameDay ||
    a.history - b.history ||
    a.proposalMatches - b.proposalMatches
  )
}

/** The cheapest candidate; the first one wins a tie. */
function cheapest(
  candidates: Iterable<Allocation>,
  { costOf }: Search,
): Allocation | undefined {
  let best: { allocation: Allocation; cost: Cost } | undefined
  for (const allocation of candidates) {
    const cost = costOf(allocation)
    if (!best || compareCost(cost, best.cost) < 0) best = { allocation, cost }
  }
  return best?.allocation
}

/**
 * Bipartite matching by augmenting paths, letting each recipe serve one meal,
 * then two, and so on. Unused recipes go to as many meals as possible (a scarce
 * pool is not starved by one sharing its recipes) and repeats stay even.
 */
function initialAllocation({ meals, scarceFirst }: Search): Allocation {
  const allocation: Allocation = meals.map(() => UNFILLED)
  const mealsUsing = new Map<string, number[]>()
  // Gives meal i a recipe with a use left, moving other meals around if needed.
  function claim(i: number, uses: number, visited: Set<string>): boolean {
    for (const id of meals[i].pool) {
      if (visited.has(id)) continue
      visited.add(id)
      const holders = mealsUsing.get(id) ?? []
      if (holders.length < uses) {
        mealsUsing.set(id, [...holders, i])
        allocation[i] = id
        return true
      }
      for (const [k, holder] of holders.entries()) {
        if (!claim(holder, uses, visited)) continue
        holders[k] = i
        allocation[i] = id
        return true
      }
    }
    return false
  }
  // A recipe never needs more uses than there are meals.
  for (let uses = 1; uses <= meals.length; uses++)
    for (const i of scarceFirst)
      if (allocation[i] === UNFILLED) claim(i, uses, new Set())
  return allocation
}

/** Copies of the allocation giving meal i each other recipe of its pool. */
function* replacements(
  allocation: Allocation,
  i: number,
  { meals }: Search,
): Generator<Allocation> {
  for (const id of meals[i].pool) {
    if (id === allocation[i]) continue
    const next = allocation.slice()
    next[i] = id
    yield next
  }
}

/** Every allocation one move away: replace, swap or relabel. */
function* neighbours(
  allocation: Allocation,
  search: Search,
): Generator<Allocation> {
  const { meals, scarceFirst } = search
  for (const i of scarceFirst) {
    yield* replacements(allocation, i, search)
    for (const j of scarceFirst) {
      const swappable =
        j > i &&
        allocation[i] !== allocation[j] &&
        meals[i].pool.includes(allocation[j]) &&
        meals[j].pool.includes(allocation[i])
      if (!swappable) continue
      const next = allocation.slice()
      next[i] = allocation[j]
      next[j] = allocation[i]
      yield next
    }
  }
  yield* relabellings(allocation, search)
}

/**
 * Allocations exchanging two recipes in every meal that uses either (the second
 * may be unused), which renames a whole rotation without changing its spacing.
 */
function* relabellings(
  allocation: Allocation,
  { meals }: Search,
): Generator<Allocation> {
  const available = new Set(meals.flatMap((meal) => meal.pool))
  for (const first of new Set(allocation)) {
    // If neither recipe repeats, this is just a replacement or a swap.
    if (allocation.indexOf(first) === allocation.lastIndexOf(first)) continue
    for (const second of available) {
      if (second === first) continue
      const next = allocation.map((id) => {
        if (id === first) return second
        return id === second ? first : id
      })
      if (next.every((id, i) => meals[i].pool.includes(id))) yield next
    }
  }
}

/** Steepest descent: take the best neighbour while it is strictly cheaper. */
function refine(start: Allocation, search: Search): Allocation {
  let current = start
  // Terminates: cost strictly falls over finitely many allocations; also capped.
  for (let move = 0; move < MAX_REFINEMENT_MOVES; move++) {
    const best = cheapest(neighbours(current, search), search)
    if (!best || compareCost(search.costOf(best), search.costOf(current)) >= 0)
      break
    current = best
  }
  return current
}

/**
 * An allocation identical to the previous proposal is traded for its cheapest
 * neighbour, even a costlier one. It stays only if no other allocation exists.
 */
function escapeProposal(allocation: Allocation, search: Search): Allocation {
  const repeatsProposal = search.meals.every(
    (meal, i) => meal.proposedId === allocation[i],
  )
  if (!repeatsProposal) return allocation
  return cheapest(neighbours(allocation, search), search) ?? allocation
}

function recipeField(slot: MealSlot) {
  return slot === 'lunch' ? 'lunchRecipeId' : 'dinnerRecipeId'
}

/** FNV-1a (32 bit) of seed and id, separated so no two pairs read alike. */
function seededRank(seed: string, id: string): number {
  const value = `${seed}\u0000${id}`
  let hash = 2166136261
  for (let i = 0; i < value.length; i++)
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619)
  return hash >>> 0
}

function compareText(a: string, b: string): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}
