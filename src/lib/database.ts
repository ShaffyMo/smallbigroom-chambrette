import { MAX_PRICE_LIMIT } from '../data/mockListings.ts'
import type {
  BillingPeriod,
  FilterState,
  InboxConversation,
  InboxMessage,
  Listing,
  ListingKind,
  NewListingInput,
  NewMessageInput,
  PropertyType,
  StayDuration,
  UpdateListingInput,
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
    amenities: Array.isArray(row.amenities) ? row.amenities.filter(Boolean) : [],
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

export async function fetchListingById(
  listingId: string,
): Promise<Listing | null> {
  const client = assertClient()

  const { data, error } = await client
    .from('listings')
    .select('*')
    .eq('id', listingId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  if (!data) return null

  const row = data as ListingRow
  const profileMap = row.owner_id
    ? await fetchProfilesMap([row.owner_id])
    : new Map<string, ProfileRow>()

  return mapListingRow(row, profileMap)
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
    amenities: input.amenities,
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

/* ───────────── STORAGE (LISTING PHOTOS) ───────────── */

export const LISTING_IMAGES_BUCKET = 'listing-images'

function buildSafeStoragePath(ownerId: string, file: File, index: number): string {
  const extFromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  const allowedExts = new Set(['jpg', 'jpeg', 'png', 'webp'])
  const fallbackExt =
    file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
        ? 'webp'
        : 'jpg'
  const ext = allowedExts.has(extFromName) ? extFromName : fallbackExt

  const baseName = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'photo'

  const uniquePart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now()}-${index}`

  return `${ownerId}/${Date.now()}-${index}-${baseName}-${uniquePart}.${ext}`
}

/**
 * Uploads image files to the public Supabase Storage bucket `listing-images`
 * and returns their public URLs in order.
 */
export async function uploadListingImages(
  files: File[],
  ownerId: string,
): Promise<string[]> {
  const client = assertClient()
  if (files.length === 0) return []

  const uploadedUrls: string[] = []
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i]
    const path = buildSafeStoragePath(ownerId, file, i)

    const { error: uploadError } = await client.storage
      .from(LISTING_IMAGES_BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        contentType: file.type || undefined,
        upsert: false,
      })

    if (uploadError) {
      throw new Error(`Failed to upload "${file.name}": ${uploadError.message}`)
    }

    const { data: urlData } = client.storage
      .from(LISTING_IMAGES_BUCKET)
      .getPublicUrl(path)

    if (!urlData.publicUrl) {
      throw new Error(`Could not resolve public URL for "${file.name}".`)
    }

    uploadedUrls.push(urlData.publicUrl)
  }

  return uploadedUrls
}

/* ───────────── DASHBOARD: MY LISTINGS ───────────── */

export async function fetchMyListings(ownerId: string): Promise<Listing[]> {
  const client = assertClient()

  const { data, error } = await client
    .from('listings')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  const rows = (data ?? []) as ListingRow[]
  const profileMap = await fetchProfilesMap([ownerId])
  return rows.map((row) => mapListingRow(row, profileMap))
}

export async function updateListing(
  listingId: string,
  ownerId: string,
  patch: UpdateListingInput,
): Promise<Listing> {
  const client = assertClient()

  const { data, error } = await client
    .from('listings')
    .update({
      title: patch.title,
      description: patch.description,
      price_rwf: patch.priceRwf,
      deposit_rwf: patch.depositRwf,
      billing_period: patch.billingPeriod,
      furnished: patch.furnished,
      bills_included: patch.billsIncluded,
      available_from: patch.availableFrom,
      contact_phone: patch.contactPhone,
      is_active: patch.isActive,
    })
    .eq('id', listingId)
    .eq('owner_id', ownerId)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  const profileMap = await fetchProfilesMap([ownerId])
  return mapListingRow(data as ListingRow, profileMap)
}

export async function toggleListingActive(
  listingId: string,
  ownerId: string,
  nextActive: boolean,
): Promise<void> {
  const client = assertClient()

  const { error } = await client
    .from('listings')
    .update({ is_active: nextActive })
    .eq('id', listingId)
    .eq('owner_id', ownerId)

  if (error) {
    throw new Error(error.message)
  }
}

export async function deleteListing(
  listingId: string,
  ownerId: string,
): Promise<void> {
  const client = assertClient()

  const { error } = await client
    .from('listings')
    .delete()
    .eq('id', listingId)
    .eq('owner_id', ownerId)

  if (error) {
    throw new Error(error.message)
  }
}

/* ───────────── MESSAGES ───────────── */

interface MessageRow {
  id: string
  listing_id: string
  sender_id: string | null
  receiver_id: string | null
  sender_contact: string
  body: string
  created_at: string
}

export async function insertMessage(input: NewMessageInput): Promise<void> {
  const client = assertClient()

  const { error } = await client.from('messages').insert({
    listing_id: input.listingId,
    sender_id: input.senderId,
    receiver_id: input.receiverId,
    sender_contact: input.senderContact,
    body: input.body,
  })

  if (error) {
    throw new Error(error.message)
  }
}

export async function fetchInboxConversations(
  userId: string,
): Promise<InboxConversation[]> {
  const client = assertClient()

  const { data, error } = await client
    .from('messages')
    .select('*')
    .or(`receiver_id.eq.${userId},sender_id.eq.${userId}`)
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  const rows = (data ?? []) as MessageRow[]
  if (rows.length === 0) return []

  const listingIds = [...new Set(rows.map((row) => row.listing_id).filter(Boolean))]
  const profileIds = [
    ...new Set(
      rows
        .flatMap((row) => [row.sender_id, row.receiver_id])
        .filter((id): id is string => Boolean(id) && id !== userId),
    ),
  ]

  const [listingsRes, profileMap] = await Promise.all([
    listingIds.length > 0
      ? client.from('listings').select('id, title').in('id', listingIds)
      : Promise.resolve({ data: [], error: null }),
    fetchProfilesMap(profileIds),
  ])

  const listingTitleMap = new Map<string, string>()
  if (!listingsRes.error) {
    for (const item of (listingsRes.data ?? []) as Array<{ id: string; title: string }>) {
      listingTitleMap.set(item.id, item.title)
    }
  }

  const convMap = new Map<string, InboxConversation>()

  for (const row of rows) {
    const isSender = row.sender_id === userId
    const otherUserId = isSender ? row.receiver_id : row.sender_id
    const key = `${row.listing_id}::${otherUserId ?? row.sender_contact}`

    const otherProfile = otherUserId ? profileMap.get(otherUserId) : undefined
    const msg: InboxMessage = {
      id: row.id,
      listingId: row.listing_id,
      senderId: row.sender_id,
      receiverId: row.receiver_id,
      senderContact: row.sender_contact,
      body: row.body,
      createdAt: row.created_at,
    }

    const existing = convMap.get(key)
    if (existing) {
      existing.messages.push(msg)
      existing.lastMessageAt = msg.createdAt
      if (!isSender && row.sender_contact) {
        existing.otherUserContact = row.sender_contact
      }
    } else {
      convMap.set(key, {
        key,
        listingId: row.listing_id,
        listingTitle: listingTitleMap.get(row.listing_id) ?? 'Listing',
        otherUserId,
        otherUserName:
          otherProfile?.full_name?.trim() ||
          (!isSender ? row.sender_contact : 'Member'),
        otherUserContact:
          otherProfile?.phone?.trim() || (!isSender ? row.sender_contact : ''),
        messages: [msg],
        lastMessageAt: msg.createdAt,
      })
    }
  }

  return [...convMap.values()].sort((a, b) =>
    b.lastMessageAt.localeCompare(a.lastMessageAt),
  )
}

/* ───────────── REPORTS ───────────── */

export async function insertReport(input: {
  listingId: string
  reporterId: string | null
  reason: string
  details?: string
}): Promise<void> {
  const client = assertClient()

  const { error } = await client.from('reports').insert({
    listing_id: input.listingId,
    reporter_id: input.reporterId,
    reason: input.reason,
    details: input.details?.trim() || null,
  })

  if (error) {
    throw new Error(error.message)
  }
}
