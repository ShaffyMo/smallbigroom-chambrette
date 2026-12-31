import { BadgeCheck, Bookmark, Camera, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  COPY,
  translateBillingSuffix,
  translateMoveIn,
  translatePropertyType,
  translateRelativePosted,
  type Language,
} from '../lib/i18n.ts'
import type { Listing } from '../types/listing.ts'
import { formatRWF, isPostedToday } from '../utils/format.ts'
import { Avatar } from './Avatar.tsx'
import { RoomBlueprint } from './RoomBlueprint.tsx'

interface ListingRowProps {
  lang: Language
  listing: Listing
  isSaved: boolean
  /** Search page address, so the ad can link back to these results */
  from: string
  onToggleSave: (id: string) => void
}

/** One search result: photo on the left, the key facts on the right. */
export function ListingRow({
  lang,
  listing,
  isSaved,
  from,
  onToggleSave,
}: ListingRowProps) {
  const c = COPY[lang].card
  const s = COPY[lang].search
  const hh = COPY[lang].household
  const h = listing.household
  const isRoom = listing.listingKind === 'available'
  const isNew = isPostedToday(listing.createdAt)

  const chips = [
    h.roomType && hh.roomTypes[h.roomType],
    listing.furnished ? c.furnished : isRoom ? c.unfurnished : null,
    listing.billsIncluded ? c.billsIncl : isRoom ? c.plusBills : null,
    isRoom && h.currentFlatmates
      ? `${h.currentFlatmates} ${h.currentFlatmates === 1 ? c.flatmate : c.flatmates}`
      : null,
    !isRoom && h.occupationGroup && h.occupationGroup !== 'any'
      ? hh.occupationsOwn[h.occupationGroup]
      : null,
    !isRoom && h.smokers === false ? s.smokersPerson : null,
    !isRoom && h.buddyUp ? hh.buddyUp : null,
  ].filter((chip): chip is string => Boolean(chip))

  return (
    <article className="group relative flex flex-col border border-rule-strong bg-canvas transition-shadow hover:shadow-[4px_4px_0px_#4c1d95] sm:flex-row">
      {isRoom ? (
        <div className="relative aspect-[4/3] shrink-0 overflow-hidden border-b border-rule-strong sm:aspect-auto sm:min-h-48 sm:w-60 sm:border-b-0 sm:border-r">
          <div className="absolute inset-0">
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
          {listing.images.length > 1 && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-ink/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
              <Camera className="h-3 w-3" />
              {listing.images.length} {s.photoCount}
            </span>
          )}
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-3 border-b border-rule-strong bg-gorilla-plum p-4 text-white sm:w-40 sm:flex-col sm:justify-center sm:border-b-0 sm:border-r sm:text-center">
          <Avatar
            name={listing.contactName}
            url={listing.contactAvatar}
            className="h-14 w-14 text-xl"
          />
          <span className="font-display text-sm font-bold">
            {listing.contactName}
            {h.age ? `, ${h.age}` : ''}
          </span>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-lg font-bold tracking-tight text-ink">
            {!isRoom && (
              <span className="mr-1 text-[11px] font-medium uppercase text-ink-muted">
                {c.maxPrefix}
              </span>
            )}
            {formatRWF(listing.priceRwf)}
            <span className="ml-1 text-xs font-medium text-ink-muted">
              {translateBillingSuffix(listing.billingPeriod, lang)}
            </span>
          </p>
          <button
            type="button"
            onClick={() => onToggleSave(listing.id)}
            aria-label={isSaved ? c.unsaveLabel : c.saveLabel}
            aria-pressed={isSaved}
            className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
              isSaved
                ? 'border-gorilla-plum bg-gorilla-plum text-white'
                : 'border-ink bg-canvas text-ink hover:bg-gorilla-plum hover:text-white'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <h2 className="mt-1 font-display text-lg font-bold leading-snug tracking-tight text-ink">
          {/* The link covers the whole card; the save button sits above it */}
          <Link
            to={`/property/${listing.id}`}
            state={{ from }}
            className="after:absolute after:inset-0 focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-gorilla group-hover:underline group-hover:underline-offset-4"
          >
            {listing.title}
          </Link>
        </h2>

        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-gorilla" />
          <span className="truncate">
            {listing.neighborhood}, {listing.city} ·{' '}
            {translatePropertyType(listing.propertyType, lang)}
          </span>
        </p>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {listing.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <span
              key={chip}
              className="border border-rule bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink"
            >
              {chip}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-ink-muted">
          {isNew ? (
            <span className="bg-gorilla px-2 py-0.5 font-semibold text-white">
              {s.newToday}
            </span>
          ) : (
            <span>{translateRelativePosted(listing.createdAt, lang)}</span>
          )}
          <span className="font-semibold text-ink">
            {translateMoveIn(listing.availableFrom, lang)}
          </span>
          {isRoom && (
            <span className="inline-flex items-center gap-1">
              {listing.contactName}
              {listing.verified && (
                <BadgeCheck className="h-3.5 w-3.5 text-gorilla" aria-label="Verified" />
              )}
            </span>
          )}
          {listing.refNo !== undefined && (
            <span className="font-mono">
              {s.ref} #{listing.refNo}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
