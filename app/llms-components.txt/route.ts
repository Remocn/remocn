import { formatLength, SITE_URL } from "@/lib/get-llm-text";
import { agentFileResponse } from "@/lib/server/agent-files";
import remocnRegistry from "@/registry/remocn/registry.json";
import iconsRegistry from "@/registry/remocn-icons/registry.json";
import templatesRegistry from "@/registry/remocn-templates/registry.json";
import remocnUiRegistry from "@/registry/remocn-ui/registry.json";
import { source } from "@/source";

export const dynamic = "force-dynamic";

const TIERS = [
  { tier: "remocn", items: remocnRegistry.items },
  { tier: "remocn-ui", items: remocnUiRegistry.items },
  { tier: "remocn-icons", items: iconsRegistry.items },
  { tier: "remocn-template", items: templatesRegistry.items },
] as const;

type RegistryFacts = { tier: string; deps: string[] };

const REGISTRY = new Map<string, RegistryFacts>();
for (const { tier, items } of TIERS) {
  for (const item of items as {
    name: string;
    registryDependencies?: string[];
  }[]) {
    REGISTRY.set(item.name, { tier, deps: item.registryDependencies ?? [] });
  }
}

function sectionTitle(slug: string): string {
  return slug
    ? slug.replace(
        /(^|-)([a-z])/g,
        (_, sep, c) => (sep ? " " : "") + c.toUpperCase(),
      )
    : "Overview";
}

function cell(value: string | undefined): string {
  if (!value) return "—";
  return value
    .replace(/\|/g, "\\|")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

export function GET(request: Request) {
  return agentFileResponse(request, "/llms-components.txt", componentIndex);
}

function componentIndex(): Response {
  const lines: string[] = [
    "# Remocn Component Index",
    "",
    "> Router for every installable Remocn component. Scan the tables, pick candidates by",
    "> `Looks like` / `Use for` / `Avoid for`, then fetch only the component pages you need.",
    "> `Looks like` describes the effect on screen in plain words, the way people ask for it.",
    "",
    `Full reference for one component — props, examples, all use / don't-use notes — lives at its`,
    "Docs link below. Every docs URL also serves raw Markdown: append `.md`.",
    "",
    "Install any entry: `npx shadcn@latest add @remocn/<name>` (lands in `components/remocn/`;",
    "`registryDependencies` install transitively).",
    "To add an entry to one Remotion composition as an editable copy, run",
    "`npx remotion elements use <Docs link> --composition <id>` (Remotion 4.0.542+).",
    "",
    "Every length and frame count in this catalog is counted at 30fps, and a component keeps that",
    "timing at any composition frame rate: in a 60fps composition hand Remotion twice the number.",
    "`Length` is how many frames of motion the component itself runs at 30fps — for a transition it",
    "is the value to pass to `linearTiming` / `springTiming`, for everything else it is the point at",
    "which the animation has finished. It is a floor for the `Sequence`, not the whole beat: add hold",
    "time on top when the element should stay on screen after it settles. `state-driven` means the",
    "component renders purely from its `state` prop and has no duration of its own. `sustained` means",
    "the component wraps a scene and lasts exactly as long as that scene does — budget no frames for",
    "it and pass it no `state`. `transcript-driven` means the component renders from a timed",
    "transcript (`captions: Caption[]`) and has no duration of its own — the `Sequence` must last at",
    "least until the last word's `endMs`.",
    "`Vibe` is the tonal tag; match it to the brand rather than mixing freely.",
  ];

  const sections = new Map<string, ReturnType<typeof source.getPages>>();
  for (const page of source.getPages()) {
    if (!page.data.component) continue;
    const key = page.slugs[0] ?? "";
    const bucket = sections.get(key) ?? [];
    bucket.push(page);
    sections.set(key, bucket);
  }

  for (const [key, pages] of sections) {
    lines.push("", `## ${sectionTitle(key)}`, "");
    lines.push(
      "| Component | Looks like | Use for | Avoid for | Length | Vibe | Tier | Deps | Docs |",
    );
    lines.push("|---|---|---|---|---|---|---|---|---|");

    for (const page of pages.sort((a, b) =>
      a.slugs.join("/").localeCompare(b.slugs.join("/")),
    )) {
      const data = page.data;
      const name = data.component as string;
      const facts = REGISTRY.get(name);
      const deps = facts?.deps.length
        ? facts.deps.map((d) => `\`${d}\``).join(", ")
        : "—";

      lines.push(
        [
          "",
          `\`${name}\``,
          cell(data.description),
          cell(data.useWhen?.[0]),
          cell(data.avoidWhen?.[0]),
          data.length ? formatLength(data.length).replace(" @ 30fps", "") : "—",
          data.vibe ?? "—",
          facts?.tier ?? "—",
          deps,
          `[docs](${SITE_URL}${page.url}.md)`,
          "",
        ].join(" | "),
      );
    }
  }

  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Agents fetch it by URL; in search it would compete with the docs.
      "X-Robots-Tag": "noindex",
    },
  });
}
