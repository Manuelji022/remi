import { Banner, TextLink } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'

type GenerationReason = 'prepare' | 'save' | 'stale-week' | 'generate'

const GENERATION_ERROR_KEYS = {
  'stale-week': 'planner.aiStaleWeekError',
  generate: 'planner.aiGenerateError',
} as const

interface PlannerFeedbackProps {
  generationReason: GenerationReason | undefined
  canWrite: boolean
  isWriting: boolean
  onRetrySchedule: () => void
  onRetryGeneration: () => void
}

export function PlannerFeedback({
  generationReason,
  canWrite,
  isWriting,
  onRetrySchedule,
  onRetryGeneration,
}: PlannerFeedbackProps) {
  const { t } = useI18n()
  const errorMessageKey =
    generationReason && generationReason in GENERATION_ERROR_KEYS
      ? GENERATION_ERROR_KEYS[
          generationReason as keyof typeof GENERATION_ERROR_KEYS
        ]
      : null
  const generationErrorMessage = errorMessageKey ? t(errorMessageKey) : null

  return (
    <>
      {generationReason === 'prepare' && (
        <Banner
          tone="error"
          announce
          className="planner-banner"
          action={
            <TextLink onClick={onRetrySchedule}>
              {t('planner.aiRetryScheduleLoad')}
            </TextLink>
          }
        >
          {t('planner.aiScheduleLoadError')}
        </Banner>
      )}

      {generationErrorMessage && (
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
          {generationErrorMessage}
        </Banner>
      )}
    </>
  )
}
