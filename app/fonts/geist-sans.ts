import localFont from "next/font/local";

/**
 * Geist as the `geist` package ships it: the Google Fonts build lacks glyphs
 * like "→" that the design uses throughout. It comes in two files. The first
 * is preloaded and holds the characters the site is written in; the second is
 * the whole font, fetched when a page has any other.
 *
 * The first is cut from the second, so after an update of `geist` cut it again:
 *   pyftsubset Geist-Variable.woff2 --unicodes="<the range below>" \
 *     --layout-features='*' --name-IDs='*' --flavor=woff2
 */
export const geistSans = localFont({
  src: "./Geist-core.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  // Next's stand-in for the wait would come before the second file: that one
  // brings its own.
  fallback: ["var(--font-geist-rest)"],
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0020-007E, U+00A0, U+00B0, U+00B1, U+00B7, U+00D7, U+2010-2015, U+2018-201E, U+2020-2022, U+2026, U+2030, U+2032-2033, U+2039-203A, U+20AC, U+2122, U+2190-2199, U+2212, U+221A, U+2248, U+2260, U+2264-2265, U+2318",
    },
  ],
});

/** Its range leaves out "▸": the font has no such glyph, and the home page does. */
export const geistSansRest = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  variable: "--font-geist-rest",
  weight: "100 900",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+00A1-00AF, U+00B2-00B6, U+00B8-00D6, U+00D8-0259, U+02B9-0338, U+039B-03C0, U+0400-04EF, U+0E3F, U+1E20-1E21, U+1E80-1EF9, U+2028-2029, U+2044-20AA, U+20B1-20BD, U+2116-2117, U+2126-215E, U+219D-2211, U+221E-2236, U+2460-2468, U+24EA-24FF, U+25B2-25B7, U+25B9-25CF, U+2639-263A, U+2776-277E, U+3003-301C, U+A78B-A78C, U+F8FF, U+FB01-FB02",
    },
  ],
});
