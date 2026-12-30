import {
  Archive,
  Bath,
  Car,
  Droplets,
  Flame,
  Laptop,
  Lock,
  PawPrint,
  Route,
  ShieldCheck,
  Sun,
  Trees,
  UtensilsCrossed,
  Video,
  WashingMachine,
  Wifi,
  Wind,
  Zap,
  Cylinder,
  SunMedium,
  type LucideIcon,
} from 'lucide-react'
import type { Language } from './i18n.ts'

export type AmenityGroupKey = 'utilities' | 'security' | 'comfort'

export interface AmenityItem {
  /** Canonical English string stored in Supabase `listings.amenities` */
  key: string
  labelFr: string
  group: AmenityGroupKey
  icon: LucideIcon
}

export const AMENITY_GROUP_LABELS: Record<
  AmenityGroupKey,
  { en: string; fr: string }
> = {
  utilities: {
    en: 'Utilities & Essentials',
    fr: 'Services & Essentiels',
  },
  security: {
    en: 'Security & Access',
    fr: 'Sécurité & Accès',
  },
  comfort: {
    en: 'Comfort & Space',
    fr: 'Confort & Espace',
  },
}

export const AMENITIES: readonly AmenityItem[] = [
  /* ── Utilities & Essentials ── */
  {
    key: 'Wi-Fi / Fiber Internet',
    labelFr: 'Wi-Fi / Fibre optique',
    group: 'utilities',
    icon: Wifi,
  },
  {
    key: 'Running Water (WASAC)',
    labelFr: 'Eau courante (WASAC)',
    group: 'utilities',
    icon: Droplets,
  },
  {
    key: 'Backup Water Tank',
    labelFr: 'Réservoir d’eau de secours',
    group: 'utilities',
    icon: Cylinder,
  },
  {
    key: 'Prepaid Electricity (EUCL)',
    labelFr: 'Électricité prépayée (EUCL)',
    group: 'utilities',
    icon: Zap,
  },
  {
    key: 'Solar / Backup Generator',
    labelFr: 'Solaire / Groupe électrogène',
    group: 'utilities',
    icon: Sun,
  },
  {
    key: 'Hot Water / Water Heater',
    labelFr: 'Eau chaude / Chauffe-eau',
    group: 'utilities',
    icon: Flame,
  },

  /* ── Security & Access ── */
  {
    key: 'Gated Compound',
    labelFr: 'Parcelle clôturée',
    group: 'security',
    icon: Lock,
  },
  {
    key: '24/7 Security Guard',
    labelFr: 'Gardiennage 24h/24',
    group: 'security',
    icon: ShieldCheck,
  },
  {
    key: 'CCTV Cameras',
    labelFr: 'Caméras CCTV',
    group: 'security',
    icon: Video,
  },
  {
    key: 'Private Parking',
    labelFr: 'Parking privé',
    group: 'security',
    icon: Car,
  },
  {
    key: 'Paved / Tarmac Road Access',
    labelFr: 'Accès route pavée / goudronnée',
    group: 'security',
    icon: Route,
  },

  /* ── Comfort & Space ── */
  {
    key: 'Private Bathroom',
    labelFr: 'Salle de bain privée',
    group: 'comfort',
    icon: Bath,
  },
  {
    key: 'Balcony / Terrace',
    labelFr: 'Balcon / Terrasse',
    group: 'comfort',
    icon: SunMedium,
  },
  {
    key: 'Garden / Compound',
    labelFr: 'Jardin / Cour',
    group: 'comfort',
    icon: Trees,
  },
  {
    key: 'Kitchen / Cookware',
    labelFr: 'Cuisine / Ustensiles',
    group: 'comfort',
    icon: UtensilsCrossed,
  },
  {
    key: 'Washing Machine',
    labelFr: 'Machine à laver',
    group: 'comfort',
    icon: WashingMachine,
  },
  {
    key: 'Wardrobe / Storage',
    labelFr: 'Garde-robe / Rangement',
    group: 'comfort',
    icon: Archive,
  },
  {
    key: 'Workspace / Desk',
    labelFr: 'Espace bureau',
    group: 'comfort',
    icon: Laptop,
  },
  {
    key: 'Air Conditioning / Fan',
    labelFr: 'Climatisation / Ventilateur',
    group: 'comfort',
    icon: Wind,
  },
  {
    key: 'Pet Friendly',
    labelFr: 'Animaux acceptés',
    group: 'comfort',
    icon: PawPrint,
  },
] as const

export const AMENITY_GROUPS: readonly AmenityGroupKey[] = [
  'utilities',
  'security',
  'comfort',
] as const

const AMENITY_MAP = new Map<string, AmenityItem>(
  AMENITIES.map((item) => [item.key, item]),
)

export function getAmenityLabel(key: string, lang: Language): string {
  const item = AMENITY_MAP.get(key)
  if (!item) return key
  return lang === 'fr' ? item.labelFr : item.key
}

export function getAmenityItem(key: string): AmenityItem | undefined {
  return AMENITY_MAP.get(key)
}
