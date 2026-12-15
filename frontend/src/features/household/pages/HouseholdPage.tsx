import { useState } from 'react'
import {
  Banner,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { HouseholdDetails } from '../components/HouseholdDetails'
import { HouseholdNameForm } from '../components/HouseholdNameForm'
import { HouseholdPending } from '../components/HouseholdPending'
import { useHousehold } from '../hooks/useHousehold'
import '../components/household.css'

export function HouseholdPage({ userId }: { userId: string }) {
  const { t } = useI18n()
  const {
    household,
    loadFailed,
    saveError,
    clearSaveError,
    reload,
    create,
    rename,
  } = useHousehold({ userId })
  const [createAttempt, setCreateAttempt] = useState<
    'none' | 'sent' | 'created'
  >('none')

  async function handleCreate(name: string) {
    setCreateAttempt('sent')
    if (await create(name)) setCreateAttempt('created')
  }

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
      {/* Above both views: a conflict swaps the form for the household. */}
      {saveError && (
        <Banner announce tone="error">
          {t(
            saveError === 'exists'
              ? 'household.alreadyCreated'
              : 'household.saveError',
          )}
        </Banner>
      )}
      {/* Mounted before it has text, so the text is announced. */}
      <p className="household-hidden-text" role="status">
        {createAttempt === 'created'
          ? t('household.created', { name: household.name })
          : ''}
      </p>
      {household.kind === 'household' ? (
        <HouseholdDetails
          household={household}
          takeFocus={createAttempt !== 'none'}
          onRename={rename}
          onCancelRename={clearSaveError}
        />
      ) : (
        <>
          <PageHeader
            eyebrow={t('household.eyebrow')}
            title={t('household.createTitle')}
            description={t('household.createCopy')}
          />
          <Card>
            <HouseholdNameForm onSubmit={handleCreate} />
          </Card>
        </>
      )}
    </main>
  )
}
