import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "es", "fr-ca"],
  defaultLocale: "en",
  localePrefix: "always",
  // El hreflang ya sale en el <head> y en el sitemap. Sin esto, next-intl anade
  // ademas un header HTTP Link que lo contradice: x-default apunta a una URL
  // sin idioma que redirige (307) y el frances va como fr-ca en vez de fr.
  alternateLinks: false,
});

export type AppLocale = (typeof routing.locales)[number];
