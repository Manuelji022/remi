import { Banner, TextLink } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'

type GenerationReason = 'prepare' | 'save' | 'stale-week' | 'generate'

interface PlannerFeedbackProps {
  generationReason: GenerationReason | undefined
  canWrite: boolean
  isWriting: boolean
  onRetryGeneration: () => void
}

export function PlannerFeedback({
  generationReason,
  canWrite,
  isWriting,
  onRetryGeneration,
}: PlannerFeedbackProps) {
  const { t } = useI18n()
  const errorKey =
    generationReason === 'stale-week'
      ? 'planner.aiStaleWeekError'
      : generationReason === 'generate'
        ? 'planner.aiGenerateError'
        : null

  return (
    <>
      {generationReason === 'prepare' && (
        <Banner
          tone="error"
          announce
          className="planner-banner"
          action={
            <TextLink onClick={onRetryGeneration}>
              {t('planner.aiRetryScheduleLoad')}
            </TextLink>
          }
        >
          {t('planner.aiScheduleLoadError')}
        </Banner>
      )}

      {errorKey && (
        <Banner
          tone="error"
          announce
          className="planner-banner"
          action={
            <TextLink
              onClick={onRetryGeneration}
              disabled={!canWrite || isWriting}
            >
              {t(
                generationReason === 'stale-week'
                  ? 'planner.aiReconfirmSchedule'
                  : 'planner.retryGenerate',
              )}
            </TextLink>
          }
        >
          {t(errorKey)}
        </Banner>
      )}
    </>
  )
}
