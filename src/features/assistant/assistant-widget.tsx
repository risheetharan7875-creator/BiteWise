/**
 * Ask BiteWise floating widget (Phase 7).
 *
 * A resting floating button pinned bottom-right on every app page (inside
 * the app shell, for guests and signed-in users alike). Pressing it opens
 * the responsive assistant panel: a fixed card on desktop, a bottom sheet
 * on mobile (PRD §26.3, DESIGN_SYSTEM §37). Escape closes the panel,
 * mirroring the mobile navigation drawer.
 */

import { useEffect } from 'react'
import { Sparkles } from 'lucide-react'

import { cn } from '@/lib/utils'

import { AssistantPanel } from './assistant-panel'
import { useAssistant } from './use-assistant'

export function AssistantWidget() {
  const assistant = useAssistant()
  const { open, openAssistant, closeAssistant } = assistant

  // Escape closes the assistant panel, mirroring the scrim click and the
  // mobile navigation drawer behaviour.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeAssistant()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, closeAssistant])

  return (
    <>
      <button
        type="button"
        onClick={openAssistant}
        aria-label="Ask BiteWise"
        aria-expanded={open}
        className={cn(
          // Sits above the mobile bottom tab bar; returns to the corner on lg.
          'fixed bottom-20 right-4 z-40 flex h-12 items-center gap-2 rounded-full border border-primary-700 bg-primary-800 pl-4 pr-5 text-label text-white shadow-dialog transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:bottom-4',
          open && 'invisible',
        )}
      >
        <Sparkles aria-hidden="true" className="size-5 text-lime" />
        Ask BiteWise
      </button>

      {open ? <AssistantPanel assistant={assistant} /> : null}
    </>
  )
}
