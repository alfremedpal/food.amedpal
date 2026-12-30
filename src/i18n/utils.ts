import { ui, defaultLang, routes, type Lang } from "./ui";

/** Extract the language from a URL pathname (e.g. /en/recetas → 'en'). */
export function getLangFromUrl(url: URL): Lang {
  const [, seg] = url.pathname.split("/");
  if (seg in ui) return seg as Lang;
  return defaultLang;
}

/** Returns a `t('key')` translator bound to the given language. */
export function useTranslations(lang: Lang) {
  return function t(key: keyof (typeof ui)[typeof defaultLang]): string {
    return ui[lang][key] ?? ui[defaultLang][key];
  };
}

/**
 * Build a localized path. The default language (es) is served from the root;
 * English is prefixed with its code.
 */
export function localizedPath(lang: Lang, path = ""): string {
  // Strip leading/trailing slashes so we can re-add a single trailing slash
  // below. The site is built directory-style, so the canonical form of every
  // URL ends in a slash; emitting that here keeps internal links, hreflang
  // alternates, and JSON-LD URLs pointing straight at the 200 (no 30x hop).
  const clean = path.replace(/^\/+/, "").replace(/\/+$/, "");
  const prefix = lang === defaultLang ? "" : `/${lang}`;
  const suffix = clean ? `/${clean}/` : "/";
  return `${prefix}${suffix}`.replace(/\/{2,}/g, "/");
}

/** Localized route segments  */
export function routeSegment(
  lang: Lang,
  key: keyof (typeof routes)[Lang],
): string {
  return routes[lang][key];
}

/** Format a price (amount + 3-letter ISO currency) for the given language. */
export function formatPrice(
  price: { amount: number; currency: string },
  lang: Lang,
): string {
  return new Intl.NumberFormat(lang === "es" ? "es-MX" : "en-US", {
    style: "currency",
    currency: price.currency,
    // $340, not $340.00; keep the cents when there are any.
    ...(Number.isInteger(price.amount) && { minimumFractionDigits: 0 }),
  }).format(price.amount);
}

/** Format a date for display in the given language. */
export function formatDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    // Dates in frontmatter are calendar dates (no time); format them in UTC so
    // they don't shift a day back in negative-offset timezones.
    timeZone: "UTC",
  }).format(date);
}
