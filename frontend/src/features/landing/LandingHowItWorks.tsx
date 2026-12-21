import { useEffect, useRef } from 'react'
import { Icon } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n/messages'
import { DayNote } from './DayNote'
import type { DayNoteTone } from './DayNote'
import './landing-how-it-works.css'

/** Each stuck step sits 12px below the one it covers. Mirrors the CSS. */
const STACK_STEP_PX = 12

export function LandingHowItWorks() {
  const { t } = useI18n()
  const stepsRef = useStepStackHeight()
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
      </div>

      <ol className="landing-how-steps" ref={stepsRef}>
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

/* Phone and tablet steps are taller than some screens, so the stack needs the
   tallest stuck card (its own height plus its stack offset) to dock every
   card with its bottom, and its text, on screen. CSS cannot read an element's
   height for its sticky top, so it is measured here; the stack only turns on
   once it is known (data-stack), and without JS the steps stay a plain list. */
function useStepStackHeight() {
  const ref = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = ref.current
    if (!list) return
    const steps = [...list.children].filter(
      (child): child is HTMLElement => child instanceof HTMLElement,
    )
    const observer = new ResizeObserver(() => {
      // offsetHeight ignores the scale and rotate of the motion itself.
      const tallest = Math.max(
        ...steps.map(
          (step, index) => step.offsetHeight + index * STACK_STEP_PX,
        ),
      )
      list.style.setProperty('--how-stack-height', `${tallest}px`)
      list.dataset.stack = ''
    })
    for (const step of steps) observer.observe(step)
    return () => observer.disconnect()
  }, [])

  return ref
}

const DISHES: ReadonlyArray<[MessageKey, DayNoteTone]> = [
  ['landing.howDishLentils', 'mint'],
  ['landing.howDishSoup', 'lilac'],
  ['landing.howDishCarbonara', 'lilac'],
  ['landing.howDishQuinoa', 'mint'],
  ['landing.howDishGoatCheese', 'lilac'],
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
    'landing.howMealCocido',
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
