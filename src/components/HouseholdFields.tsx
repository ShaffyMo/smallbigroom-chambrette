import { COPY, type Language } from '../lib/i18n.ts'
import type {
  Gender,
  HouseholdDetails,
  ListingKind,
  OccupationGroup,
  RoomType,
} from '../types/listing.ts'

interface HouseholdFieldsProps {
  /** Keeps field ids unique when more than one form is on the page */
  idPrefix: string
  lang: Language
  kind: ListingKind
  value: HouseholdDetails
  onChange: (value: HouseholdDetails) => void
}

const FIELD_CLASS =
  'h-10 w-full border border-rule-strong bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gorilla'
const LABEL_CLASS =
  'mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted'

/** The flatshare questions, shared by the posting form and the edit form. */
export function HouseholdFields({
  idPrefix,
  lang,
  kind,
  value,
  onChange,
}: HouseholdFieldsProps) {
  const t = COPY[lang].household
  const isRoom = kind === 'available'
  const set = (patch: Partial<HouseholdDetails>) => onChange({ ...value, ...patch })

  const select = (
    name: string,
    label: string,
    current: string | null,
    options: Record<string, string>,
    onSelect: (next: string | null) => void,
  ) => (
    <div>
      <label htmlFor={`${idPrefix}-${name}`} className={LABEL_CLASS}>
        {label}
      </label>
      <select
        id={`${idPrefix}-${name}`}
        value={current ?? ''}
        onChange={(e) => onSelect(e.target.value || null)}
        className={FIELD_CLASS}
      >
        <option value="">{t.notStated}</option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  )

  const yesNo = (
    name: 'couples' | 'smokers' | 'pets' | 'buddyUp',
    label: string,
  ) =>
    select(
      name,
      label,
      value[name] === null ? null : value[name] ? 'yes' : 'no',
      { yes: t.yes, no: t.no },
      (next) => set({ [name]: next === null ? null : next === 'yes' }),
    )

  const number = (
    name: 'minStayMonths' | 'currentFlatmates' | 'age',
    label: string,
    min: number,
    max: number,
  ) => (
    <div>
      <label htmlFor={`${idPrefix}-${name}`} className={LABEL_CLASS}>
        {label}
      </label>
      <input
        id={`${idPrefix}-${name}`}
        type="number"
        min={min}
        max={max}
        step={1}
        value={value[name] ?? ''}
        onChange={(e) =>
          set({ [name]: e.target.value === '' ? null : Number(e.target.value) })
        }
        className={FIELD_CLASS}
      />
    </div>
  )

  return (
    <fieldset className="border border-rule-strong bg-surface/60 p-4">
      <legend className="px-1.5 font-display text-sm font-bold text-ink">
        {isRoom ? t.titleRoom : t.titlePerson}
      </legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {select(
          'roomType',
          isRoom ? t.roomType : t.roomTypeWanted,
          value.roomType,
          t.roomTypes,
          (next) => set({ roomType: next as RoomType | null }),
        )}
        {isRoom
          ? number('currentFlatmates', t.flatmatesNow, 0, 50)
          : number('age', t.age, 18, 120)}
        {select(
          'gender',
          isRoom ? t.genderPreferred : t.genderOwn,
          value.gender,
          isRoom ? t.genders : t.gendersOwn,
          (next) => set({ gender: next as Gender | null }),
        )}
        {select(
          'occupation',
          isRoom ? t.occupationPreferred : t.occupationOwn,
          value.occupationGroup,
          isRoom ? t.occupations : t.occupationsOwn,
          (next) => set({ occupationGroup: next as OccupationGroup | null }),
        )}
        {number(
          'minStayMonths',
          `${isRoom ? t.minStay : t.stayWanted} (${t.months})`,
          1,
          60,
        )}
        {yesNo('couples', isRoom ? t.couplesOk : t.couple)}
        {yesNo('smokers', isRoom ? t.smokersOk : t.smoker)}
        {yesNo('pets', isRoom ? t.petsOk : t.hasPets)}
        {!isRoom && yesNo('buddyUp', t.buddyUp)}
      </div>
    </fieldset>
  )
}
