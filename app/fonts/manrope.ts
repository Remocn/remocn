import localFont from "next/font/local";

/**
 * Manrope (SIL OFL 1.1) sets the wordmark and nothing else, so the file has
 * letters only: a to z in both cases, cut from the Google Fonts build.
 */
export const manrope = localFont({
  src: "./Manrope-letters.woff2",
  variable: "--font-manrope",
  weight: "200 800",
});
