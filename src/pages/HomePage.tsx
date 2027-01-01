import { ArrowRight, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import heroPhoto from '../assets/hero-hillside.webp'
import { ListingCard } from '../components/ListingCard.tsx'
import { CITIES } from '../data/mockListings.ts'
import { fetchListingIdByReference } from '../lib/database.ts'
import { COPY, type Language } from '../lib/i18n.ts'
import {
  buildSearchQuery,
  INITIAL_FILTERS,
  parseAdReference,
  type SearchMode,
} from '../lib/search.ts'
import type { Listing, ListingKind } from '../types/listing.ts'

interface HomePageProps {
  lang: Language
  counts: { available: number; wanted: number }
  latest: Listing[]
  /** Shown when the ads could not be loaded */
  notice: string | null
  savedIds: string[]
  onToggleSave: (id: string) => void
  onPost: (kind: ListingKind) => void
  onToast: (message: string) => void
}

function searchUrl(mode: SearchMode, searchQuery = '', city = 'All'): string {
  const query = buildSearchQuery(mode === 'rooms' ? 'available' : 'wanted', {
    ...INITIAL_FILTERS,
    buddyUpOnly: mode === 'buddy',
    searchQuery,
    city,
  })
  return query ? `/search?${query}` : '/search'
}

export function HomePage({
  lang,
  counts,
  latest,
  notice,
  savedIds,
  onToggleSave,
  onPost,
  onToast,
}: HomePageProps) {
  const navigate = useNavigate()
  const t = COPY[lang]
  const s = t.search
  const [mode, setMode] = useState<SearchMode>('rooms')
  const [text, setText] = useState('')
  const [city, setCity] = useState('All')

  const modes: Array<{ key: SearchMode; label: string; count?: number }> = [
    { key: 'rooms', label: s.modeRooms, count: counts.available },
    { key: 'wanted', label: s.modeWanted, count: counts.wanted },
    { key: 'buddy', label: s.modeBuddy },
  ]
  const hint = {
    rooms: s.modeRoomsHint,
    wanted: s.modeWantedHint,
    buddy: s.modeBuddyHint,
  }[mode]

  const goTo = (url: string) => {
    navigate(url)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const reference = parseAdReference(text)
    if (reference === null) {
      goTo(searchUrl(mode, text.trim(), city))
      return
    }
    // A database without ad numbers answers with an error: also "not found"
    const id = await fetchListingIdByReference(reference).catch(() => null)
    if (id) {
      goTo(`/property/${id}`)
    } else {
      onToast(s.refNotFound)
    }
  }

  const actions = [
    {
      title: s.offerTitle,
      body: s.offerBody,
      cta: s.offerCta,
      run: () => onPost('available'),
    },
    {
      title: s.wantTitle,
      body: s.wantBody,
      cta: s.wantCta,
      run: () => onPost('wanted'),
    },
    {
      title: s.buddyTitle,
      body: s.buddyBody,
      cta: s.buddyCta,
      run: () => goTo(searchUrl('buddy')),
    },
  ]

  return (
    <>
      <section className="relative isolate w-full overflow-hidden bg-gorilla-hover text-white">
        <img
          src={heroPhoto}
          alt=""
          width={1599}
          height={758}
          fetchPriority="high"
          className="absolute inset-x-0 top-0 -z-10 h-[114%] w-full max-w-none object-cover object-[37%_0%] lg:h-full lg:object-[50%_80%]"
        />
        {/* Keeps the white text readable: top to bottom on phones, left to right on desktop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-b from-ink/55 from-45% to-transparent to-80% lg:bg-linear-to-r lg:from-ink/60 lg:from-45% lg:to-transparent lg:to-85%"
        />
        <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-40 pt-8 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-14 lg:px-8 lg:py-14">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-4xl lg:text-[2.85rem]">
              {t.hero.headlineLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white">
              {t.hero.subtitle}
            </p>
          </div>

          <form
            role="search"
            onSubmit={(e) => void handleSearch(e)}
            className="border-2 border-ink bg-canvas text-ink shadow-[6px_6px_0px_#0a0a0a]"
          >
            <fieldset className="grid grid-cols-3 border-b-2 border-ink">
              <legend className="sr-only">{s.submit}</legend>
              {modes.map((item, index) => (
                <label
                  key={item.key}
                  className={`flex min-h-14 cursor-pointer flex-col items-center justify-center px-1.5 py-2 text-center text-xs font-bold leading-tight has-focus-visible:ring-2 has-focus-visible:ring-inset has-focus-visible:ring-ink sm:text-sm ${
                    index > 0 ? 'border-l border-ink' : ''
                  } ${mode === item.key ? 'bg-gorilla text-white' : 'hover:bg-gorilla-tint'}`}
                >
                  <input
                    type="radio"
                    name="search-mode"
                    checked={mode === item.key}
                    onChange={() => setMode(item.key)}
                    className="sr-only"
                  />
                  {item.label}
                  {item.count !== undefined && (
                    <span className="font-mono text-[11px] font-medium">
                      {item.count}
                    </span>
                  )}
                </label>
              ))}
            </fieldset>

            <div className="space-y-3 p-5 sm:p-6">
              <label
                htmlFor="home-search"
                className="block font-display text-lg font-bold"
              >
                {mode === 'wanted' ? s.whereWanted : s.where}
              </label>
              <input
                id="home-search"
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={s.wherePh}
                className="h-12 w-full border border-rule-strong bg-canvas px-3.5 text-base placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <select
                  aria-label={t.filters.cityLabel}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-12 min-w-0 border border-rule-strong bg-canvas px-3 text-base focus:outline-none focus:ring-2 focus:ring-gorilla sm:flex-1"
                >
                  <option value="All">{s.anyArea}</option>
                  {CITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 bg-gorilla px-7 text-base font-bold text-white hover:bg-gorilla-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                >
                  <Search className="h-4 w-4" />
                  {s.submit}
                </button>
              </div>
              <p className="text-sm text-ink-muted">{hint}</p>
            </div>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {notice && (
          <p className="border border-ink bg-surface px-4 py-3 text-sm text-ink">
            {notice}
          </p>
        )}

        {latest.length > 0 && (
          <section>
            <div className="mb-5 flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl font-bold tracking-tight">
                {s.latestRooms}
              </h2>
              <Link
                to="/search"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-gorilla hover:underline"
              >
                {s.seeAll}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {latest.map((listing) => (
                <ListingCard
                  key={listing.id}
                  lang={lang}
                  listing={listing}
                  isSaved={savedIds.includes(listing.id)}
                  onToggleSave={onToggleSave}
                  onSelect={(item) => navigate(`/property/${item.id}`)}
                />
              ))}
            </div>
          </section>
        )}

        <section className="grid border-2 border-ink md:grid-cols-3">
          {actions.map((action, index) => (
            <div
              key={action.cta}
              className={`flex flex-col items-start p-6 ${
                index > 0 ? 'border-t-2 border-ink md:border-l-2 md:border-t-0' : ''
              }`}
            >
              <h2 className="font-display text-xl font-bold tracking-tight">
                {action.title}
              </h2>
              <p className="mb-5 mt-2 text-sm leading-relaxed text-ink-muted">
                {action.body}
              </p>
              <button
                type="button"
                onClick={action.run}
                className="mt-auto h-11 bg-ink px-5 text-sm font-bold text-white hover:bg-gorilla focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla focus-visible:ring-offset-2"
              >
                {action.cta}
              </button>
            </div>
          ))}
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl font-bold tracking-tight">
            {s.browseByCity}
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {CITIES.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => goTo(searchUrl('rooms', '', item))}
                  className="h-10 border border-rule-strong bg-canvas px-4 text-sm font-medium hover:border-gorilla hover:bg-gorilla-tint"
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
