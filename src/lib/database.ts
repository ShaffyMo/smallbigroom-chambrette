import { MAX_PRICE_LIMIT } from '../data/mockListings.ts'
import type {
  FilterState,
  InboxConversation,
  InboxMessage,
  Listing,
  ListingKind,
  NewListingInput,
  NewMessageInput,
  NotificationSettings,
  SavedSearch,
  UpdateListingInput,
  UserProfile,
} from '../types/listing.ts'
import type { Language } from './i18n.ts'
import {
  householdToRow,
  mapListingRow,
  propertyTypeNames,
  type ListingRow,
  type ProfileRow,
} from './listingRow.ts'
import { matchesHousehold, parseAdReference } from './search.ts'
import { supabase, supabaseConfigError } from './supabase.ts'

/** PostgREST's code for writing to a column the table does not have. */
const UNKNOWN_COLUMN = 'PGRST204'
/** Postgres' code for filtering on one. */
const UNDEFINED_COLUMN = '42703'

/** What everyone may read. The phone number is private to the member. */
const PUBLIC_PROFILE_COLUMNS =
  'id, full_name, occupation, avatar_url, bio, is_verified, created_at'

function mapProfileRow(row: ProfileRow, phone: string): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    phone,
    occupation: row.occupation ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    bio: row.bio ?? undefined,
    verified: Boolean(row.is_verified),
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

export async function fetchProfilesMap(
  ownerIds: string[],
): Promise<Map<string, ProfileRow>> {
  const uniqueIds = [...new Set(ownerIds.filter(Boolean))]
  const map = new Map<string, ProfileRow>()
  if (!supabase || uniqueIds.length === 0) return map

  const { data, error } = await supabase
    .from('profiles')
    .select(PUBLIC_PROFILE_COLUMNS)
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
    query = query.in('property_type', propertyTypeNames(filters.propertyType))
  }

  if (filters.minPrice > 0) {
    query = query.gte('price_rwf', filters.minPrice)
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

  const reference = parseAdReference(filters.searchQuery)
  const term = sanitizePostgrestSearch(filters.searchQuery)
  if (term && reference === null) {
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

  return rows
    .map((row) => mapListingRow(row, profileMap))
    .filter(
      (listing) =>
        // Owners and admins can also read ads that are not public yet
        listing.reviewStatus === 'approved' &&
        matchesHousehold(listing, filters) &&
        (reference === null || listing.refNo === reference),
    )
}

/** Finds an active ad by its public number. */
export async function fetchListingIdByReference(
  reference: number,
): Promise<string | null> {
  const client = assertClient()
  const { data, error } = await client
    .from('listings')
    .select('id')
    .eq('ref_no', reference)
    .eq('is_active', true)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }
  return data ? String(data.id) : null
}

export async function fetchListingCounts(): Promise<{
  available: number
  wanted: number
}> {
  const client = assertClient()

  const countActive = async (kind: ListingKind) => {
    const active = () =>
      client
        .from('listings')
        .select('id', { count: 'exact' })
        .eq('is_active', true)
        .eq('listing_kind', kind)
        .limit(1)
    const approved = await active().eq('review_status', 'approved')
    // 20270102_ad_approval.sql has not been run
    return approved.error?.code === UNDEFINED_COLUMN ? active() : approved
  }
  const [availableRes, wantedRes] = await Promise.all([
    countActive('available'),
    countActive('wanted'),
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
): Promise<{ listing: Listing; detailsSaved: boolean }> {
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
    ...(input.pendingImages.length > 0 && { pending_images: input.pendingImages }),
    amenities: input.amenities,
    ...householdToRow(input.household),
  }

  const insert = (row: object) =>
    client.from('listings').insert(row).select('*').single()

  let detailsSaved = true
  let { data, error } = await insert({
    ...payload,
    ...(input.contactEmail && { contact_email: input.contactEmail }),
  })
  if (error?.code === UNKNOWN_COLUMN) {
    // 20270101_contact_email.sql has not been run: publish without the email
    detailsSaved = false
    ;({ data, error } = await insert(payload))
  }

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
  return { listing: mapListingRow(data as ListingRow, profileMap), detailsSaved }
}

/* ───────────── PROFILES ───────────── */

async function fetchOwnPhone(userId: string): Promise<string> {
  const client = assertClient()
  const own = await client.rpc('sbr_my_phone')
  if (!own.error) return own.data ?? ''

  // Before 20261231_private_phone_numbers.sql is run, the column is readable
  const { data } = await client
    .from('profiles')
    .select('phone_whatsapp')
    .eq('id', userId)
    .maybeSingle()
  return data?.phone_whatsapp ?? ''
}

export async function fetchProfile(userId: string): Promise<UserProfile | null> {
  const client = assertClient()

  const { data, error } = await client
    .from('profiles')
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.warn('[Supabase] Unable to load profile:', error.message)
    return null
  }

  return data
    ? mapProfileRow(data as ProfileRow, await fetchOwnPhone(userId))
    : null
}

