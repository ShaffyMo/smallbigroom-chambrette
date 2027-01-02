import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Eye,
  EyeOff,
  Inbox,
  Loader2,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  deleteListing,
  fetchInboxConversations,
  fetchMyListings,
  insertMessage,
  markMessagesRead,
  toggleListingActive,
  updateListing,
} from '../lib/database.ts'
import {
  COPY,
  translateBillingSuffix,
  translatePropertyType,
  translateRelativePosted,
  type Language,
} from '../lib/i18n.ts'
import {
  EMPTY_HOUSEHOLD,
  type BillingPeriod,
  type HouseholdDetails,
  type InboxConversation,
  type Listing,
  type UserProfile,
} from '../types/listing.ts'
import { formatRWF } from '../utils/format.ts'
import { Avatar } from './Avatar.tsx'
import { HouseholdFields } from './HouseholdFields.tsx'
import { ProfileForm } from './ProfileForm.tsx'
import { SavedSearches } from './SavedSearches.tsx'

export type DrawerTab = 'listings' | 'searches' | 'inbox' | 'profile'

interface AccountDrawerProps {
  /** Tab to open on, when a link asked for one */
  initialTab: DrawerTab | null
  isOpen: boolean
  userId: string
  userEmail: string | null
  profile: UserProfile | null
  lang: Language
  unreadCount: number
  isAdmin: boolean
  /** Ads and photos an admin still has to check */
  reviewCount: number
  onUnreadChanged: () => void
  onSignOut: () => void
  onProfileSaved: (profile: UserProfile) => void
  onClose: () => void
  onListingsChanged: () => void
  onToast: (message: string) => void
}

