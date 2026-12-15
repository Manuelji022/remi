import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedSession } from '#/features/auth/components/AuthenticatedSession'
import {
  privateSessionHeaders,
  requireAuthenticatedUser,
} from '#/features/auth/require-authenticated-user'
import { HouseholdPending } from '#/features/household/components/HouseholdPending'
import { InvitationPage } from '#/features/household/pages/InvitationPage'

// `household_`: the same URL prefix as the household page, not nested in it.
export const Route = createFileRoute(
  '/{-$locale}/household_/invitation/$invitationId',
)({
  preloadStaleTime: 0,
  beforeLoad: ({ params }) =>
    requireAuthenticatedUser(params.locale, {
      invitation: params.invitationId,
    }),
  headers: () => privateSessionHeaders,
  component: InvitationRoute,
})

function InvitationRoute() {
  const { authenticatedUser } = Route.useRouteContext()
  const { invitationId } = Route.useParams()
  return (
    <AuthenticatedSession
      user={authenticatedUser}
      pending={<HouseholdPending />}
    >
      <InvitationPage
        invitationId={invitationId}
        key={`${authenticatedUser.id}:${invitationId}`}
      />
    </AuthenticatedSession>
  )
}
