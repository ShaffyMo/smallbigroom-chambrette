/**
 * Email alerts: unread messages, new ads that match a saved search, and, for
 * admins, ads and profile photos that wait for approval.
 *
 * This is the source. `npm run build:alerts` bundles it, together with the
 * site's own search rules, into supabase/functions/send-alerts/index.ts.
 * Setup steps are in README.md.
 */
import { createClient } from '@supabase/supabase-js'
import { translatePropertyType } from '../../src/lib/i18n.ts'
import {
  mapListingRow,
  type ListingRow,
  type ProfileRow,
} from '../../src/lib/listingRow.ts'
import { matchesSearch, parseSearchQuery } from '../../src/lib/search.ts'
import type { Listing } from '../../src/types/listing.ts'

declare const Deno: {
  env: { get(name: string): string | undefined }
  serve(handler: (req: Request) => Promise<Response>): void
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
/** Time to read a message on the site before an email goes out */
const MESSAGE_DELAY = 2 * MINUTE
/** Older messages are never emailed, so switching alerts on sends no backlog */
const MESSAGE_MAX_AGE = 24 * HOUR
/** Each saved search sends at most about one email a day */
const SEARCH_INTERVAL = 20 * HOUR
const MAX_EMAILS_PER_RUN = 50
const MAX_ADS_PER_SEARCH = 5
/** Stays under the email service's requests-per-second limit */
const PAUSE_BETWEEN_EMAILS = 600

type Lang = 'en' | 'fr'

interface Settings {
  user_id: string
  email_messages: boolean
  email_searches: boolean
  language: Lang
  unsubscribe_token: string
}

const TEXT = {
  en: {
    messageSubject: (n: number) =>
      n === 1 ? 'You have a new message' : `You have ${n} new messages`,
    messageLine: (name: string, ad: string) => `${name} wrote to you about "${ad}"`,
    messageCta: 'Read and reply',
    searchSubject: (n: number) =>
      n === 1 ? '1 new ad matches your search' : `${n} new ads match your searches`,
    searchCta: 'See all matches',
    hello: 'Hello',
    member: 'A member',
    ad: 'an ad',
    footer: 'You can turn these emails off in your profile:',
    waitingAd: (type: string, place: string) => `Ad waiting: ${type}, ${place}`,
    waitingPhoto: 'A profile photo is waiting',
    waitingMany: (n: number) => `${n} ads and photos are waiting`,
    waitingIntro: 'Nobody else can see this until you approve it:',
    waitingCta: 'Approve or reject',
    adminFooter: 'You get this email because you are an admin of the site.',
  },
  fr: {
    messageSubject: (n: number) =>
      n === 1 ? 'Vous avez un nouveau message' : `Vous avez ${n} nouveaux messages`,
    messageLine: (name: string, ad: string) =>
      `${name} vous a écrit au sujet de « ${ad} »`,
    messageCta: 'Lire et répondre',
    searchSubject: (n: number) =>
      n === 1
        ? '1 nouvelle annonce pour votre recherche'
        : `${n} nouvelles annonces pour vos recherches`,
    searchCta: 'Voir toutes les annonces',
    hello: 'Bonjour',
    member: 'Un membre',
    ad: 'une annonce',
    footer: 'Vous pouvez désactiver ces e-mails dans votre profil :',
    waitingAd: (type: string, place: string) => `Annonce en attente : ${type}, ${place}`,
    waitingPhoto: 'Une photo de profil est en attente',
    waitingMany: (n: number) => `${n} annonces et photos sont en attente`,
    waitingIntro: 'Personne d’autre ne peut voir ceci avant votre validation :',
    waitingCta: 'Valider ou refuser',
    adminFooter: 'Vous recevez cet e-mail car vous êtes administrateur du site.',
  },
}

function requireEnv(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing setting: ${name}`)
  return value
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = groups.get(key(item))
    if (group) group.push(item)
    else groups.set(key(item), [item])
  }
  return groups
}

function createDatabase() {
  return createClient(
    requireEnv('SUPABASE_URL'),
    requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}

type Database = ReturnType<typeof createDatabase>

/** Turns a database error into an exception, so a failed step is never silent. */
function unwrap<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

class Mailer {
  private readonly db: Database
  private readonly siteUrl =
    Deno.env.get('SITE_URL') ?? 'https://smallbigroom-chambrette.com'
  private settings = new Map<string, Settings>()
  sent = 0
  failed = 0

  constructor(db: Database) {
    this.db = db
  }

  get isFull(): boolean {
    return this.sent + this.failed >= MAX_EMAILS_PER_RUN
  }

  link(path: string): string {
    return `${this.siteUrl}${path}`
  }

  async loadSettings(userIds: string[]): Promise<void> {
    const missing = [...new Set(userIds)].filter((id) => !this.settings.has(id))
    if (missing.length === 0) return
    // Creates default settings for members who have none yet
    unwrap(
      await this.db.from('notification_settings').upsert(
        missing.map((user_id) => ({ user_id })),
        { onConflict: 'user_id', ignoreDuplicates: true },
      ),
    )
    const rows = unwrap(
      await this.db.from('notification_settings').select('*').in('user_id', missing),
    ) as Settings[]
    for (const row of rows) this.settings.set(row.user_id, row)
  }

  getSettings(userId: string): Settings | undefined {
    return this.settings.get(userId)
  }

  /** Returns whether the email service accepted the email. */
  async send(
    settings: Settings,
    subject: string,
    blocks: string[],
    cta: { label: string; url: string },
    /** Admin emails are not part of the alerts a member can unsubscribe from */
    forAdmin = false,
  ): Promise<boolean> {
    const { data, error } = await this.db.auth.admin.getUserById(settings.user_id)
    const address = data?.user?.email
    if (error || !address || !data.user.email_confirmed_at) {
      this.failed += 1
      console.error('No confirmed address for a member', error?.message ?? '')
      return false
    }

    const t = TEXT[settings.language]
    const unsubscribe = `${requireEnv('SUPABASE_URL')}/functions/v1/send-alerts?unsubscribe=${settings.unsubscribe_token}`
    const profileUrl = this.link('/?account=profile')
    const footer = forAdmin
      ? t.adminFooter
      : `${t.footer} <a href="${escapeHtml(profileUrl)}">${escapeHtml(profileUrl)}</a>`
    const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0a0a0a;max-width:560px">
<p>${t.hello},</p>
${blocks.join('\n')}
<p style="margin:24px 0"><a href="${escapeHtml(cta.url)}" style="background:#5b21b6;color:#ffffff;padding:12px 20px;text-decoration:none;font-weight:bold">${cta.label}</a></p>
<p style="font-size:13px;color:#525252">${footer}</p>
</div>`

    const response = await fetch(
      Deno.env.get('RESEND_API_URL') ?? 'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${requireEnv('RESEND_API_KEY')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: requireEnv('ALERTS_FROM'),
          to: [address],
          subject,
          html,
          ...(!forAdmin && {
            headers: {
              'List-Unsubscribe': `<${unsubscribe}>`,
              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
          }),
        }),
      },
    )
    await new Promise((resolve) => setTimeout(resolve, PAUSE_BETWEEN_EMAILS))
    if (!response.ok) {
      this.failed += 1
      console.error('Email refused:', response.status, await response.text())
      return false
    }
    this.sent += 1
    return true
  }
}

