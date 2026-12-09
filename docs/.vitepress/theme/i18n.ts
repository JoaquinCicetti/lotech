// The site's two languages, in one place. Spanish is at the root and English under /en/, as
// set up in config.mts. Every component and data file gets its language here.
//
// One rule for text: write each one as a pair, with both languages side by side, and read it
// with t(). `Localized` needs both, so a missing translation fails the type check.
//
//   const text = {
//     close: { es: 'Cerrar', en: 'Close' },
//     pills: { es: (n: number) => `${n} pastillas`, en: (n: number) => `${n} pills` }
//   } satisfies Record<string, Localized | Localized<(n: number) => string>>
//
//   const t = useLocalize()
//   // in the template: {{ t(text.close) }} and {{ t(text.pills)(3) }}

import { useData } from 'vitepress'
import { computed, type ComputedRef } from 'vue'

export const LOCALES = ['es', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'es'

/** The same thing in every language */
export type Localized<T = string> = Record<Locale, T>

/** Any page language VitePress gives (`es`, `en-US`…) as one of ours. Spanish if unsure. */
export const toLocale = (lang: string | undefined): Locale =>
  LOCALES.find((locale) => lang?.toLowerCase().startsWith(locale)) ?? DEFAULT_LOCALE

/** The language of the page being shown */
export function useLocale(): ComputedRef<Locale> {
  const { lang } = useData()
  return computed(() => toLocale(lang.value))
}

/** Picks the text for the page's language, for data that carries both, like wiring.ts */
export function useLocalize(): <T>(text: Localized<T>) => T {
  const locale = useLocale()
  return (text) => text[locale.value]
}

/** A site path in this language: `/guide/x` stays, or becomes `/en/guide/x` */
export const localePath = (path: string, locale: Locale): string =>
  locale === DEFAULT_LOCALE ? path : `/${locale}${path}`

/** A number the way each language writes it: 1,5 in Spanish, 1.5 in English */
export const formatNumber = (value: number, locale: Locale, digits = 1): string =>
  value.toLocaleString(locale === 'es' ? 'es-AR' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
