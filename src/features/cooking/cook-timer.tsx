import { Pause, Play, RotateCcw, Timer as TimerIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'

const PRESET_MINUTES = [1, 3, 5, 10, 15]

/**
 * Simple standalone countdown timer for Cook With Me steps.
 * Purely client-side; no API calls, no persistence.
 * `suggestedMinutes` (Phase 6 B) pre-fills from the focused step's
 * own stated time; null/undefined means the step states none.
 */
export function CookTimer({ suggestedMinutes }: { suggestedMinutes?: number | null }) {
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [preset, setPreset] = useState(5)
  const [customMinutes, setCustomMinutes] = useState('')
  const intervalRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }
    intervalRef.current = window.setInterval(() => {
      setRemainingSeconds((current) => {
        if (current <= 1) {
          setIsRunning(false)
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
      }
    }
  }, [isRunning])

  const start = (minutes: number) => {
    setPreset(minutes)
    setRemainingSeconds(minutes * 60)
    setIsRunning(true)
  }

  const customValue = Number(customMinutes)
  const customIsValid =
    customMinutes.trim() !== '' && Number.isFinite(customValue) && customValue > 0

  const minutes = Math.floor(remainingSeconds / 60)
  const seconds = remainingSeconds % 60
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const finished = isRunning === false && remainingSeconds === 0

  return (
    <div className="rounded-2xl border border-border-soft bg-canvas p-4 shadow-card">
      <div className="flex items-center gap-2 text-label text-ink">
        <TimerIcon className="size-4 text-chilli-600" aria-hidden="true" />
        Step timer
      </div>

      <p
        aria-live="polite"
        className={
          finished
            ? 'mt-3 rounded-xl bg-surface px-3 py-2 text-number-lg text-warning'
            : 'mt-3 rounded-xl bg-surface px-3 py-2 text-number-lg text-ink'
        }
      >
        {remainingSeconds > 0 || isRunning ? display : `${preset}:00`}
      </p>
      {finished ? (
        <p className="text-caption text-warning">Time is up. Check your food.</p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {suggestedMinutes && suggestedMinutes > 0 && !PRESET_MINUTES.includes(suggestedMinutes) ? (
          <Button
            type="button"
            variant={preset === suggestedMinutes && !isRunning ? 'chilli' : 'outline'}
            size="sm"
            className="h-7 rounded-full px-3"
            onClick={() => start(suggestedMinutes)}
            disabled={isRunning}
          >
            {suggestedMinutes} min (step)
          </Button>
        ) : null}
        {PRESET_MINUTES.map((minutes) => (
          <Button
            key={minutes}
            type="button"
            variant={preset === minutes && !isRunning ? 'chilli' : 'outline'}
            size="sm"
            className="h-7 rounded-full px-3"
            onClick={() => start(minutes)}
            disabled={isRunning}
          >
            {minutes} min
          </Button>
        ))}
      </div>

      <form
        className="mt-3 flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (customIsValid) {
            start(Math.max(1, Math.round(customValue)))
          }
        }}
      >
        <label className="text-caption text-muted-foreground">
          <span className="block">Custom minutes</span>
          <input
            type="number"
            min={1}
            max={120}
            step={1}
            value={customMinutes}
            onChange={(event) => setCustomMinutes(event.target.value)}
            className="mt-1 w-20 rounded-md border border-border-soft bg-surface px-2 py-1.5 text-body-sm text-ink"
          />
        </label>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={!customIsValid || isRunning}
        >
          Set timer
        </Button>
      </form>

      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsRunning((running) => !running)}
          disabled={remainingSeconds === 0 && !isRunning}
        >
          {isRunning ? (
            <>
              <Pause aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play aria-hidden="true" />
              Resume
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setIsRunning(false)
            setRemainingSeconds(0)
          }}
        >
          <RotateCcw aria-hidden="true" />
          Reset
        </Button>
      </div>
    </div>
  )
}