/** One email per run to each admin about what was sent in since the last one. */
async function sendAdminAlerts(db: Database, mailer: Mailer): Promise<void> {
  const admins = unwrap(
    await db.from('sbr_admins').select('user_id, last_alerted_at'),
  ) as Array<{ user_id: string; last_alerted_at: string }>
  await mailer.loadSettings(admins.map((admin) => admin.user_id))

  for (const admin of admins) {
    const settings = mailer.getSettings(admin.user_id)
    if (!settings || mailer.isFull) continue
    const ads = unwrap(
      await db
        .from('listings')
        .select('*')
        .eq('review_status', 'pending')
        .gt('submitted_at', admin.last_alerted_at)
        .order('submitted_at', { ascending: true }),
    ) as ListingRow[]
    const photos = unwrap(
      await db
        .from('sbr_avatar_reviews')
        .select('submitted_at')
        .eq('status', 'pending')
        .gt('submitted_at', admin.last_alerted_at),
    ) as Array<{ submitted_at: string }>
    const total = ads.length + photos.length
    if (total === 0) continue

    const t = TEXT[settings.language]
    const listings = ads.map((row) => mapListingRow(row, new Map()))
    const describe = (ad: Listing) =>
      t.waitingAd(
        translatePropertyType(ad.propertyType, settings.language),
        `${ad.neighborhood}, ${ad.city}`,
      )
    const subject =
      total > 1
        ? t.waitingMany(total)
        : listings.length === 1
          ? describe(listings[0])
          : t.waitingPhoto
    const items = [
      ...listings.map((ad) => {
        const price = `${ad.priceRwf.toLocaleString('en-US')} RWF`
        return `<li>${escapeHtml(describe(ad))} · ${price}<br>${escapeHtml(ad.title)}</li>`
      }),
      ...photos.map(() => `<li>${t.waitingPhoto}</li>`),
    ]
    const delivered = await mailer.send(
      settings,
      // Members type the area, and a line break would make the subject invalid
      subject.replace(/\s+/g, ' ').slice(0, 150),
      [`<p>${t.waitingIntro}</p>`, `<ul>${items.join('')}</ul>`],
      { label: t.waitingCta, url: mailer.link('/admin') },
      true,
    )
    if (!delivered) continue

    const sentIn = [...ads, ...photos].map((row) => Date.parse(row.submitted_at ?? ''))
    unwrap(
      await db
        .from('sbr_admins')
        // Rounded up, because the database keeps more decimals than a Date
        .update({ last_alerted_at: new Date(Math.max(...sentIn) + 1).toISOString() })
        .eq('user_id', admin.user_id),
    )
  }
}

