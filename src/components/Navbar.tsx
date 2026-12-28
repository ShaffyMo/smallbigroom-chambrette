import { Bookmark, LogIn, LogOut, Plus } from 'lucide-react'
import { isSupabaseConfigured } from '../lib/supabase.ts'
import type { UserProfile } from '../types/listing.ts'
import { getInitials } from '../utils/format.ts'

interface NavbarProps {
  userEmail: string | null
  profile: UserProfile | null
  savedCount: number
  savedOnly: boolean
  onToggleSavedOnly: () => void
  onOpenPostModal: () => void
  onOpenAuthModal: () => void
  onSignOut: () => void
  onOpenInfoModal: () => void
  onResetHome: () => void
}

export function Navbar({
  userEmail,
  profile,
  savedCount,
  savedOnly,
  onToggleSavedOnly,
  onOpenPostModal,
  onOpenAuthModal,
  onSignOut,
  onOpenInfoModal,
  onResetHome,
}: NavbarProps) {
  const isSignedIn = Boolean(userEmail)
  const displayName = profile?.fullName || userEmail || 'Account'

  return (
    <header className="sticky top-0 z-40 border-b border-rule-strong bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={onResetHome}
          className="group flex shrink-0 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
          aria-label="smallbigroom-chambrette home"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-stretch border-2 border-ink bg-canvas"
            aria-hidden="true"
          >
            <span className="w-1/3 border-r-2 border-ink bg-ink transition-colors group-hover:bg-gorilla" />
            <span className="flex w-2/3 flex-col justify-end p-0.5">
              <span className="h-1 w-full bg-ink" />
            </span>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
              smallbigroom
            </span>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-ink-muted">
              chambrette.com
            </span>
          </span>
        </button>

        {/* Right actions */}
        <nav className="flex items-center gap-2 sm:gap-2.5" aria-label="Primary">
          <span
            className="hidden items-center gap-1.5 border border-rule px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-ink-muted xl:inline-flex"
            title={
              isSupabaseConfigured
                ? 'Connected to Supabase'
                : 'Supabase configuration needed in .env.local'
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSupabaseConfigured ? 'bg-verified' : 'bg-gorilla'
              }`}
            />
            {isSupabaseConfigured ? 'Live DB' : 'Config needed'}
          </span>

          <button
            type="button"
            onClick={onOpenInfoModal}
            className="hidden px-2 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted transition-colors hover:text-ink lg:inline-flex"
          >
            How it works
          </button>

          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            className={`inline-flex h-9 items-center gap-1.5 border px-2.5 text-xs font-semibold uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 sm:px-3 ${
              savedOnly
                ? 'border-ink bg-ink text-white'
                : 'border-rule bg-canvas text-ink hover:border-ink'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">Saved</span>
            <span className="font-mono text-[11px] opacity-80">{savedCount}</span>
          </button>

          {isSignedIn ? (
            <div className="flex items-center gap-1.5">
              <span
                className="hidden h-9 items-center gap-2 border border-rule bg-gorilla-tint px-2.5 text-xs font-semibold text-gorilla-plum md:inline-flex"
                title={displayName}
              >
                <span className="flex h-5 w-5 items-center justify-center bg-gorilla-plum font-mono text-[10px] font-bold text-white">
                  {getInitials(displayName)}
                </span>
                <span className="max-w-[110px] truncate">{displayName}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center border border-rule bg-canvas text-ink transition-colors hover:border-ink hover:bg-surface"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="inline-flex h-9 items-center gap-1.5 border border-rule-strong bg-canvas px-3 text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-gorilla hover:bg-gorilla-tint"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign in</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPostModal}
            className="inline-flex h-9 items-center gap-1.5 border border-ink bg-ink px-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla hover:bg-gorilla focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla focus-visible:ring-offset-2 sm:px-4"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>
              Post <span className="hidden sm:inline">Property / Profile</span>
            </span>
          </button>
        </nav>
      </div>
    </header>
  )
}
