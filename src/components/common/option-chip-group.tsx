import { cn } from '@/lib/utils'

interface OptionChipGroupProps<T extends string> {
  label: string
  description?: string
  options: Array<{ id: T; label: string }>
  selected: T[]
  onChange: (selected: T[]) => void
  error?: string
  errorId?: string
}

/**
 * Reusable multi-select chip group used for allergies and
 * dietary preferences. Clicking a chip toggles selection.
 */
export function OptionChipGroup<T extends string>({
  label,
  description,
  options,
  selected,
  onChange,
  error,
  errorId,
}: OptionChipGroupProps<T>) {
  const toggle = (id: T) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id))
    } else {
      onChange([...selected, id])
    }
  }

  return (
    <fieldset className="space-y-2">
      <legend className="block text-label text-ink">{label}</legend>
      {description ? (
        <p className="text-body-sm text-muted-foreground">{description}</p>
      ) : null}

      <div
        role="group"
        aria-label={label}
        className="flex flex-wrap gap-1.5"
      >
        {options.map((option) => {
          const isSelected = selected.includes(option.id)
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
              onClick={() => toggle(option.id)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                isSelected
                  ? 'border-primary-700 bg-primary-100 text-primary-900'
                  : 'border-border-soft bg-surface text-ink hover:bg-canvas',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
