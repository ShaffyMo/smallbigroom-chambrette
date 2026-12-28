import {
  ArrowUpRight,
  BadgeCheck,
  BedDouble,
  Bookmark,
  Building2,
  Calendar,
  MapPin,
  Receipt,
  Sofa,
  Users,
} from 'lucide-react'
import type { Listing } from '../types/listing.ts'
import {
  formatBillingSuffix,
  formatMoveIn,
  formatRelativePosted,
  formatRWF,
  getInitials,
  isAvailableNow,
} from '../utils/format.ts'
import { RoomBlueprint } from './RoomBlueprint.tsx'

interface ListingCardProps {
  listing: Listing
  isSaved: boolean
  onToggleSave: (id: string) => void
  onSelect: (listing: Listing) => void
}

export function ListingCard({
  listing,
  isSaved,
  onToggleSave,
  onSelect,
}: ListingCardProps) {
  const isAvailable = listing.listingKind === 'available'
  const availableNow = isAvailableNow(listing.availableFrom)

  const handleSaveClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onToggleSave(listing.id)
  }

  return (
    <article
      onClick={() => onSelect(listing)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(listing)
        }
      }}
      role="button"
      tabIndex={0}
      className="group flex cursor-pointer flex-col border border-rule-strong bg-canvas transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#4c1d95] focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla focus-visible:ring-offset-2"
    >
      {isAvailable ? (
        /* ── Available property visual header (4:3 blueprint or photo) ── */
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-rule-strong">
          <RoomBlueprint
            id={listing.id}
            propertyType={listing.propertyType}
            areaSqm={listing.areaSqm}
            bedrooms={listing.bedrooms}
            furnished={listing.furnished}
            imageUrl={listing.images[0]}
            title={listing.title}
          />

          {/* Top-left availability badge */}
          <span
            className={`absolute left-3 top-3 inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
              availableNow
                ? 'border-gorilla-plum bg-gorilla-plum text-white'
                : 'border-ink bg-canvas text-ink'
            }`}
          >
            {availableNow && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-gorilla-lavender"
                aria-hidden="true"
              />
            )}
            {formatMoveIn(listing.availableFrom)}
          </span>

          {/* Top-right save button */}
          <button
            type="button"
            onClick={handleSaveClick}
            aria-label={isSaved ? 'Remove from saved' : 'Save property'}
            aria-pressed={isSaved}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center border transition-colors ${
              isSaved
                ? 'border-gorilla-plum bg-gorilla-plum text-white'
                : 'border-ink bg-canvas text-ink hover:border-gorilla-plum hover:bg-gorilla-plum hover:text-white'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      ) : (
        /* ── Seeker high-contrast deep Purple Gorilla header ── */
        <div className="relative flex items-start justify-between gap-4 border-b border-rule-strong bg-gorilla-plum p-5 text-white">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center border border-white/50 bg-canvas font-display text-lg font-bold text-gorilla-plum"
              aria-hidden="true"
            >
              {getInitials(listing.contactName)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-display text-base font-bold tracking-tight">
                  {listing.contactName}
                  {listing.age ? `, ${listing.age}` : ''}
                </span>
                {listing.verified && (
                  <BadgeCheck
                    className="h-4 w-4 shrink-0 text-gorilla-lavender"
                    aria-label="Verified profile"
                  />
                )}
              </div>
              <p className="truncate font-mono text-[11px] uppercase tracking-wider text-gorilla-lavender/90">
                {listing.occupation ?? 'Property seeker'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveClick}
            aria-label={isSaved ? 'Remove from saved' : 'Save profile'}
            aria-pressed={isSaved}
            className={`flex h-8 w-8 shrink-0 items-center justify-center border transition-colors ${
              isSaved
                ? 'border-white bg-white text-gorilla-plum'
                : 'border-white/50 bg-transparent text-white hover:border-white hover:bg-white hover:text-gorilla-plum'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      )}

      {/* Card body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Property type + posted time */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 border border-gorilla-hover/35 bg-gorilla-tint px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
            <Building2 className="h-3 w-3" />
            {listing.propertyType}
          </span>
          <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-subtle">
            {formatRelativePosted(listing.createdAt)}
          </span>
        </div>

        {/* Price line */}
        <p className="font-mono text-lg font-bold tracking-tight text-ink sm:text-[19px]">
          {!isAvailable && (
            <span className="mr-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              max
            </span>
          )}
          {formatRWF(listing.priceRwf)}
          <span className="ml-1 text-xs font-medium text-ink-muted">
            {formatBillingSuffix(listing.billingPeriod)}
          </span>
        </p>

        {/* District & neighborhood */}
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-ink" />
          <span className="truncate">
            {listing.city} · {listing.neighborhood}
          </span>
        </p>

        {/* Headline */}
        <h3 className="mt-2.5 line-clamp-2 font-display text-[17px] font-bold leading-snug tracking-tight text-ink group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
          {listing.title}
        </h3>

        {/* Excerpt */}
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {listing.description}
        </p>

        {/* Spec badges */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 border border-rule bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
            <Sofa className="h-3 w-3" />
            {listing.furnished ? 'Furnished' : 'Unfurnished'}
          </span>

          <span
            className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px] font-medium ${
              listing.billsIncluded
                ? 'border-gorilla bg-gorilla text-white'
                : 'border-rule bg-surface text-ink-muted'
            }`}
          >
            <Receipt className="h-3 w-3" />
            {listing.billsIncluded ? 'Bills incl.' : '+ Bills'}
          </span>

          {isAvailable && listing.bedrooms !== undefined && (
            <span className="inline-flex items-center gap-1 border border-rule bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
              <BedDouble className="h-3 w-3" />
              {listing.bedrooms} BR
            </span>
          )}

          {isAvailable && listing.currentFlatmates !== undefined && (
            <span className="inline-flex items-center gap-1 border border-rule bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
              <Users className="h-3 w-3" />
              {listing.currentFlatmates} flatmate{listing.currentFlatmates === 1 ? '' : 's'}
            </span>
          )}

          {!isAvailable && (
            <span className="inline-flex items-center gap-1 border border-rule bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
              <Calendar className="h-3 w-3" />
              {formatMoveIn(listing.availableFrom)}
            </span>
          )}
        </div>

        {/* Footer row */}
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-2 border-t border-rule pt-3.5 text-xs">
            <div className="flex min-w-0 items-center gap-1.5">
              {isAvailable ? (
                <>
                  <span className="truncate font-semibold text-ink">
                    {listing.contactName}
                  </span>
                  {listing.verified && (
                    <BadgeCheck
                      className="h-3.5 w-3.5 shrink-0 text-gorilla"
                      aria-label="Verified host"
                    />
                  )}
                </>
              ) : (
                <span className="truncate font-mono text-[11px] text-ink-muted">
                  {listing.duration} · {listing.moveInFlexibility ?? 'Flexible'}
                </span>
              )}
            </div>

            <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink transition-colors group-hover:text-gorilla">
              Inspect
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
