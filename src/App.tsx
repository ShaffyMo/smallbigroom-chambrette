import type { User } from '@supabase/supabase-js'
import { Check } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AccountDrawer, type DrawerTab } from './components/AccountDrawer.tsx'
import { AuthModal, type AuthMode } from './components/AuthModal.tsx'
import { Footer } from './components/Footer.tsx'
import { HowItWorksModal } from './components/HowItWorksModal.tsx'
import { MobileBottomBar } from './components/MobileBottomBar.tsx'
import { Navbar } from './components/Navbar.tsx'
import { NewPasswordModal } from './components/NewPasswordModal.tsx'
import { PostListingModal } from './components/PostListingModal.tsx'
import { MAX_PRICE_LIMIT } from './data/mockListings.ts'
import {
  createMissingProfile,
  fetchListingCounts,
  fetchListings,
  fetchProfile,
  fetchSavedListingIds,
  fetchUnreadCount,
  insertListing,
  insertSavedSearch,
  saveListing,
  saveNotificationSettings,
  unsaveListing,
} from './lib/database.ts'
import { countWaiting, fetchIsAdmin } from './lib/review.ts'
import {
  COPY,
  loadSavedLanguage,
  saveLanguage,
  translatePropertyType,
  type Language,
} from './lib/i18n.ts'
import {
  buildSearchQuery,
  getSearchMode,
  INITIAL_FILTERS,
  parseSearchQuery,
} from './lib/search.ts'
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
} from './lib/supabase.ts'
import { AdminPage } from './pages/AdminPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LegalPage } from './pages/LegalPage.tsx'
import { PropertyDetailPage } from './pages/PropertyDetailPage.tsx'
import { SearchPage } from './pages/SearchPage.tsx'
import type {
  FilterState,
  Listing,
  ListingKind,
  NewListingInput,
  PropertyType,
  UserProfile,
} from './types/listing.ts'
import { formatRWF } from './utils/format.ts'

// Read before Supabase handles the link and clears it from the address
const EMAIL_LINK = new URLSearchParams(window.location.hash.slice(1))
const CAME_TO_RESET = EMAIL_LINK.get('type') === 'recovery'
const LINK_EXPIRED = EMAIL_LINK.get('error_code') === 'otp_expired'

