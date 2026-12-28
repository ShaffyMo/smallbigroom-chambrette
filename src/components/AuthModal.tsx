import { AlertCircle, Check, Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { upsertProfile } from '../lib/database.ts'
import { supabase, supabaseConfigError } from '../lib/supabase.ts'

type AuthMode = 'signin' | 'signup'

interface AuthModalProps {
  isOpen: boolean
  reason?: string | null
  onClose: () => void
  onAuthenticated: () => void
}

export function AuthModal({
  isOpen,
  reason,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('+250 788 ')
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
      if (mode === 'signin') {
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
          setConfirmationNote(
            'Account created! Check your email inbox to confirm your address before signing in.',
          )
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
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
              smallbigroom-chambrette.com
            </p>
            <h2
              id="auth-modal-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight"
            >
              {mode === 'signin' ? 'Sign in' : 'Create account'}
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

          {/* Mode toggle */}
          <div className="mb-5 grid grid-cols-2 border border-ink">
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setError(null)
                setConfirmationNote(null)
              }}
              className={`h-10 text-xs font-bold uppercase tracking-wider transition-colors ${
                mode === 'signin'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError(null)
                setConfirmationNote(null)
              }}
              className={`h-10 border-l border-ink text-xs font-bold uppercase tracking-wider transition-colors ${
                mode === 'signup'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              Sign up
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
                className="h-10 w-full border border-ink bg-ink text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      Full name *
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aline Mukamana"
                      className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+250 788 123 456"
                      className="h-10 w-full border border-rule-strong bg-canvas px-3 font-mono text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                >
                  Email *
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

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                >
                  Password *
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 border border-gorilla bg-gorilla text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {mode === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
