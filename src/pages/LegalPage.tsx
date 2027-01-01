import { useEffect } from 'react'
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
  SUPPORT_WHATSAPP_URL,
} from '../data/contact.ts'
import { LEGAL, LEGAL_UPDATED, type LegalPageKey } from '../data/legal.ts'
import { COPY, type Language } from '../lib/i18n.ts'

interface LegalPageProps {
  lang: Language
  page: LegalPageKey
}

export function LegalPage({ lang, page }: LegalPageProps) {
  const t = COPY[lang].footer
  const text = LEGAL[lang][page]
  const updated = new Date(`${LEGAL_UPDATED}T00:00:00`).toLocaleDateString(
    lang === 'fr' ? 'fr-FR' : 'en-GB',
    { day: 'numeric', month: 'long', year: 'numeric' },
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page])

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 text-ink sm:px-6 lg:py-14">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
        {text.title}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        {t.updated} {updated}
      </p>
      <p className="mt-6 text-lg leading-relaxed">{text.intro}</p>

      {text.sections.map((section) => (
        <section key={section.heading} className="mt-9">
          <h2 className="font-display text-xl font-bold tracking-tight">
            {section.heading}
          </h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="mt-3 leading-relaxed">
              {paragraph}
            </p>
          ))}
          {section.items && (
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-gorilla">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="mt-9 border-t border-rule pt-6">
        <h2 className="font-display text-xl font-bold tracking-tight">{t.contactUs}</h2>
        <p className="mt-3 leading-relaxed">
          WhatsApp:{' '}
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-gorilla underline underline-offset-4"
          >
            {SUPPORT_PHONE}
          </a>
          <br />
          Email:{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="break-all font-semibold text-gorilla underline underline-offset-4"
          >
            {SUPPORT_EMAIL}
          </a>
        </p>
      </section>
    </article>
  )
}
