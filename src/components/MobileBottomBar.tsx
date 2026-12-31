import { Bookmark, Compass, Plus, User } from 'lucide-react'
import { COPY, type Language } from '../lib/i18n.ts'

interface MobileBottomBarProps {
  lang: Language
  isBrowsing: boolean
  savedOnly: boolean
  savedCount: number
  isSignedIn: boolean
  unreadCount: number
  onBrowse: () => void
  onSaved: () => void
  onPost: () => void
  onAccount: () => void
}

export function MobileBottomBar({
  lang,
  isBrowsing,
  savedOnly,
  savedCount,
  isSignedIn,
  unreadCount,
  onBrowse,
  onSaved,
  onPost,
  onAccount,
}: MobileBottomBarProps) {
  const t = COPY[lang].mobileNav
  const browseActive = isBrowsing && !savedOnly
  const savedActive = isBrowsing && savedOnly

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-canvas pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_0_#0a0a0a]/5 md:hidden"
    >
      <div className="grid h-16 grid-cols-4">
        <button
          type="button"
          onClick={onBrowse}
          aria-current={browseActive ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
            browseActive
              ? 'bg-gorilla-tint text-gorilla-hover'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Compass className="h-4.5 w-4.5" />
          <span>{t.browse}</span>
        </button>

        <button
          type="button"
          onClick={onSaved}
          aria-pressed={savedActive}
          className={`relative flex flex-col items-center justify-center gap-1 border-l border-rule font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
            savedActive
              ? 'bg-gorilla-tint text-gorilla-hover'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <span className="relative inline-flex">
            <Bookmark
              className={`h-4.5 w-4.5 ${savedActive ? 'fill-current' : ''}`}
            />
            {savedCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-gorilla px-1 font-mono text-[9px] font-bold leading-none text-white">
                {savedCount}
              </span>
            )}
          </span>
          <span>{t.saved}</span>
        </button>

        <button
          type="button"
          onClick={onPost}
          className="flex flex-col items-center justify-center gap-1 border-x border-ink bg-gorilla font-mono text-[10px] font-bold uppercase tracking-wider text-white transition-colors active:bg-gorilla-hover"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
          <span>{t.post}</span>
        </button>

        <button
          type="button"
          onClick={onAccount}
          className={`flex flex-col items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
            isSignedIn
              ? 'text-gorilla-plum hover:bg-gorilla-tint'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <span className="relative inline-flex">
            <User className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-gorilla px-1 font-mono text-[9px] font-bold leading-none text-white">
                <span aria-hidden="true">{unreadCount}</span>
                <span className="sr-only">
                  {unreadCount} {COPY[lang].messages.unread}
                </span>
              </span>
            )}
          </span>
          <span>{t.account}</span>
        </button>
      </div>
    </nav>
  )
}
