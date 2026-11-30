import shadersMeta from "@/content/docs/shaders/components/meta.json";
import remocnIconsRegistry from "@/registry/remocn-icons/registry.json";

export type MegaMenuItem = {
  label: string;
  href: string;
  /** Key from registry/__index__ that plays in the preview panel while the row is hovered. */
  preview: string;
};

export type MegaMenuSection = {
  /** href of the NAV_LINKS item this section belongs to. */
  href: string;
  /** Width of the list column in px; the panel animates the width between sections. */
  listWidth: number;
  items: MegaMenuItem[];
};

const humanize = (slug: string) =>
  slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const COMPONENT_CATEGORIES: MegaMenuItem[] = [
  { label: "Typography", href: "/docs/typography", preview: "soft-blur-in" },
  { label: "Numbers & Stats", href: "/docs/numbers", preview: "zero-stretch" },
  { label: "Layout", href: "/docs/layout", preview: "drift" },
  { label: "UI", href: "/docs/ui", preview: "accordion" },
  {
    label: "Product Scenes",
    href: "/docs/product-scenes",
    preview: "live-dashboard",
  },
  { label: "Media & Collage", href: "/docs/media", preview: "shards-to-grid" },
  {
    label: "Transitions",
    href: "/docs/transitions",
    preview: "grain-dissolve",
  },
  { label: "Effects", href: "/docs/effects", preview: "tv-power-off" },
  {
    label: "Motion Graphics",
    href: "/docs/motion-graphics",
    preview: "bauhaus-build",
  },
  { label: "Logo Stings", href: "/docs/logo-stings", preview: "neon-sign" },
  { label: "Camera & Physics", href: "/docs/camera", preview: "dolly-zoom" },
  {
    label: "Graphic Looks",
    href: "/docs/graphic-looks",
    preview: "riso-print",
  },
  {
    label: "Filters",
    href: "/docs/filters/getting-started/introduction",
    preview: "camera-lens",
  },
];

const SHADER_ITEMS: MegaMenuItem[] = shadersMeta.pages.map((slug) => ({
  label: humanize(slug.replace(/^shader-/, "")),
  href: `/docs/shaders/components/${slug}`,
  preview: slug,
}));

/**
 * A curated pick: the whole catalog (100 icons) does not fit the menu without
 * scrolling, and every row leads to the gallery anyway.
 */
const FEATURED_ICONS = [
  "icon-check",
  "icon-x",
  "icon-heart",
  "icon-star",
  "icon-search",
  "icon-bell",
  "icon-download",
  "icon-copy",
  "icon-trash",
  "icon-plus",
  "icon-send",
  "icon-loader",
  "icon-play",
  "icon-settings",
  "icon-thumbs-up",
  "icon-party-popper",
  "icon-arrow-right",
  "icon-refresh-cw",
];

const ICON_ITEMS: MegaMenuItem[] = FEATURED_ICONS.flatMap((name) => {
  const item = remocnIconsRegistry.items.find((entry) => entry.name === name);
  if (!item) return [];
  return {
    label: item.title,
    href: "/docs/icons/gallery",
    preview: item.name,
  };
});

export const MEGA_MENU_SECTIONS: MegaMenuSection[] = [
  { href: "/docs/typography", listWidth: 176, items: COMPONENT_CATEGORIES },
  {
    href: "/docs/shaders/getting-started/introduction",
    listWidth: 552,
    items: SHADER_ITEMS,
  },
  { href: "/docs/icons/gallery", listWidth: 496, items: ICON_ITEMS },
];
