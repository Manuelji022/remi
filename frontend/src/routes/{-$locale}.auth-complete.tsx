import { createFileRoute, redirect } from '@tanstack/react-router'
import {
  privateSessionHeaders,
  requireAuthenticatedUser,
} from '#/features/auth/require-authenticated-user'
import { pathAfterSignIn } from '#/features/onboarding/path-after-sign-in'
import { getLocalizedPath } from '#/shared/i18n'

export const Route = createFileRoute('/{-$locale}/auth-complete')({
  headers: () => privateSessionHeaders,
  beforeLoad: async ({ params }) => {
    await requireAuthenticatedUser(params.locale)
    throw redirect({
      to: getLocalizedPath(
        await pathAfterSignIn(),
        params.locale === 'es' ? 'es' : 'en',
      ),
      replace: true,
    })
  },
})
