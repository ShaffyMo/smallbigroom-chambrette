import type { Listing, ReviewStatus } from '../types/listing.ts'
import { fetchProfilesMap, REVIEW_BUCKET } from './database.ts'
import { mapListingRow, type ListingRow } from './listingRow.ts'
import { supabase } from './supabase.ts'

/*
 * What the admin page does. The database decides who is an admin and refuses
 * all of this to anyone else: see supabase/migrations/20270102_ad_approval.sql.
 */

const PUBLIC_BUCKET = 'listing-images'
/** Long enough to check a page of ads */
const PHOTO_LINK_SECONDS = 60 * 60
/** Raised by the database when the admin looked at an older version */
const CHANGED = 'P0002'

/** The ad or photo is no longer the one the admin looked at. */
export class ChangedError extends Error {}
/** The ad is hidden, but a photo is still in the public bucket. */
export class PhotosLeftError extends Error {}

export interface AvatarReview {
  userId: string
  name: string
  path: string
  url?: string
}

function getClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

function unwrap<T>(result: {
  data: T
  error: { message: string; code?: string } | null
}): T {
  if (!result.error) return result.data
  if (result.error.code === CHANGED) throw new ChangedError(result.error.message)
  throw new Error(result.error.message)
}

export async function fetchIsAdmin(): Promise<boolean> {
  const { data } = await getClient().rpc('sbr_is_admin')
  return data === true
}

export async function countWaiting(): Promise<number> {
  const client = getClient()
  const results = await Promise.all([
    client
      .from('listings')
      .select('id', { count: 'exact' })
      .eq('review_status', 'pending')
      .limit(1),
    client
      .from('sbr_avatar_reviews')
      .select('user_id', { count: 'exact' })
      .eq('status', 'pending')
      .limit(1),
  ])
  return results.reduce((sum, { data, error, count }) => {
    unwrap<unknown>({ data, error })
    return sum + (count ?? 0)
  }, 0)
}

export async function fetchListingsToReview(status: ReviewStatus): Promise<Listing[]> {
  const rows = unwrap(
    await getClient()
      .from('listings')
      .select('*')
      .eq('review_status', status)
      // Waiting: first come, first served. Otherwise the latest first.
      .order('submitted_at', { ascending: status === 'pending' })
      .limit(100),
  ) as ListingRow[]
  const profiles = await fetchProfilesMap(
    rows.flatMap((row) => (row.owner_id ? [row.owner_id] : [])),
  )
  return rows.map((row) => mapListingRow(row, profiles))
}

export async function fetchAvatarsToReview(): Promise<AvatarReview[]> {
  const rows = unwrap(
    await getClient()
      .from('sbr_avatar_reviews')
      .select('user_id, path')
      .eq('status', 'pending')
      .order('submitted_at', { ascending: true })
      .limit(100),
  ) as Array<{ user_id: string; path: string }>
  const [profiles, links] = await Promise.all([
    fetchProfilesMap(rows.map((row) => row.user_id)),
    fetchPhotoLinks(rows.map((row) => row.path)),
  ])
  return rows.map((row) => ({
    userId: row.user_id,
    name: profiles.get(row.user_id)?.full_name?.trim() || '?',
    path: row.path,
    url: links.get(row.path),
  }))
}

/** Temporary links to waiting photos. A photo that is missing has none. */
export async function fetchPhotoLinks(paths: string[]): Promise<Map<string, string>> {
  const links = new Map<string, string>()
  if (paths.length === 0) return links
  const rows = unwrap(
    await getClient()
      .storage.from(REVIEW_BUCKET)
      .createSignedUrls(paths, PHOTO_LINK_SECONDS),
  )
  for (const row of rows ?? []) {
    if (row.path && row.signedUrl) links.set(row.path, row.signedUrl)
  }
  return links
}

/** Always a new name, so an older file of the member can never take its place. */
function newPath(path: string): string {
  const folder = path.split('/')[0]
  const extension = /\.(jpe?g|png|webp)$/i.exec(path)?.[0].toLowerCase() ?? '.jpg'
  return `${folder}/${crypto.randomUUID()}${extension}`
}

function publicUrl(path: string): string {
  return getClient().storage.from(PUBLIC_BUCKET).getPublicUrl(path).data.publicUrl
}

/** The path in the public bucket, or null for an address somewhere else. */
function publicPath(url: string): string | null {
  const base = publicUrl('')
  return url.startsWith(base) ? decodeURIComponent(url.slice(base.length)) : null
}

/** Returns how many files were removed. Being refused is not an error. */
async function removePhotos(bucket: string, paths: string[]): Promise<number> {
  if (paths.length === 0) return 0
  const { data, error } = await getClient().storage.from(bucket).remove(paths)
  if (error) console.warn('[Supabase] Unable to remove photos:', error.message)
  return data?.length ?? 0
}

/**
 * Copies waiting photos to the public bucket while `save` records the decision.
 * The copies are removed again if that fails.
 */
async function publishPhotos(
  paths: string[],
  save: (urls: string[]) => Promise<void>,
): Promise<void> {
  const published: string[] = []
  try {
    for (const path of paths) {
      const target = newPath(path)
      unwrap(
        await getClient()
          .storage.from(REVIEW_BUCKET)
          .copy(path, target, { destinationBucket: PUBLIC_BUCKET }),
      )
      published.push(target)
    }
    await save(published.map(publicUrl))
  } catch (err) {
    await removePhotos(PUBLIC_BUCKET, published)
    throw err
  }
  await removePhotos(REVIEW_BUCKET, paths)
}

export async function approveListing(listing: Listing): Promise<void> {
  await publishPhotos(listing.pendingImages, async (urls) => {
    unwrap(
      await getClient().rpc('sbr_review_listing', {
        p_listing: listing.id,
        p_submitted_at: listing.submittedAt,
        p_approve: true,
        p_note: null,
        p_images: [...listing.images, ...urls],
        p_pending_images: [],
      }),
    )
  })
}

/** Hides the ad and takes its photos out of the public bucket. */
export async function rejectListing(listing: Listing, note: string): Promise<void> {
  const client = getClient()
  const publicPaths = listing.images.flatMap((url) => publicPath(url) ?? [])

  // Kept in the private bucket, so the ad can still be approved later
  const kept: string[] = []
  for (const path of publicPaths) {
    const target = newPath(path)
    const { error } = await client.storage
      .from(PUBLIC_BUCKET)
      .copy(path, target, { destinationBucket: REVIEW_BUCKET })
    // Not a reason to leave a bad ad up
    if (error) console.warn('[Supabase] Unable to keep a photo:', error.message)
    else kept.push(target)
  }

  try {
    unwrap(
      await client.rpc('sbr_review_listing', {
        p_listing: listing.id,
        p_submitted_at: listing.submittedAt,
        p_approve: false,
        p_note: note,
        p_images: [],
        p_pending_images: [...kept, ...listing.pendingImages],
      }),
    )
  } catch (err) {
    await removePhotos(REVIEW_BUCKET, kept)
    throw err
  }

  if ((await removePhotos(PUBLIC_BUCKET, publicPaths)) < publicPaths.length) {
    throw new PhotosLeftError()
  }
}

export async function reviewAvatar(
  avatar: AvatarReview,
  approve: boolean,
): Promise<void> {
  const save = async (url: string | null) => {
    unwrap(
      await getClient().rpc('sbr_review_avatar', {
        p_user: avatar.userId,
        p_path: avatar.path,
        p_avatar_url: url,
      }),
    )
  }
  if (approve) await publishPhotos([avatar.path], ([url]) => save(url))
  else await save(null)
}
