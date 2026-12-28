import { MAX_PRICE_LIMIT } from '../data/mockListings.ts'
import type {
  BillingPeriod,
  FilterState,
  Listing,
  ListingKind,
  NewListingInput,
  NewMessageInput,
  PropertyType,
  StayDuration,
  UserProfile,
} from '../types/listing.ts'
import { supabase, supabaseConfigError } from './supabase.ts'

interface ListingRow {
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
  images: string[] | null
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
}

interface ProfileRow {
  id: string
  full_name?: string | null
  phone?: string | null
  occupation?: string | null
  avatar_url?: string | null
  verified?: boolean | null
  created_at?: string | null
}

function deriveDuration(billingPeriod: BillingPeriod): StayDuration {
  return billingPeriod === 'night' ? 'Short-stay / Nightly' : 'Monthly'
}

function mapListingRow(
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
    propertyType: row.property_type,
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
    contactPhone: row.contact_phone ?? ownerProfile?.phone ?? '',
    images: Array.isArray(row.images) ? row.images.filter(Boolean) : [],
    createdAt: row.created_at ?? new Date().toISOString(),

    contactName:
      row.contact_name?.trim() ||
      ownerProfile?.full_name?.trim() ||
      fallbackContact,
    verified: Boolean(row.verified ?? ownerProfile?.verified),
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

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    phone: row.phone ?? '',
    occupation: row.occupation ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    verified: Boolean(row.verified),
    createdAt: row.created_at ?? undefined,
  }
}

function sanitizePostgrestSearch(raw: string): string {
  // Strip PostgREST logic operators/wildcards so .or() stays safe
  return raw.trim().replace(/[,().%]/g, ' ').replace(/\s+/g, ' ').trim()
}

function assertClient() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? 'Supabase client is not configured.',
    )
  }
  return supabase
}

async function fetchProfilesMap(
  ownerIds: string[],
): Promise<Map<string, ProfileRow>> {
  const uniqueIds = [...new Set(ownerIds.filter(Boolean))]
  const map = new Map<string, ProfileRow>()
  if (!supabase || uniqueIds.length === 0) return map

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, occupation, verified')
    .in('id', uniqueIds)

  if (error) {
    console.warn('[Supabase] Unable to enrich owner profiles:', error.message)
    return map
  }

  for (const row of (data ?? []) as ProfileRow[]) {
    map.set(row.id, row)
  }
  return map
}

/* ───────────── LISTINGS ───────────── */

export async function fetchListings(
  activeTab: ListingKind,
  filters: FilterState,
  savedIds: string[],
): Promise<Listing[]> {
  const client = assertClient()

  if (filters.savedOnly && savedIds.length === 0) {
    return []
  }

  let query = client
    .from('listings')
    .select('*')
    .eq('is_active', true)
    .eq('listing_kind', activeTab)

  if (filters.savedOnly && savedIds.length > 0) {
    query = query.in('id', savedIds)
  }

  if (filters.city !== 'All') {
    query = query.eq('city', filters.city)
  }

  if (filters.propertyType !== 'All') {
    query = query.eq('property_type', filters.propertyType)
  }

  if (filters.maxPrice < MAX_PRICE_LIMIT) {
    query = query.lte('price_rwf', filters.maxPrice)
  }

  if (filters.furnishedOnly) {
    query = query.eq('furnished', true)
  }

  if (filters.billsIncludedOnly) {
    query = query.eq('bills_included', true)
  }

  const term = sanitizePostgrestSearch(filters.searchQuery)
  if (term) {
    const pattern = `%${term}%`
    query = query.or(
      `title.ilike.${pattern},neighborhood.ilike.${pattern},city.ilike.${pattern},description.ilike.${pattern}`,
    )
  }

  switch (filters.sortBy) {
    case 'price-asc':
      query = query.order('price_rwf', { ascending: true })
      break
    case 'price-desc':
      query = query.order('price_rwf', { ascending: false })
      break
    case 'available':
      query = query.order('available_from', { ascending: true })
      break
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false })
      break
  }

  const { data, error } = await query

  if (error) {
    throw new Error(error.message)
  }

  const rows = (data ?? []) as ListingRow[]
  const ownerIds = rows
    .map((row) => row.owner_id)
    .filter((id): id is string => Boolean(id))
  const profileMap = await fetchProfilesMap(ownerIds)

  return rows.map((row) => mapListingRow(row, profileMap))
}

