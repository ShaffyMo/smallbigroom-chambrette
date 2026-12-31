import type { BillingPeriod } from '../types/listing.ts'

export function formatRWF(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} RWF`
}

export function formatRWFCompact(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')}`
}

export function formatBillingSuffix(period: BillingPeriod): string {
  return period === 'night' ? '/night' : '/mo'
}

export function formatWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '')
  const encoded = encodeURIComponent(text)
  return `https://wa.me/${digits}?text=${encoded}`
}

export function formatTelUrl(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '')
  return `tel:${cleaned}`
}

export function formatMoveIn(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const diffDays = Math.round((parsed.getTime() - today.getTime()) / 86_400_000)
  if (diffDays <= 0) return 'Available now'

  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export function isAvailableNow(isoDate: string): boolean {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return parsed.getTime() <= today.getTime()
}

export function formatRelativePosted(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round((today.getTime() - parsed.getTime()) / 86_400_000)

  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return '1d ago'
  if (diffDays < 30) return `${diffDays}d ago`

  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export function isPostedToday(isoTimestamp: string): boolean {
  return new Date(isoTimestamp).toDateString() === new Date().toDateString()
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
