import { MAX_PRICE_LIMIT } from '../data/mockListings.ts'
import type {
  FilterState,
  Gender,
  Listing,
  ListingKind,
  OccupationGroup,
  RoomType,
  SortOption,
} from '../types/listing.ts'

/** The three things people can search for, as on a flatshare site. */
export type SearchMode = 'rooms' | 'wanted' | 'buddy'

export const INITIAL_FILTERS: FilterState = {
  city: 'All',
  propertyType: 'All',
  minPrice: 0,
  maxPrice: MAX_PRICE_LIMIT,
  furnishedOnly: false,
  billsIncludedOnly: false,
  searchQuery: '',
  sortBy: 'newest',
  savedOnly: false,
  roomType: 'All',
  gender: 'All',
  occupationGroup: 'All',
  couplesOnly: false,
  smokersOnly: false,
  petsOnly: false,
  ensuiteOnly: false,
  photosOnly: false,
  buddyUpOnly: false,
  moveInBy: '',
  maxStayMonths: 0,
}

export function getSearchMode(kind: ListingKind, filters: FilterState): SearchMode {
  if (kind === 'available') return 'rooms'
  return filters.buddyUpOnly ? 'buddy' : 'wanted'
}

const FLAGS = [
  ['furnishedOnly', 'furnished'],
  ['billsIncludedOnly', 'bills'],
  ['couplesOnly', 'couples'],
  ['smokersOnly', 'smokers'],
  ['petsOnly', 'pets'],
  ['ensuiteOnly', 'ensuite'],
  ['photosOnly', 'photos'],
  ['buddyUpOnly', 'buddy'],
  ['savedOnly', 'saved'],
] as const

const SORTS: readonly SortOption[] = ['newest', 'price-asc', 'price-desc', 'available']
const ROOM_TYPES: readonly RoomType[] = ['single', 'double', 'whole']
const GENDERS: readonly Gender[] = ['female', 'male']
const OCCUPATIONS: readonly OccupationGroup[] = ['student', 'professional']

function oneOf<T extends string>(
  value: string | null,
  allowed: readonly T[],
): T | undefined {
  return allowed.find((item) => item === value)
}

/** Every search lives in the URL, so it can be shared, bookmarked and saved. */
export function buildSearchQuery(kind: ListingKind, filters: FilterState): string {
  const params = new URLSearchParams()
  if (kind === 'wanted') params.set('kind', 'wanted')
  if (filters.searchQuery.trim()) params.set('q', filters.searchQuery)
  if (filters.city !== 'All') params.set('city', filters.city)
  if (filters.propertyType !== 'All') params.set('type', filters.propertyType)
  if (filters.roomType !== 'All') params.set('room', filters.roomType)
  if (filters.gender !== 'All') params.set('gender', filters.gender)
  if (filters.occupationGroup !== 'All') params.set('occupation', filters.occupationGroup)
  if (filters.minPrice > 0) params.set('min', String(filters.minPrice))
  if (filters.maxPrice < MAX_PRICE_LIMIT) params.set('max', String(filters.maxPrice))
  if (filters.moveInBy) params.set('by', filters.moveInBy)
  if (filters.maxStayMonths > 0) params.set('stay', String(filters.maxStayMonths))
  for (const [key, param] of FLAGS) {
    if (filters[key]) params.set(param, '1')
  }
  if (filters.sortBy !== 'newest') params.set('sort', filters.sortBy)
  return params.toString()
}

export function parseSearchQuery(query: string): {
  kind: ListingKind
  filters: FilterState
} {
  const params = new URLSearchParams(query)
  const number = (key: string) => {
    const value = Number(params.get(key))
    return Number.isFinite(value) && value > 0 ? value : 0
  }
  const by = params.get('by') ?? ''

  const filters: FilterState = {
    ...INITIAL_FILTERS,
    searchQuery: params.get('q') ?? '',
    city: params.get('city') ?? 'All',
    propertyType: params.get('type') ?? 'All',
    roomType: oneOf(params.get('room'), ROOM_TYPES) ?? 'All',
    gender: oneOf(params.get('gender'), GENDERS) ?? 'All',
    occupationGroup: oneOf(params.get('occupation'), OCCUPATIONS) ?? 'All',
    minPrice: number('min'),
    maxPrice: number('max') || MAX_PRICE_LIMIT,
    moveInBy: /^\d{4}-\d{2}-\d{2}$/.test(by) ? by : '',
    maxStayMonths: number('stay'),
    sortBy: oneOf(params.get('sort'), SORTS) ?? 'newest',
  }
  for (const [key, param] of FLAGS) {
    filters[key] = params.get(param) === '1'
  }
  return { kind: params.get('kind') === 'wanted' ? 'wanted' : 'available', filters }
}

