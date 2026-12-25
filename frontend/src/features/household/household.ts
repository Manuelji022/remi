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

/** A pending invitation, for the household page. */
export interface HouseholdInvitation {
  id: string
  email: string
  expiresAt: string
  invitedBy: string
}

/** A pending invitation addressed to the signed-in user. */
export interface ReceivedInvitation {
  id: string
  householdName: string
  invitedBy: string
  expiresAt: string
  recipesToMove: number
  menusToDiscard: number
}

export const HOUSEHOLD_NAME_MAX = 60
export const HOUSEHOLD_MEMBER_MAX = 8
export const HOUSEHOLD_INVITATION_DAYS = 7
/** Invitations one household may create in any 24 hours. */
export const HOUSEHOLD_INVITATION_DAILY_MAX = 10

/** Messages of the household errors, for callers to tell them apart. */
export const HOUSEHOLD_ERROR = {
  exists: 'household_exists',
  notCreated: 'household_not_created',
  alreadyMember: 'already_member',
  emailNotVerified: 'email_not_verified',
  alreadyInHousehold: 'already_in_household',
  full: 'household_full',
  rateLimited: 'invitation_rate_limited',
  emailFailed: 'invitation_email_failed',
  invitationNotFound: 'invitation_not_found',
  invitationExpired: 'invitation_expired',
  invitationClosed: 'invitation_closed',
  ownerCannotLeave: 'owner_cannot_leave',
  notOwner: 'not_owner',
  cannotRemoveSelf: 'cannot_remove_self',
  memberNotFound: 'member_not_found',
} as const

export type HouseholdErrorCode =
  (typeof HOUSEHOLD_ERROR)[keyof typeof HOUSEHOLD_ERROR]

// At least one character that draws something: trim() keeps zero-width ones.
const VISIBLE_CHARACTER = /[^\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/u

const householdNameSchema = z.object({
  name: z.string().trim().max(HOUSEHOLD_NAME_MAX).regex(VISIBLE_CHARACTER),
})

export function parseHouseholdName(input: unknown): { name: string } {
  return householdNameSchema.parse(input)
}

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
})
const idSchema = z.string().min(1).max(128)
const invitationIdSchema = z.object({ id: idSchema })
const memberIdSchema = z.object({ userId: idSchema })
const householdIdSchema = z.object({ householdId: idSchema })
const householdRenameSchema = householdNameSchema.extend(
  householdIdSchema.shape,
)
const inviteRequestSchema = inviteSchema.extend(householdIdSchema.shape)

export function parseInvite(input: unknown): { email: string } {
  return inviteSchema.parse(input)
}

export function parseInviteRequest(input: unknown): {
  householdId: string
  email: string
} {
  return inviteRequestSchema.parse(input)
}

export function parseInvitationId(input: unknown): { id: string } {
  return invitationIdSchema.parse(input)
}

export function parseHouseholdId(input: unknown): { householdId: string } {
  return householdIdSchema.parse(input)
}

export function parseHouseholdRename(input: unknown): {
  householdId: string
  name: string
} {
  return householdRenameSchema.parse(input)
}

export function parseMemberId(input: unknown): { userId: string } {
  return memberIdSchema.parse(input)
}
