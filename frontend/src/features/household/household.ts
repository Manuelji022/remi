import { z } from 'zod'

export type HouseholdKind = 'personal' | 'household'
export type HouseholdRole = 'owner' | 'member'

export interface HouseholdMember {
  userId: string
  name: string
  email: string
  role: HouseholdRole
}

export interface Household {
  id: string
  name: string
  kind: HouseholdKind
  role: HouseholdRole
  members: HouseholdMember[]
}

export const HOUSEHOLD_NAME_MAX = 60

/** Messages of the 409 errors, for callers to tell them apart. */
export const HOUSEHOLD_ERROR = {
  exists: 'household_exists',
  notCreated: 'household_not_created',
} as const

// At least one character that draws something: trim() keeps zero-width ones.
const VISIBLE_CHARACTER = /[^\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/u

const householdNameSchema = z.object({
  name: z.string().trim().max(HOUSEHOLD_NAME_MAX).regex(VISIBLE_CHARACTER),
})

export function parseHouseholdName(input: unknown): { name: string } {
  return householdNameSchema.parse(input)
}
