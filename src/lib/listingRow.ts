import type {
  BillingPeriod,
  Gender,
  HouseholdDetails,
  Listing,
  ListingKind,
  OccupationGroup,
  PropertyType,
  ReviewStatus,
  RoomType,
  StayDuration,
} from '../types/listing.ts'

export interface ListingRow {
  id: string
  owner_id: string | null
  listing_kind: ListingKind
  property_type: PropertyType
  title: string
  description: string
  city: string
  neighborhood: string
  price_rwf: number
  billing_period: BillingPeriod | null
  deposit_rwf: number | null
  bills_included: boolean
  furnished: boolean
  available_from: string
  is_active: boolean | null
  contact_phone: string
  contact_email?: string | null
  images: string[] | null
  amenities?: string[] | null
  created_at?: string | null

  /* Optional columns if present on the table */
  contact_name?: string | null
  verified?: boolean | null
  duration?: StayDuration | null
  tags?: string[] | null
  bedrooms?: number | null
  bathrooms?: number | null
  area_sqm?: number | null
  current_flatmates?: number | null
  age?: number | null
  occupation?: string | null
  move_in_flexibility?: string | null

  /* Added by supabase/migrations/20261231_flatshare_features.sql */
  ref_no?: number | null
  room_type?: RoomType | null
  min_stay_months?: number | null
  gender?: Gender | null
  occupation_group?: OccupationGroup | null
  couples?: boolean | null
  smokers?: boolean | null
  pets?: boolean | null
  buddy_up?: boolean | null

  /* Added by supabase/migrations/20270102_ad_approval.sql */
  review_status?: ReviewStatus | null
  review_note?: string | null
  submitted_at?: string | null
  pending_images?: string[] | null
}

/** Categories used before the rename. Older ads still carry these names. */
const LEGACY_PROPERTY_TYPES: Record<string, PropertyType> = {
  'Room / Flatshare': 'Shared accommodation',
  Studio: 'Chambrette',
  Apartment: 'Apartments',
  'House / Villa': 'Houses',
}

export function propertyTypeNames(type: string): string[] {
  const legacy = Object.keys(LEGACY_PROPERTY_TYPES).filter(
    (name) => LEGACY_PROPERTY_TYPES[name] === type,
  )
  return [type, ...legacy]
}

function mapHousehold(row: ListingRow): HouseholdDetails {
  const petFriendly =
    row.listing_kind === 'available' && row.amenities?.includes('Pet Friendly')
  return {
    roomType: row.room_type ?? null,
    minStayMonths: row.min_stay_months ?? null,
    currentFlatmates: row.current_flatmates ?? null,
    age: row.age ?? null,
    gender: row.gender ?? null,
    occupationGroup: row.occupation_group ?? null,
    couples: row.couples ?? null,
    smokers: row.smokers ?? null,
    pets: row.pets ?? (petFriendly ? true : null),
    buddyUp: row.buddy_up ?? null,
  }
}

export function householdToRow(h: HouseholdDetails) {
  return {
    room_type: h.roomType,
    min_stay_months: h.minStayMonths,
    current_flatmates: h.currentFlatmates,
    age: h.age,
    gender: h.gender,
    occupation_group: h.occupationGroup,
    couples: h.couples,
    smokers: h.smokers,
    pets: h.pets,
    buddy_up: h.buddyUp,
  }
}

export interface ProfileRow {
  id: string
  full_name?: string | null
  occupation?: string | null
  avatar_url?: string | null
  bio?: string | null
  is_verified?: boolean | null
  created_at?: string | null
}

function deriveDuration(billingPeriod: BillingPeriod): StayDuration {
  return billingPeriod === 'night' ? 'Short-stay / Nightly' : 'Monthly'
}

export function mapListingRow(
  row: ListingRow,
  profileMap: Map<string, ProfileRow>,
): Listing {
  const billingPeriod: BillingPeriod = row.billing_period ?? 'month'
  const ownerProfile = row.owner_id ? profileMap.get(row.owner_id) : undefined
  const fallbackContact =
    row.listing_kind === 'available' ? 'Property owner' : 'Room seeker'

  return {
    id: row.id,
    ownerId: row.owner_id ?? null,
    listingKind: row.listing_kind,
    propertyType: LEGACY_PROPERTY_TYPES[row.property_type] ?? row.property_type,
    title: row.title,
    description: row.description,
    city: row.city,
    neighborhood: row.neighborhood,
    priceRwf: Number(row.price_rwf),
    billingPeriod,
    depositRwf:
      row.deposit_rwf !== null && row.deposit_rwf !== undefined
        ? Number(row.deposit_rwf)
        : null,
    billsIncluded: Boolean(row.bills_included),
    furnished: Boolean(row.furnished),
    availableFrom: row.available_from,
    isActive: row.is_active ?? true,
    contactPhone: row.contact_phone ?? '',
    contactEmail: row.contact_email ?? undefined,
    images: Array.isArray(row.images) ? row.images.filter(Boolean) : [],
    amenities: Array.isArray(row.amenities) ? row.amenities.filter(Boolean) : [],
    createdAt: row.created_at ?? new Date().toISOString(),
    household: mapHousehold(row),
    // Without the column there is no approval step, so every ad is public
    reviewStatus: row.review_status ?? 'approved',
    reviewNote: row.review_note ?? undefined,
    submittedAt: row.submitted_at ?? undefined,
    pendingImages: row.pending_images ?? [],
    refNo: row.ref_no ?? undefined,

    contactName:
      row.contact_name?.trim() ||
      ownerProfile?.full_name?.trim() ||
      fallbackContact,
    contactAvatar: ownerProfile?.avatar_url ?? undefined,
    contactBio: ownerProfile?.bio ?? undefined,
    verified: Boolean(row.verified ?? ownerProfile?.is_verified),
    duration: row.duration ?? deriveDuration(billingPeriod),
    tags: Array.isArray(row.tags) ? row.tags : [],
    bedrooms: row.bedrooms ?? undefined,
    bathrooms: row.bathrooms ?? undefined,
    areaSqm: row.area_sqm ?? undefined,
    currentFlatmates: row.current_flatmates ?? undefined,
    age: row.age ?? undefined,
    occupation: row.occupation ?? ownerProfile?.occupation ?? undefined,
    moveInFlexibility: row.move_in_flexibility ?? undefined,
  }
}
