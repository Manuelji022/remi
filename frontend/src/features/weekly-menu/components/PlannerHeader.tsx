import { useRef } from 'react'
import { WeekLockButton } from './WeekLockButton'
import { Button, Dots, Icon } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'

interface PlannerHeaderProps {
  weekRange: { start: string; end: string }
  weekOffset: number
  isWriting: boolean
  canWrite: boolean
  hasPreview: boolean
  shoppingCount: number
  isShoppingDisabled: boolean
  isShoppingOpen: boolean
  isGenerating: boolean
  isPreparingSchedule: boolean
  lock: {
    isVisible: boolean
    isLocked: boolean
    weekStart: string
    onUnlock: (weekStart: string) => void
  }
  onNavigate: (offset: number) => void
  onOpenShopping: () => void
  onAddRecipes: () => void
  onGenerateMenu: () => void
  onGenerateButtonRef: (button: HTMLButtonElement | null) => void
}

export function PlannerHeader(props: PlannerHeaderProps) {
  const { t } = useI18n()
  const generateRef = useRef<HTMLButtonElement | null>(null)
  const { weekOffset, lock } = props
  const kicker =
    weekOffset === 0
      ? 'planner.weekKickerCurrent'
      : weekOffset < 0
        ? 'planner.weekKickerPast'
        : 'planner.weekKickerFuture'

  return (
    <div className="planner-controls">
      <div className="planner-controls-start">
        <div
          className="planner-week-nav"
          aria-label={t('planner.weekNavigationLabel')}
        >
          <Button
            iconOnly
            size="lg"
            icon="previous"
            aria-label={t('planner.previousWeek')}
            disabled={weekOffset <= -1 || props.isWriting}
            onClick={() => props.onNavigate(weekOffset - 1)}
          />
          <p className="planner-week-pill" aria-live="polite">
            <span
              className={
                weekOffset === 0
                  ? 'planner-week-kicker planner-current-week-label'
                  : 'planner-week-kicker'
              }
            >
              {weekOffset === 0 && (
                <span aria-hidden="true" className="planner-week-dot" />
              )}
              {t(kicker)}
            </span>
            <span className="planner-week-range">
              {t('planner.weekRange', {
                start: props.weekRange.start,
                end: props.weekRange.end,
              })}
            </span>
          </p>
          <Button
            iconOnly
            size="lg"
            icon="next"
            aria-label={t('planner.nextWeek')}
            disabled={weekOffset >= 1 || props.isWriting}
            onClick={() => props.onNavigate(weekOffset + 1)}
          />
        </div>
        {lock.isVisible && (
          <WeekLockButton
            key={lock.weekStart}
            isLocked={lock.isLocked}
            onUnlock={() => {
              lock.onUnlock(lock.weekStart)
              generateRef.current?.focus()
            }}
          />
        )}
      </div>
      {/* A review has its own actions; the week switcher stays. */}
      {!props.hasPreview && (
        <Button
          ref={(button) => {
            generateRef.current = button
            props.onGenerateButtonRef(button)
          }}
          className="planner-generate"
          variant="brand"
          size="xl"
          onClick={props.onGenerateMenu}
          disabled={!props.canWrite || props.isWriting}
        >
          {props.isGenerating || props.isPreparingSchedule ? (
            <>
              {t(
                props.isPreparingSchedule
                  ? 'planner.aiPreparingSchedule'
                  : 'planner.generating',
              )}{' '}
              <Dots />
            </>
          ) : (
            <>
              <Icon name="let-remi-choose" size="lg" />
              {t('planner.planWeek')}
            </>
          )}
        </Button>
      )}
      <div className="planner-tools" aria-label={t('planner.actionsLabel')}>
        <Button leadingIcon="add" onClick={props.onAddRecipes}>
          {t('planner.addRecipes')}
        </Button>
        {!props.hasPreview && (
          <Button
            leadingIcon="shopping-list"
            // `null` holds the badge's space, so the toolbar never moves.
            count={props.shoppingCount > 0 ? props.shoppingCount : null}
            countTone="pop"
            aria-haspopup="dialog"
            aria-expanded={props.isShoppingOpen}
            onClick={props.onOpenShopping}
            disabled={props.isShoppingDisabled}
          >
            {t('planner.shoppingList')}
          </Button>
        )}
      </div>
    </div>
  )
}