interface ProfileInput {
  id: string
  fullName: string
  phone: string
  occupation?: string
  bio?: string
  /** A new photo goes through `submitAvatar`, so this can only remove one */
  avatarUrl?: null
}

/** Saves a member's profile. Fields left out keep their current value. */
export async function saveProfile(profile: ProfileInput): Promise<UserProfile> {
  const client = assertClient()

  const fields = {
    full_name: profile.fullName,
    phone_whatsapp: profile.phone,
    ...(profile.occupation !== undefined && {
      occupation: profile.occupation || null,
    }),
    ...(profile.bio !== undefined && { bio: profile.bio || null }),
    ...(profile.avatarUrl !== undefined && { avatar_url: profile.avatarUrl }),
  }

  // Not an upsert: Postgres refuses one that writes the private phone column
  let { data, error } = await client
    .from('profiles')
    .update(fields)
    .eq('id', profile.id)
    .select(PUBLIC_PROFILE_COLUMNS)
    .maybeSingle()
  if (!error && !data) {
    ;({ data, error } = await client
      .from('profiles')
      .insert({ id: profile.id, ...fields })
      .select(PUBLIC_PROFILE_COLUMNS)
      .single())
  }

  if (error) {
    throw new Error(error.message)
  }

  return mapProfileRow(data as ProfileRow, profile.phone)
}

/** Saves a profile alongside another action, which must not fail because of it. */
export async function upsertProfile(
  profile: ProfileInput,
): Promise<UserProfile | null> {
  try {
    return await saveProfile(profile)
  } catch (err) {
    console.warn('[Supabase] Unable to save profile:', err)
    return null
  }
}

/** For accounts whose profile was never created. Never overwrites one. */
export async function createMissingProfile(
  userId: string,
  metadata: Record<string, unknown>,
): Promise<UserProfile | null> {
  const client = assertClient()
  const text = (value: unknown) => (typeof value === 'string' ? value : '')

  const { error } = await client.from('profiles').upsert(
    {
      id: userId,
      full_name: text(metadata.full_name),
      phone_whatsapp: text(metadata.phone),
    },
    { onConflict: 'id', ignoreDuplicates: true },
  )
  if (error) {
    console.warn('[Supabase] Unable to create profile:', error.message)
    return null
  }
  return fetchProfile(userId)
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

/* ───────────── SAVED SEARCHES ───────────── */

interface SavedSearchRow {
  id: string
  label: string
  query: string
  last_viewed_at: string
}

export async function fetchSavedSearches(userId: string): Promise<SavedSearch[]> {
  const client = assertClient()
  const { data, error } = await client
    .from('saved_searches')
    .select('id, label, query, last_viewed_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }
  return ((data ?? []) as SavedSearchRow[]).map((row) => ({
    id: row.id,
    label: row.label,
    query: row.query,
    lastViewedAt: row.last_viewed_at,
  }))
}

export async function insertSavedSearch(
  userId: string,
  label: string,
  query: string,
): Promise<void> {
  const client = assertClient()
  const { error } = await client
    .from('saved_searches')
    .insert({ user_id: userId, label, query })

  // Already saved is fine
  if (error && error.code !== '23505') {
    throw new Error(error.message)
  }
}

export async function markSavedSearchViewed(id: string): Promise<void> {
  const client = assertClient()
  const { error } = await client
    .from('saved_searches')
    .update({ last_viewed_at: new Date().toISOString() })
    .eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

export async function deleteSavedSearch(id: string): Promise<void> {
  const client = assertClient()
  const { error } = await client.from('saved_searches').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

/* ───────────── STORAGE (LISTING PHOTOS) ───────────── */

/** Private. Only an admin can open what is in it. */
export const REVIEW_BUCKET = 'photo-review'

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
 * Uploads photos to the private bucket, where they wait for an admin, and
 * returns their paths in order.
 */
export async function uploadPhotosForReview(
  files: File[],
  ownerId: string,
): Promise<string[]> {
  const client = assertClient()
  if (files.length === 0) return []

  const paths: string[] = []
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i]
    const path = buildSafeStoragePath(ownerId, file, i)

    const { error: uploadError } = await client.storage
      .from(REVIEW_BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        contentType: file.type || undefined,
        upsert: false,
      })

    if (uploadError) {
      throw new Error(`Failed to upload "${file.name}": ${uploadError.message}`)
    }

    paths.push(path)
  }

  return paths
}

/** Sends in a new profile photo, or withdraws the waiting one. */
export async function submitAvatar(path: string | null): Promise<void> {
  const client = assertClient()
  const { error } = await client.rpc('sbr_submit_avatar', { p_path: path })
  if (error) {
    throw new Error(error.message)
  }
}

/** Where a member's new profile photo stands, or null when there is none. */
export async function fetchAvatarReview(
  userId: string,
): Promise<'pending' | 'rejected' | null> {
  const client = assertClient()
  const { data, error } = await client
    .from('sbr_avatar_reviews')
    .select('status')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) {
    console.warn('[Supabase] Unable to load photo status:', error.message)
    return null
  }
  return data?.status ?? null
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
): Promise<{ listing: Listing; detailsSaved: boolean }> {
  const client = assertClient()

  const payload = {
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
    ...householdToRow(patch.household),
  }
  const update = (row: object) =>
    client
      .from('listings')
      .update(row)
      .eq('id', listingId)
      .eq('owner_id', ownerId)
      .select('*')
      .single()

  let detailsSaved = true
  let { data, error } = await update({
    ...payload,
    contact_email: patch.contactEmail,
  })
  if (error?.code === UNKNOWN_COLUMN) {
    detailsSaved = patch.contactEmail === null
    ;({ data, error } = await update(payload))
  }

  if (error) {
    throw new Error(error.message)
  }

  const profileMap = await fetchProfilesMap([ownerId])
  return { listing: mapListingRow(data as ListingRow, profileMap), detailsSaved }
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
  body: string
  created_at: string
  is_read?: boolean | null
}

