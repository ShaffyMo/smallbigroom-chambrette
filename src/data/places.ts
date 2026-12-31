/**
 * Approximate centres of the neighborhoods and towns the site covers, for the
 * map. Data © OpenStreetMap contributors.
 */
type Point = readonly [lat: number, lng: number]

interface CityPlaces {
  centre: Point
  areas: Record<string, Point>
}

const PLACES: Record<string, CityPlaces> = {
  'Kigali (Gasabo)': {
    centre: [-1.9426, 30.1],
    areas: {
      Kimironko: [-1.9426, 30.1382],
      Remera: [-1.9563, 30.1221],
      Kacyiru: [-1.9369, 30.0788],
      Nyarutarama: [-1.932, 30.0964],
      Kibagabaga: [-1.9343, 30.1179],
      Gacuriro: [-1.9234, 30.0948],
      Kimihurura: [-1.9528, 30.0818],
    },
  },
  'Kigali (Kicukiro)': {
    centre: [-1.9854, 30.1036],
    areas: {
      Kanombe: [-1.9617, 30.1465],
      Kagarama: [-1.99, 30.099],
      Rebero: [-1.9943, 30.0722],
      Masaka: [-1.9963, 30.192],
    },
  },
  'Kigali (Nyarugenge)': {
    centre: [-1.9509, 30.0589],
    areas: {
      Nyamirambo: [-1.9771, 30.0506],
      Kiyovu: [-1.9497, 30.0659],
      Muhima: [-1.9377, 30.0563],
    },
  },
  Musanze: { centre: [-1.5041, 29.6363], areas: {} },
  'Rubavu (Gisenyi)': {
    centre: [-1.6935, 29.2599],
    areas: { Rugerero: [-1.6909, 29.3006] },
  },
  'Huye (Butare)': {
    centre: [-2.6053, 29.7402],
    areas: { Tumba: [-2.6271, 29.7438], Mukura: [-2.6669, 29.7405] },
  },
  Muhanga: { centre: [-2.0845, 29.7529], areas: {} },
  Rwamagana: { centre: [-1.9512, 30.4349], areas: {} },
  Nyagatare: {
    centre: [-1.2986, 30.3295],
    areas: { Mimuri: [-1.4461, 30.2528] },
  },
  Rusizi: { centre: [-2.4888, 28.8958], areas: {} },
}

export interface Place {
  /** Neighborhood when known, otherwise the city */
  name: string
  point: Point
}

/** Finds where to pin an ad. Unknown neighborhoods use the city centre. */
export function findPlace(city: string, neighborhood: string): Place | null {
  const entry = PLACES[city]
  if (!entry) return null
  const text = neighborhood.toLowerCase()
  const area = Object.keys(entry.areas).find((name) =>
    text.includes(name.toLowerCase()),
  )
  return area
    ? { name: area, point: entry.areas[area] }
    : { name: city, point: entry.centre }
}
