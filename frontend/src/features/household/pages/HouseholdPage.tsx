import { Button, Card, EmptyState, PageHeader } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { HouseholdDetails } from '../components/HouseholdDetails'
import { HouseholdNameForm } from '../components/HouseholdNameForm'
import { HouseholdPending } from '../components/HouseholdPending'
import { useHousehold } from '../hooks/useHousehold'
import '../components/household.css'

export function HouseholdPage({ userId }: { userId: string }) {
  const { t } = useI18n()
  const { household, loadFailed, reload, create, rename } = useHousehold({
    userId,
  })

  if (!household) {
    if (!loadFailed) return <HouseholdPending />
    return (
      <main id="main">
        <EmptyState
          variant="page"
          headingLevel={1}
          title={t('error.title')}
          role="alert"
          action={
            <Button variant="brand" size="lg" onClick={reload}>
              {t('error.retry')}
            </Button>
          }
        >
          <p>{t('error.body')}</p>
        </EmptyState>
      </main>
    )
  }

  return (
    <main className="household-page" id="main">
      {household.kind === 'household' ? (
        <HouseholdDetails household={household} onRename={rename} />
      ) : (
        <>
          <PageHeader
            eyebrow={t('household.eyebrow')}
            title={t('household.createTitle')}
            description={t('household.createCopy')}
          />
          <Card>
            <HouseholdNameForm onSubmit={create} />
          </Card>
        </>
      )}
    </main>
  )
}
