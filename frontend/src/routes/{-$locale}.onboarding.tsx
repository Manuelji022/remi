import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AuthenticatedSession } from '#/features/auth/components/AuthenticatedSession'
import {
  privateSessionHeaders,
  requireAuthenticatedUser,
} from '#/features/auth/require-authenticated-user'
import { OnboardingTopBar } from '#/features/onboarding/components/OnboardingTopBar'
import type { OnboardingStep } from '#/features/onboarding/components/OnboardingTopBar'
import { OnboardingPage } from '#/features/onboarding/pages/OnboardingPage'
import { useI18n } from '#/shared/i18n'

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
    <AuthenticatedSession
      user={authenticatedUser}
      pending={<OnboardingPending step={step ?? 'welcome'} />}
    >
      <OnboardingPage step={step ?? 'welcome'} user={authenticatedUser} />
    </AuthenticatedSession>
  )
}

// The page's frame at its final height: its top bar and an empty content area.
function OnboardingPending({ step }: { step: OnboardingStep }) {
  const { t } = useI18n()

  return (
    <div
      className={
        step === 'recipes' ? 'onboarding' : 'onboarding onboarding-intro'
      }
    >
      <div inert>
        <OnboardingTopBar
          // Gives the bar its recipes-step layout; inert, so never pressed.
          onBack={step === 'recipes' ? () => {} : undefined}
          step={step}
        />
      </div>
      <main className="onboarding-main" id="main">
        <p className="onboarding-hidden-text" role="status">
          {t('preferences.recipesLoading')}
        </p>
      </main>
    </div>
  )
}
