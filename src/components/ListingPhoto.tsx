import { ImageOff } from 'lucide-react'
import { COPY, type Language } from '../lib/i18n.ts'

interface ListingPhotoProps {
  lang: Language
  url?: string
  title: string
}

/** An ad's cover photo, or a plain note when the owner has not added one. */
export function ListingPhoto({ lang, url, title }: ListingPhotoProps) {
  if (url) {
    return (
      <img src={url} alt={title} loading="lazy" className="h-full w-full object-cover" />
    )
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gorilla-tint text-gorilla-hover">
      <ImageOff className="h-7 w-7" aria-hidden="true" />
      <span className="text-sm">{COPY[lang].card.noPhoto}</span>
    </div>
  )
}
