import type { PropertyType } from '../types/listing.ts'

interface RoomBlueprintProps {
  id: string
  propertyType: PropertyType
  areaSqm?: number
  bedrooms?: number
  furnished: boolean
  imageUrl?: string
  title: string
}

/**
 * Renders a crisp architectural floorplan + elevation SVG tailored to each property type
 * (room, studio, apartment, house/villa, guesthouse/lodge, commercial/office),
 * or renders a provided photo URL directly when present.
 */
export function RoomBlueprint({
  id,
  propertyType,
  areaSqm,
  bedrooms,
  furnished,
  imageUrl,
  title,
}: RoomBlueprintProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={title}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    )
  }

  const hash = id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const orientations = ['N-E', 'S-E', 'S-W', 'N-W', 'E', 'S'] as const
  const orientation = orientations[hash % orientations.length]

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface">
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full"
        role="img"
        aria-label={`Architectural floorplan sketch for ${title}`}
      >
        <defs>
          <pattern
            id={`grid-${id}`}
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="#dcdcd5"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        <rect width="400" height="300" fill={`url(#grid-${id})`} />

        {/* Room / Flatshare */}
        {propertyType === 'Room / Flatshare' && (
          <g stroke="#0a0a0a" fill="none">
            <rect x="92" y="48" width="216" height="202" fill="#ffffff" strokeWidth="2.5" />
            <line x1="152" y1="48" x2="248" y2="48" stroke="#ffffff" strokeWidth="5" />
            <line x1="152" y1="44" x2="248" y2="44" stroke="#4c1d95" strokeWidth="1.8" />
            <line x1="152" y1="52" x2="248" y2="52" stroke="#4c1d95" strokeWidth="1.8" />
            <line x1="116" y1="250" x2="168" y2="250" stroke="#ffffff" strokeWidth="5" />
            <path d="M 116 250 L 116 200 A 50 50 0 0 1 166 250" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="116" y1="250" x2="116" y2="200" strokeWidth="1.6" />
            {furnished && (
              <>
                <rect x="198" y="138" width="96" height="98" fill="#f5f3ff" strokeWidth="1.5" />
                <rect x="206" y="208" width="36" height="20" fill="#ffffff" strokeWidth="1.2" />
                <rect x="250" y="208" width="36" height="20" fill="#ffffff" strokeWidth="1.2" />
                <rect x="150" y="64" width="92" height="34" fill="#4c1d95" fillOpacity="0.1" strokeWidth="1.4" />
                <circle cx="196" cy="110" r="10" fill="#ffffff" strokeWidth="1.2" />
                <rect x="102" y="72" width="32" height="84" fill="#3b0764" strokeWidth="1" />
              </>
            )}
          </g>
        )}

        {/* Studio */}
        {propertyType === 'Studio' && (
          <g stroke="#0a0a0a" fill="none">
            <rect x="66" y="54" width="268" height="192" fill="#ffffff" strokeWidth="2.5" />
            {/* Bath partition */}
            <path d="M 66 154 L 146 154 L 146 246" strokeWidth="2" />
            <rect x="80" y="176" width="46" height="52" fill="#f5f3ff" strokeWidth="1.3" />
            {/* Kitchenette counter */}
            <rect x="80" y="64" width="92" height="28" fill="#3b0764" strokeWidth="1" />
            {/* Window */}
            <line x1="210" y1="54" x2="310" y2="54" stroke="#ffffff" strokeWidth="5" />
            <line x1="210" y1="50" x2="310" y2="50" stroke="#4c1d95" strokeWidth="1.8" />
            <line x1="210" y1="58" x2="310" y2="58" stroke="#4c1d95" strokeWidth="1.8" />
            {/* Entry door */}
            <line x1="168" y1="246" x2="216" y2="246" stroke="#ffffff" strokeWidth="5" />
            <path d="M 168 246 L 168 198 A 48 48 0 0 1 216 246" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="168" y1="246" x2="168" y2="198" strokeWidth="1.6" />
            {furnished && (
              <>
                <rect x="226" y="128" width="94" height="104" fill="#f5f3ff" strokeWidth="1.5" />
                <rect x="234" y="138" width="36" height="20" fill="#ffffff" strokeWidth="1.2" />
                <rect x="276" y="138" width="36" height="20" fill="#ffffff" strokeWidth="1.2" />
              </>
            )}
          </g>
        )}

        {/* Apartment */}
        {propertyType === 'Apartment' && (
          <g stroke="#0a0a0a" fill="none">
            <rect x="52" y="62" width="296" height="186" fill="#ffffff" strokeWidth="2.5" />
            {/* Balcony */}
            <rect x="190" y="34" width="136" height="28" fill="#f5f3ff" stroke="#4c1d95" strokeWidth="1.4" strokeDasharray="4 2" />
            {/* Partition walls */}
            <line x1="184" y1="62" x2="184" y2="186" strokeWidth="2" />
            <line x1="52" y1="186" x2="128" y2="186" strokeWidth="2" />
            {/* Sliding balcony door */}
            <line x1="224" y1="62" x2="294" y2="62" stroke="#ffffff" strokeWidth="5" />
            <line x1="224" y1="58" x2="294" y2="58" stroke="#4c1d95" strokeWidth="1.8" />
            <line x1="224" y1="66" x2="294" y2="66" stroke="#4c1d95" strokeWidth="1.8" />
            {/* Kitchen counter */}
            <rect x="64" y="196" width="54" height="40" fill="#3b0764" strokeWidth="1" />
            {/* Door */}
            <line x1="138" y1="248" x2="184" y2="248" stroke="#ffffff" strokeWidth="5" />
            <path d="M 138 248 L 138 204 A 44 44 0 0 1 182 248" strokeWidth="1.2" strokeDasharray="3 3" />
            {furnished && (
              <>
                <rect x="68" y="80" width="96" height="84" fill="#f5f3ff" strokeWidth="1.4" />
                <rect x="208" y="110" width="114" height="58" fill="#4c1d95" fillOpacity="0.1" strokeWidth="1.4" />
                <circle cx="240" cy="196" r="16" fill="#ffffff" strokeWidth="1.3" />
                <rect x="278" y="182" width="44" height="44" fill="#f5f3ff" strokeWidth="1.2" />
              </>
            )}
          </g>
        )}

        {/* House / Villa */}
        {propertyType === 'House / Villa' && (
          <g stroke="#0a0a0a" fill="none">
            {/* Compound perimeter */}
            <rect x="44" y="38" width="312" height="224" fill="#f5f3ff" stroke="#4c1d95" strokeWidth="1.3" strokeDasharray="5 3" />
            {/* Main house footprint */}
            <rect x="76" y="72" width="218" height="150" fill="#ffffff" stroke="#0a0a0a" strokeWidth="2.5" />
            <line x1="168" y1="72" x2="168" y2="222" strokeWidth="1.8" />
            <line x1="76" y1="146" x2="168" y2="146" strokeWidth="1.8" />
            <line x1="168" y1="158" x2="294" y2="158" strokeWidth="1.8" />
            {/* Parking slab */}
            <rect x="306" y="96" width="38" height="114" fill="#3b0764" fillOpacity="0.14" stroke="#3b0764" strokeWidth="1.3" />
            {/* Garden trees */}
            <circle cx="62" cy="56" r="10" fill="#4c1d95" fillOpacity="0.2" stroke="#4c1d95" strokeWidth="1.2" />
            <circle cx="336" cy="58" r="11" fill="#4c1d95" fillOpacity="0.2" stroke="#4c1d95" strokeWidth="1.2" />
            <circle cx="102" cy="242" r="9" fill="#4c1d95" fillOpacity="0.2" stroke="#4c1d95" strokeWidth="1.2" />
            {/* Roof terrace accent */}
            <rect x="190" y="90" width="84" height="50" fill={furnished ? '#f5f3ff' : 'none'} stroke="#4c1d95" strokeWidth="1.2" />
          </g>
        )}

        {/* Guesthouse / Lodge */}
        {propertyType === 'Guesthouse / Lodge' && (
          <g stroke="#0a0a0a" fill="none">
            {/* Shaded veranda */}
            <rect x="64" y="46" width="272" height="52" fill="#f5f3ff" stroke="#4c1d95" strokeWidth="1.5" strokeDasharray="4 2" />
            {/* Lodge suite */}
            <rect x="64" y="98" width="272" height="150" fill="#ffffff" strokeWidth="2.5" />
            <line x1="176" y1="98" x2="310" y2="98" stroke="#ffffff" strokeWidth="5" />
            <line x1="176" y1="94" x2="310" y2="94" stroke="#4c1d95" strokeWidth="1.8" />
            <line x1="176" y1="102" x2="310" y2="102" stroke="#4c1d95" strokeWidth="1.8" />
            {/* Ensuite corner */}
            <path d="M 64 176 L 146 176 L 146 248" strokeWidth="2" />
            <rect x="78" y="192" width="50" height="40" rx="6" fill="#f5f3ff" strokeWidth="1.3" />
            {/* Terrace chairs */}
            <circle cx="122" cy="72" r="10" fill="#3b0764" />
            <circle cx="164" cy="72" r="10" fill="#3b0764" />
            {/* King bed */}
            <rect x="206" y="128" width="110" height="96" fill="#f5f3ff" strokeWidth="1.5" />
            <rect x="216" y="140" width="40" height="22" fill="#ffffff" strokeWidth="1.2" />
            <rect x="266" y="140" width="40" height="22" fill="#ffffff" strokeWidth="1.2" />
          </g>
        )}

        {/* Commercial / Office */}
        {propertyType === 'Commercial / Office' && (
          <g stroke="#0a0a0a" fill="none">
            <rect x="46" y="48" width="308" height="202" fill="#ffffff" strokeWidth="2.5" />
            {/* Glass boardroom */}
            <rect x="62" y="64" width="114" height="86" fill="#f5f3ff" stroke="#4c1d95" strokeWidth="1.8" />
            <rect x="86" y="90" width="66" height="34" fill="#3b0764" fillOpacity="0.16" stroke="#3b0764" strokeWidth="1.2" />
            {/* Workstations */}
            <rect x="204" y="72" width="128" height="28" fill="#3b0764" strokeWidth="1" />
            <rect x="204" y="122" width="128" height="28" fill="#3b0764" fillOpacity="0.2" stroke="#3b0764" strokeWidth="1.3" />
            <rect x="204" y="172" width="128" height="28" fill="#3b0764" fillOpacity="0.2" stroke="#3b0764" strokeWidth="1.3" />
            {/* Reception desk */}
            <path d="M 62 214 L 148 214 L 148 186" stroke="#0a0a0a" strokeWidth="3.5" />
            {/* Main entry */}
            <line x1="158" y1="250" x2="210" y2="250" stroke="#ffffff" strokeWidth="5" />
            <line x1="158" y1="246" x2="210" y2="246" stroke="#4c1d95" strokeWidth="1.8" />
          </g>
        )}

        {/* Dimension callout marks */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#4c1d95">
          <text x="16" y="284" fontWeight="600">
            {propertyType.toUpperCase()}
          </text>
          <text x="384" y="284" textAnchor="end" fill="#525252">
            {bedrooms ? `${bedrooms} BR · ` : ''}
            {areaSqm ? `${areaSqm} M²` : 'PLAN'} · {orientation}
          </text>
        </g>

        {/* Compass tick */}
        <g transform="translate(366, 28)">
          <circle r="11" fill="#ffffff" stroke="#0a0a0a" strokeWidth="1.2" />
          <path d="M 0 -8 L 3 2 L 0 0 L -3 2 Z" fill="#4c1d95" />
        </g>
      </svg>

      <div className="pointer-events-none absolute inset-0 border border-transparent transition-colors duration-200 group-hover:border-gorilla-hover/20" />
    </div>
  )
}
