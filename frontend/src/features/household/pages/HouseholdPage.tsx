import { useEffect, useRef, useState } from 'react'
import {
  Banner,
  Button,
  Card,
  EmptyState,
  PageHeader,
  useToast,
} from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { HouseholdDetails } from '../components/HouseholdDetails'
import { HouseholdNameForm } from '../components/HouseholdNameForm'
import { HouseholdPending } from '../components/HouseholdPending'
import { useHousehold } from '../hooks/useHousehold'
import '../components/household.css'
import type { Household } from '#/features/household/household'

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
    leave,
    removeMember,
  } = useHousehold({ userId })
  const toast = useToast()
  const mainRef = useRef<HTMLElement>(null)
  const [hasLeft, setHasLeft] = useState(false)
  const [triedCreate, setTriedCreate] = useState(false)
  // The name it was created with: renaming it later creates nothing.
  const [createdName, setCreatedName] = useState<string>()

  async function handleCreate(name: string) {
    setTriedCreate(true)
    if (await create(name)) setCreatedName(name.trim())
  }

  // The leave button had the focus and is gone, with the whole household view.
  useEffect(() => {
    if (hasLeft) mainRef.current?.focus()
  }, [hasLeft])

  async function handleLeave({ id, name }: Household) {
    const failure = await leave(id)
    if (failure === null) {
      setHasLeft(true)
      toast({ message: t('household.left', { name }), tone: 'success' })
    }
    return failure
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
    <main className="household-page" id="main" ref={mainRef} tabIndex={-1}>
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
        {createdName ? t('household.created', { name: createdName }) : ''}
      </p>
      {household.kind === 'household' ? (
        <HouseholdDetails
          // Another household starts over: no form typed for the last one.
          key={household.id}
          household={household}
          userId={userId}
          takeFocus={triedCreate}
          onRename={(name) => rename(household.id, name)}
          onCancelRename={clearSaveError}
          onLeave={() => handleLeave(household)}
          onRemove={removeMember}
          onHouseholdChanged={reload}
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
