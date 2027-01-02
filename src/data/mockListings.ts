import {
  EMPTY_HOUSEHOLD,
  type Listing,
  type PropertyType,
  type StayDuration,
} from '../types/listing.ts'

export const PROPERTY_TYPES: readonly PropertyType[] = [
  'Chambrette',
  'SmallBigRooms',
  'Apartments',
  'Shared accommodation',
  'Flats',
  'Houses',
] as const

export const STAY_DURATIONS: readonly StayDuration[] = [
  'Monthly',
  'Short-stay / Nightly',
  'Long-term',
] as const

export const RWANDA_LOCATIONS: Record<string, readonly string[]> = {
  'Kigali (Gasabo)': [
    'Kimironko',
    'Remera',
    'Kacyiru',
    'Nyarutarama',
    'Kibagabaga',
    'Gacuriro',
    'Kimihurura',
  ],
  'Kigali (Kicukiro)': [
    'Kicukiro Centre',
    'Kanombe',
    'Kagarama',
    'Rebero',
    'Masaka',
  ],
  'Kigali (Nyarugenge)': ['Nyamirambo', 'Kiyovu', 'Muhima', 'City Centre'],
  Musanze: ['Muhoza', 'Ruhengeri'],
  'Rubavu (Gisenyi)': ['Lake Kivu area', 'Karundo', 'Rugerero'],
  'Huye (Butare)': ['Ngoma', 'Tumba', 'Mukura'],
  Muhanga: ['Nyamabuye', 'Town Centre'],
  Rwamagana: ['Kigabiro', 'Town Centre'],
  Nyagatare: ['Town Centre', 'Mimuri'],
  Rusizi: ['Kamembe', 'Cyangugu'],
}

export const CITIES = Object.keys(RWANDA_LOCATIONS)

export const MAX_PRICE_LIMIT = 3_500_000

/** Reference mock listings (not loaded into the live Supabase feed). */
export const MOCK_LISTINGS: Listing[] = [
  {
    id: 'rw-avail-1',
    ownerId: null,
    listingKind: 'available',
    propertyType: 'Apartments',
    duration: 'Monthly',
    billingPeriod: 'month',
    title: 'Bright 1-bedroom apartment 5 mins from Kimironko Market',
    city: 'Kigali (Gasabo)',
    neighborhood: 'Kimironko',
    priceRwf: 420_000,
    depositRwf: 420_000,
    furnished: true,
    billsIncluded: false,
    availableFrom: '2026-12-18',
    isActive: true,
    reviewStatus: 'approved',
    pendingImages: [],
    createdAt: '2026-12-21T09:00:00Z',
    description:
      'Clean, tiled 1-bedroom apartment in a gated compound near Kimironko Market and the bus park.',
    contactName: 'Sandrine Uwase',
    contactPhone: '+250 788 412 905',
    verified: true,
    images: [],
    amenities: ['Running Water (WASAC)', 'Backup Water Tank', 'Gated Compound', 'Private Parking'],
    tags: ['Gated compound', 'Water tank', 'Balcony', 'Parking'],
    household: EMPTY_HOUSEHOLD,
    bedrooms: 1,
    bathrooms: 1,
    areaSqm: 48,
  },
  {
    id: 'rw-want-1',
    ownerId: null,
    listingKind: 'wanted',
    propertyType: 'Shared accommodation',
    duration: 'Monthly',
    billingPeriod: 'month',
    title: 'Software engineer looking for calm room or studio in Gasabo',
    city: 'Kigali (Gasabo)',
    neighborhood: 'Kacyiru, Kimihurura, or Remera',
    priceRwf: 275_000,
    depositRwf: null,
    furnished: true,
    billsIncluded: true,
    availableFrom: '2027-01-01',
    isActive: true,
    reviewStatus: 'approved',
    pendingImages: [],
    createdAt: '2026-12-21T08:00:00Z',
    description:
      'Working hybrid at a Kigali fintech team. Tidy, non-smoker, prefers quiet evenings and reliable internet.',
    contactName: 'Keza Uwimana',
    contactPhone: '+250 788 845 210',
    age: 27,
    occupation: 'Software Engineer',
    verified: true,
    images: [],
    amenities: ['Wi-Fi / Fiber Internet'],
    tags: ['Hybrid WFH', 'Needs fiber', 'Non-smoker', 'Tidy'],
    moveInFlexibility: 'Early Jan',
    household: { ...EMPTY_HOUSEHOLD, age: 27, smokers: false },
  },
]
