import { Bookmark, LogIn, LogOut, Plus, User } from 'lucide-react'
import { COPY, type Language } from '../lib/i18n.ts'
import { isSupabaseConfigured } from '../lib/supabase.ts'
import type { UserProfile } from '../types/listing.ts'

interface NavbarProps {
  lang: Language
  onChangeLang: (lang: Language) => void
  userEmail: string | null
  profile: UserProfile | null
  savedCount: number
  savedOnly: boolean
  unreadCount: number
  onToggleSavedOnly: () => void
  onOpenAccountDrawer: () => void
  onOpenPostModal: () => void
  onOpenAuthModal: () => void
  onSignOut: () => void
  onOpenInfoModal: () => void
  onResetHome: () => void
}

export function Navbar({
  lang,
  onChangeLang,
  userEmail,
  profile,
  savedCount,
  savedOnly,
  unreadCount,
  onToggleSavedOnly,
  onOpenAccountDrawer,
  onOpenPostModal,
  onOpenAuthModal,
  onSignOut,
  onOpenInfoModal,
  onResetHome,
}: NavbarProps) {
  const t = COPY[lang].nav
  const isSignedIn = Boolean(userEmail)
  const displayName = profile?.fullName || userEmail || t.myAccount

  return (
    <header className="sticky top-0 z-40 border-b border-rule-strong bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={onResetHome}
          className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 sm:gap-3"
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
            <span className="font-display text-sm font-bold tracking-tight text-ink sm:text-lg">
              smallbigroom
            </span>
            <span className="font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-ink-muted sm:text-[10px]">
              chambrette.com
            </span>
          </span>
        </button>

        {/* Right actions */}
        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary">
          <span
            className="hidden items-center gap-1.5 border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted xl:inline-flex"
            title={
              isSupabaseConfigured ? t.liveDb : t.configNeeded
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSupabaseConfigured ? 'bg-verified' : 'bg-gorilla'
              }`}
            />
            {isSupabaseConfigured ? t.liveDb : t.configNeeded}
          </span>

          {/* Compact sharp EN | FR switch */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex h-9 items-stretch border border-rule-strong bg-canvas"
          >
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                lang === 'en'
                  ? 'bg-gorilla text-white'
                  : 'text-ink hover:bg-gorilla-tint'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              aria-pressed={lang === 'fr'}
              className={`border-l border-rule-strong px-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                lang === 'fr'
                  ? 'bg-gorilla text-white'
                  : 'text-ink hover:bg-gorilla-tint'
              }`}
            >
              FR
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenInfoModal}
            className="hidden px-2 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted transition-colors hover:text-ink lg:inline-flex"
          >
            {t.howItWorks}
          </button>

          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            title={t.saved}
            className={`inline-flex h-9 items-center gap-1.5 border px-2 text-xs font-semibold uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 sm:px-2.5 ${
              savedOnly
                ? 'border-ink bg-ink text-white'
                : 'border-rule bg-canvas text-ink hover:border-ink'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
            <span className="hidden md:inline">{t.saved}</span>
            <span className="font-mono text-[11px] opacity-80">{savedCount}</span>
          </button>

          {isSignedIn ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAccountDrawer}
                title={displayName}
                className="inline-flex h-9 items-center gap-1.5 border border-gorilla bg-gorilla-tint px-2.5 text-xs font-bold uppercase tracking-wider text-gorilla-plum transition-colors hover:bg-gorilla hover:text-white"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.myAccount}</span>
                {unreadCount > 0 && (
                  <span className="hidden bg-gorilla px-1.5 font-mono text-[11px] text-white sm:inline">
                    <span aria-hidden="true">{unreadCount}</span>
                    <span className="sr-only">
                      {unreadCount} {COPY[lang].messages.unread}
                    </span>
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title={t.signOut}
                aria-label={t.signOut}
                className="inline-flex h-9 w-9 items-center justify-center border border-rule bg-canvas text-ink transition-colors hover:border-ink hover:bg-surface"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="inline-flex h-9 items-center gap-1.5 border border-rule-strong bg-canvas px-2.5 text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-gorilla hover:bg-gorilla-tint"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.signIn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPostModal}
            className="hidden h-9 items-center gap-1.5 border border-ink bg-ink px-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla hover:bg-gorilla focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla focus-visible:ring-offset-2 sm:inline-flex sm:px-3.5"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">{t.postShort}</span>
            <span className="hidden xl:inline">{t.postLong}</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
