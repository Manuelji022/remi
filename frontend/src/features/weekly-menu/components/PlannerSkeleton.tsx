import '../pages/weekly-menu-planner.css'
import { useState, useSyncExternalStore } from 'react'
import { GhostWeek } from './GhostWeek'
import { PlannerHeader } from './PlannerHeader'
import { viewWeekStart } from '#/features/weekly-menu/week'
import { useI18n } from '#/shared/i18n'

/** The loading message, read out and not shown. Keep it mounted and let
 *  `isLoading` change its text: a region added with its text can be missed. */
export function PlannerLoadingStatus({ isLoading }: { isLoading: boolean }) {
  const { t } = useI18n()

  return (
    <p className="planner-loading-status" role="status">
      {isLoading ? t('planner.loadingWeek') : ''}
    </p>
  )
}

const noop = () => {}
const subscribeToNothing = () => noop
const getToday = () => new Date().setHours(0, 0, 0, 0)
// Only the browser knows its date, so the server draws none.
const getServerToday = () => null

/** The planner page while the session is checked: no user data, and the real
 *  controls made inert, so they are already their final size. */
export function PlannerSkeleton() {
  const { formatWeekRange } = useI18n()
  const today = useSyncExternalStore(
    subscribeToNothing,
    getToday,
    getServerToday,
  )
  // A frame first drawn without a date keeps its seven equal notes when the
  // date arrives: only the labels fill in, so nothing in it moves.
  const [startedDateless] = useState(today === null)
  const date = today === null ? null : new Date(today)

  return (
    <main className="planner-page" id="main">
      <section className="planner-shell">
        <div className={date ? undefined : 'planner-dateless'} inert>
          <PlannerHeader
            weekRange={date ? formatWeekRange(date) : { start: '', end: '' }}
            weekOffset={0}
            isWriting={false}
            canWrite={false}
            hasPreview={false}
            shoppingCount={0}
            isShoppingDisabled
            isShoppingOpen={false}
            isGenerating={false}
            isPreparingSchedule={false}
            lock={{
              isVisible: false,
              isLocked: false,
              weekStart: '',
              onUnlock: noop,
            }}
            onNavigate={noop}
            onOpenShopping={noop}
            onAddRecipes={noop}
            onGenerateMenu={noop}
            onGenerateButtonRef={noop}
          />
        </div>
        <PlannerLoadingStatus isLoading />
        <GhostWeek
          weekStart={date ? viewWeekStart(date, 0) : null}
          today={startedDateless ? null : date}
          loading
        />
      </section>
    </main>
  )
}
