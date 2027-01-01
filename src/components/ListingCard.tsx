import { Bookmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  COPY,
  translateBillingSuffix,
  translateMoveIn,
  translatePropertyType,
  type Language,
} from '../lib/i18n.ts'
import type { Listing } from '../types/listing.ts'
import { formatRWF } from '../utils/format.ts'
import { ListingPhoto } from './ListingPhoto.tsx'

interface ListingCardProps {
  lang: Language
  listing: Listing
  isSaved: boolean
  onToggleSave: (id: string) => void
}

/** A room on the home page: photo, price, title, place. The ad has the rest. */
export function ListingCard({
  lang,
  listing,
  isSaved,
  onToggleSave,
}: ListingCardProps) {
  const t = COPY[lang].card
  const facts = [
    translatePropertyType(listing.propertyType, lang),
    listing.furnished ? t.furnished : t.unfurnished,
    listing.billsIncluded ? t.billsIncl : t.plusBills,
    translateMoveIn(listing.availableFrom, lang),
  ]

  return (
    <article className="group relative flex flex-col border border-rule bg-canvas transition-shadow hover:shadow-[4px_4px_0px_#4c1d95]">
      <div
        className={`overflow-hidden md:aspect-[4/3] ${
          listing.images.length > 0 ? 'aspect-[4/3]' : 'aspect-[5/2]'
        }`}
      >
        <ListingPhoto lang={lang} url={listing.images[0]} title={listing.title} />
      </div>

      <button
        type="button"
        onClick={() => onToggleSave(listing.id)}
        aria-label={isSaved ? t.unsaveLabel : t.saveLabel}
        aria-pressed={isSaved}
        className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center transition-colors ${
          isSaved
            ? 'bg-gorilla text-white'
            : 'bg-canvas text-ink hover:bg-gorilla hover:text-white'
        }`}
      >
        <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <p className="font-display text-xl font-bold text-ink">
          {formatRWF(listing.priceRwf)}
          <span className="ml-1 text-sm font-medium text-ink-muted">
            {translateBillingSuffix(listing.billingPeriod, lang)}
          </span>
        </p>
        <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-ink">
          {/* The link covers the whole card; the save button sits above it */}
          <Link
            to={`/property/${listing.id}`}
            className="after:absolute after:inset-0 focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-gorilla group-hover:underline group-hover:underline-offset-4"
          >
            {listing.title}
          </Link>
        </h3>
        <p className="mt-1 truncate text-sm text-ink-muted">
          {listing.neighborhood}, {listing.city}
        </p>
        <p className="mt-3 text-sm text-ink-muted">{facts.join(' · ')}</p>
      </div>
    </article>
  )
}
