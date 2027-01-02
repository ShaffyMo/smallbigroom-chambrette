import { Bookmark, LogIn, Plus, ShieldCheck, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { COPY, type Language } from '../lib/i18n.ts'
import type { UserProfile } from '../types/listing.ts'

interface NavbarProps {
  lang: Language
  onChangeLang: (lang: Language) => void
  userEmail: string | null
  profile: UserProfile | null
  savedCount: number
  savedOnly: boolean
  unreadCount: number
  isAdmin: boolean
  /** Ads and photos an admin still has to check */
  reviewCount: number
  onToggleSavedOnly: () => void
  onOpenAccountDrawer: () => void
  onOpenPostModal: () => void
  onOpenAuthModal: () => void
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
  isAdmin,
  reviewCount,
  onToggleSavedOnly,
  onOpenAccountDrawer,
  onOpenPostModal,
  onOpenAuthModal,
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
          <img src="/logo-mark.svg" alt="" className="h-7 w-auto shrink-0 sm:h-9" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-sm font-bold tracking-tight text-ink sm:text-lg">
              smallbigroom
            </span>
            <span className="text-xs font-medium text-ink-muted">
              chambrette.com
            </span>
          </span>
        </button>

        {/* Right actions */}
        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary">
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
              className={`px-2 text-xs font-bold transition-colors ${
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
              className={`border-l border-rule-strong px-2 text-xs font-bold transition-colors ${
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
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            title={t.saved}
            className={`hidden h-9 items-center gap-1.5 border px-2 text-sm md:inline-flex font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 sm:px-2.5 ${
              savedOnly
                ? 'border-ink bg-ink text-white'
                : 'border-rule bg-canvas text-ink hover:border-ink'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
            <span>{t.saved}</span>
            {savedCount > 0 && <span>{savedCount}</span>}
          </button>

          {isAdmin && (
            <Link
              to="/admin"
              className="hidden h-9 items-center gap-1.5 border border-ink bg-canvas px-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gorilla-tint md:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {COPY[lang].review.adminLink}
              {reviewCount > 0 && (
                <span className="bg-gorilla px-1.5 text-xs text-white">{reviewCount}</span>
              )}
            </Link>
          )}

          {isSignedIn ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAccountDrawer}
                title={displayName}
                className="hidden h-9 items-center gap-1.5 border border-gorilla md:inline-flex bg-gorilla-tint px-2.5 text-sm font-bold text-gorilla-plum transition-colors hover:bg-gorilla hover:text-white"
              >
                <User className="h-3.5 w-3.5" />
                <span>{t.myAccount}</span>
                {unreadCount > 0 && (
                  <span className="bg-gorilla px-1.5 text-xs text-white">
                    <span aria-hidden="true">{unreadCount}</span>
                    <span className="sr-only">
                      {unreadCount} {COPY[lang].messages.unread}
                    </span>
                  </span>
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="hidden h-9 items-center gap-1.5 border border-rule-strong bg-canvas px-2.5 md:inline-flex text-sm font-semibold text-ink transition-colors hover:border-gorilla hover:bg-gorilla-tint"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t.signIn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPostModal}
            className="hidden h-9 items-center gap-1.5 border border-ink bg-ink px-2.5 text-sm font-semibold text-white transition-colors hover:border-gorilla hover:bg-gorilla focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla focus-visible:ring-offset-2 md:inline-flex md:px-3.5"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            {t.post}
          </button>
        </nav>
      </div>
    </header>
  )
}
