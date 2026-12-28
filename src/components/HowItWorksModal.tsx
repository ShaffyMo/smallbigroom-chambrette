import { Database, X } from 'lucide-react'
import { useEffect } from 'react'
import { isSupabaseConfigured } from '../lib/supabase.ts'

interface HowItWorksModalProps {
  isOpen: boolean
  onClose: () => void
}

export function HowItWorksModal({ isOpen, onClose }: HowItWorksModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div
        className="animate-modal-in w-full max-w-lg border-2 border-ink bg-canvas shadow-[8px_8px_0px_#0a0a0a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-rule-strong px-6 py-4">
          <h2
            id="info-modal-title"
            className="font-display text-lg font-bold tracking-tight text-ink"
          >
            How smallbigroom-chambrette works
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center border border-rule-strong text-ink hover:bg-ink hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-sm leading-relaxed text-ink">
          <div className="grid grid-cols-1 gap-3">
            <div className="border-l-2 border-gorilla pl-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla">
                01 / Switch modes
              </p>
              <p className="mt-0.5">
                Toggle between <strong>Properties Available</strong> (rooms, studios,
                apartments, houses, lodges, offices) and{' '}
                <strong>Looking for a Place</strong> (verified seeker profiles).
              </p>
            </div>
            <div className="border-l-2 border-gorilla pl-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla">
                02 / Filter across Rwanda
              </p>
              <p className="mt-0.5">
                Narrow by Rwandan district, property type, monthly or nightly RWF
                budget, furnished status, and bills-included terms.
              </p>
            </div>
            <div className="border-l-2 border-gorilla pl-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla">
                03 / Connect directly
              </p>
              <p className="mt-0.5">
                Call, message on WhatsApp, or send an in-app note with zero broker
                clutter. Bookmark favorites across sessions.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 border border-rule-strong bg-surface p-4">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <div className="text-xs leading-relaxed text-ink-muted">
              <p className="font-semibold text-ink">
                Data source:{' '}
                {isSupabaseConfigured
                  ? 'Live Supabase tables connected'
                  : 'Configuration needed in .env.local'}
              </p>
              <p className="mt-1">
                Wired to <code>profiles</code>, <code>listings</code>,{' '}
                <code>saved_listings</code>, and <code>messages</code> via{' '}
                <code>src/lib/supabase.ts</code>. See{' '}
                <code>supabase/schema.sql</code> for table definitions and RLS
                policies.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 border border-gorilla bg-gorilla px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
