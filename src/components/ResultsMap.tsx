import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { findPlace, type Place } from '../data/places.ts'
import { COPY, type Language } from '../lib/i18n.ts'
import type { Listing } from '../types/listing.ts'

// OpenStreetMap's shared server suits a small site. With more traffic, switch
// to a paid tile provider here.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

interface ResultsMapProps {
  lang: Language
  listings: Listing[]
  renderRows: (listings: Listing[]) => ReactNode
}

type PlaceGroup = Place & { listings: Listing[] }

export default function ResultsMap({ lang, listings, renderRows }: ResultsMapProps) {
  const s = COPY[lang].search
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const [selected, setSelected] = useState<string | null>(null)

  const groups = useMemo(() => {
    const byPlace = new Map<string, PlaceGroup>()
    for (const listing of listings) {
      const place = findPlace(listing.city, listing.neighborhood)
      if (!place) continue
      const group = byPlace.get(place.name)
      if (group) group.listings.push(listing)
      else byPlace.set(place.name, { ...place, listings: [listing] })
    }
    return [...byPlace.values()]
  }, [listings])

  useEffect(() => {
    if (!container.current) return
    const created = L.map(container.current, { scrollWheelZoom: false })
    created.setView([-1.94, 29.9], 8)
    L.tileLayer(TILE_URL, { maxZoom: 16, attribution: ATTRIBUTION }).addTo(created)
    setMap(created)
    return () => {
      created.remove()
      setMap(null)
    }
  }, [])

  useEffect(() => {
    if (!map || groups.length === 0) return
    map.fitBounds(L.latLngBounds(groups.map((group) => [...group.point])), {
      padding: [50, 50],
      maxZoom: 13,
      animate: false,
    })
  }, [map, groups])

  useEffect(() => {
    if (!map) return
    const layer = L.layerGroup().addTo(map)
    for (const group of groups) {
      const label = `${group.name}: ${group.listings.length}`
      L.marker([...group.point], {
        title: label,
        alt: label,
        icon: L.divIcon({
          className: '',
          iconSize: [36, 36],
          html: `<span class="flex h-9 w-9 items-center justify-center border-2 border-white font-mono text-sm font-bold text-white shadow ${
            group.name === selected ? 'bg-ink' : 'bg-gorilla'
          }">${group.listings.length}</span>`,
        }),
      })
        .on('click', () => setSelected(group.name))
        .addTo(layer)
    }
    return () => {
      layer.remove()
    }
  }, [map, groups, selected])

  const current = groups.find((group) => group.name === selected)

  return (
    <div className="space-y-4">
      {/* "isolate" keeps the map's own layers below the site header */}
      <div
        ref={container}
        role="region"
        aria-label={s.mapLabel}
        className="isolate h-[28rem] border border-rule-strong"
      />
      <p className="text-sm text-ink-muted">{s.mapHint}</p>
      {current && (
        <section aria-live="polite">
          <h2 className="mb-3 font-display text-lg font-bold">
            {current.name} ({current.listings.length})
          </h2>
          {renderRows(current.listings)}
        </section>
      )}
    </div>
  )
}