export async function insertMessage(input: NewMessageInput): Promise<void> {
  const client = assertClient()

  const { error } = await client.from('messages').insert({
    listing_id: input.listingId,
    sender_id: input.senderId,
    receiver_id: input.receiverId,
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
    const key = `${row.listing_id}::${otherUserId ?? 'deleted'}`

    const otherProfile = otherUserId ? profileMap.get(otherUserId) : undefined
    const msg: InboxMessage = {
      id: row.id,
      listingId: row.listing_id,
      senderId: row.sender_id,
      receiverId: row.receiver_id,
      body: row.body,
      createdAt: row.created_at,
      isRead: Boolean(row.is_read),
    }
    const unread = !isSender && !msg.isRead ? 1 : 0

    const existing = convMap.get(key)
    if (existing) {
      existing.messages.push(msg)
      existing.lastMessageAt = msg.createdAt
      existing.unreadCount += unread
    } else {
      convMap.set(key, {
        key,
        listingId: row.listing_id,
        listingTitle: listingTitleMap.get(row.listing_id) ?? 'Listing',
        otherUserId,
        otherUserName: otherProfile?.full_name?.trim() || 'Member',
        otherUserAvatar: otherProfile?.avatar_url ?? undefined,
        unreadCount: unread,
        messages: [msg],
        lastMessageAt: msg.createdAt,
      })
    }
  }

  return [...convMap.values()].sort((a, b) =>
    b.lastMessageAt.localeCompare(a.lastMessageAt),
  )
}

export async function fetchUnreadCount(userId: string): Promise<number> {
  const client = assertClient()
  const { count, error } = await client
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('receiver_id', userId)
    .eq('is_read', false)

  if (error) {
    throw new Error(error.message)
  }
  return count ?? 0
}

export async function markMessagesRead(messageIds: string[]): Promise<void> {
  const client = assertClient()
  const { error } = await client
    .from('messages')
    .update({ is_read: true })
    .in('id', messageIds)

  if (error) {
    throw new Error(error.message)
  }
}

/* ───────────── EMAIL ALERT SETTINGS ───────────── */

export async function fetchNotificationSettings(
  userId: string,
): Promise<NotificationSettings> {
  const client = assertClient()
  const { data, error } = await client
    .from('notification_settings')
    .select('email_messages, email_searches')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }
  return {
    emailMessages: data?.email_messages ?? true,
    emailSearches: data?.email_searches ?? true,
  }
}

/** Saves the given settings and leaves the others as they are. */
export async function saveNotificationSettings(
  userId: string,
  patch: Partial<NotificationSettings> & { language?: Language },
): Promise<void> {
  const client = assertClient()
  const { error } = await client.from('notification_settings').upsert({
    user_id: userId,
    ...(patch.emailMessages !== undefined && { email_messages: patch.emailMessages }),
    ...(patch.emailSearches !== undefined && { email_searches: patch.emailSearches }),
    ...(patch.language !== undefined && { language: patch.language }),
  })

  if (error) {
    throw new Error(error.message)
  }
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
