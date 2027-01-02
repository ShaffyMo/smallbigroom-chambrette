import { AlertCircle, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  fetchAvatarReview,
  fetchNotificationSettings,
  saveNotificationSettings,
  saveProfile,
  submitAvatar,
  uploadPhotosForReview,
} from '../lib/database.ts'
import { COPY, type Language } from '../lib/i18n.ts'
import type { NotificationSettings, UserProfile } from '../types/listing.ts'
import { Avatar } from './Avatar.tsx'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const FIELD_CLASS =
  'w-full border border-rule-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-gorilla'
const LABEL_CLASS = 'mb-1 block text-xs font-semibold text-ink'

interface ProfileFormProps {
  lang: Language
  userId: string
  profile: UserProfile | null
  onSaved: (profile: UserProfile) => void
  onToast: (message: string) => void
}

export function ProfileForm({
  lang,
  userId,
  profile,
  onSaved,
  onToast,
}: ProfileFormProps) {
  const t = COPY[lang].profile
  const auth = COPY[lang].auth

  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [occupation, setOccupation] = useState(profile?.occupation ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [photoUrl, setPhotoUrl] = useState(profile?.avatarUrl)
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [photoReview, setPhotoReview] = useState<'pending' | 'rejected' | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [settings, setSettings] = useState<NotificationSettings | null>(null)
  const [settingsFailed, setSettingsFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchNotificationSettings(userId).then(
      (loaded) => {
        if (!cancelled) setSettings(loaded)
      },
      () => {
        if (!cancelled) setSettingsFailed(true)
      },
    )
    void fetchAvatarReview(userId).then((status) => {
      if (!cancelled) setPhotoReview(status)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    if (!photo) return
    return () => URL.revokeObjectURL(photo.preview)
  }, [photo])

  const handleChoosePhoto = (file: File | undefined) => {
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_BYTES) {
      setError(t.photoInvalid)
      return
    }
    setError(null)
    setPhoto({ file, preview: URL.createObjectURL(file) })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const removed = !photo && !photoUrl && Boolean(profile?.avatarUrl)
      const saved = await saveProfile({
        id: userId,
        fullName: fullName.trim(),
        phone: phone.trim(),
        occupation: occupation.trim(),
        bio: bio.trim(),
        ...(removed && { avatarUrl: null }),
      })
      if (photo) {
        const [path] = await uploadPhotosForReview([photo.file], userId)
        await submitAvatar(path)
        setPhotoReview('pending')
      }
      setPhoto(null)
      setPhotoUrl(saved.avatarUrl)
      onSaved(saved)
      onToast(t.saved)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (key: keyof NotificationSettings, value: boolean) => {
    if (!settings) return
    setSettings({ ...settings, [key]: value })
    setSettingsFailed(false)
    try {
      await saveNotificationSettings(userId, { [key]: value })
    } catch {
      setSettings(settings)
      setSettingsFailed(true)
    }
  }

  const toggles: Array<[keyof NotificationSettings, string]> = [
    ['emailMessages', t.alertMessages],
    ['emailSearches', t.alertSearches],
  ]

  return (
    <div className="space-y-8">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <p className="text-sm text-ink-muted">{t.intro}</p>

        <div className="flex items-center gap-4">
          <Avatar
            name={fullName || 'U'}
            url={photo?.preview ?? photoUrl}
            className="h-20 w-20 border border-rule-strong text-2xl"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-10 cursor-pointer items-center border border-ink bg-canvas px-4 text-sm font-semibold hover:bg-gorilla-tint has-focus-visible:ring-2 has-focus-visible:ring-gorilla">
                {t.choosePhoto}
                <input
                  type="file"
                  accept={PHOTO_TYPES.join(',')}
                  aria-label={t.photo}
                  onChange={(e) => {
                    handleChoosePhoto(e.target.files?.[0])
                    e.target.value = ''
                  }}
                  className="sr-only"
                />
              </label>
              {(photo || photoUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setPhoto(null)
                    setPhotoUrl(undefined)
                  }}
                  className="h-10 px-2 text-sm font-semibold text-gorilla underline underline-offset-4"
                >
                  {t.removePhoto}
                </button>
              )}
            </div>
            <p className="text-xs text-ink-muted">{t.photoHint}</p>
            {photoReview && !photo && (
              <p className="text-sm font-semibold text-ink">
                {photoReview === 'pending'
                  ? COPY[lang].review.avatarPending
                  : COPY[lang].review.avatarRejected}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className={LABEL_CLASS}>
              {auth.fullName}
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={120}
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`h-10 ${FIELD_CLASS}`}
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className={LABEL_CLASS}>
              {auth.phone}
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={40}
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`h-10 ${FIELD_CLASS}`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-occupation" className={LABEL_CLASS}>
            {t.occupation}
          </label>
          <input
            id="profile-occupation"
            type="text"
            maxLength={120}
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            className={`h-10 ${FIELD_CLASS}`}
          />
        </div>

        <div>
          <label htmlFor="profile-bio" className={LABEL_CLASS}>
            {t.bio}
          </label>
          <textarea
            id="profile-bio"
            rows={4}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t.bioPh}
            className={`resize-y py-2.5 ${FIELD_CLASS}`}
          />
          <p className="mt-1 text-right text-xs text-ink-muted">
            {bio.length}/500
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 border border-ink bg-surface px-3 py-2.5 text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gorilla" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center gap-2 bg-gorilla px-6 text-sm font-bold text-white hover:bg-gorilla-hover disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {t.save}
        </button>
      </form>

      <section className="border-t border-rule-strong pt-5">
        <h3 className="font-display text-lg font-bold">{t.alertsTitle}</h3>
        {settingsFailed && (
          <p role="alert" className="mt-2 text-sm text-ink-muted">
            {t.alertsFailed}
          </p>
        )}
        {settings &&
          toggles.map(([key, label]) => (
            <label
              key={key}
              className="mt-2 flex min-h-10 cursor-pointer items-center gap-3 text-sm"
            >
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) => void handleToggle(key, e.target.checked)}
                className="h-4 w-4 accent-gorilla"
              />
              {label}
            </label>
          ))}
      </section>
    </div>
  )
}
