import type { MetadataRoute } from "next";
import {
  PERSONAL_CATEGORIES,
  PUBLISHED_COMPONENTS,
} from "@/config/personal-library";
import { getShowcases } from "@/lib/showcases";
import { SITE_URL } from "@/lib/sitemap-index";

export async function sitemapSections(): Promise<
  Map<string, MetadataRoute.Sitemap>
> {
  const showcases = await getShowcases();
  return new Map([
    [
      "personal-library",
      [
        ...PERSONAL_CATEGORIES.map((c) => ({
          url: `${SITE_URL}/docs/${c.slug}`,
        })),
        { url: `${SITE_URL}/showcases` },
        ...PUBLISHED_COMPONENTS.map((c) => ({ url: `${SITE_URL}${c.href}` })),
        ...showcases.map((s) => ({
          url: `${SITE_URL}/showcases/${s.slug}`,
          lastModified: new Date(s.createdAt),
        })),
      ],
    ],
  ]);
}
