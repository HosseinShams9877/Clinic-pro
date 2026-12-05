
/**
 * getLocale.ts — server-side locale resolution.
 *
 * Resolution order, highest priority first:
 *   1. `?lang=` query override
 *   2. `x-locale` header (set by middleware)
 *   3. `lang` cookie (set by the client language switcher)
 *   4. fa (canonical default)
 *
 * Browser Accept-Language is intentionally ignored.
 * The site defaults to Persian regardless of browser language.
 */

import { cookies, headers } from "next/headers";

import { DEFAULT_LOCALE, type Locale, LOCALES, isLocale } from "./locales";

export const LOCALE_COOKIE = "lang";
export const LOCALE_QUERY_PARAM = "lang";

/**
 * Resolve the locale for the current request.
 *
 * @param searchParams URL search params of the current request.
 * A valid `?lang=` override takes priority over the cookie.
 */
export async function getLocale(
  searchParams: Record<string, string | string[] | undefined> = {},
): Promise<Locale> {
  // 1. Explicit ?lang= override
  const queryRaw = searchParams[LOCALE_QUERY_PARAM];
  const queryValue = Array.isArray(queryRaw) ? queryRaw[0] : queryRaw;

  if (isLocale(queryValue)) return queryValue;

  // 2. Locale forwarded by middleware
  const headerStore = await headers();
  const headerLocale = headerStore.get("x-locale");

  if (isLocale(headerLocale)) return headerLocale;

  // 3. Previously selected language
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(LOCALE_COOKIE)?.value;

  if (isLocale(cookieValue)) return cookieValue;

  // 4. Always use Persian as the default.
  // Browser Accept-Language is intentionally ignored.
  return DEFAULT_LOCALE;
}

/**
 * The list of alternate locales for hreflang generation,
 * excluding the current locale.
 */
export function alternateLocales(locale: Locale): Locale[] {
  return LOCALES.filter((candidate) => candidate !== locale);
}
