import {
  ArtificialIntelligence04Icon,
  Award01Icon,
  BlurIcon,
  BookOpen01Icon,
  ClosedCaptionIcon,
  ColorsIcon,
  DashboardSquare01Icon,
  GeometricShapes01Icon,
  Layers01Icon,
  Layout01Icon,
  MagicWand01Icon,
  PaintBoardIcon,
  PlaySquareIcon,
  Rocket01Icon,
  Share01Icon,
  SparklesIcon,
  TextFontIcon,
  ToggleOnIcon,
  TransitionRightIcon,
  Video01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { loader } from "fumadocs-core/source";
import { docs } from "@/.source/dynamic";
import {
  PERSONAL_CATEGORIES,
  PUBLISHED_COMPONENTS,
} from "@/config/personal-library";

/** Sidebar category icons — meta.json `icon` values resolve against this map. */
const DOCS_ICONS: Record<string, IconSvgElement> = {
  ArtificialIntelligence04Icon,
  Award01Icon,
  BlurIcon,
  BookOpen01Icon,
  ClosedCaptionIcon,
  ColorsIcon,
  DashboardSquare01Icon,
  GeometricShapes01Icon,
  Layers01Icon,
  Layout01Icon,
  MagicWand01Icon,
  PaintBoardIcon,
  PlaySquareIcon,
  Rocket01Icon,
  Share01Icon,
  SparklesIcon,
  TextFontIcon,
  ToggleOnIcon,
  TransitionRightIcon,
  Video01Icon,
};

const originalSource = docs.toFumadocsSource();
const ownPages = new Set(
  PUBLISHED_COMPONENTS.map((c) => `${c.href.replace("/docs/", "")}.mdx`),
);
const personalSource: typeof originalSource = {
  ...originalSource,
  files: originalSource.files
    .filter((file) =>
      file.type === "page"
        ? ownPages.has(file.path) ||
          PERSONAL_CATEGORIES.some((c) => file.path === `${c.slug}/index.mdx`)
        : file.path === "meta.json" ||
          PERSONAL_CATEGORIES.some((c) => file.path === `${c.slug}/meta.json`),
    )
    .map((file) => {
      if (file.type === "meta") {
        const category = file.path.split("/")[0];
        const pages =
          file.path === "meta.json"
            ? PERSONAL_CATEGORIES.map((c) => c.slug)
            : [
                "index",
                ...PUBLISHED_COMPONENTS.filter((c) =>
                  c.href.startsWith(`/docs/${category}/`),
                ).map((c) => c.name),
              ];
        return { ...file, data: { ...file.data, pages, defaultOpen: true } };
      }
      const category = PERSONAL_CATEGORIES.find(
        (c) => file.path === `${c.slug}/index.mdx`,
      );
      return category
        ? {
            ...file,
            data: {
              ...file.data,
              title: category.title,
              navTitle: category.title,
              description: category.description,
            },
          }
        : file;
    }),
};
export const source = loader({
  baseUrl: "/docs",
  icon(icon) {
    if (!icon) return;
    const svg = DOCS_ICONS[icon];
    if (!svg) return;
    return <HugeiconsIcon icon={svg} strokeWidth={1.8} />;
  },
  source: personalSource,
  pageTree: {
    transformers: [
      {
        file(node, filePath) {
          if (!filePath) return node;
          const file = this.storage.read(filePath);
          if (file?.format !== "page") return node;
          const navTitle = (file.data as { navTitle?: string }).navTitle;
          return navTitle ? { ...node, name: navTitle } : node;
        },
      },
    ],
  },
});
