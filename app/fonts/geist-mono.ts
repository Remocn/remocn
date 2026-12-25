import { Geist_Mono } from "next/font/google";

/**
 * Only component previews are set in it, and they measure their text as they
 * start, so the pages that play them preload it from here. Anywhere else the
 * root layout has the same font, fetched when something uses it.
 */
export const previewMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
