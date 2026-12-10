import { createFileRoute } from '@tanstack/react-router'
import {
  googleSignInSearch,
  loadGoogleSignInAvailability,
} from '#/features/auth/google-sign-in'
import { SignupPage } from '#/features/auth/pages/signup'

export const Route = createFileRoute('/{-$locale}/signup')({
  validateSearch: googleSignInSearch,
  loader: () => loadGoogleSignInAvailability(),
  component: SignupRoute,
})

function SignupRoute() {
  const { error } = Route.useSearch()
  return (
    <SignupPage googleEnabled={Route.useLoaderData()} googleError={error} />
  )
}
