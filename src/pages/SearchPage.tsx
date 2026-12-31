import {
  AlertCircle,
  BellPlus,
  Bookmark,
  Database,
  Home,
  List,
  LogIn,
  Map as MapIcon,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { FilterBar } from '../components/FilterBar.tsx'
import { ListingRow } from '../components/ListingRow.tsx'
import { COPY, type Language } from '../lib/i18n.ts'
import { getSearchMode, hasActiveFilters, type SearchMode } from '../lib/search.ts'
import { isSupabaseConfigured, supabaseConfigError } from '../lib/supabase.ts'
import type {
  FilterState,
  Listing,
  ListingKind,
  SortOption,
} from '../types/listing.ts'

// The map library is large, so it only loads when someone opens the map
const ResultsMap = lazy(() => import('../components/ResultsMap.tsx'))

type ResultsView = 'list' | 'map'
const VIEW_STORAGE_KEY = 'smallbigroom-chambrette:results-view'

function loadView(): ResultsView {
  try {
    return window.sessionStorage.getItem(VIEW_STORAGE_KEY) === 'map' ? 'map' : 'list'
  } catch {
    return 'list'
  }
}

interface SearchPageProps {
  lang: Language
  kind: ListingKind
  filters: FilterState
  listings: Listing[]
  isLoading: boolean
  loadError: string | null
  isSignedIn: boolean
  savedIds: string[]
  /** Address of this search, including the query string */
  url: string
  onChangeMode: (mode: SearchMode) => void
  onChangeFilters: (patch: Partial<FilterState>) => void
  onReset: () => void
  onRetry: () => void
  onToggleSave: (id: string) => void
  onSaveSearch: () => void
  onPost: () => void
  onSignIn: () => void
  onOpenInfo: () => void
}

const PRIMARY =
  'inline-flex h-11 items-center gap-2 bg-gorilla px-5 text-sm font-bold text-white hover:bg-gorilla-hover'
const SECONDARY =
  'inline-flex h-11 items-center gap-2 border border-ink bg-canvas px-5 text-sm font-bold text-ink hover:bg-surface-hover'

function StatePanel({
  icon,
  title,
  body,
  children,
}: {
  icon: ReactNode
  title: string
  body: string | null
  children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center border border-rule-strong bg-surface px-6 py-14 text-center">
      <span className="text-gorilla">{icon}</span>
      <h2 className="mt-3 max-w-xl font-display text-2xl font-bold tracking-tight">
        {title}
      </h2>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  )
}

export function SearchPage({
  lang,
  kind,
  filters,
  listings,
  isLoading,
  loadError,
  isSignedIn,
  savedIds,
  url,
  onChangeMode,
  onChangeFilters,
  onReset,
  onRetry,
  onToggleSave,
  onSaveSearch,
  onPost,
  onSignIn,
  onOpenInfo,
}: SearchPageProps) {
  const copy = COPY[lang]
  const t = copy.states
  const s = copy.search
  const f = copy.filters
  const mode = getSearchMode(kind, filters)
  const isRoom = kind === 'available'
  const filtered = hasActiveFilters(filters)
  const needsSignIn = filters.savedOnly && !isSignedIn
  const [view, setView] = useState<ResultsView>(loadView)

  const handleChangeView = (next: ResultsView) => {
    setView(next)
    try {
      window.sessionStorage.setItem(VIEW_STORAGE_KEY, next)
    } catch {
      // The choice is only a convenience
    }
  }

  const modes: Array<[SearchMode, string]> = [
    ['rooms', s.modeRooms],
    ['wanted', s.modeWanted],
    ['buddy', s.modeBuddy],
  ]
  const hint = {
    rooms: s.modeRoomsHint,
    wanted: s.modeWantedHint,
    buddy: s.modeBuddyHint,
  }[mode]

  let body: ReactNode
  if (!isSupabaseConfigured) {
    body = (
      <StatePanel
        icon={<Database className="h-8 w-8" />}
        title={t.configTitle}
        body={supabaseConfigError}
      >
        <button type="button" onClick={onOpenInfo} className={PRIMARY}>
          {t.configCta}
        </button>
      </StatePanel>
    )
  } else if (needsSignIn) {
    body = (
      <StatePanel
        icon={<Bookmark className="h-8 w-8" />}
        title={t.savedSignInTitle}
        body={t.savedSignInBody}
      >
        <button type="button" onClick={onSignIn} className={PRIMARY}>
          <LogIn className="h-4 w-4" />
          {copy.nav.signIn}
        </button>
        <button
          type="button"
          onClick={() => onChangeFilters({ savedOnly: false })}
          className={SECONDARY}
        >
          {t.browseAll}
        </button>
      </StatePanel>
    )
  } else if (loadError) {
    body = (
      <StatePanel
        icon={<AlertCircle className="h-8 w-8" />}
        title={t.errorTitle}
        body={loadError}
      >
        <button type="button" onClick={onRetry} className={PRIMARY}>
          <RefreshCw className="h-4 w-4" />
          {t.retry}
        </button>
      </StatePanel>
    )
  } else if (isLoading) {
    body = (
      <div className="space-y-4">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="flex h-52 animate-pulse border border-rule bg-canvas"
          >
            <div className="hidden w-60 bg-surface sm:block" />
            <div className="flex-1 space-y-3 p-5">
              <div className="h-5 w-1/3 bg-surface" />
              <div className="h-5 w-2/3 bg-surface" />
              <div className="h-4 w-full bg-surface" />
            </div>
          </div>
        ))}
      </div>
    )
  } else if (listings.length === 0) {
    const noMatch = filtered || mode === 'buddy'
    body = (
      <StatePanel
        icon={<Home className="h-8 w-8" />}
        title={
          isRoom
            ? noMatch
              ? t.emptyFilteredAvailable
              : t.emptyLiveAvailable
            : noMatch
              ? t.emptyFilteredWanted
              : t.emptyLiveWanted
        }
        body={filtered ? t.emptyFilteredBody : hint}
      >
        {filtered && (
          <button type="button" onClick={onReset} className={SECONDARY}>
            <RotateCcw className="h-4 w-4" />
            {t.clearAllFilters}
          </button>
        )}
        <button type="button" onClick={onPost} className={PRIMARY}>
          <Plus className="h-4 w-4" />
          {isRoom ? t.postPropertyBtn : t.postProfileBtn}
        </button>
      </StatePanel>
    )
  } else {
    const renderRows = (rows: Listing[]) => (
      <div className="space-y-4">
        {rows.map((listing) => (
          <ListingRow
            key={listing.id}
            lang={lang}
            listing={listing}
            isSaved={savedIds.includes(listing.id)}
            from={url}
            onToggleSave={onToggleSave}
          />
        ))}
      </div>
    )
    body =
      view === 'map' ? (
        <Suspense fallback={<div className="h-[28rem] animate-pulse bg-surface" />}>
          <ResultsMap lang={lang} listings={listings} renderRows={renderRows} />
        </Suspense>
      ) : (
        renderRows(listings)
      )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div
        role="group"
        aria-label={s.submit}
        className="grid grid-cols-3 border-2 border-ink sm:inline-grid"
      >
        {modes.map(([key, label], index) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            onClick={() => onChangeMode(key)}
            className={`min-h-12 px-2 py-2 text-xs font-bold leading-tight sm:px-7 sm:text-sm ${
              index > 0 ? 'border-l border-ink' : ''
            } ${mode === key ? 'bg-gorilla text-white' : 'bg-canvas hover:bg-gorilla-tint'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-muted">{hint}</p>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
        <FilterBar
          lang={lang}
          kind={kind}
          filters={filters}
          onChange={onChangeFilters}
          onReset={onReset}
        />

        <section aria-busy={isLoading}>
          {filters.savedOnly && isSignedIn && (
            <div className="mb-4 flex items-center justify-between gap-3 border border-ink bg-gorilla-tint px-4 py-3 text-sm">
              <span className="font-semibold">{copy.footer.savedListings}</span>
              <button
                type="button"
                onClick={() => onChangeFilters({ savedOnly: false })}
                className="font-semibold text-gorilla underline underline-offset-4"
              >
                {t.showAll}
              </button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1
              aria-live="polite"
              className="font-display text-xl font-bold tracking-tight"
            >
              {isLoading && !needsSignIn
                ? copy.account.loading
                : `${listings.length} ${listings.length === 1 ? s.result : s.results}`}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleChangeView(view === 'map' ? 'list' : 'map')}
                className="inline-flex h-10 items-center gap-2 border border-ink bg-canvas px-3.5 text-sm font-semibold hover:bg-gorilla-tint"
              >
                {view === 'map' ? (
                  <List className="h-4 w-4" />
                ) : (
                  <MapIcon className="h-4 w-4" />
                )}
                {view === 'map' ? s.showList : s.showMap}
              </button>
              {!filters.savedOnly && (
                <button
                  type="button"
                  onClick={onSaveSearch}
                  className="inline-flex h-10 items-center gap-2 border border-gorilla bg-canvas px-3.5 text-sm font-semibold text-gorilla hover:bg-gorilla-tint"
                >
                  <BellPlus className="h-4 w-4" />
                  {s.save}
                </button>
              )}
              <select
                aria-label={f.sortLabel}
                value={filters.sortBy}
                onChange={(e) =>
                  onChangeFilters({ sortBy: e.target.value as SortOption })
                }
                className="h-10 border border-rule-strong bg-canvas px-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gorilla"
              >
                <option value="newest">{f.sortNewest}</option>
                <option value="price-asc">{f.sortPriceAsc}</option>
                <option value="price-desc">{f.sortPriceDesc}</option>
                <option value="available">{f.sortAvailable}</option>
              </select>
            </div>
          </div>

          {body}
        </section>
      </div>
    </div>
  )
}
