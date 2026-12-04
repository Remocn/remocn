import { z } from "zod";
import { PERSONAL_SHOWCASES } from "@/config/personal-library";

const showcaseComponentSchema = z.object({
  name: z.string().min(1),
  url: z.string().min(1),
});

const showcaseSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  videoUrl: z.url(),
  posterUrl: z.url(),
  author: z.object({
    name: z.string().min(1),
    avatarUrl: z.url(),
    url: z.url().nullable(),
  }),
  components: z.array(showcaseComponentSchema),
  githubUrl: z.url().nullish(),
  createdAt: z.iso.datetime({ offset: true }),
});

const showcaseListSchema = z.object({ items: z.array(showcaseSchema) });

export type Showcase = z.infer<typeof showcaseSchema>;
export type ShowcaseComponent = z.infer<typeof showcaseComponentSchema>;

export async function getShowcases(): Promise<Showcase[]> {
  return showcaseListSchema.parse({
    items: PERSONAL_SHOWCASES.filter((item) => item.published),
  }).items;
}
export async function getShowcase(slug: string): Promise<Showcase | null> {
  return (await getShowcases()).find((item) => item.slug === slug) ?? null;
}