interface MessageRow {
  id: string
  listing_id: string
  sender_id: string | null
  receiver_id: string
}

async function sendMessageAlerts(db: Database, mailer: Mailer): Promise<void> {
  const now = Date.now()
  const messages = unwrap(
    await db
      .from('messages')
      .select('id, listing_id, sender_id, receiver_id')
      .eq('is_read', false)
      .is('emailed_at', null)
      .not('receiver_id', 'is', null)
      .gt('created_at', new Date(now - MESSAGE_MAX_AGE).toISOString())
      .lt('created_at', new Date(now - MESSAGE_DELAY).toISOString())
      .order('created_at', { ascending: true })
      .limit(500),
  ) as MessageRow[]
  if (messages.length === 0) return

  await mailer.loadSettings(messages.map((row) => row.receiver_id))
  const senderIds = messages.flatMap((row) => (row.sender_id ? [row.sender_id] : []))
  const profiles = unwrap(
    await db.from('profiles').select('id, full_name').in('id', [...new Set(senderIds)]),
  ) as ProfileRow[]
  const listings = unwrap(
    await db
      .from('listings')
      .select('id, title')
      .in('id', [...new Set(messages.map((row) => row.listing_id))]),
  ) as Array<{ id: string; title: string }>
  const names = new Map(profiles.map((row) => [row.id, row.full_name?.trim()]))
  const titles = new Map(listings.map((row) => [row.id, row.title]))

  for (const [receiverId, rows] of groupBy(messages, (row) => row.receiver_id)) {
    if (mailer.isFull) return
    const settings = mailer.getSettings(receiverId)
    if (settings?.email_messages) {
      const t = TEXT[settings.language]
      const lines = rows.map((row) =>
        t.messageLine(
          (row.sender_id && names.get(row.sender_id)) || t.member,
          titles.get(row.listing_id) ?? t.ad,
        ),
      )
      const delivered = await mailer.send(
        settings,
        t.messageSubject(rows.length),
        [...new Set(lines)].map((line) => `<p>${escapeHtml(line)}</p>`),
        { label: t.messageCta, url: mailer.link('/?account=inbox') },
      )
      if (!delivered) continue
    }
    // Also marked when emails are off, so they are not looked at again
    unwrap(
      await db
        .from('messages')
        .update({ emailed_at: new Date().toISOString() })
        .in('id', rows.map((row) => row.id)),
    )
  }
}

interface SavedSearchRow {
  id: string
  user_id: string
  label: string
  query: string
  last_viewed_at: string
  last_emailed_at: string
}

