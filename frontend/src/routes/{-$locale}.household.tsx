import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedSession } from '#/features/auth/components/AuthenticatedSession'
import {
  privateSessionHeaders,
  requireAuthenticatedUser,
} from '#/features/auth/require-authenticated-user'
import { HouseholdPending } from '#/features/household/components/HouseholdPending'
import { HouseholdPage } from '#/features/household/pages/HouseholdPage'

export const Route = createFileRoute('/{-$locale}/household')({
  preloadStaleTime: 0,
  beforeLoad: ({ params }) => requireAuthenticatedUser(params.locale),
  headers: () => privateSessionHeaders,
  component: HouseholdRoute,
})

function HouseholdRoute() {
  const { authenticatedUser } = Route.useRouteContext()
  return (
    <AuthenticatedSession
      user={authenticatedUser}
      pending={<HouseholdPending />}
    >
      <HouseholdPage userId={authenticatedUser.id} />
    </AuthenticatedSession>
  )
}
