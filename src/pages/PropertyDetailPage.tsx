import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Link2,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Receipt,
  Send,
  Sofa,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar.tsx'
import { RoomBlueprint } from '../components/RoomBlueprint.tsx'
import {
  AMENITY_GROUP_LABELS,
  AMENITY_GROUPS,
  getAmenityItem,
  getAmenityLabel,
} from '../lib/amenities.ts'
import { getHouseholdFacts } from '../lib/household.ts'
import { fetchListingById, insertMessage, insertReport } from '../lib/database.ts'
import {
  COPY,
  translateBillingSuffix,
  translateMoveIn,
  translatePropertyType,
  translateRelativePosted,
  type Language,
} from '../lib/i18n.ts'
import type { Listing, UserProfile } from '../types/listing.ts'
import {
  formatRWF,
  formatTelUrl,
  formatWhatsAppUrl,
} from '../utils/format.ts'

interface PropertyDetailPageProps {
  lang: Language
  currentUserId: string | null
  profile: UserProfile | null
  savedIds: string[]
  onToggleSave: (id: string) => void
  onRequireAuth: (reason: string) => void
  onToast: (message: string) => void
}

export function PropertyDetailPage({
  lang,
  currentUserId,
  profile,
  savedIds,
  onToggleSave,
  onRequireAuth,
  onToast,
}: PropertyDetailPageProps) {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  // Back to the same search when the visitor came from one
  const from = (location.state as { from?: string } | null)?.from
  const backTo = from?.startsWith('/search') ? from : '/search'
  const t = COPY[lang].detail
  const r = COPY[lang].report
  const c = COPY[lang].card

  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const [senderContact, setSenderContact] = useState(profile?.phone ?? '')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<string>('Scam / Fraud')
  const [reportDetails, setReportDetails] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportSubmitted, setReportSubmitted] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [id])

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!id) {
        if (!cancelled) {
          setListing(null)
          setLoading(false)
        }
        return
      }
      setLoading(true)
      setError(null)
      setActiveImageIndex(0)
      setSent(false)
      try {
        const result = await fetchListingById(id)
        if (!cancelled) {
          setListing(result)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load listing.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!lightboxOpen || !listing || listing.images.length === 0) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false)
      } else if (e.key === 'ArrowRight') {
        setActiveImageIndex((prev) => (prev + 1) % listing.images.length)
      } else if (e.key === 'ArrowLeft') {
        setActiveImageIndex(
          (prev) => (prev - 1 + listing.images.length) % listing.images.length,
        )
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxOpen, listing])

  useEffect(() => {
    if (!reportOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReportOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [reportOpen])

  useEffect(() => {
    if (!copiedLink) return
    const timer = window.setTimeout(() => setCopiedLink(false), 2400)
    return () => window.clearTimeout(timer)
  }, [copiedLink])

  const handleCopyLink = async () => {
    const shareUrl = window.location.href
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      onToast(t.linkCopied)
    } catch {
      // Fallback for restricted clipboard permissions
      window.prompt(t.shareLink, shareUrl)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!listing || !message.trim() || !senderContact.trim()) return

    if (!currentUserId) {
      onRequireAuth(COPY[lang].auth.needMessage)
      return
    }

    setSending(true)
    setSendError(null)
    try {
      await insertMessage({
        listingId: listing.id,
        senderId: currentUserId,
        receiverId: listing.ownerId ?? null,
        senderContact: senderContact.trim(),
        body: message.trim(),
      })
      setSent(true)
      setMessage('')
      onToast(`${COPY[lang].toasts.messageSent} ${listing.contactName}`)
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Unable to send message.',
      )
    } finally {
      setSending(false)
    }
  }

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!listing) return

    setReportSubmitting(true)
    setReportError(null)
    try {
      await insertReport({
        listingId: listing.id,
        reporterId: currentUserId,
        reason: reportReason,
        details: reportDetails,
      })
      setReportSubmitted(true)
      onToast(r.doneTitle)
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'Unable to submit report.',
      )
    } finally {
      setReportSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-44 animate-pulse bg-surface" />
        <div className="aspect-[16/9] w-full animate-pulse border border-rule bg-surface" />
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-8 w-2/3 animate-pulse bg-surface" />
            <div className="h-24 w-full animate-pulse bg-surface" />
          </div>
          <div className="h-96 animate-pulse border border-rule bg-surface lg:col-span-4" />
        </div>
      </div>
    )
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Link
          to={backTo}
          className="mb-8 inline-flex h-10 items-center gap-2 border border-rule-strong bg-canvas px-4 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-gorilla hover:bg-gorilla-tint"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backToListings}
        </Link>

        <div className="border-2 border-ink bg-gorilla-tint p-10 text-center shadow-[6px_6px_0px_#4c1d95]">
          <AlertCircle className="mx-auto h-9 w-9 text-gorilla" />
          <h1 className="mt-4 font-display text-3xl font-bold text-ink">
            {t.notFoundTitle}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            {error ?? t.notFoundBody}
          </p>
          <Link
            to={backTo}
            className="mt-6 inline-flex h-11 items-center gap-2 border border-gorilla bg-gorilla px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.backToListings}
          </Link>
        </div>
      </div>
    )
  }

  const isAvailable = listing.listingKind === 'available'
  const isSaved = savedIds.includes(listing.id)
  const translatedType = translatePropertyType(listing.propertyType, lang)
  const hasPhotos = listing.images.length > 0
  const currentImage = hasPhotos ? listing.images[activeImageIndex] : undefined
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  const whatsAppText =
    lang === 'fr'
      ? isAvailable
        ? `Bonjour ${listing.contactName}, j’ai vu votre ${translatedType} à ${listing.neighborhood} (${listing.city}) à ${formatRWF(listing.priceRwf)}${translateBillingSuffix(listing.billingPeriod, lang)} sur smallbigroom-chambrette.com : ${shareUrl}`
        : `Bonjour ${listing.contactName}, j’ai vu votre recherche (${translatedType}) à ${listing.city} sur smallbigroom-chambrette.com : ${shareUrl}`
      : isAvailable
        ? `Hello ${listing.contactName}, I saw your ${listing.propertyType} in ${listing.neighborhood} (${listing.city}) listed for ${formatRWF(listing.priceRwf)}${translateBillingSuffix(listing.billingPeriod, lang)} on smallbigroom-chambrette.com: ${shareUrl}`
        : `Hello ${listing.contactName}, I saw your ${listing.propertyType} request in ${listing.city} on smallbigroom-chambrette.com: ${shareUrl}`

  const groupedAmenities = AMENITY_GROUPS.map((groupKey) => {
    const items = listing.amenities.filter(
      (key) => (getAmenityItem(key)?.group ?? 'comfort') === groupKey,
    )
    return { groupKey, items }
  }).filter((group) => group.items.length > 0)

  const householdFacts = getHouseholdFacts(
    listing.household,
    listing.listingKind,
    lang,
  )

  return (
    <div className="bg-canvas">
      {/* Top back bar */}
      <div className="border-b border-rule-strong bg-gorilla-tint">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            to={backTo}
            className="inline-flex h-9 items-center gap-2 border border-rule-strong bg-canvas px-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-gorilla hover:bg-gorilla hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backToListings}
          </Link>

          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <span className="border border-gorilla-hover/35 bg-canvas px-2 py-0.5 font-semibold text-gorilla-hover">
              {isAvailable ? t.available : t.wanted}
            </span>
            {!listing.isActive && (
              <span className="border border-ink bg-ink px-2 py-0.5 font-semibold text-white">
                {t.hiddenBadge}
              </span>
            )}
            {listing.refNo !== undefined && (
              <span>
                {COPY[lang].search.ref} #{listing.refNo}
              </span>
            )}
            <span className="hidden sm:inline">
              {translateRelativePosted(listing.createdAt, lang)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Full-width Photo Gallery */}
        {isAvailable && (
          <div className="mb-8">
            <div className="group relative aspect-[16/9] max-h-[540px] w-full overflow-hidden border-2 border-ink bg-surface shadow-[6px_6px_0px_#4c1d95]">
              {hasPhotos && currentImage ? (
                <>
                  <img
                    src={currentImage}
                    alt={`${listing.title} — ${activeImageIndex + 1}`}
                    onClick={() => setLightboxOpen(true)}
                    className="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 border border-ink bg-canvas/95 px-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink transition-colors hover:border-gorilla hover:bg-gorilla hover:text-white"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.fullscreenHint}</span>
                    <span>
                      {activeImageIndex + 1}/{listing.images.length}
                    </span>
                  </button>

                  {listing.images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIndex(
                            (prev) =>
                              (prev - 1 + listing.images.length) %
                              listing.images.length,
                          )
                        }
                        aria-label="Previous photo"
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-ink bg-canvas/95 text-ink hover:bg-gorilla hover:text-white"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIndex(
                            (prev) => (prev + 1) % listing.images.length,
                          )
                        }
                        aria-label="Next photo"
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-ink bg-canvas/95 text-ink hover:bg-gorilla hover:text-white"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <RoomBlueprint
                  id={listing.id}
                  propertyType={listing.propertyType}
                  areaSqm={listing.areaSqm}
                  bedrooms={listing.bedrooms}
                  furnished={listing.furnished}
                  title={listing.title}
                />
              )}
            </div>

            {/* Thumbnail Switcher */}
            {listing.images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5 md:grid-cols-6">
                {listing.images.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`View photo ${index + 1}`}
                    aria-pressed={index === activeImageIndex}
                    className={`aspect-[4/3] overflow-hidden border-2 bg-surface transition-all ${
                      index === activeImageIndex
                        ? 'border-gorilla shadow-[3px_3px_0px_#4c1d95]'
                        : 'border-rule-strong opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${listing.title} thumbnail ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Spacious 2-column desktop layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* ── LEFT COLUMN (Details & Amenities) ── */}
          <div className="space-y-8 lg:col-span-8">
            {/* Title & Location */}
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 border border-gorilla bg-gorilla px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                  <Building2 className="h-3.5 w-3.5" />
                  {translatedType}
                </span>
                <span className="inline-flex items-center gap-1.5 border border-rule-strong bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                  <MapPin className="h-3.5 w-3.5 text-gorilla" />
                  {listing.neighborhood}, {listing.city}
                </span>
              </div>

              <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-ink sm:text-4xl">
                {listing.title}
              </h1>
            </div>

            {/* Structured Specs Bar */}
            <div className="grid grid-cols-2 gap-px border-2 border-ink bg-ink sm:grid-cols-3 md:grid-cols-5">
              <div className="bg-gorilla-tint p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
                  {isAvailable
                    ? listing.billingPeriod === 'night'
                      ? t.nightlyRate
                      : t.monthlyRent
                    : t.maxBudget}
                </p>
                <p className="mt-1 font-mono text-base font-bold text-ink">
                  {formatRWF(listing.priceRwf)}
                  <span className="ml-0.5 text-[11px] font-medium text-ink-muted">
                    {translateBillingSuffix(listing.billingPeriod, lang)}
                  </span>
                </p>
              </div>

              <div className="bg-canvas p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  {t.deposit}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-ink">
                  {listing.depositRwf !== null
                    ? formatRWF(listing.depositRwf)
                    : '—'}
                </p>
              </div>

              <div className="bg-canvas p-4">
                <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <Sofa className="h-3 w-3" />
                  {t.furnishing}
                </p>
                <p className="mt-1 text-sm font-bold text-ink">
                  {listing.furnished ? c.furnished : c.unfurnished}
                </p>
              </div>

              <div className="bg-canvas p-4">
                <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <Receipt className="h-3 w-3" />
                  {t.bills}
                </p>
                <p className="mt-1 text-sm font-bold text-ink">
                  {listing.billsIncluded ? t.included : t.excluded}
                </p>
              </div>

              <div className="col-span-2 bg-canvas p-4 sm:col-span-1">
                <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <Calendar className="h-3 w-3" />
                  {t.moveIn}
                </p>
                <p className="mt-1 text-sm font-bold text-ink">
                  {translateMoveIn(listing.availableFrom, lang)}
                </p>
              </div>
            </div>

            {householdFacts.length > 0 && (
              <section className="border-t border-rule-strong pt-6">
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                  {isAvailable
                    ? COPY[lang].household.titleRoom
                    : COPY[lang].household.titlePersonDetail}
                </h2>
                <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
                  {householdFacts.map((fact) => (
                    <div
                      key={fact.label}
                      className="flex justify-between gap-4 border-b border-rule py-2.5 text-sm"
                    >
                      <dt className="text-ink-muted">{fact.label}</dt>
                      <dd className="text-right font-semibold text-ink">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Description */}
            <section className="border-t border-rule-strong pt-6">
              <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                {isAvailable ? t.descriptionTitle : t.descriptionWantedTitle}
              </h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink">
                {listing.description}
              </p>
            </section>

            {/* Grouped Amenities Grid */}
            <section className="border-t border-rule-strong pt-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                  {t.amenitiesTitle}
                </h2>
                {listing.amenities.length > 0 && (
                  <span className="border border-gorilla bg-gorilla-tint px-2 py-0.5 font-mono text-[11px] font-semibold text-gorilla-hover">
                    {listing.amenities.length}
                  </span>
                )}
              </div>

              {groupedAmenities.length === 0 ? (
                <p className="border border-dashed border-rule-strong bg-surface px-4 py-5 text-sm text-ink-muted">
                  {t.amenitiesEmpty}
                </p>
              ) : (
                <div className="space-y-6">
                  {groupedAmenities.map(({ groupKey, items }) => (
                    <div key={groupKey}>
                      <h3 className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-gorilla-hover">
                        {AMENITY_GROUP_LABELS[groupKey][lang]}
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                        {items.map((amenityKey) => {
                          const meta = getAmenityItem(amenityKey)
                          const Icon = meta?.icon ?? Check
                          return (
                            <div
                              key={amenityKey}
                              className="flex items-center gap-2.5 border border-rule-strong bg-canvas px-3 py-2.5 text-sm font-medium text-ink"
                            >
                              <Icon className="h-4 w-4 shrink-0 text-gorilla" />
                              <span className="truncate">
                                {getAmenityLabel(amenityKey, lang)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* ── RIGHT COLUMN (Sticky Contact Card) ── */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="border-2 border-ink bg-canvas shadow-[6px_6px_0px_#0a0a0a]">
              {/* Bold purple header */}
              <div className="flex items-center gap-3.5 border-b border-ink bg-gorilla-plum p-5 text-white">
                <Avatar
                  name={listing.contactName}
                  url={listing.contactAvatar}
                  className="h-14 w-14 text-lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-base font-bold">
                      {listing.contactName}
                    </p>
                    {listing.verified && (
                      <BadgeCheck
                        className="h-4 w-4 shrink-0 text-gorilla-lavender"
                        aria-label="Verified"
                      />
                    )}
                  </div>
                  <p className="truncate font-mono text-[11px] uppercase tracking-wider text-gorilla-lavender/90">
                    {listing.verified
                      ? isAvailable
                        ? t.verifiedLister
                        : t.verifiedMember
                      : isAvailable
                        ? c.ownerFallback
                        : c.seekerFallback}
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-5">
                {listing.contactBio && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                    {listing.contactBio}
                  </p>
                )}

                {/* Price readout */}
                <div className="border border-rule-strong bg-gorilla-tint px-4 py-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
                    {isAvailable
                      ? listing.billingPeriod === 'night'
                        ? t.nightlyRate
                        : t.monthlyRent
                      : t.maxBudget}
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-bold text-ink">
                    {formatRWF(listing.priceRwf)}
                    <span className="ml-1 text-xs font-medium text-ink-muted">
                      {translateBillingSuffix(listing.billingPeriod, lang)}
                    </span>
                  </p>
                </div>

                {/* Action buttons */}
                <div className="space-y-2.5">
                  <a
                    href={formatWhatsAppUrl(listing.contactPhone, whatsAppText)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 border border-gorilla bg-gorilla px-4 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {t.whatsapp}
                  </a>

                  <a
                    href={formatTelUrl(listing.contactPhone)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 border border-ink bg-canvas px-4 font-mono text-xs font-semibold text-ink transition-colors hover:bg-surface"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {t.call} {listing.contactPhone}
                  </a>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="inline-flex h-9 items-center justify-center gap-1.5 border border-rule-strong bg-canvas px-2 text-[11px] font-semibold uppercase tracking-wider text-ink transition-colors hover:border-gorilla hover:bg-gorilla-tint"
                    >
                      {copiedLink ? (
                        <Check className="h-3.5 w-3.5 text-gorilla" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      {copiedLink ? t.linkCopied : t.shareLink}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(listing.id)}
                      aria-pressed={isSaved}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 border px-2 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                        isSaved
                          ? 'border-ink bg-ink text-white'
                          : 'border-rule-strong bg-canvas text-ink hover:border-gorilla hover:bg-gorilla-tint'
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                      />
                      {isSaved ? t.saved : t.save}
                    </button>
                  </div>
                </div>

                {/* Inline Send Message Form */}
                <div className="border-t border-rule-strong pt-4">
                  <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-ink">
                    {t.inAppMessage}
                  </h2>

                  {sent ? (
                    <div className="flex items-start gap-2.5 border border-ink bg-gorilla-tint p-3.5 text-xs">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-gorilla text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="font-semibold text-ink">
                          {t.msgSentTitle} {listing.contactName}
                        </p>
                        <p className="text-ink-muted">{t.msgSentSub}</p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSendMessage} className="space-y-2.5">
                      {sendError && (
                        <div className="flex items-start gap-2 border border-ink bg-surface px-3 py-2 text-xs text-ink">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
                          <span>{sendError}</span>
                        </div>
                      )}

                      {!currentUserId && (
                        <p className="border-l-2 border-gorilla bg-gorilla-tint px-3 py-2 text-xs text-ink-muted">
                          {t.signInHint}{' '}
                          <button
                            type="button"
                            onClick={() => onRequireAuth(COPY[lang].auth.needMessage)}
                            className="font-semibold text-gorilla underline underline-offset-2"
                          >
                            {t.signInLink}
                          </button>{' '}
                          {t.signInHintEnd}
                        </p>
                      )}

                      <input
                        type="text"
                        required
                        value={senderContact}
                        onChange={(e) => setSenderContact(e.target.value)}
                        placeholder={t.yourContact}
                        className="h-10 w-full border border-rule-strong bg-canvas px-3 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
                      />
                      <textarea
                        required
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={
                          lang === 'fr'
                            ? `Bonjour ${listing.contactName.split(' ')[0]}, ...`
                            : `Hi ${listing.contactName.split(' ')[0]}, ...`
                        }
                        className="w-full resize-none border border-rule-strong bg-canvas p-3 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
                      />
                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 border border-ink bg-ink text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-gorilla hover:bg-gorilla disabled:opacity-60"
                      >
                        {sending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {t.sendMessage}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* Subtle Report / Flag Listing trigger */}
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setReportError(null)
                  setReportSubmitted(false)
                  setReportOpen(true)
                }}
                className="inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-ink-subtle transition-colors hover:text-gorilla"
              >
                <Flag className="h-3.5 w-3.5" />
                {r.button}
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Report Listing Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
          onClick={() => setReportOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div
            className="animate-modal-in w-full max-w-md border-2 border-ink bg-canvas shadow-[8px_8px_0px_#0a0a0a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-rule-strong bg-gorilla-plum px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4 text-gorilla-lavender" />
                <h2
                  id="report-modal-title"
                  className="font-display text-base font-bold tracking-tight"
                >
                  {r.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label={r.close}
                className="flex h-7 w-7 items-center justify-center border border-white/60 text-white hover:bg-white hover:text-gorilla-plum"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              {reportSubmitted ? (
                <div className="space-y-4 text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center border border-ink bg-gorilla text-white">
                    <Check className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">
                      {r.doneTitle}
                    </h3>
                    <p className="mt-1 text-sm text-ink-muted">{r.doneBody}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="h-10 w-full border border-ink bg-ink text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla"
                  >
                    {r.close}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitReport} className="space-y-4">
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {r.subtitle}
                  </p>

                  {reportError && (
                    <div className="flex items-start gap-2 border border-ink bg-surface px-3 py-2 text-xs text-ink">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
                      <span>{reportError}</span>
                    </div>
                  )}

                  <fieldset className="space-y-1.5">
                    <legend className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      {r.reasonLabel} *
                    </legend>
                    {r.reasons.map((option) => {
                      const active = reportReason === option.key
                      return (
                        <label
                          key={option.key}
                          className={`flex cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-gorilla bg-gorilla text-white'
                              : 'border-rule-strong bg-canvas text-ink hover:border-gorilla hover:bg-gorilla-tint'
                          }`}
                        >
                          <input
                            type="radio"
                            name="report-reason"
                            value={option.key}
                            checked={active}
                            onChange={() => setReportReason(option.key)}
                            className="sr-only"
                          />
                          <span
                            className={`h-2.5 w-2.5 shrink-0 border ${
                              active
                                ? 'border-white bg-white'
                                : 'border-ink bg-transparent'
                            }`}
                          />
                          <span>{option.label}</span>
                        </label>
                      )
                    })}
                  </fieldset>

                  <div>
                    <label
                      htmlFor="report-details"
                      className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      {r.detailsLabel}
                    </label>
                    <textarea
                      id="report-details"
                      rows={3}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder={r.detailsPh}
                      className="w-full resize-none border border-rule-strong bg-canvas p-3 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={reportSubmitting}
                      onClick={() => setReportOpen(false)}
                      className="h-10 border border-rule-strong bg-canvas px-4 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface disabled:opacity-60"
                    >
                      {r.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={reportSubmitting}
                      className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gorilla-hover disabled:opacity-60"
                    >
                      {reportSubmitting && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      {r.submit}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && hasPhotos && currentImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/95 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={t.closeLightbox}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center border border-white/60 bg-ink text-white hover:bg-gorilla"
          >
            <X className="h-5 w-5" />
          </button>

          {listing.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveImageIndex(
                    (prev) =>
                      (prev - 1 + listing.images.length) % listing.images.length,
                  )
                }}
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/60 bg-ink text-white hover:bg-gorilla"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveImageIndex(
                    (prev) => (prev + 1) % listing.images.length,
                  )
                }}
                aria-label="Next photo"
                className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/60 bg-ink text-white hover:bg-gorilla"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <img
            src={currentImage}
            alt={`${listing.title} fullscreen ${activeImageIndex + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] border-2 border-white object-contain"
          />

          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 border border-white/50 bg-ink px-3 py-1 font-mono text-xs text-white">
            {activeImageIndex + 1} / {listing.images.length}
          </span>
        </div>
      )}
    </div>
  )
}
