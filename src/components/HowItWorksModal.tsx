import { X } from 'lucide-react'
import { useEffect } from 'react'
import { COPY, type Language } from '../lib/i18n.ts'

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

  const steps = [
    [t.step1Title, t.step1Body],
    [t.step2Title, t.step2Body],
    [t.step3Title, t.step3Body],
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div
        className="animate-modal-in max-h-[92vh] w-full max-w-lg overflow-y-auto border-2 border-ink bg-canvas"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-6 pt-5">
          <h2
            id="info-modal-title"
            className="font-display text-xl font-bold tracking-tight text-ink"
          >
            {t.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center text-ink hover:bg-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ol className="space-y-5 p-6">
          {steps.map(([title, body], index) => (
            <li key={title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center bg-gorilla font-display font-bold text-white"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="font-display font-bold text-ink">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
