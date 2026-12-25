import { useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { PageError } from './PageError'

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter()

  // `reset` alone only clears the boundary, which rethrows a failed load.
  function retry() {
    void router.invalidate()
    reset()
  }

  return <PageError onRetry={retry} />
}