export function hasActiveFilters(filters: FilterState): boolean {
  // Buddy ups is a search mode and sort is an ordering, so neither is a filter
  return (
    buildSearchQuery('available', {
      ...filters,
      buddyUpOnly: false,
      sortBy: 'newest',
    }) !== ''
  )
}

export function parseAdReference(text: string): number | null {
  const match = /^#\s*(\d{1,12})$/.exec(text.trim())
  return match ? Number(match[1]) : null
}

/** The whole search applied to one ad, for use where there is no query. */
export function matchesSearch(
  listing: Listing,
  kind: ListingKind,
  filters: FilterState,
): boolean {
  if (listing.listingKind !== kind) return false
  if (filters.city !== 'All' && listing.city !== filters.city) return false
  if (filters.propertyType !== 'All' && listing.propertyType !== filters.propertyType) {
    return false
  }
  if (listing.priceRwf < filters.minPrice) return false
  if (filters.maxPrice < MAX_PRICE_LIMIT && listing.priceRwf > filters.maxPrice) {
    return false
  }
  if (filters.furnishedOnly && !listing.furnished) return false
  if (filters.billsIncludedOnly && !listing.billsIncluded) return false

  const reference = parseAdReference(filters.searchQuery)
  const term = filters.searchQuery.trim().toLowerCase()
  if (reference !== null) {
    if (listing.refNo !== reference) return false
  } else if (
    term &&
    ![listing.title, listing.neighborhood, listing.city, listing.description].some(
      (field) => field.toLowerCase().includes(term),
    )
  ) {
    return false
  }
  return matchesHousehold(listing, filters)
}

/**
 * Filters on the flatshare details. These run in the browser, so search keeps
 * working on a database that does not have the newer columns yet.
 *
 * For a room, an unanswered or "any" preference still suits the person
 * searching. For a person, the answer has to be a stated match.
 */
export function matchesHousehold(listing: Listing, filters: FilterState): boolean {
  const h = listing.household
  const isRoom = listing.listingKind === 'available'

  if (filters.roomType !== 'All' && h.roomType !== filters.roomType) return false

  if (filters.gender !== 'All' && h.gender !== filters.gender) {
    if (!isRoom || (h.gender !== null && h.gender !== 'any')) return false
  }
  if (
    filters.occupationGroup !== 'All' &&
    h.occupationGroup !== filters.occupationGroup
  ) {
    if (!isRoom || (h.occupationGroup !== null && h.occupationGroup !== 'any')) {
      return false
    }
  }

  if (isRoom) {
    if (filters.couplesOnly && h.couples !== true) return false
    if (filters.smokersOnly && h.smokers !== true) return false
    if (filters.petsOnly && h.pets !== true) return false
    if (filters.ensuiteOnly && !listing.amenities.includes('Private Bathroom')) {
      return false
    }
    if (filters.photosOnly && listing.images.length === 0) return false
    if (
      filters.maxStayMonths > 0 &&
      h.minStayMonths !== null &&
      h.minStayMonths > filters.maxStayMonths
    ) {
      return false
    }
  } else {
    // On a person's ad the same three filters mean "without"
    if (filters.couplesOnly && h.couples !== false) return false
    if (filters.smokersOnly && h.smokers !== false) return false
    if (filters.petsOnly && h.pets !== false) return false
    if (filters.buddyUpOnly && h.buddyUp !== true) return false
  }

  if (filters.moveInBy && listing.availableFrom > filters.moveInBy) return false
  return true
}
