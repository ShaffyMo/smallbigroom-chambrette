import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { CITIES, MAX_PRICE_LIMIT, PROPERTY_TYPES } from '../data/mockListings.ts'
import { COPY, translatePropertyType, type Language } from '../lib/i18n.ts'
import { hasActiveFilters } from '../lib/search.ts'
import type {
  FilterState,
  Gender,
  ListingKind,
  OccupationGroup,
  RoomType,
} from '../types/listing.ts'

interface FilterBarProps {
  lang: Language
  kind: ListingKind
  filters: FilterState
  onChange: (patch: Partial<FilterState>) => void
  onReset: () => void
}

const FIELD_CLASS =
  'h-10 w-full border border-rule-strong bg-canvas px-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla'
const LABEL_CLASS = 'mb-1 block text-xs font-semibold text-ink'

type FlagKey =
  | 'furnishedOnly'
  | 'billsIncludedOnly'
  | 'couplesOnly'
  | 'smokersOnly'
  | 'petsOnly'
  | 'ensuiteOnly'
  | 'photosOnly'

/** Search filters: a side column on desktop, a fold-out panel on phones. */
export function FilterBar({
  lang,
  kind,
  filters,
  onChange,
  onReset,
}: FilterBarProps) {
  const t = COPY[lang].filters
  const s = COPY[lang].search
  const h = COPY[lang].household
  const [openOnMobile, setOpenOnMobile] = useState(false)
  const isRoom = kind === 'available'

  const flags: Array<[FlagKey, string]> = isRoom
    ? [
        ['furnishedOnly', t.furnishedAvailable],
        ['billsIncludedOnly', t.billsIncluded],
        ['ensuiteOnly', s.ensuite],
        ['couplesOnly', s.couplesRoom],
        ['petsOnly', s.petsRoom],
        ['smokersOnly', s.smokersRoom],
        ['photosOnly', s.photos],
      ]
    : [
        ['smokersOnly', s.smokersPerson],
        ['petsOnly', s.petsPerson],
        ['couplesOnly', s.couplesPerson],
        ['furnishedOnly', t.furnishedWanted],
      ]

  return (
    <section
      aria-label={t.filtersLabel}
      className="border border-rule-strong bg-gorilla-tint"
    >
      <button
        type="button"
        aria-expanded={openOnMobile}
        aria-controls="search-filters"
        onClick={() => setOpenOnMobile((open) => !open)}
        className="flex h-12 w-full items-center gap-2 px-4 text-sm font-bold text-ink lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4 text-gorilla" />
        {openOnMobile ? s.hideFilters : s.showFilters}
        <ChevronDown
          className={`ml-auto h-4 w-4 transition-transform ${openOnMobile ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        id="search-filters"
        className={`space-y-4 p-4 lg:block ${openOnMobile ? 'block' : 'hidden'}`}
      >
        <div>
          <label htmlFor="filter-search" className={LABEL_CLASS}>
            {t.searchLabel}
          </label>
          <input
            id="filter-search"
            type="search"
            value={filters.searchQuery}
            onChange={(e) => onChange({ searchQuery: e.target.value })}
            placeholder={isRoom ? t.searchAvailable : t.searchWanted}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label htmlFor="filter-city" className={LABEL_CLASS}>
            {t.cityLabel}
          </label>
          <select
            id="filter-city"
            value={filters.city}
            onChange={(e) => onChange({ city: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="All">{t.allCities}</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className={LABEL_CLASS}>{s.price}</legend>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              step={25_000}
              aria-label={`${s.price} ${s.min}`}
              placeholder={s.min}
              value={filters.minPrice || ''}
              onChange={(e) =>
                onChange({ minPrice: Math.max(0, Number(e.target.value) || 0) })
              }
              className={FIELD_CLASS}
            />
            <input
              type="number"
              min={0}
              step={25_000}
              aria-label={`${s.price} ${s.max}`}
              placeholder={s.max}
              value={filters.maxPrice < MAX_PRICE_LIMIT ? filters.maxPrice : ''}
              onChange={(e) =>
                onChange({
                  maxPrice: Math.min(
                    MAX_PRICE_LIMIT,
                    Math.max(0, Number(e.target.value) || 0) || MAX_PRICE_LIMIT,
                  ),
                })
              }
              className={FIELD_CLASS}
            />
          </div>
        </fieldset>

        <div>
          <label htmlFor="filter-room" className={LABEL_CLASS}>
            {isRoom ? h.roomType : h.roomTypeWanted}
          </label>
          <select
            id="filter-room"
            value={filters.roomType}
            onChange={(e) =>
              onChange({ roomType: e.target.value as RoomType | 'All' })
            }
            className={FIELD_CLASS}
          >
            <option value="All">{s.any}</option>
            <option value="single">{h.roomTypes.single}</option>
            <option value="double">{h.roomTypes.double}</option>
            <option value="whole">{h.roomTypes.whole}</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-type" className={LABEL_CLASS}>
            {t.typeLabel}
          </label>
          <select
            id="filter-type"
            value={filters.propertyType}
            onChange={(e) => onChange({ propertyType: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="All">{t.allTypes}</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {translatePropertyType(type, lang)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-gender" className={LABEL_CLASS}>
              {isRoom ? s.iAm : s.lookingForPerson}
            </label>
            <select
              id="filter-gender"
              value={filters.gender}
              onChange={(e) => onChange({ gender: e.target.value as Gender | 'All' })}
              className={FIELD_CLASS}
            >
              <option value="All">{s.any}</option>
              <option value="female">{h.gendersOwn.female}</option>
              <option value="male">{h.gendersOwn.male}</option>
            </select>
          </div>
          <div>
            <label htmlFor="filter-occupation" className={LABEL_CLASS}>
              {s.occupation}
            </label>
            <select
              id="filter-occupation"
              value={filters.occupationGroup}
              onChange={(e) =>
                onChange({
                  occupationGroup: e.target.value as OccupationGroup | 'All',
                })
              }
              className={FIELD_CLASS}
            >
              <option value="All">{s.any}</option>
              <option value="student">{h.occupationsOwn.student}</option>
              <option value="professional">{h.occupationsOwn.professional}</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="filter-date" className={LABEL_CLASS}>
            {isRoom ? s.moveInBy : s.moveInByWanted}
          </label>
          <input
            id="filter-date"
            type="date"
            value={filters.moveInBy}
            onChange={(e) => onChange({ moveInBy: e.target.value })}
            className={FIELD_CLASS}
          />
        </div>

        {isRoom && (
          <div>
            <label htmlFor="filter-stay" className={LABEL_CLASS}>
              {s.stay}
            </label>
            <select
              id="filter-stay"
              value={filters.maxStayMonths}
              onChange={(e) => onChange({ maxStayMonths: Number(e.target.value) })}
              className={FIELD_CLASS}
            >
              <option value={0}>{s.any}</option>
              {[1, 3, 6, 12].map((months) => (
                <option key={months} value={months}>
                  {s.stayUpTo.replace('{n}', String(months))}
                </option>
              ))}
            </select>
          </div>
        )}

        <fieldset>
          <legend className={LABEL_CLASS}>{s.more}</legend>
          <div className="space-y-1">
            {flags.map(([key, label]) => (
              <label
                key={key}
                className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-ink"
              >
                <input
                  type="checkbox"
                  checked={filters[key]}
                  onChange={(e) => onChange({ [key]: e.target.checked })}
                  className="h-4 w-4 accent-gorilla"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {hasActiveFilters(filters) && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-10 w-full items-center justify-center gap-2 border border-ink bg-canvas text-sm font-semibold text-ink hover:bg-surface-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.reset}
          </button>
        )}
      </div>
    </section>
  )
}
