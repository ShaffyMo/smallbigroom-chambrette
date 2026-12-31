import { AlertCircle, Loader2, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  deleteSavedSearch,
  fetchListings,
  fetchSavedSearches,
  markSavedSearchViewed,
} from '../lib/database.ts'
import { COPY, type Language } from '../lib/i18n.ts'
import { parseSearchQuery } from '../lib/search.ts'
import type { SavedSearch } from '../types/listing.ts'

interface SavedSearchesProps {
  lang: Language
  userId: string
  onOpen: () => void
}

type SearchWithCount = SavedSearch & { newCount: number }

async function countNewMatches(search: SavedSearch): Promise<number> {
  const { kind, filters } = parseSearchQuery(search.query)
  const matches = await fetchListings(kind, filters, [])
  const since = new Date(search.lastViewedAt).getTime()
  return matches.filter((item) => new Date(item.createdAt).getTime() > since).length
}

/** Saved searches, each with the number of ads posted since it was last opened. */
export function SavedSearches({ lang, userId, onOpen }: SavedSearchesProps) {
  const s = COPY[lang].search
  const [searches, setSearches] = useState<SearchWithCount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const rows = await fetchSavedSearches(userId)
        const counted = await Promise.all(
          rows.map(async (row) => ({ ...row, newCount: await countNewMatches(row) })),
        )
        if (!cancelled) setSearches(counted)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Load failed.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [userId])

  const handleRemove = async (id: string) => {
    setError(null)
    try {
      await deleteSavedSearch(id)
      setSearches((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.')
    }
  }

  const handleOpen = (id: string) => {
    // Only the "new" counter depends on this, so a failure is not shown
    markSavedSearchViewed(id).catch((err: unknown) =>
      console.warn('[Supabase] Unable to update saved search:', err),
    )
    onOpen()
  }

  if (loading) {
    return (
      <p className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-gorilla" />
        {COPY[lang].account.loading}
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-xs text-ink">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
          {error}
        </p>
      )}

      {!error && searches.length === 0 && (
        <div className="border border-rule-strong bg-surface px-6 py-14 text-center">
          <Search className="mx-auto h-7 w-7 text-gorilla" />
          <h3 className="mt-3 font-display text-lg font-bold text-ink">
            {s.savedEmptyTitle}
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
            {s.savedEmptyBody}
          </p>
        </div>
      )}

      {searches.map((search) => (
        <article
          key={search.id}
          className="flex flex-wrap items-center gap-3 border border-rule-strong bg-canvas p-4"
        >
          <div className="min-w-0 flex-1 basis-56">
            <h3 className="font-display text-base font-bold text-ink">{search.label}</h3>
            <p
              className={`mt-0.5 text-sm ${
                search.newCount > 0 ? 'font-semibold text-gorilla' : 'text-ink-muted'
              }`}
            >
              {search.newCount > 0 ? `${search.newCount} ${s.newMatches}` : s.noNew}
            </p>
          </div>
          <Link
            to={search.query ? `/search?${search.query}` : '/search'}
            onClick={() => handleOpen(search.id)}
            className="inline-flex h-10 items-center bg-gorilla px-4 text-sm font-semibold text-white hover:bg-gorilla-hover"
          >
            {s.open}
          </Link>
          <button
            type="button"
            onClick={() => void handleRemove(search.id)}
            aria-label={`${s.remove}: ${search.label}`}
            className="flex h-10 w-10 items-center justify-center border border-rule text-ink-muted hover:border-ink hover:text-ink"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </article>
      ))}
    </div>
  )
}
