/**
 * Ask BiteWise conversation state (Phase 7).
 *
 * The conversation lives in React memory only: never localStorage, never
 * Firestore (PRD §26.4 documented decision). Only the question text and
 * prior assistant conversation text are sent to the API; no UIDs, emails
 * or private documents ever leave the browser (PRD §26.5).
 *
 * A proposed action is executed ONLY after the user confirms, through the
 * existing trusted nutrition service; nutrition values are computed from
 * the catalogue, never by the AI (PRD §26.2).
 */

import { useCallback, useRef, useState } from 'react'

import {
  ASSISTANT_HISTORY_MAX,
  type AssistantSource,
  type ProposedLogFoodAction,
} from '@shared/assistant'

import { useAuth } from '@/auth/auth-context'
import { askAssistant } from '@/services/assistant-api'
import { logManualFood } from '@/services/nutrition-service'

/** Lifecycle of a proposed action inside a message. */
export type AssistantActionStatus = 'pending' | 'logged' | 'cancelled' | 'failed'

export interface AssistantMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  source?: AssistantSource
  followUps?: string[]
  proposedAction?: ProposedLogFoodAction | null
  actionStatus?: AssistantActionStatus
  actionNote?: string
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function useAssistant() {
  const { user, guestData } = useAuth()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [asking, setAsking] = useState(false)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [askError, setAskError] = useState<string | null>(null)
  const idCounter = useRef(0)

  const nextId = useCallback((): string => {
    idCounter.current += 1
    return `assistant-message-${idCounter.current}`
  }, [])

  const openAssistant = useCallback(() => setOpen(true), [])
  const closeAssistant = useCallback(() => setOpen(false), [])
  const clearConversation = useCallback(() => {
    setMessages([])
    setAskError(null)
  }, [])

  /**
   * Ask a question. The request carries only the question and the last
   * conversation turns (text only). While a request is in flight the hook
   * ignores further asks so a double submit cannot double-charge the quota.
   */
  const ask = useCallback(
    async (question: string) => {
      const trimmed = question.trim()
      if (trimmed.length === 0 || asking) {
        return
      }

      const userMessage: AssistantMessage = { id: nextId(), role: 'user', text: trimmed }
      // Text only, bounded to the server's history limit. Never any user
      // identifier or private document (ARCHITECTURE §10.3).
      const history = messages
        .slice(-ASSISTANT_HISTORY_MAX)
        .map((message) => ({ role: message.role, text: message.text }))

      setMessages((current) => [...current, userMessage])
      setAskError(null)
      setAsking(true)

      const result = await askAssistant({ question: trimmed, history }, user)

      if (result.ok) {
        const { data } = result
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: 'assistant',
            text: data.answer,
            source: data.source,
            followUps: data.followUps,
            proposedAction: data.proposedAction,
            actionStatus: data.proposedAction ? 'pending' : undefined,
          },
        ])
      } else {
        setAskError(result.error)
      }

      setAsking(false)
    },
    [asking, messages, nextId, user],
  )

  /**
   * Execute a proposed "log a food" action after the user confirmed.
   * The write goes through the existing trusted nutrition service, so the
   * nutrition values are catalogue-computed and the storage path (guest
   * localStorage or Firestore foodLogs) is identical to the manual form.
   */
  const confirmAction = useCallback(
    async (messageId: string) => {
      const message = messages.find((candidate) => candidate.id === messageId)
      const action = message?.proposedAction
      if (!action || message?.actionStatus !== 'pending') {
        return
      }

      setConfirmingId(messageId)

      const result = await logManualFood(
        { user, guestData },
        {
          date: todayIso(),
          mealSlot: action.mealSlot,
          foodId: action.foodId,
          quantity: action.quantity,
          unit: action.unit,
        },
      )

      setConfirmingId(null)

      setMessages((current) =>
        current.map((candidate) =>
          candidate.id === messageId
            ? {
                ...candidate,
                actionStatus: result.status === 'created' ? 'logged' : 'failed',
                actionNote:
                  result.status === 'created'
                    ? 'Logged for today. You can review or delete it on the Nutrition page.'
                    : 'This food is not in the trusted catalogue, so nothing was saved.',
              }
            : candidate,
        ),
      )
    },
    [guestData, messages, user],
  )

  /** Dismiss a proposed action without writing anything. */
  const cancelAction = useCallback((messageId: string) => {
    setMessages((current) =>
      current.map((candidate) =>
        candidate.id === messageId && candidate.actionStatus === 'pending'
          ? { ...candidate, actionStatus: 'cancelled' }
          : candidate,
      ),
    )
  }, [])

  return {
    open,
    messages,
    asking,
    confirmingId,
    askError,
    openAssistant,
    closeAssistant,
    clearConversation,
    ask,
    confirmAction,
    cancelAction,
  }
}

export type UseAssistant = ReturnType<typeof useAssistant>
