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
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AccountDrawer } from './components/AccountDrawer.tsx'
import { AuthModal } from './components/AuthModal.tsx'
import { FilterBar } from './components/FilterBar.tsx'
import { HowItWorksModal } from './components/HowItWorksModal.tsx'
import { ListingCard } from './components/ListingCard.tsx'
import { Navbar } from './components/Navbar.tsx'
import { PostListingModal } from './components/PostListingModal.tsx'
import { PropertyDetailPage } from './pages/PropertyDetailPage.tsx'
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
  COPY,
  loadSavedLanguage,
  saveLanguage,
  translatePropertyType,
  type Language,
} from './lib/i18n.ts'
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
  const navigate = useNavigate()
  const [lang, setLang] = useState<Language>(() => loadSavedLanguage())
  const t = COPY[lang]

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

  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [authModalState, setAuthModalState] = useState<{
    open: boolean
    reason: string | null
  }>({ open: false, reason: null })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    saveLanguage(lang)
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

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

  useEffect(() => {
    if (!supabase || !user) return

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

  useEffect(() => {
    if (!supabase) return
    if (filters.savedOnly && !user) return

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
    navigate('/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSignOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setProfile(null)
    setSavedIds([])
    setIsAccountDrawerOpen(false)
    setFilters((prev) => ({ ...prev, savedOnly: false }))
    setToast(t.toasts.signedOut)
  }

  const handleOpenPostModal = () => {
    if (!isSupabaseConfigured) {
      setIsInfoModalOpen(true)
      return
    }
    if (!user) {
      openAuthModal(t.auth.needPost)
      return
    }
    setIsPostModalOpen(true)
  }

  const handleToggleSave = async (id: string) => {
    if (!isSupabaseConfigured) {
      setIsInfoModalOpen(true)
      return
    }
    if (!user) {
      openAuthModal(t.auth.needSave)
      return
    }

    const currentlySaved = savedIds.includes(id)
    setSavedIds((prev) =>
      currentlySaved ? prev.filter((item) => item !== id) : [...prev, id],
    )

    try {
      if (currentlySaved) {
        await unsaveListing(user.id, id)
        setToast(t.toasts.unsaved)
      } else {
        await saveListing(user.id, id)
        setToast(t.toasts.saved)
      }
    } catch (err) {
      setSavedIds((prev) =>
        currentlySaved ? [...prev, id] : prev.filter((item) => item !== id),
      )
      setToast(
        err instanceof Error ? `Save failed: ${err.message}` : 'Bookmark error.',
      )
    }
  }

  const handleCreateListing = async (input: NewListingInput) => {
    if (!user) {
      openAuthModal(t.auth.needPost)
      throw new Error('Sign in required.')
    }

    const created = await insertListing(input, user.id)
    setActiveTab(created.listingKind)
    setFilters(INITIAL_FILTERS)
    setRefreshTick((tick) => tick + 1)
    setToast(
      created.listingKind === 'available'
        ? `${translatePropertyType(created.propertyType, lang)} ${t.toasts.publishedProperty}`
        : t.toasts.publishedProfile,
    )
    navigate(`/property/${created.id}`)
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
        lang={lang}
        onChangeLang={setLang}
        userEmail={user?.email ?? null}
        profile={effectiveProfile}
        savedCount={effectiveSavedIds.length}
        savedOnly={filters.savedOnly}
        onToggleSavedOnly={() => {
          handleFilterChange({ savedOnly: !filters.savedOnly })
          navigate('/')
        }}
        onOpenAccountDrawer={() => setIsAccountDrawerOpen(true)}
        onOpenPostModal={handleOpenPostModal}
        onOpenAuthModal={() => openAuthModal(null)}
        onSignOut={() => void handleSignOut()}
        onOpenInfoModal={() => setIsInfoModalOpen(true)}
        onResetHome={handleResetHome}
      />

      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <>
        {/* Bold Purple Gorilla Hero */}
        <section className="w-full bg-gorilla-hover text-white">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6 sm:pb-10 sm:pt-10 lg:px-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-gorilla-lavender">
                  <span
                    className="h-1.5 w-1.5 bg-gorilla-lavender"
                    aria-hidden="true"
                  />
                  {t.hero.eyebrow}
                </p>
                <h1 className="mt-3 font-display text-3xl font-bold leading-[1.06] tracking-tight text-white sm:text-4xl lg:text-[2.85rem]">
                  {t.hero.headlineLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </h1>
                <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                  {t.hero.subtitle}
                </p>
              </div>

              <div className="w-full shrink-0 lg:w-auto">
                <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
                  {t.hero.browseDirectory}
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
                    className={`flex h-13 items-center justify-center gap-2 px-3 text-[10px] font-bold uppercase tracking-wider transition-colors sm:gap-2.5 sm:px-6 sm:text-xs ${
                      activeTab === 'available'
                        ? 'bg-white text-gorilla-hover'
                        : 'bg-gorilla-plum text-white hover:bg-gorilla'
                    }`}
                  >
                    <span>{t.hero.tabAvailable}</span>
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
                    className={`flex h-13 items-center justify-center gap-2 border-l-2 border-white px-3 text-[10px] font-bold uppercase tracking-wider transition-colors sm:gap-2.5 sm:px-6 sm:text-xs ${
                      activeTab === 'wanted'
                        ? 'bg-white text-gorilla-hover'
                        : 'bg-gorilla-plum text-white hover:bg-gorilla'
                    }`}
                  >
                    <span>{t.hero.tabWanted}</span>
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

        <FilterBar
          lang={lang}
          activeTab={activeTab}
          filters={filters}
          resultCount={visibleListings.length}
          totalInTab={totalInTab}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        <section
          aria-live="polite"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          {filters.savedOnly && user && (
            <div className="mb-6 flex items-center justify-between border border-ink bg-surface px-4 py-3 text-sm">
              <span className="font-medium text-ink">
                {t.states.savedBannerPrefix}{' '}
                <strong>
                  {activeTab === 'available'
                    ? t.hero.tabAvailable.toLowerCase()
                    : t.hero.tabWanted.toLowerCase()}
                </strong>{' '}
                {t.states.savedBannerSuffix}
              </span>
              <button
                type="button"
                onClick={() => handleFilterChange({ savedOnly: false })}
                className="font-mono text-xs font-semibold uppercase tracking-wider text-ink underline underline-offset-4 hover:text-gorilla"
              >
                {t.states.showAll}
              </button>
            </div>
          )}

          {!isSupabaseConfigured ? (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gorilla bg-gorilla-tint px-6 py-16 text-center">
              <Database className="h-8 w-8 text-gorilla" />
              <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla">
                {t.states.configEyebrow}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                {t.states.configTitle}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
                {supabaseConfigError}
              </p>
              <button
                type="button"
                onClick={() => setIsInfoModalOpen(true)}
                className="mt-6 inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
              >
                {t.states.configCta}
              </button>
            </div>
          ) : showSavedSignedOut ? (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-rule-strong bg-surface px-6 py-16 text-center">
              <Bookmark className="h-8 w-8 text-gorilla" />
              <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                {t.states.savedSignInEyebrow}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                {t.states.savedSignInTitle}
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-muted">
                {t.states.savedSignInBody}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuthModal(t.auth.needSave)}
                  className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {t.nav.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterChange({ savedOnly: false })}
                  className="inline-flex h-10 items-center gap-2 border border-ink bg-canvas px-4 text-xs font-bold uppercase tracking-wider text-ink hover:bg-surface-hover"
                >
                  {t.states.browseAll}
                </button>
              </div>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-ink bg-surface px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-gorilla" />
              <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla">
                {t.states.errorEyebrow}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                {t.states.errorTitle}
              </h2>
              <p className="mt-2 max-w-lg text-sm text-ink-muted">{loadError}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRefreshTick((tick) => tick + 1)}
                  className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t.states.retry}
                </button>
                <button
                  type="button"
                  onClick={() => setIsInfoModalOpen(true)}
                  className="inline-flex h-10 items-center gap-2 border border-ink bg-canvas px-4 text-xs font-bold uppercase tracking-wider text-ink hover:bg-surface-hover"
                >
                  {t.states.checkSchema}
                </button>
              </div>
            </div>
          ) : isLoading ? (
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleListings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  lang={lang}
                  listing={listing}
                  isSaved={effectiveSavedIds.includes(listing.id)}
                  onToggleSave={(id) => void handleToggleSave(id)}
                  onSelect={(item) => navigate(`/property/${item.id}`)}
                />
              ))}
            </div>
          ) : (
            /* Intentional, sharp empty state (zero mock data) */
            <div className="flex flex-col items-center justify-center border-2 border-ink bg-gorilla-tint px-6 py-20 text-center shadow-[6px_6px_0px_#4c1d95]">
              <span
                className="mb-5 flex h-14 w-14 items-stretch border-2 border-gorilla-plum bg-canvas"
                aria-hidden="true"
              >
                <span className="w-1/3 border-r-2 border-gorilla-plum bg-gorilla-plum" />
                <span className="flex w-2/3 flex-col justify-end p-1.5">
                  <span className="h-1.5 w-full bg-gorilla" />
                </span>
              </span>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-gorilla">
                {hasActiveFilters
                  ? t.states.emptyFilteredEyebrow
                  : t.states.emptyLiveEyebrow}
              </p>
              <h2 className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight text-ink">
                {hasActiveFilters
                  ? activeTab === 'available'
                    ? t.states.emptyFilteredAvailable
                    : t.states.emptyFilteredWanted
                  : activeTab === 'available'
                    ? t.states.emptyLiveAvailable
                    : t.states.emptyLiveWanted}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                {hasActiveFilters
                  ? t.states.emptyFilteredBody
                  : t.states.emptyLiveBody}
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-11 items-center gap-2 border-2 border-ink bg-canvas px-5 text-xs font-bold uppercase tracking-wider text-ink hover:bg-surface-hover"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.states.clearAllFilters}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenPostModal}
                  className="inline-flex h-11 items-center gap-2 border-2 border-gorilla bg-gorilla px-6 text-xs font-bold uppercase tracking-wider text-white shadow-[3px_3px_0px_#0a0a0a] transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  {activeTab === 'available'
                    ? t.states.postPropertyBtn
                    : t.states.postProfileBtn}
                </button>
              </div>
            </div>
          )}

          {/* Bottom deep-purple CTA banner */}
          <div className="mt-14 flex flex-col items-start justify-between gap-4 border-2 border-ink bg-gorilla-deep p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                {activeTab === 'available'
                  ? t.banner.eyebrowAvailable
                  : t.banner.eyebrowWanted}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
                {activeTab === 'available'
                  ? `${t.banner.titleAvailablePrefix} ${counts.wanted} ${t.banner.titleAvailableSuffix}`
                  : `${t.banner.titleWantedPrefix} ${counts.available} ${t.banner.titleWantedSuffix}`}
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
              {activeTab === 'available'
                ? t.banner.ctaAvailable
                : t.banner.ctaWanted}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
              </>
            }
          />

          <Route
            path="/property/:id"
            element={
              <PropertyDetailPage
                key={user?.id ?? 'anon'}
                lang={lang}
                currentUserId={user?.id ?? null}
                profile={effectiveProfile}
                savedIds={effectiveSavedIds}
                onToggleSave={(id) => void handleToggleSave(id)}
                onRequireAuth={(reason) => openAuthModal(reason)}
                onToast={(msg) => setToast(msg)}
              />
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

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
              {t.footer.rwanda} ·{' '}
              {isSupabaseConfigured
                ? t.footer.supabaseLive
                : t.footer.configNeeded}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] uppercase tracking-wider">
            <button
              type="button"
              onClick={() => {
                setActiveTab('available')
                navigate('/')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="hover:text-ink"
            >
              {t.footer.properties} ({counts.available})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('wanted')
                navigate('/')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="hover:text-ink"
            >
              {t.footer.seekers} ({counts.wanted})
            </button>
            <button
              type="button"
              onClick={() => setIsInfoModalOpen(true)}
              className="hover:text-ink"
            >
              {t.footer.supabaseSetup}
            </button>
          </div>
        </div>
      </footer>

      <PostListingModal
        key={`${isPostModalOpen ? 'open' : 'closed'}-${activeTab}-${user?.id ?? 'anon'}`}
        lang={lang}
        isOpen={isPostModalOpen}
        defaultKind={activeTab}
        ownerId={user?.id ?? null}
        profile={effectiveProfile}
        onClose={() => setIsPostModalOpen(false)}
        onSubmit={handleCreateListing}
      />

      {user && (
        <AccountDrawer
          key={`${isAccountDrawerOpen ? 'open' : 'closed'}-${user.id}`}
          isOpen={isAccountDrawerOpen}
          userId={user.id}
          userEmail={user.email ?? null}
          profile={effectiveProfile}
          lang={lang}
          onClose={() => setIsAccountDrawerOpen(false)}
          onListingsChanged={() => setRefreshTick((tick) => tick + 1)}
          onToast={(msg) => setToast(msg)}
        />
      )}

      <AuthModal
        key={`${authModalState.open ? 'open' : 'closed'}-${authModalState.reason ?? ''}`}
        lang={lang}
        isOpen={authModalState.open}
        reason={authModalState.reason}
        onClose={() => setAuthModalState({ open: false, reason: null })}
        onAuthenticated={() => {
          setRefreshTick((tick) => tick + 1)
          setToast(t.toasts.signedIn)
        }}
      />

      <HowItWorksModal
        lang={lang}
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
      />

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
