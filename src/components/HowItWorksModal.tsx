import { Database, X } from 'lucide-react'
import { useEffect } from 'react'
import { COPY, type Language } from '../lib/i18n.ts'
import { isSupabaseConfigured } from '../lib/supabase.ts'

interface HowItWorksModalProps {
  lang: Language
  isOpen: boolean
  onClose: () => void
}

export function HowItWorksModal({
  lang,
  isOpen,
  onClose,
}: HowItWorksModalProps) {
  const t = COPY[lang].info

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
            {t.title}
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
                {t.step1Title}
              </p>
              <p className="mt-0.5">{t.step1Body}</p>
            </div>
            <div className="border-l-2 border-gorilla pl-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla">
                {t.step2Title}
              </p>
              <p className="mt-0.5">{t.step2Body}</p>
            </div>
            <div className="border-l-2 border-gorilla pl-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla">
                {t.step3Title}
              </p>
              <p className="mt-0.5">{t.step3Body}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 border border-rule-strong bg-surface p-4">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <div className="text-xs leading-relaxed text-ink-muted">
              <p className="font-semibold text-ink">
                {t.dataSource}{' '}
                {isSupabaseConfigured ? t.connected : t.needsConfig}
              </p>
              <p className="mt-1">
                <code>profiles</code> · <code>listings</code> ·{' '}
                <code>saved_listings</code> · <code>messages</code> ·{' '}
                <code>listing-images</code>
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 border border-gorilla bg-gorilla px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover"
            >
              {t.gotIt}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
