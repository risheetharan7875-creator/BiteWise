/**
 * Circular daily calorie indicator for the nutrition page.
 *
 * A plain inline SVG ring (no chart library): a soft track plus a chilli-red
 * progress arc drawn from the existing calorie progress percentage. The big
 * kcal number sits in the centre, e.g. "1000 / 2000".
 */
interface CalorieRingProps {
  /** Percent of the calorie target. The arc clamps at 100 percent. */
  percent: number
  /** Centre value, e.g. "1000 / 2000" or just the logged total. */
  value: string
}

const RING_RADIUS = 52
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export function CalorieRing({ percent, value }: CalorieRingProps) {
  const clamped = Math.min(100, Math.max(0, percent))
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped / 100)

  return (
    <div
      role="progressbar"
      aria-label="Calories progress"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative flex size-44 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          className="stroke-primary-100"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          className="stroke-chilli-600"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-6 text-center">
        <span className="text-number-lg font-bold tabular-nums text-ink">{value}</span>
        <span className="text-caption text-muted-foreground">kcal</span>
      </div>
    </div>
  )
}
