import type { User } from '@supabase/supabase-js'
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Check,
  Database,
  LogIn,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthModal } from './components/AuthModal.tsx'
import { FilterBar } from './components/FilterBar.tsx'
import { HowItWorksModal } from './components/HowItWorksModal.tsx'
import { ListingCard } from './components/ListingCard.tsx'
import { ListingDetailModal } from './components/ListingDetailModal.tsx'
import { Navbar } from './components/Navbar.tsx'
import { PostListingModal } from './components/PostListingModal.tsx'
import { MAX_PRICE_LIMIT } from './data/mockListings.ts'
import {
  fetchListingCounts,
  fetchListings,
  fetchProfile,
  fetchSavedListingIds,
  insertListing,
  saveListing,
  unsaveListing,
} from './lib/database.ts'
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
} from './lib/supabase.ts'
import type {
  FilterState,
  Listing,
  ListingKind,
  NewListingInput,
  UserProfile,
} from './types/listing.ts'

const INITIAL_FILTERS: FilterState = {
  city: 'All',
  propertyType: 'All',
  maxPrice: MAX_PRICE_LIMIT,
  furnishedOnly: false,
  billsIncludedOnly: false,
  searchQuery: '',
  sortBy: 'newest',
  savedOnly: false,
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)

  const [listings, setListings] = useState<Listing[]>([])
  const [counts, setCounts] = useState<{ available: number; wanted: number }>({
    available: 0,
    wanted: 0,
  })
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [activeTab, setActiveTab] = useState<ListingKind>('available')
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS)
  const [savedIds, setSavedIds] = useState<string[]>([])

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null)
  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [authModalState, setAuthModalState] = useState<{
    open: boolean
    reason: string | null
  }>({ open: false, reason: null })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  /* ── Auth session listener ── */
  useEffect(() => {
    if (!supabase) return

    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setUser(data.session?.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return
        setUser(session?.user ?? null)
      },
    )

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  /* ── Sync profile + saved_listings when user changes ── */
  useEffect(() => {
    if (!supabase || !user) {
      return
    }

    let cancelled = false
    const userId = user.id

    async function loadUserData() {
      const [profileData, savedResult] = await Promise.allSettled([
        fetchProfile(userId),
        fetchSavedListingIds(userId),
      ])

      if (cancelled) return

      if (profileData.status === 'fulfilled') {
        setProfile(profileData.value)
      }

      if (savedResult.status === 'fulfilled') {
        setSavedIds(savedResult.value)
      } else {
        console.warn('[Supabase] Unable to load saved listings:', savedResult.reason)
        setSavedIds([])
      }
    }

    void loadUserData()

    return () => {
      cancelled = true
    }
  }, [user])

  const effectiveProfile = user ? profile : null
  const effectiveSavedIds = useMemo(
    () => (user ? savedIds : []),
    [user, savedIds],
  )

  /* ── Live counts from Supabase `listings` ── */
  useEffect(() => {
    if (!supabase) return

    let cancelled = false

    async function loadCounts() {
      try {
        const nextCounts = await fetchListingCounts()
        if (!cancelled) {
          setCounts(nextCounts)
        }
      } catch (err) {
        if (!cancelled) {
          console.warn('[Supabase] Unable to load counts:', err)
        }
      }
    }

    void loadCounts()

    return () => {
      cancelled = true
    }
  }, [refreshTick])

  const savedFilterKey = filters.savedOnly ? effectiveSavedIds.join(',') : ''

  /* ── Live filtered read from Supabase `listings` ── */
  useEffect(() => {
    if (!supabase) return

    if (filters.savedOnly && !user) {
      return
    }

    let cancelled = false
    const savedFilterIds = savedFilterKey ? savedFilterKey.split(',') : []
    const timer = window.setTimeout(() => {
      async function loadListings() {
        setIsLoading(true)
        setLoadError(null)
        try {
          const rows = await fetchListings(activeTab, filters, savedFilterIds)
          if (!cancelled) {
            setListings(rows)
          }
        } catch (err) {
          if (!cancelled) {
            setListings([])
            setLoadError(
              err instanceof Error
                ? err.message
                : 'Unable to reach Supabase listings table.',
            )
          }
        } finally {
          if (!cancelled) {
            setIsLoading(false)
          }
        }
      }

      void loadListings()
    }, filters.searchQuery ? 200 : 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [activeTab, filters, savedFilterKey, user, refreshTick])

  const openAuthModal = useCallback((reason: string | null = null) => {
    setAuthModalState({ open: true, reason })
  }, [])

  const handleFilterChange = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS)
  }

  const handleResetHome = () => {
    setActiveTab('available')
    setFilters(INITIAL_FILTERS)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSignOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setProfile(null)
    setSavedIds([])
    setFilters((prev) => ({ ...prev, savedOnly: false }))
    setToast('Signed out')
  }

  const handleOpenPostModal = () => {
    if (!isSupabaseConfigured) {
      setToast('Configure Supabase in .env.local before posting.')
      setIsInfoModalOpen(true)
      return
    }
    if (!user) {
      openAuthModal('Sign in to publish a property or seeker profile.')
      return
    }
    setIsPostModalOpen(true)
  }

  const handleToggleSave = async (id: string) => {
    if (!isSupabaseConfigured) {
      setToast('Configure Supabase in .env.local to save listings.')
      return
    }
    if (!user) {
      openAuthModal('Sign in to bookmark properties to your account.')
      return
    }

    const currentlySaved = savedIds.includes(id)
    // Optimistic update
    setSavedIds((prev) =>
      currentlySaved ? prev.filter((item) => item !== id) : [...prev, id],
    )

    try {
      if (currentlySaved) {
        await unsaveListing(user.id, id)
        setToast('Removed from saved_listings')
      } else {
        await saveListing(user.id, id)
        setToast('Saved to your shortlist')
      }
    } catch (err) {
      // Roll back on failure
      setSavedIds((prev) =>
        currentlySaved ? [...prev, id] : prev.filter((item) => item !== id),
      )
      setToast(
        err instanceof Error ? `Save failed: ${err.message}` : 'Could not update bookmark.',
      )
    }
  }

  const handleCreateListing = async (input: NewListingInput) => {
    if (!user) {
      openAuthModal('Sign in to publish a listing.')
      throw new Error('You must be signed in to publish.')
    }

    const created = await insertListing(input, user.id)
    setActiveTab(created.listingKind)
    setFilters(INITIAL_FILTERS)
    setRefreshTick((tick) => tick + 1)
    setToast(
      created.listingKind === 'available'
        ? `${created.propertyType} published live`
        : 'Seeker profile published live',
    )
  }

  const hasActiveFilters =
    filters.city !== 'All' ||
    filters.propertyType !== 'All' ||
    filters.maxPrice < MAX_PRICE_LIMIT ||
    filters.furnishedOnly ||
    filters.billsIncludedOnly ||
    filters.searchQuery.trim() !== '' ||
    filters.savedOnly

  const totalInTab = activeTab === 'available' ? counts.available : counts.wanted
  const visibleListings = filters.savedOnly && !user ? [] : listings
  const showSavedSignedOut = filters.savedOnly && !user

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar
        userEmail={user?.email ?? null}
        profile={effectiveProfile}
        savedCount={effectiveSavedIds.length}
        savedOnly={filters.savedOnly}
        onToggleSavedOnly={() =>
          handleFilterChange({ savedOnly: !filters.savedOnly })
        }
        onOpenPostModal={handleOpenPostModal}
        onOpenAuthModal={() => openAuthModal(null)}
        onSignOut={() => void handleSignOut()}
        onOpenInfoModal={() => setIsInfoModalOpen(true)}
        onResetHome={handleResetHome}
      />

      <main className="flex-1">
        {/* Full-bleed bold Purple Gorilla Hero + primary toggle */}
        <section className="w-full bg-gorilla-hover text-white">
          <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pb-12 sm:pt-14 lg:px-8">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-gorilla-lavender">
                  <span
                    className="h-1.5 w-1.5 bg-gorilla-lavender"
                    aria-hidden="true"
                  />
                  Rwanda Property &amp; Roommate Directory
                </p>
                <h1 className="mt-3 font-display text-4xl font-bold leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Rooms, homes &amp; stays
                  <br />
                  across Rwanda.
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-[17px]">
                  Direct access to rooms, apartments, houses, guesthouses, and
                  commercial spaces across Kigali, Musanze, Rubavu, Huye, and beyond.
                  No broker noise.
                </p>
              </div>

              {/* High-contrast Properties Available / Looking for a Place toggle */}
              <div className="w-full shrink-0 lg:w-auto">
                <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
                  Browse directory
                </p>
                <div
                  role="tablist"
                  aria-label="Listing type"
                  className="grid grid-cols-2 border-2 border-white bg-gorilla-plum shadow-[4px_4px_0px_#0a0a0a] sm:inline-grid"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'available'}
                    onClick={() => setActiveTab('available')}
                    className={`flex h-13 items-center justify-center gap-2 px-4 text-[11px] font-bold uppercase tracking-wider transition-colors sm:gap-2.5 sm:px-6 sm:text-xs ${
                      activeTab === 'available'
                        ? 'bg-white text-gorilla-hover'
                        : 'bg-gorilla-plum text-white hover:bg-gorilla'
                    }`}
                  >
                    <span>Properties Available</span>
                    <span
                      className={`font-mono text-[11px] ${
                        activeTab === 'available' ? 'text-gorilla' : 'text-white/75'
                      }`}
                    >
                      {counts.available}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'wanted'}
                    onClick={() => setActiveTab('wanted')}
                    className={`flex h-13 items-center justify-center gap-2 border-l-2 border-white px-4 text-[11px] font-bold uppercase tracking-wider transition-colors sm:gap-2.5 sm:px-6 sm:text-xs ${
                      activeTab === 'wanted'
                        ? 'bg-white text-gorilla-hover'
                        : 'bg-gorilla-plum text-white hover:bg-gorilla'
                    }`}
                  >
                    <span>Looking for a Place</span>
                    <span
                      className={`font-mono text-[11px] ${
                        activeTab === 'wanted' ? 'text-gorilla' : 'text-white/75'
                      }`}
                    >
                      {counts.wanted}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filter bar */}
        <FilterBar
          activeTab={activeTab}
          filters={filters}
          resultCount={visibleListings.length}
          totalInTab={totalInTab}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {/* Listings Grid / Empty / Config / Error states */}
        <section
          aria-live="polite"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          {filters.savedOnly && user && (
            <div className="mb-6 flex items-center justify-between border border-ink bg-surface px-4 py-3 text-sm">
              <span className="font-medium text-ink">
                Showing your saved{' '}
                <strong>
                  {activeTab === 'available'
                    ? 'properties available'
                    : 'seeker profiles'}
                </strong>{' '}
                from Supabase.
              </span>
              <button
                type="button"
                onClick={() => handleFilterChange({ savedOnly: false })}
                className="font-mono text-xs font-semibold uppercase tracking-wider text-ink underline underline-offset-4 hover:text-gorilla"
              >
                Show all
              </button>
            </div>
          )}

          {/* 1. Supabase env not configured safely */}
          {!isSupabaseConfigured ? (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gorilla bg-gorilla-tint px-6 py-16 text-center">
              <Database className="h-8 w-8 text-gorilla" />
              <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla">
                Supabase connection needed
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                Finish configuring your .env.local keys
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
                {supabaseConfigError} Update <code>.env.local</code> with your project
                URL (<code>https://&lt;project-ref&gt;.supabase.co</code>) and public
                anon/publishable key, then restart <code>npm run dev</code>.
              </p>
              <button
                type="button"
                onClick={() => setIsInfoModalOpen(true)}
                className="mt-6 inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
              >
                View setup details
              </button>
            </div>
          ) : showSavedSignedOut ? (
            /* 2. Viewing Saved tab while logged out */
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-rule-strong bg-surface px-6 py-16 text-center">
              <Bookmark className="h-8 w-8 text-gorilla" />
              <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                Sign in required
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                Sign in to view your saved listings
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-muted">
                Your bookmarks sync securely with Supabase <code>saved_listings</code>{' '}
                across devices once you are logged in.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal('Sign in to access your bookmarked properties.')
                  }
                  className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterChange({ savedOnly: false })}
                  className="inline-flex h-10 items-center gap-2 border border-ink bg-canvas px-4 text-xs font-bold uppercase tracking-wider text-ink hover:bg-surface-hover"
                >
                  Browse all listings
                </button>
              </div>
            </div>
          ) : loadError ? (
            /* 3. Database fetch error fallback */
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-ink bg-surface px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-gorilla" />
              <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla">
                Could not load listings
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                Something interrupted the live feed
              </h2>
              <p className="mt-2 max-w-lg text-sm text-ink-muted">{loadError}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRefreshTick((tick) => tick + 1)}
                  className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setIsInfoModalOpen(true)}
                  className="inline-flex h-10 items-center gap-2 border border-ink bg-canvas px-4 text-xs font-bold uppercase tracking-wider text-ink hover:bg-surface-hover"
                >
                  Check schema
                </button>
              </div>
            </div>
          ) : isLoading ? (
            /* 4. Loading skeleton grid */
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse border border-rule-strong bg-canvas"
                >
                  <div className="aspect-[4/3] w-full border-b border-rule bg-surface" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-1/3 bg-surface" />
                    <div className="h-6 w-1/2 bg-surface" />
                    <div className="h-4 w-full bg-surface" />
                    <div className="h-4 w-4/5 bg-surface" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleListings.length > 0 ? (
            /* 5. Live results grid */
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleListings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  isSaved={effectiveSavedIds.includes(listing.id)}
                  onToggleSave={(id) => void handleToggleSave(id)}
                  onSelect={setSelectedListing}
                />
              ))}
            </div>
          ) : (
            /* 6. Friendly empty state (empty table or no filter matches) */
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-rule-strong bg-surface px-6 py-16 text-center">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                {hasActiveFilters ? '0 matching entries' : 'No live listings yet'}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                {hasActiveFilters
                  ? `No ${activeTab === 'available' ? 'properties' : 'profiles'} fit these filters`
                  : activeTab === 'available'
                    ? 'Be the first to list a property in Rwanda'
                    : 'No one has posted a seeker profile yet'}
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-muted">
                {hasActiveFilters
                  ? 'Try raising your RWF budget limit, choosing All Types or All Rwanda, or clearing your search.'
                  : 'Your Supabase feed is connected and ready. Publish the first listing to see it appear here live.'}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-10 items-center gap-2 border border-ink bg-canvas px-4 text-xs font-bold uppercase tracking-wider text-ink hover:bg-surface-hover"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear all filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenPostModal}
                  className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-4 text-xs font-bold uppercase tracking-wider text-white hover:border-gorilla-hover hover:bg-gorilla-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Post {activeTab === 'available' ? 'a property' : 'your profile'}
                </button>
              </div>
            </div>
          )}

          {/* Cross-mode callout strip */}
          <div className="mt-14 flex flex-col items-start justify-between gap-4 border-2 border-ink bg-gorilla-deep p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                {activeTab === 'available'
                  ? 'Have a place to list or looking for a roommate?'
                  : 'Ready to move right away?'}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
                {activeTab === 'available'
                  ? `Browse ${counts.wanted} active Looking for a Place profiles`
                  : `Browse ${counts.available} Properties Available across Rwanda`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab(activeTab === 'available' ? 'wanted' : 'available')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="inline-flex h-11 shrink-0 items-center gap-2 border border-white bg-white px-5 text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:border-gorilla-tint hover:bg-gorilla-tint hover:text-gorilla-deep"
            >
              Switch to{' '}
              {activeTab === 'available'
                ? 'Looking for a Place'
                : 'Properties Available'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-rule-strong bg-surface/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-display text-sm font-bold text-ink">
              smallbigroom-chambrette.com
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-gorilla">
              <span className="h-1.5 w-1.5 bg-gorilla" aria-hidden="true" />
              by Purple Gorilla
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider">
              Rwanda · {isSupabaseConfigured ? 'Supabase live' : 'Config needed'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] uppercase tracking-wider">
            <button
              type="button"
              onClick={() => setActiveTab('available')}
              className="hover:text-ink"
            >
              Properties ({counts.available})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wanted')}
              className="hover:text-ink"
            >
              Seekers ({counts.wanted})
            </button>
            <button
              type="button"
              onClick={() => setIsInfoModalOpen(true)}
              className="hover:text-ink"
            >
              Supabase setup
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <ListingDetailModal
        key={selectedListing?.id ?? 'closed-detail'}
        listing={selectedListing}
        isSaved={
          selectedListing ? effectiveSavedIds.includes(selectedListing.id) : false
        }
        currentUserId={user?.id ?? null}
        profile={effectiveProfile}
        onToggleSave={(id) => void handleToggleSave(id)}
        onRequireAuth={(reason) => {
          setSelectedListing(null)
          openAuthModal(reason)
        }}
        onClose={() => setSelectedListing(null)}
        onMessageSent={(recipient) => setToast(`Message sent to ${recipient}`)}
      />

      <PostListingModal
        key={`${isPostModalOpen ? 'open' : 'closed'}-${activeTab}-${user?.id ?? 'anon'}`}
        isOpen={isPostModalOpen}
        defaultKind={activeTab}
        ownerId={user?.id ?? null}
        profile={effectiveProfile}
        onClose={() => setIsPostModalOpen(false)}
        onSubmit={handleCreateListing}
      />

      <AuthModal
        key={`${authModalState.open ? 'open' : 'closed'}-${authModalState.reason ?? ''}`}
        isOpen={authModalState.open}
        reason={authModalState.reason}
        onClose={() => setAuthModalState({ open: false, reason: null })}
        onAuthenticated={() => {
          setRefreshTick((tick) => tick + 1)
          setToast('Signed in to Supabase')
        }}
      />

      <HowItWorksModal
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed bottom-5 right-5 z-50 flex items-center gap-2 border-2 border-ink bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-[4px_4px_0px_#5b21b6]"
        >
          <Check className="h-3.5 w-3.5 text-[#c4b5fd]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
