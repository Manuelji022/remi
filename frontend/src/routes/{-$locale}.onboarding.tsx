import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AuthenticatedSession } from '#/features/auth/components/AuthenticatedSession'
import {
  privateSessionHeaders,
  requireAuthenticatedUser,
} from '#/features/auth/require-authenticated-user'
import { OnboardingPage } from '#/features/onboarding/pages/OnboardingPage'

const searchSchema = z.object({
  step: z.enum(['recipes', 'done']).optional().catch(undefined),
})

export const Route = createFileRoute('/{-$locale}/onboarding')({
  validateSearch: searchSchema,
  preloadStaleTime: 0,
  beforeLoad: ({ params }) => requireAuthenticatedUser(params.locale),
  headers: () => privateSessionHeaders,
  component: OnboardingRoute,
})

function OnboardingRoute() {
  const { step } = Route.useSearch()
  const { authenticatedUser } = Route.useRouteContext()
  return (
    <AuthenticatedSession user={authenticatedUser}>
      <OnboardingPage step={step ?? 'welcome'} user={authenticatedUser} />
    </AuthenticatedSession>
  )
}