export async function fetchListingCounts(): Promise<{
  available: number
  wanted: number
}> {
  const client = assertClient()

  const [availableRes, wantedRes] = await Promise.all([
    client
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .eq('listing_kind', 'available'),
    client
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .eq('listing_kind', 'wanted'),
  ])

  if (availableRes.error) {
    throw new Error(availableRes.error.message)
  }
  if (wantedRes.error) {
    throw new Error(wantedRes.error.message)
  }

  return {
    available: availableRes.count ?? 0,
    wanted: wantedRes.count ?? 0,
  }
}

export async function insertListing(
  input: NewListingInput,
  ownerId: string,
): Promise<Listing> {
  const client = assertClient()

  const payload = {
    owner_id: ownerId,
    listing_kind: input.listingKind,
    property_type: input.propertyType,
    title: input.title,
    description: input.description,
    city: input.city,
    neighborhood: input.neighborhood,
    price_rwf: input.priceRwf,
    billing_period: input.billingPeriod,
    deposit_rwf: input.depositRwf,
    bills_included: input.billsIncluded,
    furnished: input.furnished,
    available_from: input.availableFrom,
    is_active: true,
    contact_phone: input.contactPhone,
    images: input.images,
  }

  const { data, error } = await client
    .from('listings')
    .insert(payload)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  // Keep owner's profile display name/phone fresh when provided
  if (input.contactName?.trim()) {
    await upsertProfile({
      id: ownerId,
      fullName: input.contactName.trim(),
      phone: input.contactPhone,
    })
  }

  const profileMap = await fetchProfilesMap([ownerId])
  return mapListingRow(data as ListingRow, profileMap)
}

/* ───────────── PROFILES ───────────── */

export async function fetchProfile(userId: string): Promise<UserProfile | null> {
  const client = assertClient()

  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.warn('[Supabase] Unable to load profile:', error.message)
    return null
  }

  return data ? mapProfileRow(data as ProfileRow) : null
}

export async function upsertProfile(profile: {
  id: string
  fullName: string
  phone: string
  occupation?: string
}): Promise<UserProfile | null> {
  const client = assertClient()

  const { data, error } = await client
    .from('profiles')
    .upsert(
      {
        id: profile.id,
        full_name: profile.fullName,
        phone: profile.phone,
        occupation: profile.occupation ?? null,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single()

  if (error) {
    console.warn('[Supabase] Unable to save profile:', error.message)
    return null
  }

  return mapProfileRow(data as ProfileRow)
}

/* ───────────── SAVED LISTINGS ───────────── */

export async function fetchSavedListingIds(userId: string): Promise<string[]> {
  const client = assertClient()

  const { data, error } = await client
    .from('saved_listings')
    .select('listing_id')
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []).map((row) => String(row.listing_id))
}

export async function saveListing(
  userId: string,
  listingId: string,
): Promise<void> {
  const client = assertClient()

  const { error } = await client
    .from('saved_listings')
    .insert({ user_id: userId, listing_id: listingId })

  // Ignore duplicate-key conflict if already saved
  if (error && error.code !== '23505') {
    throw new Error(error.message)
  }
}

export async function unsaveListing(
  userId: string,
  listingId: string,
): Promise<void> {
  const client = assertClient()

  const { error } = await client
    .from('saved_listings')
    .delete()
    .eq('user_id', userId)
    .eq('listing_id', listingId)

  if (error) {
    throw new Error(error.message)
  }
}

/* ───────────── MESSAGES ───────────── */

export async function insertMessage(input: NewMessageInput): Promise<void> {
  const client = assertClient()

  const { error } = await client.from('messages').insert({
    listing_id: input.listingId,
    sender_id: input.senderId,
    recipient_id: input.recipientId,
    sender_contact: input.senderContact,
    body: input.body,
  })

  if (error) {
    throw new Error(error.message)
  }
}
