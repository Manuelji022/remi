import { createFileRoute } from '@tanstack/react-router'
import {
  googleSignInSearch,
  loadGoogleSignInAvailability,
} from '#/features/auth/google-sign-in'
import { LoginPage } from '#/features/auth/pages/login'

export const Route = createFileRoute('/{-$locale}/login')({
  validateSearch: googleSignInSearch,
  loader: () => loadGoogleSignInAvailability(),
  component: LoginRoute,
})

function LoginRoute() {
  const { error } = Route.useSearch()
  return <LoginPage googleEnabled={Route.useLoaderData()} googleError={error} />
}
