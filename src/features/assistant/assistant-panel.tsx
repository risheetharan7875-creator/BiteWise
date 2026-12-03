/**
 * Ask BiteWise chat panel (Phase 7).
 *
 * The panel is the assistant's only surface: header, suggested questions,
 * conversation, confirmation card for a proposed action, input and the
 * persistent honesty disclaimer. Responsive behaviour (DESIGN_SYSTEM §37):
 * a fixed 380 px card on lg and up, a full-width bottom sheet below lg.
 *
 * The proposed-action card is the most safety-relevant surface in the
 * feature: it always states that nothing is saved until the user confirms,
 * shows catalogue-computed nutrition (never AI-computed) and labels the
 * values as estimates.
 */

import { useMemo, useRef, useState } from 'react'
import type { FormEvent as ReactFormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { CircleAlert, LoaderCircle, Send, Sparkles, Trash2, X } from 'lucide-react'

import {
  ASSISTANT_DISCLAIMER,
  ASSISTANT_SUGGESTED_QUESTIONS,
  type ProposedLogFoodAction,
} from '@shared/assistant'
import { computeManualPortion } from '@shared/food-log'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import type { AssistantMessage, UseAssistant } from './use-assistant'

interface AssistantPanelProps {
  assistant: UseAssistant
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Catalogue-computed nutrition estimate for a proposed action. */
function usePortionEstimate(action: ProposedLogFoodAction | null | undefined) {
  return useMemo(() => {
    if (!action) {
      return null
    }
    return computeManualPortion(action.foodId, action.quantity, action.unit)
  }, [action])
}

/**
 * The confirmation card for a proposed "log a food" action. Warning colour,
 * never success: a pending confirmation is a caution state, not a completed
 * one (DESIGN_SYSTEM §37).
 */
function ActionCard({
  message,
  onConfirm,
  onCancel,
  confirming,
}: {
  message: AssistantMessage
  onConfirm: (messageId: string) => void
  onCancel: (messageId: string) => void
  confirming: boolean
}) {
  const action = message.proposedAction
  const portion = usePortionEstimate(action)
  if (!action) {
    return null
  }

  return (
    <div
      data-testid="assistant-action-card"
      className="mt-2 rounded-lg border border-border-strong bg-surface shadow-card"
    >
      <div className="flex items-center gap-2 rounded-t-lg bg-warning-bg px-3 py-2 text-warning">
        <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
        <p className="text-label">
          Proposed action. Nothing is saved until you confirm.
        </p>
      </div>

      <div className="space-y-1 px-3 py-2">
        <dl className="text-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-subtle">Food</dt>
            <dd className="text-right font-medium">
              {action.displayName} ({action.quantity} {action.unit})
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-subtle">Meal</dt>
            <dd className="text-right font-medium capitalize">{action.mealSlot}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-subtle">Date</dt>
            <dd className="text-right font-medium">{todayIso()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-subtle">Estimate</dt>
            <dd className="text-right font-medium">
              {portion?.found
                ? `${portion.calories} kcal · ${portion.protein} g protein · ${portion.carbs} g carbs · ${portion.fat} g fat`
                : 'Unavailable'}
            </dd>
          </div>
        </dl>

        {message.actionStatus === 'pending' ? (
          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              onClick={() => onConfirm(message.id)}
              disabled={confirming}
              className="flex-1"
            >
              {confirming ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : null}
              Confirm
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onCancel(message.id)}
              disabled={confirming}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        ) : null}

        {message.actionStatus === 'logged' || message.actionStatus === 'failed' ? (
          <p
            role="status"
            className={cn(
              'pt-1 text-body-sm',
              message.actionStatus === 'logged' ? 'text-success' : 'text-danger',
            )}
          >
            {message.actionNote}
          </p>
        ) : null}

        <p className="pt-1 text-caption text-subtle">
          Nutrition is calculated by the trusted BiteWise catalogue, never by the AI. It
          is an estimate. You can delete the log any time on the Nutrition page.
        </p>
      </div>
    </div>
  )
}

function AssistantBubble({ message, assistant }: { message: AssistantMessage; assistant: UseAssistant }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-[14px] rounded-br-sm bg-primary-800 px-3 py-2 text-body-sm text-white">
          {message.text}
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[92%] rounded-[14px] rounded-bl-sm border border-border-soft bg-surface px-3 py-2 text-body-sm text-ink shadow-card">
        {message.text}
        {message.proposedAction ? (
          <ActionCard
            message={message}
            onConfirm={(messageId) => void assistant.confirmAction(messageId)}
            onCancel={assistant.cancelAction}
            confirming={assistant.confirmingId === message.id}
          />
        ) : null}
        {message.followUps && message.followUps.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.followUps.map((followUp) => (
              <button
                key={followUp}
                type="button"
                disabled={assistant.asking}
                onClick={() => void assistant.ask(followUp)}
                className="rounded-full border border-border-strong px-2.5 py-1 text-label text-primary-700 transition-colors hover:bg-primary-50 disabled:opacity-50"
              >
                {followUp}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** The chat surface. Renders inside the responsive panel container. */
export function AssistantPanel({ assistant }: AssistantPanelProps) {
  const [draft, setDraft] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { messages, asking, askError, ask, clearConversation, closeAssistant } = assistant

  const onSubmit = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const question = draft.trim()
    if (question.length === 0 || asking) {
      return
    }
    setDraft('')
    void ask(question).then(() => inputRef.current?.focus())
  }

  // Simple focus trap: Tab wraps between the first and last focusable
  // elements inside the dialog while it is open (PRD §26.1 requirement).
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') {
      return
    }
    const focusables = containerRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [href]',
    )
    if (!focusables || focusables.length === 0) {
      return
    }
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      ref={containerRef}
      onKeyDown={onKeyDown}
      role="dialog"
      aria-label="Ask BiteWise assistant"
      aria-modal="false"
      className="fixed inset-x-0 bottom-0 z-40 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-xl border border-border-soft bg-surface shadow-dialog lg:inset-x-auto lg:bottom-20 lg:right-4 lg:h-[560px] lg:max-h-[calc(100dvh-2rem)] lg:w-[380px] lg:rounded-xl"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-border-soft px-4 py-3">
        <div
          aria-hidden="true"
          className="flex size-[34px] items-center justify-center rounded-md bg-primary-800 text-lime"
        >
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-h4 text-ink">Ask BiteWise</h2>
          <p className="text-caption text-subtle">Answers about how the app works</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clearConversation}
          disabled={messages.length === 0}
          aria-label="Clear conversation"
        >
          <Trash2 aria-hidden="true" />
          Clear
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-7"
          onClick={closeAssistant}
          aria-label="Close assistant"
        >
          <X aria-hidden="true" />
        </Button>
      </header>

      <div
        aria-live="polite"
        aria-label="Conversation"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-cream px-3 py-3"
      >
        {messages.length === 0 && !asking ? (
          <div className="flex flex-col gap-2">
            <p className="text-body-sm text-subtle">
              Ask anything about how BiteWise works, or start with:
            </p>
            <div className="flex flex-col gap-1.5">
              {ASSISTANT_SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void ask(question)}
                  className="rounded-full border border-border-strong bg-surface px-3 py-1.5 text-left text-label text-primary-700 transition-colors hover:bg-primary-50"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message) => (
          <AssistantBubble key={message.id} message={message} assistant={assistant} />
        ))}

        {asking ? (
          <div className="flex items-center gap-2 text-body-sm text-subtle" role="status">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Thinking...
          </div>
        ) : null}

        {askError ? (
          <p role="alert" className="rounded-md bg-danger-bg px-3 py-2 text-body-sm text-danger">
            {askError}
          </p>
        ) : null}
      </div>

      <form onSubmit={onSubmit} className="flex shrink-0 items-center gap-2 border-t border-border-soft px-3 py-2">
        <label htmlFor="assistant-question-input" className="sr-only">
          Ask a question
        </label>
        <Input
          id="assistant-question-input"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about BiteWise..."
          maxLength={500}
          autoComplete="off"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send question"
          disabled={asking || draft.trim().length === 0}
        >
          <Send aria-hidden="true" />
        </Button>
      </form>

      <p className="shrink-0 border-t border-border-soft bg-surface px-3 py-2 text-caption text-subtle">
        {ASSISTANT_DISCLAIMER}
      </p>
    </div>
  )
}
