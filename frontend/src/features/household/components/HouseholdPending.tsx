import { PageHeader, Skeleton } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import './household.css'

/** The page's frame while the session or the household loads: no user data. */
export function HouseholdPending() {
  const { t } = useI18n()

  return (
    <main className="household-page" id="main" aria-busy="true">
      <PageHeader
        eyebrow={t('household.eyebrow')}
        title={
          <>
            <span className="household-hidden-text">{t('common.loading')}</span>
            <Skeleton shape="block" tone="page" width="12rem" height="1em" />
          </>
        }
      />
    </main>
  )
}
