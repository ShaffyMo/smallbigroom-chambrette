import type { HouseholdDetails, ListingKind } from '../types/listing.ts'
import { COPY, type Language } from './i18n.ts'

export interface HouseholdFact {
  label: string
  value: string
}

/** Turns the answered flatshare questions into label/value pairs for display. */
export function getHouseholdFacts(
  h: HouseholdDetails,
  kind: ListingKind,
  lang: Language,
): HouseholdFact[] {
  const t = COPY[lang].household
  const isRoom = kind === 'available'
  const yesNo = (value: boolean) => (value ? t.yes : t.no)
  const facts: HouseholdFact[] = []
  const add = (label: string, value: string | null) => {
    if (value !== null) facts.push({ label, value })
  }

  add(isRoom ? t.roomType : t.roomTypeWanted, h.roomType && t.roomTypes[h.roomType])
  if (isRoom) {
    add(
      t.flatmatesNow,
      h.currentFlatmates === null ? null : String(h.currentFlatmates),
    )
  } else {
    add(t.age, h.age === null ? null : String(h.age))
  }
  add(
    isRoom ? t.minStay : t.stayWanted,
    h.minStayMonths === null ? null : `${h.minStayMonths} ${t.months}`,
  )
  add(
    isRoom ? t.genderPreferred : t.genderOwn,
    h.gender && (isRoom ? t.genders : t.gendersOwn)[h.gender],
  )
  add(
    isRoom ? t.occupationPreferred : t.occupationOwn,
    h.occupationGroup &&
      (isRoom ? t.occupations : t.occupationsOwn)[h.occupationGroup],
  )
  add(isRoom ? t.couplesOk : t.couple, h.couples === null ? null : yesNo(h.couples))
  add(isRoom ? t.smokersOk : t.smoker, h.smokers === null ? null : yesNo(h.smokers))
  add(isRoom ? t.petsOk : t.hasPets, h.pets === null ? null : yesNo(h.pets))
  if (!isRoom) add(t.buddyUp, h.buddyUp === null ? null : yesNo(h.buddyUp))
  return facts
}