const DRAWER_TABS: readonly DrawerTab[] = ['listings', 'searches', 'inbox', 'profile']

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()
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

  // The search lives in the URL. Other pages see an unfiltered search.
  const isSearchPage = location.pathname === '/search'
  const showsListings = isSearchPage || location.pathname === '/'
  const searchQueryString = isSearchPage ? location.search : ''
  const { kind: activeTab, filters } = useMemo(
    () => parseSearchQuery(searchQueryString),
    [searchQueryString],
  )
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  /** The member who is an admin, or null. Compared with who is signed in. */
  const [adminId, setAdminId] = useState<string | null>(null)
  const [reviewCount, setReviewCount] = useState(0)

  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [postKind, setPostKind] = useState<ListingKind>('available')
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [authModalState, setAuthModalState] = useState<{
    open: boolean
    reason: string | null
    mode: AuthMode
  }>({
    open: LINK_EXPIRED,
    reason: LINK_EXPIRED ? t.auth.linkExpired : null,
    mode: LINK_EXPIRED ? 'forgot' : 'signin',
  })
  const [isChoosingPassword, setIsChoosingPassword] = useState(CAME_TO_RESET)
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
    const metadata = user.user_metadata ?? {}

    async function loadUserData() {
      const [profileData, savedResult] = await Promise.allSettled([
        fetchProfile(userId).then(
          (found) => found ?? createMissingProfile(userId, metadata),
        ),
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

  const userId = user?.id ?? null

  const isAdmin = userId !== null && adminId === userId

  useEffect(() => {
    if (!supabase || !userId) return
    void fetchIsAdmin().then((admin) => setAdminId(admin ? userId : null))
  }, [userId])

  const refreshReviewCount = useCallback(() => {
    if (!isAdmin) return
    countWaiting().then(setReviewCount, (err: unknown) =>
      console.warn('[Supabase] Unable to count ads to check:', err),
    )
  }, [isAdmin])

  const refreshUnread = useCallback(() => {
    if (!supabase || !userId) return
    fetchUnreadCount(userId).then(setUnreadCount, (err: unknown) =>
      console.warn('[Supabase] Unable to count unread messages:', err),
    )
  }, [userId])

  // Check for new messages every minute, and when the visitor returns
  useEffect(() => {
    if (!userId) return
    refreshUnread()
    refreshReviewCount()
    const check = () => {
      if (document.visibilityState !== 'visible') return
      refreshUnread()
      refreshReviewCount()
    }
    const timer = window.setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [userId, refreshUnread, refreshReviewCount])

  // Links in emails, such as /?account=inbox, open the account once signed in
  const requestedTab = new URLSearchParams(location.search).get('account')
  const linkedTab = userId
    ? (DRAWER_TABS.find((item) => item === requestedTab) ?? null)
    : null
  const accountOpen = isAccountDrawerOpen || linkedTab !== null

  // Email alerts are written in the language the member reads the site in
  useEffect(() => {
    if (!supabase || !userId) return
    saveNotificationSettings(userId, { language: lang }).catch((err: unknown) =>
      console.warn('[Supabase] Unable to save language:', err),
    )
  }, [userId, lang])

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
    if (!supabase || !showsListings) return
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
  }, [activeTab, filters, savedFilterKey, showsListings, user, refreshTick])

  const openAuthModal = useCallback((reason: string | null = null) => {
    setAuthModalState({ open: true, reason, mode: 'signin' })
  }, [])

  const goToSearch = (
    kind: ListingKind,
    nextFilters: FilterState,
    replace = false,
  ) => {
    const query = buildSearchQuery(kind, nextFilters)
    navigate(query ? `/search?${query}` : '/search', { replace })
  }

  const handleFilterChange = (patch: Partial<FilterState>) => {
    goToSearch(activeTab, { ...filters, ...patch }, true)
  }

  const handleShowSaved = () => {
    goToSearch(activeTab, { ...INITIAL_FILTERS, savedOnly: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleResetHome = () => {
    navigate('/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSaveSearch = async () => {
    if (!user) {
      openAuthModal(t.search.saveSignIn)
      return
    }
    const modeLabel = {
      rooms: t.search.modeRooms,
      wanted: t.search.modeWanted,
      buddy: t.search.modeBuddy,
    }[getSearchMode(activeTab, filters)]
    const label = [
      modeLabel,
      filters.city !== 'All' ? filters.city : t.search.anyArea,
      filters.searchQuery.trim(),
      filters.propertyType !== 'All'
        ? translatePropertyType(filters.propertyType as PropertyType, lang)
        : '',
      filters.maxPrice < MAX_PRICE_LIMIT ? `≤ ${formatRWF(filters.maxPrice)}` : '',
    ]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 200)

    try {
      await insertSavedSearch(user.id, label, buildSearchQuery(activeTab, filters))
      setToast(t.search.saved)
    } catch (err) {
      console.warn('[Supabase] Unable to save search:', err)
      setToast(t.search.saveFailed)
    }
  }

  const handleSignOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setProfile(null)
    setSavedIds([])
    setUnreadCount(0)
    setIsAccountDrawerOpen(false)
    if (filters.savedOnly) handleFilterChange({ savedOnly: false })
    setToast(t.toasts.signedOut)
  }

  const handleOpenPostModal = (kind: ListingKind) => {
    setPostKind(kind)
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

    const { listing: created, detailsSaved } = await insertListing(input, user.id)
    setRefreshTick((tick) => tick + 1)
    setToast(
      !detailsSaved
        ? t.search.detailsNotSaved
        : created.reviewStatus === 'pending'
          ? t.review.sentToast
          : t.toasts.published,
    )
    navigate(`/property/${created.id}`)
  }

  const visibleListings = filters.savedOnly && !user ? [] : listings

  return (
    <div className="flex min-h-screen flex-col bg-canvas pb-20 text-ink md:pb-0">
      <Navbar
        lang={lang}
        onChangeLang={setLang}
        userEmail={user?.email ?? null}
        profile={effectiveProfile}
        savedCount={effectiveSavedIds.length}
        savedOnly={filters.savedOnly}
        unreadCount={unreadCount}
        isAdmin={isAdmin}
        reviewCount={reviewCount}
        onToggleSavedOnly={() =>
          filters.savedOnly
            ? handleFilterChange({ savedOnly: false })
            : handleShowSaved()
        }
        onOpenAccountDrawer={() => setIsAccountDrawerOpen(true)}
        onOpenPostModal={() => handleOpenPostModal(activeTab)}
        onOpenAuthModal={() => openAuthModal(null)}
        onResetHome={handleResetHome}
      />

      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                lang={lang}
                counts={counts}
                latest={isLoading ? [] : listings.slice(0, 6)}
                notice={supabaseConfigError ?? loadError}
                savedIds={effectiveSavedIds}
                onToggleSave={(id) => void handleToggleSave(id)}
                onPost={handleOpenPostModal}
                onToast={(msg) => setToast(msg)}
              />
            }
          />

          <Route
            path="/search"
            element={
              <SearchPage
                lang={lang}
                kind={activeTab}
                filters={filters}
                listings={visibleListings}
                isLoading={isLoading}
                loadError={loadError}
                isSignedIn={Boolean(user)}
                savedIds={effectiveSavedIds}
                url={`${location.pathname}${location.search}`}
                onChangeMode={(mode) =>
                  goToSearch(mode === 'rooms' ? 'available' : 'wanted', {
                    ...filters,
                    buddyUpOnly: mode === 'buddy',
                  })
                }
                onChangeFilters={handleFilterChange}
                onReset={() =>
                  goToSearch(activeTab, {
                    ...INITIAL_FILTERS,
                    buddyUpOnly: filters.buddyUpOnly,
                  })
                }
                onRetry={() => setRefreshTick((tick) => tick + 1)}
                onToggleSave={(id) => void handleToggleSave(id)}
                onSaveSearch={() => void handleSaveSearch()}
                onPost={() => handleOpenPostModal(activeTab)}
                onSignIn={() => openAuthModal(t.auth.needSave)}
                onOpenInfo={() => setIsInfoModalOpen(true)}
              />
            }
          />

          <Route
            path="/property/:id"
            element={
              <PropertyDetailPage
                key={user?.id ?? 'anon'}
                lang={lang}
                currentUserId={user?.id ?? null}
                savedIds={effectiveSavedIds}
                onToggleSave={(id) => void handleToggleSave(id)}
                onRequireAuth={(reason) => openAuthModal(reason)}
                onToast={(msg) => setToast(msg)}
              />
            }
          />

          <Route
            path="/admin"
            element={
              <AdminPage
                lang={lang}
                isAdmin={isAdmin}
                isSignedIn={user !== null}
                onSignIn={() => openAuthModal(null)}
                onToast={(msg) => setToast(msg)}
                onReviewed={() => {
                  refreshReviewCount()
                  setRefreshTick((tick) => tick + 1)
                }}
              />
            }
          />

          <Route path="/terms" element={<LegalPage lang={lang} page="terms" />} />
          <Route path="/privacy" element={<LegalPage lang={lang} page="privacy" />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer
        lang={lang}
        onNavigateFilter={(kind, patch) => {
          goToSearch(kind, { ...INITIAL_FILTERS, ...patch })
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onOpenPostModal={() => handleOpenPostModal(activeTab)}
        onOpenInfoModal={() => setIsInfoModalOpen(true)}
        onOpenSaved={handleShowSaved}
        onResetHome={handleResetHome}
      />

      <PostListingModal
        key={`${isPostModalOpen ? 'open' : 'closed'}-${postKind}-${user?.id ?? 'anon'}`}
        lang={lang}
        isOpen={isPostModalOpen}
        defaultKind={postKind}
        ownerId={user?.id ?? null}
        profile={effectiveProfile}
        onClose={() => setIsPostModalOpen(false)}
        onSubmit={handleCreateListing}
      />

      {user && (
        <AccountDrawer
          key={`${accountOpen ? 'open' : 'closed'}-${user.id}`}
          initialTab={linkedTab}
          isOpen={accountOpen}
          userId={user.id}
          userEmail={user.email ?? null}
          profile={effectiveProfile}
          lang={lang}
          unreadCount={unreadCount}
          isAdmin={isAdmin}
          reviewCount={reviewCount}
          onUnreadChanged={refreshUnread}
          onSignOut={() => void handleSignOut()}
          onProfileSaved={(next) => {
            setProfile(next)
            setRefreshTick((tick) => tick + 1)
          }}
          onClose={() => {
            setIsAccountDrawerOpen(false)
            if (linkedTab) navigate(location.pathname, { replace: true })
          }}
          onListingsChanged={() => setRefreshTick((tick) => tick + 1)}
          onToast={(msg) => setToast(msg)}
        />
      )}

      <AuthModal
        key={`${authModalState.open ? 'open' : 'closed'}-${authModalState.reason ?? ''}`}
        lang={lang}
        isOpen={authModalState.open}
        reason={authModalState.reason}
        initialMode={authModalState.mode}
        onClose={() =>
          setAuthModalState({ open: false, reason: null, mode: 'signin' })
        }
        onAuthenticated={() => {
          setRefreshTick((tick) => tick + 1)
          setToast(t.toasts.signedIn)
        }}
      />

      {isChoosingPassword && (
        <NewPasswordModal
          lang={lang}
          isReady={user !== null}
          onClose={() => setIsChoosingPassword(false)}
          onSaved={() => {
            setIsChoosingPassword(false)
            setToast(t.auth.passwordSaved)
          }}
        />
      )}

      <HowItWorksModal
        lang={lang}
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
      />

      <MobileBottomBar
        lang={lang}
        isBrowsing={showsListings}
        savedOnly={filters.savedOnly}
        savedCount={effectiveSavedIds.length}
        isSignedIn={Boolean(user)}
        unreadCount={unreadCount}
        onBrowse={() => {
          goToSearch('available', INITIAL_FILTERS)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onSaved={handleShowSaved}
        onPost={() => handleOpenPostModal(activeTab)}
        onAccount={() => {
          if (user) {
            setIsAccountDrawerOpen(true)
          } else {
            openAuthModal(null)
          }
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed bottom-20 right-4 z-50 flex items-center gap-2 border-2 border-ink bg-ink px-4 py-3 text-sm font-semibold text-white shadow-[4px_4px_0px_#5b21b6] md:bottom-5 md:right-5"
        >
          <Check className="h-3.5 w-3.5 text-[#c4b5fd]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
