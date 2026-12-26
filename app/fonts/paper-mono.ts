import localFont from "next/font/local";

/**
 * Paper Mono (SIL OFL 1.1, see ./PaperMono-OFL.txt) is the only mono face in
 * the design system: commands, code, paths and `@remocn/...` names. In two
 * files for the same reason and cut the same way as `./geist-sans`.
 */
export const paperMono = localFont({
  src: "./PaperMono-core.woff2",
  variable: "--font-paper-mono",
  weight: "100 800",
  display: "swap",
  fallback: ["var(--font-paper-rest)"],
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0020-007E, U+00A0, U+00B0, U+00B1, U+00B7, U+00D7, U+2010-2015, U+2018-201E, U+2020-2022, U+2026, U+2030, U+2032-2033, U+2039-203A, U+20AC, U+2122, U+2190-2199, U+2212, U+221A, U+2248, U+2260, U+2264-2265, U+2318",
    },
  ],
});

export const paperMonoRest = localFont({
  src: "./PaperMono-Variable.woff2",
  variable: "--font-paper-rest",
  weight: "100 800",
  display: "swap",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+00A1-00AF, U+00B2-00B6, U+00B8-00D6, U+00D8-0259, U+02C6-0338, U+039B-03C0, U+0E3F, U+1E20-1E21, U+1E80-1EF9, U+2044-20AA, U+20B1-20BD, U+2116-2117, U+2153-215E, U+21A9-2211, U+221E-2236, U+2303, U+2325-232B, U+238B, U+23CE, U+2460-2468, U+24EA-25B7, U+25B9-25E6, U+2776-277E, U+3003-301C, U+A78B-A78C, U+F8FF, U+FB01-FB02",
    },
  ],
});
