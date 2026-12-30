import { Mail, MessageCircle, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { COPY, type Language } from '../lib/i18n.ts'
import type { FilterState, ListingKind } from '../types/listing.ts'

interface FooterProps {
  lang: Language
  onChangeLang: (lang: Language) => void
  onNavigateFilter: (kind: ListingKind, filterPatch: Partial<FilterState>) => void
  onOpenPostModal: () => void
  onOpenInfoModal: () => void
  onOpenSaved: () => void
  onResetHome: () => void
}

const POPULAR_CITIES: Array<{
  label: string
  city: string
  searchQuery?: string
}> = [
  { label: 'Kigali', city: 'All', searchQuery: 'Kigali' },
  { label: 'Musanze', city: 'Musanze' },
  { label: 'Rubavu', city: 'Rubavu (Gisenyi)' },
  { label: 'Huye', city: 'Huye (Butare)' },
  { label: 'Rwamagana', city: 'Rwamagana' },
  { label: 'Nyagatare', city: 'Nyagatare' },
]

export function Footer({
  lang,
  onChangeLang,
  onNavigateFilter,
  onOpenPostModal,
  onOpenInfoModal,
  onOpenSaved,
  onResetHome,
}: FooterProps) {
  const t = COPY[lang].footer
  const [showSafetyTip, setShowSafetyTip] = useState(false)

  const browseLinks: Array<{
    label: string
    kind: ListingKind
    propertyType: string
  }> = [
    { label: t.allProperties, kind: 'available', propertyType: 'All' },
    {
      label: t.roomsFlatshares,
      kind: 'available',
      propertyType: 'Room / Flatshare',
    },
    { label: t.apartments, kind: 'available', propertyType: 'Apartment' },
    { label: t.housesVillas, kind: 'available', propertyType: 'House / Villa' },
    { label: t.studios, kind: 'available', propertyType: 'Studio' },
    {
      label: t.commercial,
      kind: 'available',
      propertyType: 'Commercial / Office',
    },
    { label: t.lookingForPlace, kind: 'wanted', propertyType: 'All' },
  ]

  return (
    <footer className="border-t-2 border-ink bg-gorilla-deep text-white">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 lg:px-8 lg:pt-14">
        {/* 4 balanced columns */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {/* 1. Brand Column */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={onResetHome}
              className="group flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gorilla-deep"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-stretch border-2 border-white bg-gorilla-deep"
                aria-hidden="true"
              >
                <span className="w-1/3 border-r-2 border-white bg-white transition-colors group-hover:bg-gorilla-lavender" />
                <span className="flex w-2/3 flex-col justify-end p-0.5">
                  <span className="h-1 w-full bg-gorilla-lavender" />
                </span>
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  smallbigroom
                </span>
                <span className="mt-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-gorilla-lavender">
                  chambrette.com
                </span>
              </span>
            </button>

            <p className="max-w-xs text-sm leading-relaxed text-white/80">
              {t.tagline}
            </p>

            {/* Compact EN | FR toggle */}
            <div
              role="group"
              aria-label="Footer language selector"
              className="inline-flex h-8 items-stretch border border-white/60 bg-transparent"
            >
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  lang === 'en'
                    ? 'bg-white text-gorilla-deep'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                aria-pressed={lang === 'fr'}
                className={`border-l border-white/60 px-2.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  lang === 'fr'
                    ? 'bg-white text-gorilla-deep'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                FR
              </button>
            </div>
          </div>

          {/* 2. Browse Column */}
          <div>
            <h2 className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
              {t.browseHeading}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {browseLinks.map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateFilter(link.kind, {
                        propertyType: link.propertyType,
                        city: 'All',
                        searchQuery: '',
                        savedOnly: false,
                      })
                    }
                    className="text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Popular Cities Column */}
          <div>
            <h2 className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
              {t.citiesHeading}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {POPULAR_CITIES.map((entry) => (
                <li key={entry.label}>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateFilter('available', {
                        city: entry.city,
                        searchQuery: entry.searchQuery ?? '',
                        propertyType: 'All',
                        savedOnly: false,
                      })
                    }
                    className="text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4"
                  >
                    {entry.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. Platform & Trust Column */}
          <div>
            <h2 className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-gorilla-lavender">
              {t.trustHeading}
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={onOpenInfoModal}
                  className="text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4"
                >
                  {t.howItWorks}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPostModal}
                  className="font-semibold text-white transition-colors hover:text-gorilla-lavender hover:underline hover:underline-offset-4"
                >
                  {t.postProperty}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSaved}
                  className="text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4"
                >
                  {t.savedListings}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setShowSafetyTip((prev) => !prev)}
                  aria-expanded={showSafetyTip}
                  className="inline-flex items-center gap-1.5 text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-gorilla-lavender" />
                  {t.safetyTips}
                </button>
                {showSafetyTip && (
                  <p className="mt-2 border border-white/25 bg-white/10 px-3 py-2.5 text-xs leading-relaxed text-white/90">
                    {t.safetyTipBody}
                  </p>
                )}
              </li>
              <li className="pt-1.5">
                <a
                  href="https://wa.me/250788000000"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-gorilla-lavender transition-colors hover:text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {t.whatsappLabel}
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@smallbigroom-chambrette.com"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-gorilla-lavender transition-colors hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {t.emailLabel}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom legal / brand bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/20 pt-6 text-xs text-white/75 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px]">{t.copyright}</p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
            <button
              type="button"
              onClick={onOpenInfoModal}
              className="transition-colors hover:text-white"
            >
              {t.terms}
            </button>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenInfoModal}
              className="transition-colors hover:text-white"
            >
              {t.privacy}
            </button>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span className="font-semibold text-gorilla-lavender">
              {t.venture}
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