export function AccountDrawer({
  initialTab,
  isOpen,
  userId,
  userEmail,
  profile,
  lang,
  unreadCount,
  isAdmin,
  reviewCount,
  onUnreadChanged,
  onSignOut,
  onProfileSaved,
  onClose,
  onListingsChanged,
  onToast,
}: AccountDrawerProps) {
  const t = COPY[lang].account
  const review = COPY[lang].review
  const [tab, setTab] = useState<DrawerTab>(
    initialTab ?? (unreadCount > 0 ? 'inbox' : 'listings'),
  )

  const [myListings, setMyListings] = useState<Listing[]>([])
  const [listingsLoading, setListingsLoading] = useState(true)
  const [listingsError, setListingsError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editDeposit, setEditDeposit] = useState('')
  const [editBilling, setEditBilling] = useState<BillingPeriod>('month')
  const [editFurnished, setEditFurnished] = useState(false)
  const [editBills, setEditBills] = useState(false)
  const [editDate, setEditDate] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editHousehold, setEditHousehold] =
    useState<HouseholdDetails>(EMPTY_HOUSEHOLD)
  const [savingEdit, setSavingEdit] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [conversations, setConversations] = useState<InboxConversation[]>([])
  const [inboxLoading, setInboxLoading] = useState(true)
  const [inboxError, setInboxError] = useState<string | null>(null)
  const [activeConvKey, setActiveConvKey] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [inboxTick, setInboxTick] = useState(0)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false

    async function loadListings() {
      setListingsLoading(true)
      setListingsError(null)
      try {
        const rows = await fetchMyListings(userId)
        if (!cancelled) setMyListings(rows)
      } catch (err) {
        if (!cancelled) {
          setListingsError(err instanceof Error ? err.message : 'Load failed.')
        }
      } finally {
        if (!cancelled) setListingsLoading(false)
      }
    }

    void loadListings()
    return () => {
      cancelled = true
    }
  }, [isOpen, userId])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false

    async function loadInbox() {
      setInboxError(null)
      try {
        const rows = await fetchInboxConversations(userId)
        if (!cancelled) setConversations(rows)
      } catch (err) {
        if (!cancelled) {
          setInboxError(err instanceof Error ? err.message : 'Load failed.')
        }
      } finally {
        if (!cancelled) setInboxLoading(false)
      }
    }

    void loadInbox()
    return () => {
      cancelled = true
    }
    // A changed unread count means there is something new to load
  }, [isOpen, userId, inboxTick, unreadCount])

  const activeConversation =
    conversations.find((conv) => conv.key === activeConvKey) ?? null

  useEffect(() => {
    if (!isOpen || tab !== 'inbox' || !activeConversation?.unreadCount) return
    const ids = activeConversation.messages
      .filter((msg) => msg.receiverId === userId && !msg.isRead)
      .map((msg) => msg.id)
    markMessagesRead(ids).then(onUnreadChanged, (err: unknown) =>
      console.warn('[Supabase] Unable to mark messages read:', err),
    )
  }, [isOpen, tab, activeConversation, userId, onUnreadChanged])

  if (!isOpen) return null

  const startEdit = (item: Listing) => {
    setEditingId(item.id)
    setConfirmDeleteId(null)
    setEditTitle(item.title)
    setEditDescription(item.description)
    setEditPrice(String(item.priceRwf))
    setEditDeposit(item.depositRwf !== null ? String(item.depositRwf) : '')
    setEditBilling(item.billingPeriod)
    setEditFurnished(item.furnished)
    setEditBills(item.billsIncluded)
    setEditDate(item.availableFrom)
    setEditPhone(item.contactPhone)
    setEditEmail(item.contactEmail ?? '')
    setEditHousehold(item.household)
  }

  const handleSaveEdit = async (item: Listing) => {
    setSavingEdit(true)
    setListingsError(null)
    try {
      const { listing: updated, detailsSaved } = await updateListing(item.id, userId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        priceRwf: Math.max(10_000, Number(editPrice) || item.priceRwf),
        depositRwf:
          editDeposit.trim() === '' ? null : Math.max(0, Number(editDeposit) || 0),
        billingPeriod: editBilling,
        furnished: editFurnished,
        billsIncluded: editBills,
        availableFrom: editDate,
        contactPhone: editPhone.trim(),
        contactEmail: editEmail.trim() || null,
        isActive: item.isActive,
        household: editHousehold,
      })
      setMyListings((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
      setEditingId(null)
      onListingsChanged()
      onToast(
        !detailsSaved
          ? COPY[lang].search.detailsNotSaved
          : updated.reviewStatus === 'pending'
            ? review.sentToast
            : t.updatedToast,
      )
    } catch (err) {
      setListingsError(err instanceof Error ? err.message : 'Update failed.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleToggleActive = async (item: Listing) => {
    const nextActive = !item.isActive
    setBusyId(item.id)
    setListingsError(null)
    try {
      await toggleListingActive(item.id, userId, nextActive)
      setMyListings((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, isActive: nextActive } : row,
        ),
      )
      onListingsChanged()
      onToast(nextActive ? t.active : t.hidden)
    } catch (err) {
      setListingsError(err instanceof Error ? err.message : 'Status update failed.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id: string) => {
    setBusyId(id)
    setListingsError(null)
    try {
      await deleteListing(id, userId)
      setMyListings((prev) => prev.filter((row) => row.id !== id))
      setConfirmDeleteId(null)
      onListingsChanged()
      onToast(t.deletedToast)
    } catch (err) {
      setListingsError(err instanceof Error ? err.message : 'Delete failed.')
    } finally {
      setBusyId(null)
    }
  }

  const lastMessage = activeConversation?.messages.at(-1)

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeConversation || !replyText.trim()) return

    setSendingReply(true)
    setInboxError(null)
    try {
      await insertMessage({
        listingId: activeConversation.listingId,
        senderId: userId,
        receiverId: activeConversation.otherUserId,
        body: replyText.trim(),
      })
      setReplyText('')
      setInboxTick((tick) => tick + 1)
    } catch (err) {
      setInboxError(err instanceof Error ? err.message : 'Reply failed.')
    } finally {
      setSendingReply(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-drawer-title"
    >
      <aside
        className="animate-modal-in flex h-full w-full max-w-2xl flex-col border-l-2 border-ink bg-canvas shadow-[-8px_0px_0px_#0a0a0a]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between border-b border-rule-strong bg-gorilla-plum px-6 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar
              name={profile?.fullName || userEmail || 'U'}
              url={profile?.avatarUrl}
              className="h-10 w-10 text-sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gorilla-lavender">
                {t.title}
              </p>
              <h2
                id="account-drawer-title"
                className="truncate font-display text-lg font-bold tracking-tight"
              >
                {profile?.fullName || userEmail}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="ml-auto mr-2 h-10 shrink-0 px-3 text-sm font-semibold text-white underline-offset-4 hover:underline"
          >
            {COPY[lang].nav.signOut}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/60 text-white hover:bg-white hover:text-gorilla-plum"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isAdmin && (
          <Link
            to="/admin"
            onClick={onClose}
            className="flex min-h-11 items-center gap-2 border-b border-rule-strong bg-ink px-6 text-sm font-bold text-white hover:bg-gorilla"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {review.adminLink}
            {reviewCount > 0 && (
              <span className="bg-white px-1.5 text-xs text-ink">{reviewCount}</span>
            )}
          </Link>
        )}

        {/* Tab switcher */}
        <div className="grid grid-cols-4 border-b border-rule-strong bg-gorilla-tint max-sm:[&>button]:gap-1 max-sm:[&>button]:text-[10px] max-sm:[&>button]:tracking-normal">
          <button
            type="button"
            onClick={() => setTab('listings')}
            className={`flex h-11 items-center justify-center gap-2 text-sm font-bold transition-colors ${
              tab === 'listings'
                ? 'bg-gorilla text-white'
                : 'text-ink hover:bg-white'
            }`}
          >
            <Building2 className="hidden h-3.5 w-3.5 sm:block" />
            <span>{t.tabListings}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('searches')}
            className={`flex h-11 items-center justify-center gap-2 border-l border-rule-strong text-sm font-bold transition-colors ${
              tab === 'searches'
                ? 'bg-gorilla text-white'
                : 'text-ink hover:bg-white'
            }`}
          >
            <Search className="hidden h-3.5 w-3.5 sm:block" />
            <span>{COPY[lang].search.savedTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`flex h-11 items-center justify-center gap-2 border-l border-rule-strong text-sm font-bold transition-colors ${
              tab === 'inbox'
                ? 'bg-gorilla text-white'
                : 'text-ink hover:bg-white'
            }`}
          >
            <Inbox className="hidden h-3.5 w-3.5 sm:block" />
            <span>{t.tabInbox}</span>
            {unreadCount > 0 && (
              <span className="bg-gorilla-plum px-1.5 text-xs text-white">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`flex h-11 items-center justify-center gap-2 border-l border-rule-strong text-sm font-bold transition-colors ${
              tab === 'profile'
                ? 'bg-gorilla text-white'
                : 'text-ink hover:bg-white'
            }`}
          >
            <User className="hidden h-3.5 w-3.5 sm:block" />
            <span>{COPY[lang].profile.tab}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'profile' ? (
            <ProfileForm
              key={profile?.id ?? 'none'}
              lang={lang}
              userId={userId}
              profile={profile}
              onSaved={onProfileSaved}
              onToast={onToast}
            />
          ) : tab === 'searches' ? (
            <SavedSearches lang={lang} userId={userId} onOpen={onClose} />
          ) : tab === 'listings' ? (
            /* ── MY LISTINGS TAB ── */
            <div className="space-y-4">
              {listingsError && (
                <div className="flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-xs text-ink">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
                  <span>{listingsError}</span>
                </div>
              )}

              {listingsLoading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-xs text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-gorilla" />
                  {t.loading}
                </div>
              ) : myListings.length === 0 ? (
                <div className="border-2 border-dashed border-rule-strong bg-surface px-6 py-14 text-center">
                  <Building2 className="mx-auto h-7 w-7 text-gorilla" />
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">
                    {t.emptyListingsTitle}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
                    {t.emptyListingsBody}
                  </p>
                </div>
              ) : (
                myListings.map((item) => {
                  const isEditing = editingId === item.id
                  const isConfirmingDelete = confirmDeleteId === item.id
                  const isBusy = busyId === item.id

                  return (
                    <article
                      key={item.id}
                      className="border border-rule-strong bg-canvas p-4"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-ink">
                            {COPY[lang].post.headline}
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                            />
                          </label>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label className="block text-sm font-semibold text-ink">
                              {item.listingKind === 'available'
                                ? COPY[lang].post.priceAvailable
                                : COPY[lang].post.priceWanted}{' '}
                              (RWF)
                              <input
                                type="number"
                                min={10_000}
                                step={5_000}
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                              />
                            </label>
                            <label className="block text-sm font-semibold text-ink">
                              {COPY[lang].post.billingPeriod}
                              <select
                                value={editBilling}
                                onChange={(e) => setEditBilling(e.target.value as BillingPeriod)}
                                className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                              >
                                <option value="month">{COPY[lang].post.billingMonth}</option>
                                <option value="night">{COPY[lang].post.billingNight}</option>
                              </select>
                            </label>
                            {item.listingKind === 'available' && (
                              <label className="block text-sm font-semibold text-ink">
                                {COPY[lang].post.deposit}
                                <input
                                  type="number"
                                  min={0}
                                  step={5_000}
                                  value={editDeposit}
                                  onChange={(e) => setEditDeposit(e.target.value)}
                                  className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                                />
                              </label>
                            )}
                            <label className="block text-sm font-semibold text-ink">
                              {item.listingKind === 'available'
                                ? COPY[lang].post.availableFrom
                                : COPY[lang].post.targetMoveIn}
                              <input
                                type="date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                                className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                              />
                            </label>
                            <label className="block text-sm font-semibold text-ink">
                              {COPY[lang].post.phone}
                              <input
                                type="tel"
                                value={editPhone}
                                onChange={(e) => setEditPhone(e.target.value)}
                                className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                              />
                            </label>
                            <label className="block text-sm font-semibold text-ink">
                              {COPY[lang].post.email}
                              <input
                                type="email"
                                value={editEmail}
                                onChange={(e) => setEditEmail(e.target.value)}
                                className="mt-1 h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                              />
                            </label>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <label className="flex cursor-pointer items-center gap-1.5 border border-rule-strong bg-gorilla-tint px-2.5 py-1.5 text-xs font-semibold text-ink">
                              <input
                                type="checkbox"
                                checked={editFurnished}
                                onChange={(e) => setEditFurnished(e.target.checked)}
                                className="accent-gorilla"
                              />
                              {COPY[lang].card.furnished}
                            </label>
                            <label className="flex cursor-pointer items-center gap-1.5 border border-rule-strong bg-gorilla-tint px-2.5 py-1.5 text-xs font-semibold text-ink">
                              <input
                                type="checkbox"
                                checked={editBills}
                                onChange={(e) => setEditBills(e.target.checked)}
                                className="accent-gorilla"
                              />
                              {COPY[lang].card.billsIncl}
                            </label>
                          </div>
                          <label className="block text-sm font-semibold text-ink">
                            {COPY[lang].post.description}
                            <textarea
                              rows={4}
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className="mt-1 w-full resize-y border border-rule-strong bg-canvas p-3 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
                            />
                          </label>
                          <HouseholdFields
                            idPrefix={`edit-${item.id}`}
                            lang={lang}
                            kind={item.listingKind}
                            value={editHousehold}
                            onChange={setEditHousehold}
                          />
                          <p className="text-sm text-ink-muted">{review.editHint}</p>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => setEditingId(null)}
                              className="h-8 border border-rule-strong bg-canvas px-3 text-xs font-bold text-ink hover:bg-surface"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => void handleSaveEdit(item)}
                              className="inline-flex h-8 items-center gap-1.5 border border-gorilla bg-gorilla px-3.5 text-xs font-bold text-white hover:bg-gorilla-hover disabled:opacity-60"
                            >
                              {savingEdit && (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              )}
                              {t.saveChanges}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="border border-gorilla-hover/35 bg-gorilla-tint px-2 py-0.5 text-xs font-semibold text-gorilla-hover">
                              {translatePropertyType(item.propertyType, lang)}
                            </span>
                            <span
                              className={`border px-2 py-0.5 text-xs font-semibold ${
                                item.reviewStatus === 'approved' && item.isActive
                                  ? 'border-gorilla bg-gorilla text-white'
                                  : 'border-rule-strong bg-surface text-ink-muted'
                              }`}
                            >
                              {item.reviewStatus !== 'approved'
                                ? review.status[item.reviewStatus]
                                : item.isActive
                                  ? t.active
                                  : t.hidden}
                            </span>
                          </div>

                          <h3 className="mt-2 font-display text-base font-bold text-ink">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {item.city} · {item.neighborhood} ·{' '}
                            <strong className="text-ink">
                              {formatRWF(item.priceRwf)}
                              {translateBillingSuffix(item.billingPeriod, lang)}
                            </strong>
                          </p>

                          {item.reviewStatus !== 'approved' && (
                            <p className="mt-2 text-sm text-ink">
                              {item.reviewStatus === 'pending'
                                ? review.pendingBody
                                : review.rejectedBody}
                              {item.reviewNote && (
                                <strong className="mt-1 block">{item.reviewNote}</strong>
                              )}
                            </p>
                          )}

                          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-rule pt-3">
                            <Link
                              to={`/property/${item.id}`}
                              onClick={onClose}
                              className="inline-flex h-8 items-center gap-1 border border-gorilla bg-gorilla-tint px-2.5 text-xs font-semibold text-gorilla-hover hover:bg-gorilla hover:text-white"
                            >
                              {COPY[lang].search.open}
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEdit(item)}
                              className="inline-flex h-8 items-center gap-1.5 border border-rule-strong bg-canvas px-2.5 text-xs font-semibold text-ink hover:bg-gorilla-tint"
                            >
                              <Pencil className="h-3 w-3" />
                              {t.edit}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleActive(item)}
                              className="inline-flex h-8 items-center gap-1.5 border border-rule-strong bg-canvas px-2.5 text-xs font-semibold text-ink hover:bg-gorilla-tint disabled:opacity-60"
                            >
                              {item.isActive ? (
                                <EyeOff className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                              {item.isActive ? t.hideBtn : t.activateBtn}
                            </button>

                            {isConfirmingDelete ? (
                              <div className="ml-auto flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-8 border border-rule-strong bg-canvas px-2.5 text-xs font-semibold text-ink"
                                >
                                  {t.cancel}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDelete(item.id)}
                                  className="inline-flex h-8 items-center gap-1 border border-ink bg-ink px-2.5 text-xs font-bold text-white hover:bg-gorilla"
                                >
                                  {isBusy && (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  )}
                                  {t.confirmDelete}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="ml-auto inline-flex h-8 items-center gap-1 border border-rule px-2.5 text-xs font-semibold text-ink-muted hover:border-ink hover:text-ink"
                              >
                                <Trash2 className="h-3 w-3" />
                                {t.deleteBtn}
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </article>
                  )
                })
              )}
            </div>
          ) : (
            /* ── INBOX TAB ── */
            <div className="flex h-full flex-col space-y-4">
              {inboxError && (
                <div className="flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-xs text-ink">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
                  <span>{inboxError}</span>
                </div>
              )}

              {inboxLoading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-xs text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-gorilla" />
                  {t.loading}
                </div>
              ) : activeConversation ? (
                <div className="flex flex-1 flex-col border border-rule-strong bg-canvas">
                  {/* Thread header */}
                  <div className="flex items-center justify-between gap-2 border-b border-rule-strong bg-gorilla-tint px-4 py-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveConvKey(null)}
                        className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-gorilla hover:underline"
                      >
                        <ArrowLeft className="h-3 w-3" />
                        {t.backToThreads}
                      </button>
                      <p className="truncate font-display text-sm font-bold text-ink">
                        {activeConversation.otherUserName}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {activeConversation.listingTitle}
                      </p>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {activeConversation.messages.map((msg) => {
                      const isMine = msg.senderId === userId
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] border px-3.5 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'border-gorilla-hover bg-gorilla-hover text-white'
                                : 'border-rule-strong bg-gorilla-tint text-ink'
                            }`}
                          >
                            <p>{msg.body}</p>
                          </div>
                          <span className="mt-1 text-xs text-ink-subtle">
                            {isMine ? t.you : activeConversation.otherUserName} ·{' '}
                            {translateRelativePosted(msg.createdAt, lang)}
                            {msg.id === lastMessage?.id &&
                              isMine &&
                              ` · ${msg.isRead ? COPY[lang].messages.seen : COPY[lang].messages.sent}`}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  {/* Reply form */}
                  <form
                    onSubmit={(e) => void handleSendReply(e)}
                    className="flex gap-2 border-t border-rule-strong bg-surface p-3"
                  >
                    <input
                      type="text"
                      required
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={t.replyPlaceholder}
                      className="h-10 flex-1 border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 border border-gorilla bg-gorilla px-4 text-sm font-bold text-white hover:bg-gorilla-hover disabled:opacity-60"
                    >
                      {sendingReply ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">{t.sendReply}</span>
                    </button>
                  </form>
                </div>
              ) : conversations.length === 0 ? (
                <div className="border-2 border-dashed border-rule-strong bg-surface px-6 py-14 text-center">
                  <Inbox className="mx-auto h-7 w-7 text-gorilla" />
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">
                    {t.emptyInboxTitle}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
                    {t.emptyInboxBody}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {conversations.map((conv) => {
                    const last = conv.messages[conv.messages.length - 1]
                    return (
                      <button
                        key={conv.key}
                        type="button"
                        onClick={() => setActiveConvKey(conv.key)}
                        className="flex w-full items-start justify-between gap-3 border border-rule-strong bg-canvas p-4 text-left transition-colors hover:border-gorilla hover:bg-gorilla-tint"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <Avatar
                            name={conv.otherUserName}
                            url={conv.otherUserAvatar}
                            className="h-9 w-9 border border-gorilla-plum text-xs"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-ink">
                              {conv.otherUserName}
                            </p>
                            <p className="truncate text-xs font-semibold text-gorilla-hover">
                              {conv.listingTitle}
                            </p>
                            {last && (
                              <p className="mt-1 line-clamp-1 text-xs text-ink-muted">
                                {last.senderId === userId ? `${t.you}: ` : ''}
                                {last.body}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-xs text-ink-subtle">
                            {translateRelativePosted(conv.lastMessageAt, lang)}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span className="bg-gorilla px-1.5 py-0.5 text-xs font-semibold text-white">
                              {conv.unreadCount} {COPY[lang].messages.unread}
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
