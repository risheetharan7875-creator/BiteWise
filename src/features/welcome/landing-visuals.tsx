import { CalendarDays, ReceiptText } from 'lucide-react'

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner']

/** Static illustration of the planned weekly grid. It contains no user records. */
export function MealPlanPreview() {
  return (
    <div className="absolute -bottom-6 left-3 right-3 rounded-2xl border border-forest/10 bg-white/95 p-4 shadow-editorial backdrop-blur sm:left-auto sm:right-[-1.5rem] sm:w-72">
      <div className="flex items-center justify-between">
        <p className="text-caption font-semibold uppercase tracking-[0.14em] text-forest">
          Week at a glance
        </p>
        <CalendarDays className="size-4 text-terracotta-deep" aria-hidden="true" />
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {WEEK_DAYS.map((day, index) => (
          <span
            key={`${day}-${index}`}
            className="flex aspect-square items-center justify-center rounded-lg bg-sage-light text-[11px] font-semibold text-forest"
          >
            {day}
          </span>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {MEAL_SLOTS.map((slot) => (
          <div key={slot} className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-[11px] font-medium text-charcoal/70">{slot}</span>
            <span className="h-2 flex-1 rounded-full bg-sage-light" />
          </div>
        ))}
      </div>
      <p className="mt-3 text-[10px] leading-snug text-charcoal/50">
        Illustrative layout — no meals are saved yet.
      </p>
    </div>
  )
}

/** Static illustration of the estimate-versus-actual budget idea. */
export function BudgetPreview() {
  return (
    <div className="absolute -bottom-6 left-3 right-3 rounded-2xl border border-forest/10 bg-white/95 p-4 shadow-editorial backdrop-blur sm:left-auto sm:right-[-1.5rem] sm:w-72">
      <div className="flex items-center justify-between">
        <p className="text-caption font-semibold uppercase tracking-[0.14em] text-forest">
          Estimate vs actual
        </p>
        <ReceiptText className="size-4 text-terracotta-deep" aria-hidden="true" />
      </div>
      <div className="mt-4 space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-charcoal/70">
            <span>Grocery estimate</span>
            <span className="text-forest">Calculated</span>
          </div>
          <div className="h-2 rounded-full bg-sage-light">
            <div className="h-full w-3/5 rounded-full bg-forest" />
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-charcoal/70">
            <span>Actual spending</span>
            <span className="text-terracotta-deep">User-entered</span>
          </div>
          <div className="h-2 rounded-full bg-sage-light">
            <div className="h-full w-2/5 rounded-full bg-terracotta" />
          </div>
        </div>
      </div>
      <p className="mt-4 text-[10px] leading-snug text-charcoal/50">
        Visual only — no purchases are recorded yet.
      </p>
    </div>
  )
}
