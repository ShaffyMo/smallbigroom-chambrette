import {
  AlertCircle,
  BadgeCheck,
  Bookmark,
  Building2,
  Calendar,
  Check,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  Send,
  Sofa,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { insertMessage } from '../lib/database.ts'
import type { Listing, UserProfile } from '../types/listing.ts'
import {
  formatBillingSuffix,
  formatMoveIn,
  formatRelativePosted,
  formatRWF,
  formatTelUrl,
  formatWhatsAppUrl,
  getInitials,
} from '../utils/format.ts'
import { RoomBlueprint } from './RoomBlueprint.tsx'

interface ListingDetailModalProps {
  listing: Listing | null
  isSaved: boolean
  currentUserId: string | null
  profile: UserProfile | null
  onToggleSave: (id: string) => void
  onRequireAuth: (reason: string) => void
  onClose: () => void
  onMessageSent: (recipient: string) => void
}

export function ListingDetailModal({
  listing,
  isSaved,
  currentUserId,
  profile,
  onToggleSave,
  onRequireAuth,
  onClose,
  onMessageSent,
}: ListingDetailModalProps) {
  const [message, setMessage] = useState('')
  const [senderContact, setSenderContact] = useState(profile?.phone ?? '')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!listing) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [listing, onClose])

  if (!listing) return null

  const isAvailable = listing.listingKind === 'available'
  const whatsAppText = isAvailable
    ? `Hello ${listing.contactName}, I saw your ${listing.propertyType} in ${listing.neighborhood} (${listing.city}) listed for ${formatRWF(listing.priceRwf)}${formatBillingSuffix(listing.billingPeriod)} on smallbigroom-chambrette.com. Is it still available?`
    : `Hello ${listing.contactName}, I saw your ${listing.propertyType} request in ${listing.city} on smallbigroom-chambrette.com and may have a match.`

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || !senderContact.trim()) return

    if (!currentUserId) {
      onRequireAuth('Sign in to send an in-app message, or use Call / WhatsApp above.')
      return
    }

    setSending(true)
    setSendError(null)
    try {
      await insertMessage({
        listingId: listing.id,
        senderId: currentUserId,
        recipientId: listing.ownerId ?? null,
        senderContact: senderContact.trim(),
        body: message.trim(),
      })
      setSent(true)
      onMessageSent(listing.contactName)
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Unable to send message right now.',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="animate-modal-in relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden border-2 border-ink bg-canvas shadow-[8px_8px_0px_#0a0a0a]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-rule-strong px-5 py-3.5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {isAvailable ? 'Property Available' : 'Looking for a Place'} ·{' '}
            {formatRelativePosted(listing.createdAt)}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(listing.id)}
              aria-pressed={isSaved}
              className={`inline-flex h-8 items-center gap-1.5 border px-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                isSaved
                  ? 'border-ink bg-ink text-white'
                  : 'border-rule-strong bg-canvas text-ink hover:bg-surface-hover'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center border border-rule-strong text-ink transition-colors hover:bg-ink hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto">
          {isAvailable ? (
            <div className="aspect-[16/8] w-full border-b border-rule-strong bg-surface">
              <RoomBlueprint
                id={listing.id}
                propertyType={listing.propertyType}
                areaSqm={listing.areaSqm}
                bedrooms={listing.bedrooms}
                furnished={listing.furnished}
                imageUrl={listing.images[0]}
                title={listing.title}
              />
            </div>
          ) : (
            <div className="flex items-center gap-4 border-b border-rule-strong bg-gorilla-plum px-6 py-6 text-white">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-white/50 bg-canvas font-display text-xl font-bold text-gorilla-plum">
                {getInitials(listing.contactName)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-xl font-bold">
                    {listing.contactName}
                    {listing.age ? `, ${listing.age}` : ''}
                  </p>
                  {listing.verified && (
                    <BadgeCheck
                      className="h-4 w-4 text-gorilla-lavender"
                      aria-label="Verified"
                    />
                  )}
                </div>
                <p className="font-mono text-xs uppercase tracking-wider text-gorilla-lavender/90">
                  {listing.occupation ?? 'Property seeker'} · {listing.city}
                </p>
              </div>
            </div>
          )}

          <div className="p-6">
            {/* Title & RWF price */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 border border-gorilla-hover/35 bg-gorilla-tint px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
                    <Building2 className="h-3 w-3" />
                    {listing.propertyType}
                  </span>
                  <span className="border border-rule bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {listing.duration}
                  </span>
                </div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 text-ink" />
                  {listing.city} · {listing.neighborhood}
                </p>
                <h2
                  id="detail-modal-title"
                  className="mt-1.5 font-display text-2xl font-bold leading-tight tracking-tight text-ink"
                >
                  {listing.title}
                </h2>
              </div>

              <div className="shrink-0 border border-ink bg-gorilla-tint px-4 py-2.5 text-left sm:text-right">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
                  {isAvailable
                    ? listing.billingPeriod === 'night'
                      ? 'Nightly rate'
                      : 'Monthly rent'
                    : 'Max budget'}
                </p>
                <p className="font-mono text-xl font-bold text-ink">
                  {formatRWF(listing.priceRwf)}
                  <span className="ml-0.5 text-xs font-medium text-ink-muted">
                    {formatBillingSuffix(listing.billingPeriod)}
                  </span>
                </p>
              </div>
            </div>

            {/* Key specs grid */}
            <div className="mt-5 grid grid-cols-2 gap-px border border-rule-strong bg-rule-strong sm:grid-cols-4">
              <div className="bg-canvas p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  <Sofa className="h-3 w-3" />
                  Furnishing
                </span>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {listing.furnished ? 'Furnished' : 'Unfurnished'}
                </p>
              </div>
              <div className="bg-canvas p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  <Receipt className="h-3 w-3" />
                  Bills
                </span>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {listing.billsIncluded ? 'Included' : 'Excluded'}
                </p>
              </div>
              <div className="bg-canvas p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  <Calendar className="h-3 w-3" />
                  Move-in
                </span>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {formatMoveIn(listing.availableFrom)}
                </p>
              </div>
              <div className="bg-canvas p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  <Users className="h-3 w-3" />
                  {isAvailable ? 'Duration' : 'Flexibility'}
                </span>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {isAvailable
                    ? listing.duration
                    : listing.moveInFlexibility ?? 'Flexible'}
                </p>
              </div>
            </div>

            {/* Extra specs */}
            {isAvailable &&
              (listing.bedrooms ||
                listing.bathrooms ||
                listing.areaSqm ||
                listing.depositRwf !== null ||
                listing.currentFlatmates !== undefined) && (
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs text-ink-muted">
                  {listing.bedrooms !== undefined && (
                    <span>
                      Bedrooms: <strong className="text-ink">{listing.bedrooms}</strong>
                    </span>
                  )}
                  {listing.bathrooms !== undefined && (
                    <span>
                      Bathrooms: <strong className="text-ink">{listing.bathrooms}</strong>
                    </span>
                  )}
                  {listing.areaSqm !== undefined && (
                    <span>
                      Size: <strong className="text-ink">{listing.areaSqm} m²</strong>
                    </span>
                  )}
                  {listing.currentFlatmates !== undefined && (
                    <span>
                      Current flatmates:{' '}
                      <strong className="text-ink">{listing.currentFlatmates}</strong>
                    </span>
                  )}
                  {listing.depositRwf !== null && (
                    <span>
                      Deposit:{' '}
                      <strong className="text-ink">
                        {formatRWF(listing.depositRwf)}
                      </strong>
                    </span>
                  )}
                </div>
              )}

            {/* Description */}
            <p className="mt-5 text-[15px] leading-relaxed text-ink">
              {listing.description}
            </p>

            {/* Tags */}
            {listing.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {listing.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-rule bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-ink"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Direct Phone / WhatsApp contact bar */}
            <div className="mt-6 border-t border-rule-strong pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-ink">
                  Contact {listing.contactName}
                </h3>
                {listing.verified && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-gorilla">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified {isAvailable ? 'lister' : 'member'}
                  </span>
                )}
              </div>

              <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={formatTelUrl(listing.contactPhone)}
                  className="inline-flex h-10 items-center justify-center gap-2 border border-ink bg-canvas px-4 font-mono text-xs font-semibold text-ink transition-colors hover:bg-surface"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call {listing.contactPhone}
                </a>
                <a
                  href={formatWhatsAppUrl(listing.contactPhone, whatsAppText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 border border-gorilla-plum bg-gorilla-plum px-4 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla hover:bg-gorilla"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Direct
                </a>
              </div>

              {sent ? (
                <div className="flex items-center gap-3 border border-ink bg-gorilla-tint p-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-gorilla text-white">
                    <Check className="h-4 w-4" />
                  </span>
                  <div className="text-sm">
                    <p className="font-semibold text-ink">
                      Message sent to {listing.contactName}
                    </p>
                    <p className="text-ink-muted">
                      Saved directly to Supabase <code>messages</code>.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  {sendError && (
                    <div className="flex items-start gap-2 border border-ink bg-surface px-3 py-2 text-xs text-ink">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
                      <span>{sendError}</span>
                    </div>
                  )}
                  {!currentUserId && (
                    <p className="border-l-2 border-gorilla bg-gorilla-tint px-3 py-2 text-xs text-ink-muted">
                      Use <strong>Call</strong> or <strong>WhatsApp Direct</strong>{' '}
                      anytime, or{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onRequireAuth(
                            'Sign in to send an in-app message directly to the lister.',
                          )
                        }
                        className="font-semibold text-gorilla underline underline-offset-2"
                      >
                        sign in
                      </button>{' '}
                      to send an in-app message.
                    </p>
                  )}
                  <div>
                    <label
                      htmlFor="contact-info"
                      className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      Your phone / WhatsApp or email
                    </label>
                    <input
                      id="contact-info"
                      type="text"
                      required
                      value={senderContact}
                      onChange={(e) => setSenderContact(e.target.value)}
                      placeholder="+250 788 000 000 or you@example.com"
                      className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      In-app message
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        isAvailable
                          ? `Hi ${listing.contactName.split(' ')[0]}, I'd love to view the ${listing.propertyType.toLowerCase()} in ${listing.neighborhood}...`
                          : `Hi ${listing.contactName.split(' ')[0]}, I have a ${listing.propertyType.toLowerCase()} in ${listing.city} that matches your search...`
                      }
                      className="w-full resize-none border border-rule-strong bg-canvas p-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex h-10 items-center justify-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Send in-app message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
