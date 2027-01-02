export type ListingKind = 'available' | 'wanted'

export type PropertyType =
  | 'SmallBigRooms'
  | 'Chambrette'
  | 'Apartments'
  | 'Shared accommodation'
  | 'Flats'
  | 'Houses'

export type StayDuration = 'Monthly' | 'Short-stay / Nightly' | 'Long-term'

export type BillingPeriod = 'month' | 'night'

export type RoomType = 'single' | 'double' | 'whole'

export type Gender = 'any' | 'female' | 'male'

export type OccupationGroup = 'any' | 'student' | 'professional'

/**
 * Flatshare details on an ad. On a room they say who would suit it, on a
 * "looking for a place" ad they describe the person. `null` means not stated.
 */
export interface HouseholdDetails {
  roomType: RoomType | null
  minStayMonths: number | null
  currentFlatmates: number | null
  age: number | null
  gender: Gender | null
  occupationGroup: OccupationGroup | null
  couples: boolean | null
  smokers: boolean | null
  pets: boolean | null
  buddyUp: boolean | null
}

export const EMPTY_HOUSEHOLD: HouseholdDetails = {
  roomType: null,
  minStayMonths: null,
  currentFlatmates: null,
  age: null,
  gender: null,
  occupationGroup: null,
  couples: null,
  smokers: null,
  pets: null,
  buddyUp: null,
}

/** New and changed ads are 'pending' until an admin has checked them */
export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'available'

export interface UserProfile {
  id: string
  fullName: string
  phone: string
  occupation?: string
  avatarUrl?: string
  bio?: string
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
  /** Public, and only there when the member chose to add it */
  contactEmail?: string
  images: string[]
  amenities: string[]
  /** ISO timestamp from created_at */
  createdAt: string
  household: HouseholdDetails
  reviewStatus: ReviewStatus
  /** Why an admin rejected the ad */
  reviewNote?: string
  /** When the version being checked was sent in */
  submittedAt?: string
  /** Storage paths of photos nobody but an admin can open yet */
  pendingImages: string[]
  /** Short public ad number, shown as #1042 */
  refNo?: number

  /* Optional display metadata enriched from `profiles` or optional columns */
  contactName: string
  contactAvatar?: string
  contactBio?: string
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
  minPrice: number
  maxPrice: number
  furnishedOnly: boolean
  billsIncludedOnly: boolean
  searchQuery: string
  sortBy: SortOption
  savedOnly: boolean
  roomType: RoomType | 'All'
  gender: Gender | 'All'
  occupationGroup: OccupationGroup | 'All'
  couplesOnly: boolean
  smokersOnly: boolean
  petsOnly: boolean
  ensuiteOnly: boolean
  photosOnly: boolean
  buddyUpOnly: boolean
  /** ISO date YYYY-MM-DD, or empty for any date */
  moveInBy: string
  /** Longest minimum stay accepted, in months. 0 means any */
  maxStayMonths: number
}

export interface SavedSearch {
  id: string
  label: string
  /** The search page query string */
  query: string
  lastViewedAt: string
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
  contactEmail: string | null
  /** Storage paths from `uploadPhotosForReview` */
  pendingImages: string[]
  amenities: string[]
  household: HouseholdDetails
  /* Used to keep owner's `profiles` row up to date */
  contactName?: string
}

export interface NewMessageInput {
  listingId: string
  senderId: string | null
  receiverId: string | null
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
  contactEmail: string | null
  isActive: boolean
  household: HouseholdDetails
}

export interface InboxMessage {
  id: string
  listingId: string
  senderId: string | null
  receiverId: string | null
  body: string
  createdAt: string
  isRead: boolean
}

export interface InboxConversation {
  key: string
  listingId: string
  listingTitle: string
  otherUserId: string | null
  otherUserName: string
  otherUserAvatar?: string
  unreadCount: number
  messages: InboxMessage[]
  lastMessageAt: string
}

export interface NotificationSettings {
  emailMessages: boolean
  emailSearches: boolean
}
