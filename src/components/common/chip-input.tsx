import { X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChipInputProps {
  id: string
  label: string
  description?: string
  values: string[]
  onChange: (values: string[]) => void
  suggestions?: string[]
  placeholder?: string
  error?: string
  /** aria-describedby id for the error message. */
  errorId?: string
}

/**
 * Reusable multi-value chip input used for ingredient lists.
 * Enter or comma commits a value; duplicate names are ignored.
 */
export function ChipInput({
  id,
  label,
  description,
  values,
  onChange,
  suggestions = [],
  placeholder,
  error,
  errorId,
}: ChipInputProps) {
  const [draft, setDraft] = useState('')

  const commit = (raw: string) => {
    const name = raw.trim().replace(/,+$/, '').trim()
    if (!name) {
      return
    }
    const exists = values.some(
      (v) => v.toLowerCase() === name.toLowerCase(),
    )
    if (!exists) {
      onChange([...values, name])
    }
    setDraft('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit(draft)
    } else if (event.key === 'Backspace' && draft === '' && values.length > 0) {
      onChange(values.slice(0, -1))
    }
  }

  const remainingSuggestions = suggestions.filter(
    (s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()),
  )

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-label text-ink">
        {label}
      </label>
      {description ? (
        <p id={`${id}-description`} className="text-body-sm text-muted-foreground">
          {description}
        </p>
      ) : null}

      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-surface p-1.5',
          error ? 'border-danger' : 'focus-within:ring-2 focus-within:ring-ring',
        )}
      >
        {values.map((value) => (
          <span
            key={value}
            className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-caption font-medium text-primary-900"
          >
            {value}
            <button
              type="button"
              aria-label={`Remove ${value}`}
              className="rounded-full p-0.5 text-primary-700 hover:bg-primary-50 hover:text-primary-900"
              onClick={() => onChange(values.filter((v) => v !== value))}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => commit(draft)}
          placeholder={placeholder}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-[8rem] flex-1 bg-transparent px-2 py-1 text-body-sm text-ink outline-none placeholder:text-subtle"
        />
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      ) : null}

      {remainingSuggestions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {remainingSuggestions.slice(0, 8).map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              className="h-7 rounded-full border-border-soft bg-canvas px-2.5 text-caption font-normal text-ink hover:bg-primary-50"
              onClick={() => onChange([...values, suggestion])}
            >
              + {suggestion}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
