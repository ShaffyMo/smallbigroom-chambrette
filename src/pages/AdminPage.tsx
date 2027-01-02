import { AlertCircle, ImageOff, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAmenityLabel } from '../lib/amenities.ts'
import {
  COPY,
  translateBillingSuffix,
  translatePropertyType,
  translateRelativePosted,
  type Language,
} from '../lib/i18n.ts'
import {
  approveListing,
  ChangedError,
  fetchAvatarsToReview,
  fetchListingsToReview,
  fetchPhotoLinks,
  PhotosLeftError,
  rejectListing,
  reviewAvatar,
  type AvatarReview,
} from '../lib/review.ts'
import type { Listing, ReviewStatus } from '../types/listing.ts'
import { formatRWF } from '../utils/format.ts'

const TABS: readonly ReviewStatus[] = ['pending', 'approved', 'rejected']
const APPROVE_CLASS =
  'inline-flex h-11 items-center justify-center bg-gorilla px-6 text-sm font-bold text-white hover:bg-gorilla-hover disabled:opacity-60'
const REJECT_CLASS =
  'inline-flex h-11 items-center justify-center border border-ink bg-canvas px-6 text-sm font-bold text-ink hover:bg-surface disabled:opacity-60'

interface AdminPageProps {
  lang: Language
  isAdmin: boolean
  isSignedIn: boolean
  onSignIn: () => void
  onToast: (message: string) => void
  onReviewed: () => void
}

interface Queue {
  status: ReviewStatus
  listings: Listing[]
  avatars: AvatarReview[]
  links: Map<string, string>
}

async function loadQueue(status: ReviewStatus): Promise<Queue> {
  const [listings, avatars] = await Promise.all([
    fetchListingsToReview(status),
    status === 'pending' ? fetchAvatarsToReview() : [],
  ])
  const links = await fetchPhotoLinks(listings.flatMap((item) => item.pendingImages))
  return { status, listings, avatars, links }
}

/** Where an admin approves or rejects ads and profile photos. */
export function AdminPage(props: AdminPageProps) {
  const t = COPY[props.lang].review
  if (props.isAdmin) return <ReviewQueue {...props} />
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink">{t.notAdmin}</h1>
      {!props.isSignedIn && (
        <button type="button" onClick={props.onSignIn} className={`mt-6 ${APPROVE_CLASS}`}>
          {COPY[props.lang].nav.signIn}
        </button>
      )}
    </div>
  )
}

