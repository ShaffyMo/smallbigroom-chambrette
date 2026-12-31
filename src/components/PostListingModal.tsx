import { AlertCircle, ImagePlus, Loader2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  CITIES,
  PROPERTY_TYPES,
  RWANDA_LOCATIONS,
} from '../data/mockListings.ts'
import {
  AMENITIES,
  AMENITY_GROUP_LABELS,
  AMENITY_GROUPS,
  getAmenityLabel,
} from '../lib/amenities.ts'
import { uploadListingImages } from '../lib/database.ts'
import { COPY, translatePropertyType, type Language } from '../lib/i18n.ts'
import {
  EMPTY_HOUSEHOLD,
  type BillingPeriod,
  type HouseholdDetails,
  type ListingKind,
  type NewListingInput,
  type PropertyType,
  type UserProfile,
} from '../types/listing.ts'
import { HouseholdFields } from './HouseholdFields.tsx'

const MAX_PHOTOS = 5
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i

interface PendingPhoto {
  id: string
  file: File
  previewUrl: string
}

interface PostListingModalProps {
  lang: Language
  isOpen: boolean
  defaultKind: ListingKind
  ownerId: string | null
  profile: UserProfile | null
  onClose: () => void
  onSubmit: (input: NewListingInput) => Promise<void>
}

