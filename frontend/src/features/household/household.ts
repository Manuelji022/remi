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

const householdNameSchema = z.object({
  name: z.string().trim().min(1).max(HOUSEHOLD_NAME_MAX),
})

export function parseHouseholdName(input: unknown): { name: string } {
  return householdNameSchema.parse(input)
}
