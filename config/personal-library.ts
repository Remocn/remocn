import type { Showcase } from "@/lib/showcases";

export const LIBRARY_NAME = "Motion Library";
export const LIBRARY_DESCRIPTION = "我的可复用动效组件与完整视频作品。";

export type PersonalComponent = {
  name: string;
  title: string;
  description: string;
  category: "Typography" | "Motion Graphics" | "Logo Stings" | "Transitions";
  href: string;
  posterUrl?: string;
  published: boolean;
};

// Only finished, explicitly published work belongs in the public collection.
export const PERSONAL_COMPONENTS: PersonalComponent[] = [
  {
    name: "paired-rotate-zoom",
    title: "Paired Rotate Zoom",
    description:
      "旋转缩放：前后两幕沿同一方向旋转交接，可调整角度、缩放与模糊。",
    category: "Transitions",
    href: "/docs/transitions/paired-rotate-zoom",
    published: true,
  },
  {
    name: "paired-focus-pull",
    title: "Paired Focus Pull",
    description: "Focus Pull：前幕缩小模糊，后幕从 100% 放大到 200% 并清晰。",
    category: "Transitions",
    href: "/docs/transitions/paired-focus-pull",
    published: true,
  },
  {
    name: "paired-focus-push",
    title: "Paired Focus Push",
    description: "Focus Push：前幕放大模糊，后幕从 200% 缩小到 100% 并清晰。",
    category: "Transitions",
    href: "/docs/transitions/paired-focus-push",
    published: true,
  },
  {
    name: "character-blur-cycle",
    title: "Character Blur Cycle",
    description: "文字逐字显现、完整停留，再按固定随机顺序消失。",
    category: "Typography",
    href: "/docs/typography/character-blur-cycle",
    published: true,
  },
  {
    name: "soft-blue-background",
    title: "Soft Blue Background",
    description: "蓝色柔光背景独立完成显现、流动、模糊与退场。",
    category: "Motion Graphics",
    href: "/docs/motion-graphics/soft-blue-background",
    published: true,
  },
  {
    name: "logo-focus-cycle",
    title: "Logo Focus Cycle",
    description: "Logo 从模糊到清晰，居中停留，再放大模糊消失。",
    category: "Logo Stings",
    href: "/docs/logo-stings/logo-focus-cycle",
    published: true,
  },
  {
    name: "soft-focus-dissolve",
    title: "Soft Focus Dissolve",
    description: "文字场景交接到蓝色品牌场景的柔焦叠化，可用于任意两个场景。",
    category: "Transitions",
    href: "/docs/transitions/soft-focus-dissolve",
    published: true,
  },
  {
    name: "white-zoom-dissolve",
    title: "White Zoom Dissolve",
    description: "品牌场景放大、模糊并交接到白色下一幕的转场。",
    category: "Transitions",
    href: "/docs/transitions/white-zoom-dissolve",
    published: true,
  },
];
export const PERSONAL_SHOWCASES: (Showcase & { published: boolean })[] = [];
export const PUBLISHED_COMPONENTS = PERSONAL_COMPONENTS.filter(
  (component) => component.published,
);

export const LIBRARY_NAV = [
  { label: "Components", href: "/docs/typography" },
  { label: "Showcases", href: "/showcases" },
] as const;

const UPSTREAM_SECTIONS = [
  "/docs",
  "/studio",
  "/blog",
  "/changelog",
  "/sponsors",
  "/lab",
  "/plugin",
  "/remotion-text-animations",
  "/remotion-mcp-server",
  "/remotion-data-video",
  "/llms",
  "/llms.txt",
  "/llms-full",
  "/llms-full.txt",
  "/llms-components.txt",
  "/llms.md",
  "/index.md",
];

export const PERSONAL_CATEGORIES = [
  {
    slug: "typography",
    title: "Typography",
    description: "完整生命周期的文字动效。",
  },
  {
    slug: "transitions",
    title: "Transitions",
    description: "从前一幕到后一幕的完整交接，可用于任意场景。",
  },
  {
    slug: "motion-graphics",
    title: "Motion Graphics",
    description: "由代码绘制的背景与几何动效。",
  },
  {
    slug: "logo-stings",
    title: "Logo Stings",
    description: "Logo 的显现、停留、放大与完整退场。",
  },
];
export function isPublishedLibraryUrl(pathname: string): boolean {
  const clean = pathname.replace(/\.md$/, "").replace(/\/$/, "");
  return (
    PUBLISHED_COMPONENTS.some((c) => c.href === clean) ||
    PERSONAL_CATEGORIES.some((c) => clean === `/docs/${c.slug}`)
  );
}
export function isHiddenLibraryPath(pathname: string): boolean {
  if (isPublishedLibraryUrl(pathname)) return false;
  return UPSTREAM_SECTIONS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