export function PostListingModal({
  lang,
  isOpen,
  defaultKind,
  ownerId,
  profile,
  onClose,
  onSubmit,
}: PostListingModalProps) {
  const t = COPY[lang].post
  const h = COPY[lang].hero
  const [listingKind, setListingKind] = useState<ListingKind>(defaultKind)
  const [propertyType, setPropertyType] = useState<PropertyType>('Apartments')
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('month')
  const [title, setTitle] = useState('')
  const [city, setCity] = useState<string>(CITIES[0])
  const [neighborhood, setNeighborhood] = useState('')
  const [priceRwf, setPriceRwf] = useState('450000')
  const [depositRwf, setDepositRwf] = useState('')
  const [furnished, setFurnished] = useState(true)
  const [billsIncluded, setBillsIncluded] = useState(false)
  const [availableFrom, setAvailableFrom] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [contactName, setContactName] = useState(profile?.fullName ?? '')
  const [contactPhone, setContactPhone] = useState(profile?.phone || '+250 788 ')
  const [imagesRaw, setImagesRaw] = useState('')
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])
  const [description, setDescription] = useState('')
  const [household, setHousehold] = useState<HouseholdDetails>(EMPTY_HOUSEHOLD)

  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)
  const [statusLabel, setStatusLabel] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const previewUrlsRef = useRef<string[]>([])

  useEffect(() => {
    previewUrlsRef.current = pendingPhotos.map((item) => item.previewUrl)
  }, [pendingPhotos])

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) {
        URL.revokeObjectURL(url)
      }
    }
  }, [])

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
  const remainingSlots = MAX_PHOTOS - pendingPhotos.length

  // The questions mean something different for a room and for a person
  const handleKindChange = (next: ListingKind) => {
    if (next === listingKind) return
    setListingKind(next)
    setHousehold(EMPTY_HOUSEHOLD)
  }

  const toggleAmenity = (key: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
  }

  const addFiles = (incomingList: FileList | File[]) => {
    setUploadNotice(null)
    const incoming = Array.from(incomingList)
    if (incoming.length === 0) return

    const slotsLeft = MAX_PHOTOS - pendingPhotos.length
    if (slotsLeft <= 0) {
      setUploadNotice(t.dropFull)
      return
    }

    const rejectedReasons: string[] = []
    const accepted: PendingPhoto[] = []

    for (const file of incoming) {
      const validType =
        ACCEPTED_MIME_TYPES.has(file.type) || ACCEPTED_EXTENSIONS.test(file.name)
      if (!validType) {
        rejectedReasons.push(`"${file.name}" skipped (JPG/PNG/WEBP)`)
        continue
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        rejectedReasons.push(`"${file.name}" skipped (max 5 MB)`)
        continue
      }
      if (accepted.length >= slotsLeft) {
        rejectedReasons.push(`Max ${MAX_PHOTOS} ${t.photosCount}`)
        break
      }

      accepted.push({
        id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }

    if (accepted.length > 0) {
      setPendingPhotos((prev) => [...prev, ...accepted])
    }
    if (rejectedReasons.length > 0) {
      setUploadNotice(rejectedReasons.join(' · '))
    }
  }

  const handleRemovePhoto = (id: string) => {
    setPendingPhotos((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.previewUrl)
      }
      return prev.filter((item) => item.id !== id)
    })
    setUploadNotice(null)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (submitting || remainingSlots <= 0) return
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    setUploadNotice(null)

    const parsedPrice = Math.max(10_000, Number(priceRwf) || 250_000)
    const parsedDeposit =
      depositRwf.trim() === '' ? null : Math.max(0, Number(depositRwf) || 0)
    const pastedUrls = imagesRaw
      .split(/[\n,]/)
      .map((url) => url.trim())
      .filter((url) => url.startsWith('http://') || url.startsWith('https://'))

    setSubmitting(true)
    try {
      let uploadedUrls: string[] = []
      if (pendingPhotos.length > 0) {
        if (!ownerId) {
          throw new Error(COPY[lang].auth.needPost)
        }
        setStatusLabel(`${t.uploading} ${pendingPhotos.length} ${t.photosCount}...`)
        uploadedUrls = await uploadListingImages(
          pendingPhotos.map((item) => item.file),
          ownerId,
        )
      }

      const combinedImages = [...new Set([...uploadedUrls, ...pastedUrls])]

      setStatusLabel(t.publishing)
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
        images: combinedImages,
        amenities: selectedAmenities,
        household,
        contactName: contactName.trim() || undefined,
      }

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
      setStatusLabel(null)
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
        <div className="flex items-center justify-between border-b border-rule-strong bg-gorilla-plum px-6 py-4 text-white">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
              smallbigroom-chambrette.com · Rwanda
            </p>
            <h2
              id="post-modal-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight"
            >
              {listingKind === 'available' ? t.titleAvailable : t.titleWanted}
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

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
          <div className="mb-5 grid grid-cols-2 border border-ink">
            <button
              type="button"
              onClick={() => handleKindChange('available')}
              className={`h-11 px-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                listingKind === 'available'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              {h.tabAvailable}
            </button>
            <button
              type="button"
              onClick={() => handleKindChange('wanted')}
              className={`h-11 border-l border-ink px-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                listingKind === 'wanted'
                  ? 'bg-gorilla text-white'
                  : 'bg-canvas text-ink hover:bg-gorilla-tint'
              }`}
            >
              {h.tabWanted}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="post-property-type"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.propertyType} *
              </label>
              <select
                id="post-property-type"
                value={propertyType}
                onChange={(e) => {
                  const next = e.target.value as PropertyType
                  setPropertyType(next)
                }}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              >
                {PROPERTY_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {translatePropertyType(item, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-billing"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.billingPeriod} *
              </label>
              <select
                id="post-billing"
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value as BillingPeriod)}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-gorilla"
              >
                <option value="month">{t.billingMonth}</option>
                <option value="night">{t.billingNight}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-title"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.headline} *
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  listingKind === 'available'
                    ? t.headlineAvailablePh
                    : t.headlineWantedPh
                }
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            <div>
              <label
                htmlFor="post-city"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.city} *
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

            <div>
              <label
                htmlFor="post-neighborhood"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.neighborhood} *
              </label>
              <input
                id="post-neighborhood"
                list="rw-neighborhood-suggestions"
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder={neighborhoodSuggestions[0] ?? ''}
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
              <datalist id="rw-neighborhood-suggestions">
                {neighborhoodSuggestions.map((area) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="post-price"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {listingKind === 'available' ? t.priceAvailable : t.priceWanted} (RWF /{' '}
                {billingPeriod}) *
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

            <div>
              <label
                htmlFor="post-deposit"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.deposit}
              </label>
              <input
                id="post-deposit"
                type="number"
                min={0}
                step={5_000}
                value={depositRwf}
                onChange={(e) => setDepositRwf(e.target.value)}
                placeholder="450000"
                className="h-10 w-full border border-rule-strong bg-canvas px-3 font-mono text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            <div>
              <label
                htmlFor="post-date"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {listingKind === 'available' ? t.availableFrom : t.targetMoveIn} *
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

            <div>
              <label
                htmlFor="post-phone"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.phone} *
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

            <div className="sm:col-span-2">
              <label
                htmlFor="post-name"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.yourName}
              </label>
              <input
                id="post-name"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Aline Mukamana"
                className="h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 border border-rule-strong bg-gorilla-tint px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface-hover">
                <input
                  type="checkbox"
                  checked={furnished}
                  onChange={(e) => setFurnished(e.target.checked)}
                  className="h-4 w-4 accent-gorilla"
                />
                {listingKind === 'available'
                  ? t.furnishedAvailable
                  : t.furnishedWanted}
              </label>

              <label className="flex cursor-pointer items-center gap-2 border border-rule-strong bg-gorilla-tint px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface-hover">
                <input
                  type="checkbox"
                  checked={billsIncluded}
                  onChange={(e) => setBillsIncluded(e.target.checked)}
                  className="h-4 w-4 accent-gorilla"
                />
                {listingKind === 'available' ? t.billsAvailable : t.billsWanted}
              </label>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-desc"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.description} *
              </label>
              <textarea
                id="post-desc"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  listingKind === 'available' ? t.descAvailablePh : t.descWantedPh
                }
                className="w-full resize-none border border-rule-strong bg-canvas p-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla"
              />
            </div>

            <div className="sm:col-span-2">
              <HouseholdFields
                idPrefix="post"
                lang={lang}
                kind={listingKind}
                value={household}
                onChange={setHousehold}
              />
            </div>

            {/* Grouped Amenities multi-select checkbox grid */}
            <div className="sm:col-span-2">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t.amenitiesLabel}
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
                  {selectedAmenities.length} {t.selectedCount}
                </span>
              </div>

              <div className="space-y-4 border border-rule-strong bg-surface/60 p-4">
                {AMENITY_GROUPS.map((groupKey) => {
                  const groupItems = AMENITIES.filter(
                    (item) => item.group === groupKey,
                  )
                  return (
                    <div key={groupKey}>
                      <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-gorilla-hover">
                        {AMENITY_GROUP_LABELS[groupKey][lang]}
                      </p>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {groupItems.map((amenity) => {
                          const Icon = amenity.icon
                          const checked = selectedAmenities.includes(amenity.key)
                          return (
                            <label
                              key={amenity.key}
                              className={`flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-xs font-medium transition-colors ${
                                checked
                                  ? 'border-gorilla bg-gorilla text-white'
                                  : 'border-rule-strong bg-canvas text-ink hover:border-gorilla hover:bg-gorilla-tint'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAmenity(amenity.key)}
                                className="sr-only"
                              />
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">
                                {getAmenityLabel(amenity.key, lang)}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t.photosLabel}
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gorilla-hover">
                  {pendingPhotos.length} / {MAX_PHOTOS} {t.photosCount}
                </span>
              </div>

              <div
                onDragEnter={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (!submitting && remainingSlots > 0) setIsDragging(true)
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (!submitting && remainingSlots > 0) setIsDragging(true)
                }}
                onDragLeave={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setIsDragging(false)
                }}
                onDrop={handleDrop}
                onClick={() => {
                  if (!submitting && remainingSlots > 0) {
                    fileInputRef.current?.click()
                  }
                }}
                onKeyDown={(e) => {
                  if (
                    (e.key === 'Enter' || e.key === ' ') &&
                    !submitting &&
                    remainingSlots > 0
                  ) {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
                role="button"
                tabIndex={remainingSlots > 0 ? 0 : -1}
                aria-label="Upload listing photos"
                className={`flex flex-col items-center justify-center border-2 border-dashed px-4 py-6 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gorilla ${
                  remainingSlots <= 0
                    ? 'cursor-not-allowed border-rule bg-surface text-ink-subtle'
                    : isDragging
                      ? 'cursor-copy border-gorilla bg-gorilla-tint text-gorilla-hover'
                      : 'cursor-pointer border-rule-strong bg-gorilla-tint/60 text-ink hover:border-gorilla hover:bg-gorilla-tint'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  disabled={submitting || remainingSlots <= 0}
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      addFiles(e.target.files)
                    }
                    e.target.value = ''
                  }}
                  className="hidden"
                />

                {isDragging ? (
                  <Upload className="h-6 w-6 text-gorilla" />
                ) : (
                  <ImagePlus className="h-6 w-6 text-gorilla-hover" />
                )}

                <p className="mt-2 text-sm font-semibold text-ink">
                  {remainingSlots <= 0 ? t.dropFull : t.dropTitle}
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  {t.dropHint}
                </p>
              </div>

              {uploadNotice && (
                <p className="mt-2 border-l-2 border-gorilla bg-surface px-3 py-1.5 font-mono text-[11px] text-ink-muted">
                  {uploadNotice}
                </p>
              )}

              {pendingPhotos.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {pendingPhotos.map((photo, index) => (
                    <div
                      key={photo.id}
                      className="group relative aspect-[4/3] overflow-hidden border border-rule-strong bg-surface"
                    >
                      <img
                        src={photo.previewUrl}
                        alt={`Preview ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute bottom-1 left-1 border border-gorilla-plum bg-gorilla-plum px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-white">
                          {t.cover}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRemovePhoto(photo.id)
                        }}
                        aria-label={`Remove photo ${index + 1}`}
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center border border-ink bg-canvas text-ink transition-colors hover:border-gorilla hover:bg-gorilla hover:text-white disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-images"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.fallbackUrls}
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

          <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-rule pt-4 sm:flex-row sm:items-center">
            <p className="font-mono text-[11px] text-ink-muted">{t.footerHint}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-10 border border-rule-strong bg-canvas px-4 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-surface disabled:opacity-60"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center gap-2 border border-gorilla bg-gorilla px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-gorilla-hover hover:bg-gorilla-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submitting && statusLabel
                  ? statusLabel
                  : listingKind === 'available'
                    ? t.publishAvailable
                    : t.publishWanted}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
