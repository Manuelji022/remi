import { readPendingInvitationPath } from '#/features/household/pending-invitation'
import { listRecipes } from '#/features/recipes/functions'

/** An invitation the visitor was opening comes first.
 *  An account with no recipes starts in onboarding. If the recipes cannot be
 *  read, nobody is held back: the planner is the destination. */
export async function pathAfterSignIn() {
  const invitation = readPendingInvitationPath()
  if (invitation) return invitation

  try {
    const recipes = await listRecipes()
    return recipes.length === 0 ? '/onboarding' : '/weekly-menu-planner'
  } catch {
    return '/weekly-menu-planner'
  }
}
