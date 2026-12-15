import { createFileRoute } from '@tanstack/react-router'
import {
  googleSignInSearch,
  loadGoogleSignInAvailability,
} from '#/features/auth/google-sign-in'
import { LoginPage } from '#/features/auth/pages/login'
import {
  invitationIdSchema,
  useRememberInvitation,
} from '#/features/household/pending-invitation'

export const Route = createFileRoute('/{-$locale}/login')({
  validateSearch: googleSignInSearch.extend({
    invitation: invitationIdSchema.optional().catch(undefined),
  }),
  loader: () => loadGoogleSignInAvailability(),
  component: LoginRoute,
})

function LoginRoute() {
  const { error, invitation } = Route.useSearch()
  useRememberInvitation(invitation)
  return <LoginPage googleEnabled={Route.useLoaderData()} googleError={error} />
}
