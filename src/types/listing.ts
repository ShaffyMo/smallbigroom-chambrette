export type ListingKind = 'available' | 'wanted'

export type PropertyType =
  | 'Room / Flatshare'
  | 'Studio'
  | 'Apartment'
  | 'House / Villa'
  | 'Guesthouse / Lodge'
  | 'Commercial / Office'

export type StayDuration = 'Monthly' | 'Short-stay / Nightly' | 'Long-term'

export type BillingPeriod = 'month' | 'night'

export type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'available'

export interface UserProfile {
  id: string
  fullName: string
  phone: string
  occupation?: string
  avatarUrl?: string
  verified: boolean
  createdAt?: string
}

/**
 * Matches the live Supabase `public.listings` table columns:
 * id, owner_id, listing_kind, property_type, title, description, city,
 * neighborhood, price_rwf, billing_period, deposit_rwf, bills_included,
 * furnished, available_from, is_active, contact_phone, images, created_at
 */
export interface Listing {
  id: string
  ownerId: string | null
  listingKind: ListingKind
  propertyType: PropertyType
  title: string
  description: string
  city: string
  neighborhood: string
  priceRwf: number
  billingPeriod: BillingPeriod
  depositRwf: number | null
  billsIncluded: boolean
  furnished: boolean
  /** ISO date string YYYY-MM-DD */
  availableFrom: string
  isActive: boolean
  contactPhone: string
  images: string[]
  amenities: string[]
  /** ISO timestamp from created_at */
  createdAt: string

  /* Optional display metadata enriched from `profiles` or optional columns */
  contactName: string
  verified: boolean
  duration: StayDuration
  tags: string[]
  bedrooms?: number
  bathrooms?: number
  areaSqm?: number
  currentFlatmates?: number
  age?: number
  occupation?: string
  moveInFlexibility?: string
}

export interface FilterState {
  city: string
  propertyType: string
  maxPrice: number
  furnishedOnly: boolean
  billsIncludedOnly: boolean
  searchQuery: string
  sortBy: SortOption
  savedOnly: boolean
}

export interface NewListingInput {
  listingKind: ListingKind
  propertyType: PropertyType
  title: string
  description: string
  city: string
  neighborhood: string
  priceRwf: number
  billingPeriod: BillingPeriod
  depositRwf: number | null
  billsIncluded: boolean
  furnished: boolean
  availableFrom: string
  contactPhone: string
  images: string[]
  amenities: string[]
  /* Used to keep owner's `profiles` row up to date */
  contactName?: string
}

export interface NewMessageInput {
  listingId: string
  senderId: string | null
  receiverId: string | null
  senderContact: string
  body: string
}

export interface UpdateListingInput {
  title: string
  description: string
  priceRwf: number
  depositRwf: number | null
  billingPeriod: BillingPeriod
  furnished: boolean
  billsIncluded: boolean
  availableFrom: string
  contactPhone: string
  isActive: boolean
}

export interface InboxMessage {
  id: string
  listingId: string
  senderId: string | null
  receiverId: string | null
  senderContact: string
  body: string
  createdAt: string
}

export interface InboxConversation {
  key: string
  listingId: string
  listingTitle: string
  otherUserId: string | null
  otherUserName: string
  otherUserContact: string
  messages: InboxMessage[]
  lastMessageAt: string
}
