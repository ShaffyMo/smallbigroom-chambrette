import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Link2,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Send,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar.tsx'
import { getAmenityItem, getAmenityLabel } from '../lib/amenities.ts'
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
import type { Listing } from '../types/listing.ts'
import { formatRWF, formatTelUrl, formatWhatsAppUrl } from '../utils/format.ts'

interface PropertyDetailPageProps {
  lang: Language
  currentUserId: string | null
  savedIds: string[]
  onToggleSave: (id: string) => void
  onRequireAuth: (reason: string) => void
  onToast: (message: string) => void
}

export function PropertyDetailPage({
  lang,
  currentUserId,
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
    if (!listing || !message.trim()) return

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
          className="mb-8 inline-flex h-10 items-center gap-2 border border-rule-strong bg-canvas px-4 text-sm font-semibold text-ink transition-colors hover:border-gorilla hover:bg-gorilla-tint"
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
            className="mt-6 inline-flex h-11 items-center gap-2 border border-gorilla bg-gorilla px-6 text-sm font-bold text-white hover:bg-gorilla-hover"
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
        ? `Hello ${listing.contactName}, I saw your ${translatedType} in ${listing.neighborhood} (${listing.city}) listed for ${formatRWF(listing.priceRwf)}${translateBillingSuffix(listing.billingPeriod, lang)} on smallbigroom-chambrette.com: ${shareUrl}`
        : `Hello ${listing.contactName}, I saw your ${translatedType} request in ${listing.city} on smallbigroom-chambrette.com: ${shareUrl}`

  const facts = [
    { label: COPY[lang].filters.typeLabel, value: translatedType },
    { label: t.moveIn, value: translateMoveIn(listing.availableFrom, lang) },
    { label: t.furnishing, value: listing.furnished ? c.furnished : c.unfurnished },
    { label: t.bills, value: listing.billsIncluded ? t.included : t.excluded },
    ...(listing.depositRwf !== null
      ? [{ label: t.deposit, value: formatRWF(listing.depositRwf) }]
      : []),
    ...getHouseholdFacts(listing.household, listing.listingKind, lang),
  ]

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          to={backTo}
          className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-gorilla hover:underline hover:underline-offset-4"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToListings}
        </Link>

        {listing.reviewStatus !== 'approved' && (
          <div className="mb-6 border-2 border-ink bg-gorilla-tint p-4 text-sm text-ink">
            <p className="font-display text-lg font-bold">
              {COPY[lang].review.status[listing.reviewStatus]}
            </p>
            <p className="mt-1">
              {listing.reviewStatus === 'pending'
                ? COPY[lang].review.pendingBody
                : COPY[lang].review.rejectedBody}
            </p>
            {listing.reviewNote && (
              <p className="mt-1 font-semibold">{listing.reviewNote}</p>
            )}
            {listing.pendingImages.length > 0 && (
              <p className="mt-1">
                {COPY[lang].review.photosWaiting}: {listing.pendingImages.length}
              </p>
            )}
          </div>
        )}

        {/* Full-width Photo Gallery */}
        {hasPhotos && (
          <div className="mb-8">
            <div className="group relative aspect-[16/9] max-h-[540px] w-full overflow-hidden border-2 border-ink bg-surface shadow-[6px_6px_0px_#4c1d95]">
              {currentImage && (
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
                    className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 border border-ink bg-canvas/95 px-3 text-xs font-semibold text-ink transition-colors hover:border-gorilla hover:bg-gorilla hover:text-white"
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

        {/* On phones: title, contact, then the details. On desktop contact sits beside. */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] lg:gap-x-12">
          <header>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
              {listing.title}
            </h1>
            <p className="mt-3 flex items-center gap-1.5 text-base text-ink-muted">
              <MapPin className="h-4 w-4 shrink-0 text-gorilla" />
              {listing.neighborhood}, {listing.city}
            </p>
            <p className="mt-4 font-display text-3xl font-bold text-ink">
              {!isAvailable && (
                <span className="mr-2 text-base font-medium text-ink-muted">
                  {t.maxBudget}
                </span>
              )}
              {formatRWF(listing.priceRwf)}
              <span className="ml-1 text-base font-medium text-ink-muted">
                {translateBillingSuffix(listing.billingPeriod, lang)}
              </span>
            </p>
            {!listing.isActive && (
              <p className="mt-3 inline-block bg-ink px-2.5 py-1 text-sm font-semibold text-white">
                {t.hiddenBadge}
              </p>
            )}
          </header>

          <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="border-2 border-ink bg-canvas p-5 lg:sticky lg:top-24">
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={listing.contactName}
                  url={listing.contactAvatar}
                  className="h-14 w-14 border border-rule text-lg"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold text-ink">
                    {listing.contactName}
                  </p>
                  <p className="flex items-center gap-1 text-sm text-ink-muted">
                    {listing.verified && <BadgeCheck className="h-4 w-4 text-gorilla" />}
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

              {listing.contactBio && (
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink">
                  {listing.contactBio}
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <a
                  href={formatWhatsAppUrl(listing.contactPhone, whatsAppText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 bg-gorilla px-3 font-bold text-white hover:bg-gorilla-hover"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t.whatsapp}
                </a>
                <a
                  href={formatTelUrl(listing.contactPhone)}
                  className="inline-flex h-12 items-center justify-center gap-2 border border-ink bg-canvas px-3 font-bold text-ink hover:bg-surface"
                >
                  <Phone className="h-4 w-4" />
                  {t.call}
                </a>
              </div>
              {listing.contactEmail && (
                <a
                  href={`mailto:${encodeURIComponent(listing.contactEmail)}?subject=${encodeURIComponent(listing.title)}&body=${encodeURIComponent(whatsAppText)}`}
                  className="mt-2.5 inline-flex h-12 w-full items-center justify-center gap-2 border border-ink bg-canvas px-3 font-bold text-ink hover:bg-surface"
                >
                  <Mail className="h-4 w-4" />
                  {t.email}
                </a>
              )}
              <p className="mt-2 break-words text-center text-sm text-ink-muted">
                {listing.contactPhone}
                {listing.contactEmail && (
                  <>
                    <br />
                    {listing.contactEmail}
                  </>
                )}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSave(listing.id)}
                  aria-pressed={isSaved}
                  className={`inline-flex h-10 items-center justify-center gap-2 text-sm font-semibold ${
                    isSaved ? 'bg-gorilla-tint text-gorilla' : 'text-ink hover:bg-surface'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? t.saved : t.save}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex h-10 items-center justify-center gap-2 text-sm font-semibold text-ink hover:bg-surface"
                >
                  {copiedLink ? (
                    <Check className="h-4 w-4 text-gorilla" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  {copiedLink ? t.linkCopied : t.shareLink}
                </button>
              </div>

              <div className="mt-4 border-t border-rule pt-4">
                {currentUserId !== null && currentUserId === listing.ownerId ? (
                  <p className="text-sm text-ink-muted">{t.ownAd}</p>
                ) : !currentUserId ? (
                  <button
                    type="button"
                    onClick={() => onRequireAuth(COPY[lang].auth.needMessage)}
                    className="h-11 w-full border border-ink bg-canvas text-sm font-bold text-ink hover:bg-surface"
                  >
                    {t.signInToMessage}
                  </button>
                ) : sent ? (
                  <div role="status" className="bg-gorilla-tint p-3.5 text-sm">
                    <p className="font-semibold text-ink">
                      {t.msgSentTitle} {listing.contactName}
                    </p>
                    <p className="mt-0.5 text-ink-muted">{t.msgSentSub}</p>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="space-y-2.5">
                    <label
                      htmlFor="ad-message"
                      className="block font-display font-bold text-ink"
                    >
                      {t.messageTitle}
                    </label>
                    {sendError && (
                      <p role="alert" className="flex items-start gap-2 text-sm text-ink">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gorilla" />
                        {sendError}
                      </p>
                    )}
                    <textarea
                      id="ad-message"
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        lang === 'fr'
                          ? `Bonjour ${listing.contactName.split(' ')[0]}, ...`
                          : `Hi ${listing.contactName.split(' ')[0]}, ...`
                      }
                      className="w-full resize-y border border-rule-strong bg-canvas p-3 text-base text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla sm:text-sm"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 bg-ink text-sm font-bold text-white hover:bg-gorilla disabled:opacity-60"
                    >
                      {sending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {t.sendMessage}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </aside>

          <div className="space-y-9 lg:col-start-1">
            <section>
              <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                {t.keyFacts}
              </h2>
              <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
                {facts.map((fact) => (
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

            <section>
              <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                {isAvailable ? t.descriptionTitle : t.descriptionWantedTitle}
              </h2>
              <p className="mt-3 max-w-prose whitespace-pre-line text-base leading-relaxed text-ink">
                {listing.description}
              </p>
            </section>

            {listing.amenities.length > 0 && (
              <section>
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                  {t.amenitiesTitle}
                </h2>
                <ul className="mt-3 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                  {listing.amenities.map((key) => {
                    const Icon = getAmenityItem(key)?.icon ?? Check
                    return (
                      <li key={key} className="flex items-center gap-3 text-sm text-ink">
                        <Icon className="h-5 w-5 shrink-0 text-gorilla" />
                        {getAmenityLabel(key, lang)}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 text-sm text-ink-muted">
              <p>
                {listing.refNo !== undefined &&
                  `${COPY[lang].search.ref} #${listing.refNo} · `}
                {translateRelativePosted(listing.createdAt, lang)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setReportError(null)
                  setReportSubmitted(false)
                  setReportOpen(true)
                }}
                className="inline-flex min-h-10 items-center gap-1.5 hover:text-gorilla hover:underline hover:underline-offset-4"
              >
                <Flag className="h-4 w-4" />
                {r.button}
              </button>
            </div>
          </div>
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
                    className="h-10 w-full border border-ink bg-ink text-sm font-bold text-white hover:bg-gorilla"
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
                    <legend className="mb-1.5 text-xs font-semibold text-ink-muted">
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
                      className="mb-1 block text-sm font-semibold text-ink-muted"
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
                      className="h-10 border border-rule-strong bg-canvas px-4 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
                    >
                      {r.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={reportSubmitting}
                      className="inline-flex h-10 items-center gap-2 border border-gorilla bg-gorilla px-5 text-sm font-bold text-white hover:bg-gorilla-hover disabled:opacity-60"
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

          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 border border-white/50 bg-ink px-3 py-1 text-xs text-white">
            {activeImageIndex + 1} / {listing.images.length}
          </span>
        </div>
      )}
    </div>
  )
}
