import { AlertCircle, Loader2, X } from 'lucide-react'
import { useState } from 'react'
import { COPY, type Language } from '../lib/i18n.ts'
import { supabase } from '../lib/supabase.ts'

interface NewPasswordModalProps {
  lang: Language
  /** The reset link has been checked and the member is signed in */
  isReady: boolean
  onClose: () => void
  onSaved: () => void
}

/** Shown when a member arrives from the link in a password reset email. */
export function NewPasswordModal({
  lang,
  isReady,
  onClose,
  onSaved,
}: NewPasswordModalProps) {
  const t = COPY[lang].auth
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setSaving(true)
    setError(null)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    onSaved()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-password-title"
    >
      <div className="animate-modal-in w-full max-w-md border-2 border-ink bg-canvas">
        <div className="flex items-center justify-between gap-3 px-6 pt-5">
          <h2
            id="new-password-title"
            className="font-display text-xl font-bold tracking-tight text-ink"
          >
            {t.newPasswordTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={COPY[lang].info.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center text-ink hover:bg-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-6">
          {error && (
            <p role="alert" className="flex items-start gap-2 text-sm text-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gorilla" />
              {error}
            </p>
          )}
          <div>
            <label
              htmlFor="new-password"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              {t.newPassword}
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPh}
              className="h-11 w-full border border-rule-strong bg-canvas px-3 text-base text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
            />
          </div>
          <button
            type="submit"
            disabled={saving || !isReady}
            className="inline-flex h-11 w-full items-center justify-center gap-2 bg-gorilla text-sm font-bold text-white hover:bg-gorilla-hover disabled:opacity-60"
          >
            {(saving || !isReady) && <Loader2 className="h-4 w-4 animate-spin" />}
            {t.savePassword}
          </button>
        </form>
      </div>
    </div>
  )
}
