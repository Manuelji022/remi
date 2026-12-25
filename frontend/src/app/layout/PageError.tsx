import { Button, EmptyState } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'

/** A page that could not be loaded. */
export function PageError({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <main id="main">
      <EmptyState
        variant="page"
        headingLevel={1}
        title={t('error.title')}
        role="alert"
        action={
          <Button variant="brand" size="lg" onClick={onRetry}>
            {t('error.retry')}
          </Button>
        }
      >
        <p>{t('error.body')}</p>
      </EmptyState>
    </main>
  )
}
