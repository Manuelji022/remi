import { Icon } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n/messages'
import { DayNote } from './DayNote'
import type { DayNoteTone } from './DayNote'
import './landing-how-it-works.css'

export function LandingHowItWorks() {
  const { t } = useI18n()
  const steps = [
    {
      title: t('landing.howStep1Title'),
      text: t('landing.howStep1Text'),
      visual: <DishVisual />,
    },
    {
      title: t('landing.howStep2Title'),
      text: t('landing.howStep2Text'),
      visual: <WeekVisual />,
    },
    {
      title: t('landing.howStep3Title'),
      text: t('landing.howStep3Text'),
      visual: <ListVisual />,
    },
  ]

  return (
    <section
      aria-labelledby="landing-how-title"
      className="landing-section landing-how"
      id="how-it-works"
    >
      <div className="landing-how-head">
        <div className="landing-how-heading">
          <p className="landing-how-eyebrow">{t('landing.howEyebrow')}</p>
          <h2 className="landing-how-title" id="landing-how-title">
            {t('landing.howTitle')}
          </h2>
        </div>
        <p className="landing-how-intro">{t('landing.howIntro')}</p>
      </div>

      <ol className="landing-how-steps">
        {steps.map((step, index) => (
          <li className="landing-sheet landing-how-step" key={step.title}>
            <div className="landing-how-text">
              {/* The ordered list already numbers the step. */}
              <span aria-hidden="true" className="landing-how-number">
                {index + 1}
              </span>
              <h3 className="landing-how-step-title">{step.title}</h3>
              <p className="landing-how-step-body">{step.text}</p>
            </div>
            {/* An illustration of the app, not content or controls. */}
            <div aria-hidden="true" className="landing-how-visual">
              {step.visual}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

const DISHES: ReadonlyArray<[MessageKey, DayNoteTone]> = [
  ['landing.howDishLentils', 'mint'],
  ['landing.howDishSoup', 'lilac'],
  ['landing.howDishCarbonara', 'lilac'],
  ['landing.howDishQuinoa', 'mint'],
  ['landing.howDishShakshuka', 'lilac'],
]

function DishVisual() {
  const { t } = useI18n()

  return (
    <>
      <div className="landing-how-chips">
        {DISHES.map(([dish, tone]) => (
          <span className="landing-how-chip" data-tone={tone} key={dish}>
            {t(dish)}
          </span>
        ))}
      </div>
      <DayNote
        className="landing-how-dish"
        subtitle={t('landing.howNoteSubtitle')}
        tape
        title={t('landing.howNoteTitle')}
        tone="tomato"
      >
        <p className="landing-how-field">
          {t('landing.howTypedDish')}
          <span className="landing-how-caret" />
        </p>
        <p className="landing-how-meals">
          <span data-selected>{t('slots.lunch')}</span>
          <span>{t('slots.dinner')}</span>
        </p>
      </DayNote>
    </>
  )
}

/** A meal, or one that is marked as eating out or still Remi's to pick. */
type Meal = MessageKey | { key: MessageKey; mark: 'out' | 'open' }

const WEEK: ReadonlyArray<[MessageKey, DayNoteTone, Meal, Meal]> = [
  [
    'landing.howDayMon',
    'mint',
    'landing.howMealLentils',
    'landing.howMealSoup',
  ],
  [
    'landing.howDayTue',
    'lilac',
    'landing.howMealQuinoa',
    'landing.howMealTortilla',
  ],
  [
    'landing.howDayWed',
    'butter',
    'landing.howMealLeftovers',
    'landing.howMealVeg',
  ],
  [
    'landing.howDayThu',
    'tomato',
    'landing.howMealSalad',
    'landing.howMealPasta',
  ],
  [
    'landing.howDayFri',
    'lilac',
    'landing.howMealLeftovers',
    'landing.howMealCurry',
  ],
  [
    'landing.howDaySat',
    'mint',
    'landing.howMealPizza',
    { key: 'landing.howMealOut', mark: 'out' },
  ],
  [
    'landing.howDaySun',
    'butter',
    'landing.howMealPaella',
    { key: 'landing.howMealRemi', mark: 'open' },
  ],
]

function WeekVisual() {
  const { t } = useI18n()

  return (
    <>
      <div className="landing-how-week">
        {WEEK.map(([day, tone, ...meals]) => (
          <DayNote
            className="landing-how-day"
            key={day}
            title={t(day)}
            tone={tone}
          >
            {meals.map((meal) => {
              const { key, mark } =
                typeof meal === 'string' ? { key: meal, mark: undefined } : meal
              return (
                <p className="landing-how-meal" data-mark={mark} key={key}>
                  {t(key)}
                </p>
              )
            })}
          </DayNote>
        ))}
      </div>
      <span className="landing-how-plan">
        <Icon name="let-remi-choose" />
        {t('landing.howPlanWeek')}
      </span>
      <span className="landing-how-toast">
        {t('landing.howWeekPlanned')}
        <span>{t('landing.howUndo')}</span>
      </span>
    </>
  )
}

const SHOPPING: ReadonlyArray<[MessageKey, number, MessageKey, boolean?]> = [
  ['landing.howItemLentils', 400, 'units.g', true],
  ['landing.howItemEggs', 6, 'landing.howUnitPieces', true],
  ['landing.howItemChickpeas', 2, 'landing.howUnitCans'],
  ['landing.howItemSquash', 1, 'landing.howUnitPiece'],
  ['landing.howItemSpaghetti', 500, 'units.g'],
  ['landing.howItemPeppers', 3, 'landing.howUnitPieces'],
]

function ListVisual() {
  const { t } = useI18n()

  return (
    <>
      <div className="landing-how-ticket">
        <p className="landing-how-ticket-head">
          <span>{t('landing.howListTitle')}</span>
          <span>{t('landing.howListCount')}</span>
        </p>
        <span className="landing-how-progress" />
        <ul>
          {SHOPPING.map(([item, amount, unit, done]) => (
            <li data-done={done} key={item}>
              <span className="landing-how-check">
                {done && <Icon name="done" size="sm" />}
              </span>
              <span className="landing-how-item">{t(item)}</span>
              <span className="landing-how-amount">
                {amount} <small>{t(unit)}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <span className="landing-how-copied">
        <Icon name="done" size="sm" />
        {t('landing.howCopied')}
      </span>
    </>
  )
}