async function sendSearchAlerts(db: Database, mailer: Mailer): Promise<void> {
  const searches = unwrap(
    await db
      .from('saved_searches')
      .select('id, user_id, label, query, last_viewed_at, last_emailed_at')
      .lt('last_emailed_at', new Date(Date.now() - SEARCH_INTERVAL).toISOString())
      .order('last_emailed_at', { ascending: true })
      .limit(1000),
  ) as SavedSearchRow[]
  if (searches.length === 0) return

  const rows = unwrap(
    await db
      .from('listings')
      .select('*')
      .eq('is_active', true)
      // This function bypasses the database's read rules, so it has to ask
      .eq('review_status', 'approved')
      .gt('created_at', searches[0].last_emailed_at)
      .order('created_at', { ascending: false })
      .limit(1000),
  ) as ListingRow[]
  if (rows.length === 0) return
  const listings = rows.map((row) => mapListingRow(row, new Map()))

  const findNew = (search: SavedSearchRow): Listing[] => {
    const { kind, filters } = parseSearchQuery(search.query)
    const since = Math.max(
      Date.parse(search.last_emailed_at),
      Date.parse(search.last_viewed_at),
    )
    return listings.filter(
      (listing) =>
        Date.parse(listing.createdAt) > since &&
        listing.ownerId !== search.user_id &&
        matchesSearch(listing, kind, filters),
    )
  }

  const matched = searches
    .map((search) => ({ search, ads: findNew(search) }))
    .filter((item) => item.ads.length > 0)
  if (matched.length === 0) return
  await mailer.loadSettings(matched.map((item) => item.search.user_id))

  for (const [userId, items] of groupBy(matched, (item) => item.search.user_id)) {
    if (mailer.isFull) return
    const settings = mailer.getSettings(userId)
    if (settings?.email_searches) {
      const t = TEXT[settings.language]
      const total = new Set(items.flatMap((item) => item.ads.map((ad) => ad.id))).size
      const blocks = items.map(({ search, ads }) => {
        const links = ads
          .slice(0, MAX_ADS_PER_SEARCH)
          .map((ad) => {
            const price = `${ad.priceRwf.toLocaleString('en-US')} RWF`
            return `<li><a href="${escapeHtml(mailer.link(`/property/${ad.id}`))}">${escapeHtml(ad.title)}</a><br>${escapeHtml(`${ad.neighborhood}, ${ad.city} · ${price}`)}</li>`
          })
          .join('')
        return `<p><strong>${escapeHtml(search.label)}</strong> (${ads.length})</p><ul>${links}</ul>`
      })
      const delivered = await mailer.send(settings, t.searchSubject(total), blocks, {
        label: t.searchCta,
        url: mailer.link(
          items.length === 1
            ? `/search?${items[0].search.query}`
            : '/?account=searches',
        ),
      })
      if (!delivered) continue
    }
    unwrap(
      await db
        .from('saved_searches')
        .update({ last_emailed_at: new Date().toISOString() })
        .in('id', items.map((item) => item.search.id)),
    )
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Not found', { status: 404 })
  try {
    const db = createDatabase()

    // One-click unsubscribe, called by the member's email app
    const token = new URL(req.url).searchParams.get('unsubscribe')
    if (token !== null) {
      if (!/^[0-9a-f-]{36}$/i.test(token)) {
        return new Response('Bad request', { status: 400 })
      }
      unwrap(
        await db
          .from('notification_settings')
          .update({ email_messages: false, email_searches: false })
          .eq('unsubscribe_token', token),
      )
      return new Response('OK')
    }

    // Everything else must come from the schedule in this project's database
    const allowed = unwrap(
      await db.rpc('sbr_check_alerts_secret', {
        candidate: req.headers.get('x-alerts-secret') ?? '',
      }),
    )
    if (allowed !== true) return new Response('Unauthorized', { status: 401 })

    const mailer = new Mailer(db)
    try {
      await sendAdminAlerts(db, mailer)
    } catch (err) {
      // Members still get theirs, also before 20270102_admin_email.sql is run
      console.error('Admin alerts failed', err)
    }
    await sendMessageAlerts(db, mailer)
    if (!mailer.isFull) await sendSearchAlerts(db, mailer)
    return Response.json({ sent: mailer.sent, failed: mailer.failed })
  } catch (err) {
    console.error(err)
    return new Response('Failed. See the function logs.', { status: 500 })
  }
})
