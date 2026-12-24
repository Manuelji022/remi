import { useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { AiMenuPreview } from './AiMenuPreview'
import { AiMenuSkeleton } from './AiMenuSkeleton'
import { MenuTab } from './MenuTab'
import { GhostWeek } from './GhostWeek'
import { PlannerLoadingStatus } from './PlannerSkeleton'
import { Button, EmptyState } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'

type PreviewProps = ComponentProps<typeof AiMenuPreview>
type MenuProps = ComponentProps<typeof MenuTab>

interface PlannerContentProps {
  generatingTargetWeek: string | null
  isLoading: boolean
  loadFailed: boolean
  onRetryLoad: () => void
  tour: PreviewProps['tour']
  // Set while an AI preview is open; otherwise the saved menu.
  currentPreview:
    | {
        menu: PreviewProps['menu']
        recipeNames: PreviewProps['recipeNames']
        unavailableSlots: PreviewProps['unavailableSlots']
        replacesSavedMenu: PreviewProps['replacesSavedMenu']
      }
    | null
    | undefined
  readyData: {
    recipes: PreviewProps['recipes']
    week: { recipeNames: MenuProps['recipeNames'] }
  } | null
  previewCatalogReady: boolean
  isWriting: boolean
  isAcceptingPreview: boolean
  previewSaveError: string | null
  canAcceptPreview: boolean
  canGenerateAnother: boolean
  isGenerating: boolean
  visibleMenu: MenuProps['menu']
  onGenerateAnother: PreviewProps['onGenerateAnother']
  onEditSchedule: () => void
  onDiscard: () => void
  onAccept: () => void
  viewedWeek: string
  canWrite: boolean
  onUpdateRecipe: PreviewProps['onUpdateRecipe']
  onEditMeal: MenuProps['onEditMeal']
}

export function PlannerContent(props: PlannerContentProps) {
  const isLoadingWeek =
    !props.generatingTargetWeek && props.isLoading && !props.currentPreview
  const boardRef = useRef<HTMLDivElement>(null)
  const [boardHeight, setBoardHeight] = useState<number>()

  // The height of the board on screen, kept for while the next week loads.
  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board || isLoadingWeek) return
    const observer = new ResizeObserver(() =>
      setBoardHeight(board.offsetHeight),
    )
    observer.observe(board)
    return () => observer.disconnect()
  }, [isLoadingWeek])

  return (
    <>
      {/* Outside the board, so it stays mounted and a week switch is read. */}
      <PlannerLoadingStatus isLoading={isLoadingWeek} />
      <div
        ref={boardRef}
        // Reserved, so a taller week is not swapped for a shorter outline.
        style={isLoadingWeek ? { minBlockSize: boardHeight } : undefined}
      >
        <PlannerBoard {...props} />
      </div>
    </>
  )
}

function PlannerBoard(props: PlannerContentProps) {
  const { t } = useI18n()
  const { currentPreview } = props

  if (props.generatingTargetWeek) {
    return <AiMenuSkeleton weekStart={props.generatingTargetWeek} />
  }
  if (props.isLoading && !currentPreview) {
    return <GhostWeek weekStart={props.viewedWeek} loading />
  }
  if (props.loadFailed && !currentPreview) {
    return (
      <EmptyState
        title={t('planner.loadErrorTitle')}
        role="alert"
        action={
          <Button variant="secondary" onClick={props.onRetryLoad}>
            {t('planner.retryLoad')}
          </Button>
        }
      >
        <p>{t('planner.loadErrorBody')}</p>
      </EmptyState>
    )
  }
  if (currentPreview) {
    return (
      <AiMenuPreview
        tour={props.tour}
        menu={currentPreview.menu}
        recipeNames={currentPreview.recipeNames}
        unavailableSlots={currentPreview.unavailableSlots}
        recipes={props.readyData?.recipes}
        isCatalogReady={props.previewCatalogReady}
        hasCatalogLoadFailed={props.loadFailed}
        isWriting={props.isWriting}
        isAccepting={props.isAcceptingPreview}
        saveError={props.previewSaveError}
        canAccept={props.canAcceptPreview}
        replacesSavedMenu={currentPreview.replacesSavedMenu}
        canGenerateAnother={props.canGenerateAnother}
        onGenerateAnother={props.onGenerateAnother}
        onEditSchedule={props.onEditSchedule}
        onDiscard={props.onDiscard}
        onAccept={props.onAccept}
        onRetryCatalog={props.onRetryLoad}
        onUpdateRecipe={props.onUpdateRecipe}
      />
    )
  }
  return (
    <>
      <MenuTab
        isGenerating={props.isGenerating}
        menu={props.visibleMenu}
        emptyWeek={{
          weekStart: props.viewedWeek,
        }}
        recipeNames={props.readyData?.week.recipeNames ?? {}}
        recipes={props.readyData?.recipes ?? []}
        isWriting={props.isWriting}
        onEditMeal={props.onEditMeal}
        stackPastDays
      />
    </>
  )
}
