import { AlertCircle, Check, Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { upsertProfile } from '../lib/database.ts'
import { COPY, type Language } from '../lib/i18n.ts'
import { supabase, supabaseConfigError } from '../lib/supabase.ts'

export type AuthMode = 'signin' | 'signup' | 'forgot'

interface AuthModalProps {
  lang: Language
  isOpen: boolean
  initialMode: AuthMode
  reason?: string | null
  onClose: () => void
  onAuthenticated: () => void
}

export function AuthModal({
  lang,
  isOpen,
  initialMode,
  reason,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const t = COPY[lang].auth
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('+250 ')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmationNote, setConfirmationNote] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setConfirmationNote(null)

    if (!supabase) {
      setError(
        supabaseConfigError ?? 'Supabase is not configured yet. Check .env.local.',
      )
      return
    }

    setLoading(true)
    try {
      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
        )
        if (resetError) {
          setError(resetError.message)
          return
        }
        setConfirmationNote(t.resetSent)
      } else if (mode === 'signin') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) {
          setError(signInError.message)
          return
        }
        onAuthenticated()
        onClose()
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        })
        if (signUpError) {
          setError(signUpError.message)
          return
        }

        if (data.user && data.session) {
          await upsertProfile({
            id: data.user.id,
            fullName: fullName.trim(),
            phone: phone.trim(),
          })
          onAuthenticated()
          onClose()
        } else {
          setConfirmationNote(t.confirmSent)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="animate-modal-in w-full max-w-md border-2 border-ink bg-canvas shadow-[8px_8px_0px_#0a0a0a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-rule-strong bg-gorilla-plum px-6 py-4 text-white">
          <div>
            <h2
              id="auth-modal-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight"
            >
              {mode === 'forgot'
                ? t.resetTitle
                : mode === 'signin'
                  ? t.signIn
                  : t.createAccount}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center border border-white/60 text-white hover:bg-white hover:text-gorilla-plum"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {reason && (
            <p className="mb-4 border-l-2 border-gorilla bg-gorilla-tint px-3 py-2 text-xs font-medium text-ink">
              {reason}
            </p>
          )}

          <div
            className={`mb-5 grid-cols-2 border border-ink ${mode === 'forgot' ? 'hidden' : 'grid'}`}
          >
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setError(null)
                setConfirmationNote(null)
              }}
              className={`h-10 text-sm font-bold transition-colors ${
                mode === 'signin'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError(null)
                setConfirmationNote(null)
              }}
              className={`h-10 border-l border-ink text-sm font-bold transition-colors ${
                mode === 'signup'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              {t.signUp}
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-xs text-ink">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
              <span>{error}</span>
            </div>
          )}

          {confirmationNote ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 border border-gorilla bg-gorilla-tint px-3.5 py-3 text-xs leading-relaxed text-ink">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gorilla" />
                <span>{confirmationNote}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-full border border-ink bg-ink text-sm font-bold text-white hover:bg-gorilla"
              >
                {t.done}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'forgot' && <p className="text-sm text-ink-muted">{t.resetIntro}</p>}
              {mode === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block text-sm font-semibold text-ink"
                    >
                      {t.fullName} *
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aline Mukamana"
                      className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="mb-1 block text-sm font-semibold text-ink"
                    >
                      {t.phone} *
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+250 788 123 456"
                      className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-sm font-semibold text-ink"
                >
                  {t.email} *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1 block text-sm font-semibold text-ink"
                  >
                    {t.password} *
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passwordPh}
                    className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                  />
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot')
                        setError(null)
                      }}
                      className="mt-1 min-h-8 text-sm font-semibold text-gorilla underline underline-offset-4"
                    >
                      {t.forgot}
                    </button>
              )}
              </div>
              )}

              {mode === 'signup' && (
                <p className="text-sm text-ink-muted">
                  {t.agree}{' '}
                  <a
                    href="/terms"
                    target="_blank"
                    className="text-gorilla underline underline-offset-4"
                  >
                    {COPY[lang].footer.terms}
                  </a>{' '}
                  {t.and}{' '}
                  <a
                    href="/privacy"
                    target="_blank"
                    className="text-gorilla underline underline-offset-4"
                  >
                    {COPY[lang].footer.privacy}
                  </a>
                  .
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 border border-gorilla bg-gorilla text-sm font-bold text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {mode === 'forgot'
                  ? t.sendReset
                  : mode === 'signin'
                    ? t.signIn
                    : t.createAccount}
              </button>
              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setError(null)
                  }}
                  className="min-h-10 w-full text-sm font-semibold text-gorilla underline underline-offset-4"
                >
                  {t.backToSignIn}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