function ReviewQueue({ lang, onToast, onReviewed }: AdminPageProps) {
  const t = COPY[lang].review
  const [status, setStatus] = useState<ReviewStatus>('pending')
  const [loaded, setLoaded] = useState<Queue | null>(null)
  const [tick, setTick] = useState(0)
  const [loadFailed, setLoadFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadQueue(status).then(
      (next) => {
        if (cancelled) return
        setLoaded(next)
        setLoadFailed(false)
      },
      (err: unknown) => {
        console.warn('[Supabase] Unable to load ads to check:', err)
        if (!cancelled) setLoadFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [status, tick])

  // Never show one tab's ads under another
  const queue = loaded?.status === status ? loaded : null

  const decide = async (id: string, action: () => Promise<void>, done: string) => {
    setBusyId(id)
    setError(null)
    try {
      await action()
      onToast(done)
    } catch (err) {
      console.warn('[Supabase] Review failed:', err)
      setError(
        err instanceof ChangedError
          ? t.changed
          : err instanceof PhotosLeftError
            ? t.photosLeft
            : t.failed,
      )
    } finally {
      setBusyId(null)
      setTick((value) => value + 1)
      onReviewed()
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 text-ink sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight">{t.title}</h1>

      <div className="mt-6 grid grid-cols-3 border border-ink">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={status === item}
            onClick={() => {
              setStatus(item)
              setError(null)
              setLoadFailed(false)
            }}
            className={`min-h-11 border-ink px-2 text-sm font-bold not-first:border-l ${
              status === item ? 'bg-gorilla text-white' : 'hover:bg-gorilla-tint'
            }`}
          >
            {t.tabs[item]}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gorilla" />
          {error}
        </p>
      )}

      {loadFailed ? (
        <div className="py-16 text-center">
          <p role="alert">{t.failed}</p>
          <button
            type="button"
            onClick={() => {
              setLoadFailed(false)
              setTick((value) => value + 1)
            }}
            className={`mt-4 ${REJECT_CLASS}`}
          >
            {t.retry}
          </button>
        </div>
      ) : !queue ? (
        <p className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-gorilla" />
          {COPY[lang].account.loading}
        </p>
      ) : (
        <>
          {queue.listings.length === 0 && queue.avatars.length === 0 && (
            <p className="py-16 text-center text-ink-muted">{t.empty[status]}</p>
          )}

          {queue.avatars.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold">{t.profilePhotos}</h2>
              <ul className="mt-3 grid gap-4 sm:grid-cols-2">
                {queue.avatars.map((avatar) => (
                  <li
                    key={avatar.path}
                    className="flex items-center gap-4 border border-rule-strong p-4"
                  >
                    <div className="h-32 w-32 shrink-0">
                      <ReviewPhoto lang={lang} url={avatar.url} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="truncate font-bold">{avatar.name}</p>
                      <button
                        type="button"
                        disabled={busyId !== null || !avatar.url}
                        onClick={() =>
                          void decide(
                            avatar.path,
                            () => reviewAvatar(avatar, true),
                            t.photoApprovedToast,
                          )
                        }
                        className={`w-full ${APPROVE_CLASS}`}
                      >
                        {t.approve}
                      </button>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void decide(
                            avatar.path,
                            () => reviewAvatar(avatar, false),
                            t.photoRejectedToast,
                          )
                        }
                        className={`w-full ${REJECT_CLASS}`}
                      >
                        {t.reject}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-8 space-y-6">
            {queue.listings.map((listing) => (
              <ReviewCard
                // A changed ad starts over, so a typed reason never carries across
                key={`${listing.id}-${listing.submittedAt}-${listing.reviewStatus}`}
                lang={lang}
                listing={listing}
                links={queue.links}
                isBusy={busyId === listing.id}
                isDisabled={busyId !== null}
                onApprove={() =>
                  void decide(listing.id, () => approveListing(listing), t.approvedToast)
                }
                onReject={(note) =>
                  void decide(
                    listing.id,
                    () => rejectListing(listing, note),
                    t.rejectedToast,
                  )
                }
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function ReviewPhoto({ lang, url }: { lang: Language; url?: string }) {
  const t = COPY[lang].review
  const [failed, setFailed] = useState(false)
  if (!url || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 border border-rule-strong bg-surface p-2 text-center text-xs">
        <ImageOff className="h-5 w-5" aria-hidden="true" />
        {t.photoFailed}
      </div>
    )
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" title={t.openPhoto}>
      {/* The whole photo, never cropped: it has to be checked to the edges */}
      <img
        src={url}
        alt={t.openPhoto}
        onError={() => setFailed(true)}
        className="h-full w-full border border-rule-strong bg-surface object-contain"
      />
    </a>
  )
}

interface ReviewCardProps {
  lang: Language
  listing: Listing
  links: Map<string, string>
  isBusy: boolean
  isDisabled: boolean
  onApprove: () => void
  onReject: (note: string) => void
}

function ReviewCard({
  lang,
  listing,
  links,
  isBusy,
  isDisabled,
  onApprove,
  onReject,
}: ReviewCardProps) {
  const t = COPY[lang].review
  const [isRejecting, setIsRejecting] = useState(false)
  const [note, setNote] = useState('')

  const photos = [
    ...listing.images.map((url) => ({ key: url, url })),
    ...listing.pendingImages.map((path) => ({ key: path, url: links.get(path) })),
  ]

  return (
    <article className="border-2 border-ink p-4 sm:p-5">
      {photos.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.key} className="aspect-[4/3]">
              <ReviewPhoto lang={lang} url={photo.url} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">{t.noPhotos}</p>
      )}

      <h2 className="mt-4 break-words font-display text-xl font-bold">
        <Link to={`/property/${listing.id}`} className="hover:underline">
          {listing.title}
        </Link>
      </h2>
      <p className="mt-1 break-words text-sm text-ink-muted">
        {listing.listingKind === 'available'
          ? COPY[lang].detail.available
          : COPY[lang].detail.wanted}{' '}
        · {translatePropertyType(listing.propertyType, lang)} · {listing.neighborhood},{' '}
        {listing.city} · {formatRWF(listing.priceRwf)}
        {translateBillingSuffix(listing.billingPeriod, lang)}
      </p>
      <p className="mt-3 whitespace-pre-line break-words">{listing.description}</p>
      {listing.amenities.length > 0 && (
        <p className="mt-2 break-words text-sm text-ink-muted">
          {listing.amenities.map((key) => getAmenityLabel(key, lang)).join(', ')}
        </p>
      )}
      <p className="mt-3 break-words text-sm">
        <strong>{listing.contactName}</strong> · {listing.contactPhone}
        {listing.contactEmail && ` · ${listing.contactEmail}`}
        {listing.submittedAt &&
          ` · ${translateRelativePosted(listing.submittedAt, lang)}`}
      </p>
      {listing.reviewNote && (
        <p className="mt-2 break-words text-sm font-semibold">{listing.reviewNote}</p>
      )}

      {isRejecting ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onReject(note.trim())
          }}
          className="mt-4 border-t border-rule pt-4"
        >
          <div className="flex flex-wrap gap-2">
            {t.reasons.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setNote(reason)}
                className="min-h-9 border border-rule-strong px-3 py-1 text-left text-sm hover:bg-gorilla-tint"
              >
                {reason}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-sm font-semibold">
            {t.reasonLabel}
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full border border-rule-strong p-3 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-gorilla"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isDisabled}
              className="inline-flex h-11 items-center gap-2 bg-ink px-6 text-sm font-bold text-white hover:bg-gorilla disabled:opacity-60"
            >
              {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {listing.reviewStatus === 'approved' ? t.takeDown : t.reject}
            </button>
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => setIsRejecting(false)}
              className={REJECT_CLASS}
            >
              {t.cancel}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-rule pt-4">
          {listing.reviewStatus !== 'approved' && (
            <button
              type="button"
              disabled={isDisabled || photos.some((photo) => !photo.url)}
              onClick={onApprove}
              className={`gap-2 ${APPROVE_CLASS}`}
            >
              {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.approve}
            </button>
          )}
          {listing.reviewStatus !== 'rejected' && (
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => setIsRejecting(true)}
              className={REJECT_CLASS}
            >
              {listing.reviewStatus === 'approved' ? t.takeDown : t.reject}
            </button>
          )}
        </div>
      )}
    </article>
  )
}
