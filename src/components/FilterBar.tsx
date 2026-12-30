import { ArrowUpDown, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import {
  CITIES,
  MAX_PRICE_LIMIT,
  MIN_PRICE_LIMIT,
  PRICE_STEP,
  PROPERTY_TYPES,
} from '../data/mockListings.ts'
import { COPY, translatePropertyType, type Language } from '../lib/i18n.ts'
import type { FilterState, ListingKind, SortOption } from '../types/listing.ts'
import { formatRWF } from '../utils/format.ts'

interface FilterBarProps {
  lang: Language
  activeTab: ListingKind
  filters: FilterState
  resultCount: number
  totalInTab: number
  onChange: (patch: Partial<FilterState>) => void
  onReset: () => void
}

export function FilterBar({
  lang,
  activeTab,
  filters,
  resultCount,
  totalInTab,
  onChange,
  onReset,
}: FilterBarProps) {
  const t = COPY[lang].filters
  const hasActiveFilters =
    filters.city !== 'All' ||
    filters.propertyType !== 'All' ||
    filters.maxPrice < MAX_PRICE_LIMIT ||
    filters.furnishedOnly ||
    filters.billsIncludedOnly ||
    filters.searchQuery.trim() !== '' ||
    filters.savedOnly

  return (
    <section
      aria-label="Search and filter listings"
      className="border-y border-rule-strong bg-gorilla-tint"
    >
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        {/* Top row: Search + Location + Property Type + Max Budget + Sort */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          {/* Keyword search */}
          <div className="md:col-span-3">
            <label
              htmlFor="filter-search"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
            >
              {t.searchLabel}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                id="filter-search"
                type="text"
                value={filters.searchQuery}
                onChange={(e) => onChange({ searchQuery: e.target.value })}
                placeholder={
                  activeTab === 'available' ? t.searchAvailable : t.searchWanted
                }
                className="h-10 w-full border border-rule-strong bg-canvas pl-9 pr-8 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
              {filters.searchQuery && (
                <button
                  type="button"
                  onClick={() => onChange({ searchQuery: '' })}
                  aria-label={t.clearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-muted hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* District / City select */}
          <div className="md:col-span-2">
            <label
              htmlFor="filter-city"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
            >
              {t.cityLabel}
            </label>
            <select
              id="filter-city"
              value={filters.city}
              onChange={(e) => onChange({ city: e.target.value })}
              className="h-10 w-full cursor-pointer border border-rule-strong bg-canvas px-2.5 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
            >
              <option value="All">{t.allCities}</option>
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Property Type select */}
          <div className="md:col-span-2">
            <label
              htmlFor="filter-type"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
            >
              {t.typeLabel}
            </label>
            <select
              id="filter-type"
              value={filters.propertyType}
              onChange={(e) => onChange({ propertyType: e.target.value })}
              className="h-10 w-full cursor-pointer border border-rule-strong bg-canvas px-2.5 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
            >
              <option value="All">{t.allTypes}</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {translatePropertyType(type, lang)}
                </option>
              ))}
            </select>
          </div>

          {/* Max budget slider (RWF) */}
          <div className="md:col-span-3">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <label
                htmlFor="filter-max-price"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
              >
                {t.maxBudgetLabel}
              </label>
              <span className="truncate font-mono text-[11px] font-semibold text-gorilla-hover">
                {filters.maxPrice >= MAX_PRICE_LIMIT
                  ? `${t.anyPrice} (≤ ${formatRWF(MAX_PRICE_LIMIT)})`
                  : `≤ ${formatRWF(filters.maxPrice)}`}
              </span>
            </div>
            <div className="flex h-10 items-center border border-rule-strong bg-canvas px-3">
              <input
                id="filter-max-price"
                type="range"
                min={MIN_PRICE_LIMIT}
                max={MAX_PRICE_LIMIT}
                step={PRICE_STEP}
                value={filters.maxPrice}
                onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
                className="brutal-range"
              />
            </div>
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <label
              htmlFor="filter-sort"
              className="mb-1.5 flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
            >
              <ArrowUpDown className="h-3 w-3" />
              {t.sortLabel}
            </label>
            <select
              id="filter-sort"
              value={filters.sortBy}
              onChange={(e) => onChange({ sortBy: e.target.value as SortOption })}
              className="h-10 w-full cursor-pointer border border-rule-strong bg-canvas px-2.5 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
            >
              <option value="newest">{t.sortNewest}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
              <option value="available">{t.sortAvailable}</option>
            </select>
          </div>
        </div>

        {/* Bottom row: Toggle chips + live count + reset */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-gorilla-hover/25 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
              <SlidersHorizontal className="h-3 w-3" />
              {t.filtersLabel}
            </span>

            <button
              type="button"
              aria-pressed={filters.furnishedOnly}
              onClick={() => onChange({ furnishedOnly: !filters.furnishedOnly })}
              className={`h-8 border px-3 text-xs font-semibold uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla ${
                filters.furnishedOnly
                  ? 'border-gorilla bg-gorilla text-white hover:bg-gorilla-hover'
                  : 'border-rule-strong bg-canvas text-ink hover:border-gorilla hover:bg-white'
              }`}
            >
              {activeTab === 'available' ? t.furnishedAvailable : t.furnishedWanted}
            </button>

            <button
              type="button"
              aria-pressed={filters.billsIncludedOnly}
              onClick={() =>
                onChange({ billsIncludedOnly: !filters.billsIncludedOnly })
              }
              className={`h-8 border px-3 text-xs font-semibold uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla ${
                filters.billsIncludedOnly
                  ? 'border-gorilla bg-gorilla text-white hover:bg-gorilla-hover'
                  : 'border-rule-strong bg-canvas text-ink hover:border-gorilla hover:bg-white'
              }`}
            >
              {t.billsIncluded}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-semibold uppercase tracking-wider text-gorilla transition-colors hover:text-gorilla-hover"
              >
                <RotateCcw className="h-3 w-3" />
                {t.reset}
              </button>
            )}
          </div>

          <p className="font-mono text-xs text-ink-muted">
            {t.showing}{' '}
            <strong className="font-semibold text-ink">{resultCount}</strong> {t.of}{' '}
            {totalInTab}{' '}
            {activeTab === 'available' ? t.propertiesUnit : t.seekersUnit}
          </p>
        </div>
      </div>
    </section>
  )
}
