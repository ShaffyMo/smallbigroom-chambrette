import { AlertCircle, Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  CITIES,
  PROPERTY_TYPES,
  RWANDA_LOCATIONS,
} from '../data/mockListings.ts'
import type {
  BillingPeriod,
  ListingKind,
  NewListingInput,
  PropertyType,
  UserProfile,
} from '../types/listing.ts'

interface PostListingModalProps {
  isOpen: boolean
  defaultKind: ListingKind
  profile: UserProfile | null
  onClose: () => void
  onSubmit: (input: NewListingInput) => Promise<void>
}

export function PostListingModal({
  isOpen,
  defaultKind,
  profile,
  onClose,
  onSubmit,
}: PostListingModalProps) {
  const [listingKind, setListingKind] = useState<ListingKind>(defaultKind)
  const [propertyType, setPropertyType] = useState<PropertyType>('Apartment')
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('month')
  const [title, setTitle] = useState('')
  const [city, setCity] = useState<string>(CITIES[0])
  const [neighborhood, setNeighborhood] = useState('')
  const [priceRwf, setPriceRwf] = useState('450000')
  const [depositRwf, setDepositRwf] = useState('')
  const [furnished, setFurnished] = useState(true)
  const [billsIncluded, setBillsIncluded] = useState(false)
  const [availableFrom, setAvailableFrom] = useState('2027-01-05')
  const [contactName, setContactName] = useState(profile?.fullName ?? '')
  const [contactPhone, setContactPhone] = useState(profile?.phone || '+250 788 ')
  const [imagesRaw, setImagesRaw] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const neighborhoodSuggestions = RWANDA_LOCATIONS[city] ?? []

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    const parsedPrice = Math.max(10_000, Number(priceRwf) || 250_000)
    const parsedDeposit =
      depositRwf.trim() === '' ? null : Math.max(0, Number(depositRwf) || 0)
    const parsedImages = imagesRaw
      .split(/[\n,]/)
      .map((url) => url.trim())
      .filter((url) => url.startsWith('http://') || url.startsWith('https://'))

    const payload: NewListingInput = {
      listingKind,
      propertyType,
      title: title.trim(),
      description: description.trim(),
      city,
      neighborhood: neighborhood.trim(),
      priceRwf: parsedPrice,
      billingPeriod,
      depositRwf: parsedDeposit,
      billsIncluded,
      furnished,
      availableFrom,
      contactPhone: contactPhone.trim(),
      images: parsedImages,
      contactName: contactName.trim() || undefined,
    }

    setSubmitting(true)
    try {
      await onSubmit(payload)
      onClose()
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not publish listing. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
    >
      <div
        className="animate-modal-in flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden border-2 border-ink bg-canvas shadow-[8px_8px_0px_#0a0a0a]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-rule-strong bg-gorilla-plum px-6 py-4 text-white">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
              smallbigroom-chambrette.com · Rwanda
            </p>
            <h2
              id="post-modal-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight"
            >
              Post {listingKind === 'available' ? 'a Property' : 'a Seeker Profile'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center border border-white/60 text-white transition-colors hover:bg-white hover:text-gorilla-plum"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
          {/* listing_kind switcher */}
          <div className="mb-5 grid grid-cols-2 border border-ink">
            <button
              type="button"
              onClick={() => setListingKind('available')}
              className={`h-11 text-xs font-bold uppercase tracking-wider transition-colors ${
                listingKind === 'available'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              Properties Available
            </button>
            <button
              type="button"
              onClick={() => setListingKind('wanted')}
              className={`h-11 border-l border-ink text-xs font-bold uppercase tracking-wider transition-colors ${
                listingKind === 'wanted'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              Looking for a Place
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Property type */}
            <div>
              <label
                htmlFor="post-property-type"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Property Type *
              </label>
              <select
                id="post-property-type"
                value={propertyType}
                onChange={(e) => {
                  const next = e.target.value as PropertyType
                  setPropertyType(next)
                  if (next === 'Guesthouse / Lodge') {
                    setBillingPeriod('night')
                    setPriceRwf('75000')
                  }
                }}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              >
                {PROPERTY_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Billing period */}
            <div>
              <label
                htmlFor="post-billing"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Billing Period *
              </label>
              <select
                id="post-billing"
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value as BillingPeriod)}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              >
                <option value="month">Monthly (/mo)</option>
                <option value="night">Short-stay / Nightly (/night)</option>
              </select>
            </div>

            {/* Headline */}
            <div className="sm:col-span-2">
              <label
                htmlFor="post-title"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Headline *
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  listingKind === 'available'
                    ? 'e.g. Modern 2BR apartment with balcony in Kimihurura'
                    : 'e.g. Product designer seeking quiet room or studio in Gasabo'
                }
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* District / City */}
            <div>
              <label
                htmlFor="post-city"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                District / City *
              </label>
              <select
                id="post-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value)
                  setNeighborhood('')
                }}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              >
                {CITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Neighborhood */}
            <div>
              <label
                htmlFor="post-neighborhood"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Neighborhood / Area *
              </label>
              <input
                id="post-neighborhood"
                list="rw-neighborhood-suggestions"
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder={neighborhoodSuggestions[0] ?? 'Enter neighborhood'}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
              <datalist id="rw-neighborhood-suggestions">
                {neighborhoodSuggestions.map((area) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
            </div>

            {/* Price in RWF */}
            <div>
              <label
                htmlFor="post-price"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {listingKind === 'available'
                  ? `Price (RWF / ${billingPeriod}) *`
                  : `Max Budget (RWF / ${billingPeriod}) *`}
              </label>
              <input
                id="post-price"
                type="number"
                required
                min={10_000}
                step={5_000}
                value={priceRwf}
                onChange={(e) => setPriceRwf(e.target.value)}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 font-mono text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* Deposit in RWF */}
            <div>
              <label
                htmlFor="post-deposit"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Deposit (RWF, optional)
              </label>
              <input
                id="post-deposit"
                type="number"
                min={0}
                step={5_000}
                value={depositRwf}
                onChange={(e) => setDepositRwf(e.target.value)}
                placeholder="e.g. 450000"
                className="h-10 w-full border border-rule-strong bg-canvas px-3 font-mono text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* Available from */}
            <div>
              <label
                htmlFor="post-date"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {listingKind === 'available' ? 'Available From *' : 'Target Move-in *'}
              </label>
              <input
                id="post-date"
                type="date"
                required
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 font-mono text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* Phone / WhatsApp */}
            <div>
              <label
                htmlFor="post-phone"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Phone / WhatsApp *
              </label>
              <input
                id="post-phone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+250 788 123 456"
                className="h-10 w-full border border-rule-strong bg-canvas px-3 font-mono text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* Display name (saved to profiles) */}
            <div className="sm:col-span-2">
              <label
                htmlFor="post-name"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Your Name (saved to your profile)
              </label>
              <input
                id="post-name"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Aline Mukamana"
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* Checkboxes */}
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 border border-rule-strong bg-gorilla-tint px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface-hover">
                <input
                  type="checkbox"
                  checked={furnished}
                  onChange={(e) => setFurnished(e.target.checked)}
                  className="h-4 w-4 accent-gorilla"
                />
                {listingKind === 'available' ? 'Furnished' : 'Wants furnished'}
              </label>

              <label className="flex cursor-pointer items-center gap-2 border border-rule-strong bg-gorilla-tint px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface-hover">
                <input
                  type="checkbox"
                  checked={billsIncluded}
                  onChange={(e) => setBillsIncluded(e.target.checked)}
                  className="h-4 w-4 accent-gorilla"
                />
                {listingKind === 'available'
                  ? 'Bills included'
                  : 'Wants bills included'}
              </label>
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label
                htmlFor="post-desc"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Description *
              </label>
              <textarea
                id="post-desc"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  listingKind === 'available'
                    ? 'Road access, security, water tank, parking, Wi-Fi, proximity to markets or bus stops...'
                    : 'Share your routine, household needs, preferred neighborhoods, and lease timeline...'
                }
                className="w-full resize-none border border-rule-strong bg-canvas p-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            {/* Image URLs */}
            <div className="sm:col-span-2">
              <label
                htmlFor="post-images"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Image URLs (optional, comma or newline separated)
              </label>
              <textarea
                id="post-images"
                rows={2}
                value={imagesRaw}
                onChange={(e) => setImagesRaw(e.target.value)}
                placeholder="https://example.com/room-photo.jpg"
                className="w-full resize-none border border-rule-strong bg-canvas p-3 font-mono text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>
          </div>

          {submitError && (
            <div className="mt-4 flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-xs text-ink">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gorilla" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit bar */}
          <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-rule pt-4 sm:flex-row sm:items-center">
            <p className="font-mono text-[11px] text-ink-muted">
              Publishes directly to Supabase <code>listings</code>.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-10 border border-rule-strong bg-canvas px-4 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Publish {listingKind === 'available' ? 'Property' : 'Profile'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
