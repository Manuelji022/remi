import { useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { Button, EmptyState } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'

export function RouteError({ reset }: ErrorComponentProps) {
  const { t } = useI18n()
  const router = useRouter()

  // `reset` alone only clears the boundary, which rethrows a failed load.
  function retry() {
    void router.invalidate()
    reset()
  }

  return (
    <main id="main">
      <EmptyState
        variant="page"
        headingLevel={1}
        title={t('error.title')}
        action={
          <Button variant="brand" size="lg" onClick={retry}>
            {t('error.retry')}
          </Button>
        }
      >
        <p>{t('error.body')}</p>
      </EmptyState>
    </main>
  )
}
