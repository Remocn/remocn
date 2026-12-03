import "server-only";

import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { agentLink, mcpAgentSource, tagAgentLinks } from "@/lib/agent-links";
import { VIBES } from "@/lib/docs-schema";
import { SITE_URL } from "@/lib/get-llm-text";
import { readAnatomy, readArchetypeRecipe } from "@/lib/mcp/archetype-files";
import {
  ARCHETYPES,
  type Archetype,
  extractQualityBar,
  type PlanBeat,
  parseRecipe,
  pickArchetype,
} from "@/lib/mcp/archetypes";
import { getCatalog, getComponentMarkdown } from "@/lib/mcp/catalog";
import {
  customizedDocsUrl,
  embedBaseUrl,
  embedUrl,
  MCP_APP_MIME_TYPE,
  PREVIEW_RESOURCE_URI,
} from "@/lib/mcp/config";
import {
  componentPage,
  formatRow,
  previewLink,
  surveyHint,
  weakHint,
  withPreviewLink,
} from "@/lib/mcp/format";
import { mcpRequestContext } from "@/lib/mcp/request-context";
import {
  type ComponentRecord,
  closestNames,
  installCommand,
  MAX_LIMIT,
  normalizeName,
} from "@/lib/mcp/search";
import { PREVIEW_WIDGET_HTML } from "@/lib/mcp/widget";
import { sitePreview } from "@/lib/previews/site-preview";
import {
  classifyAgentClient,
  topMatchShape,
} from "@/lib/search/analytics-shape";
import {
  type GroupSearch,
  searchCatalog,
  searchCatalogGroups,
} from "@/lib/search/components";
import {
  trackAgentComponentFetch,
  trackAgentSearch,
} from "@/lib/server/analytics";
import { previewManifest } from "@/registry/__manifest__";

const SERVER_INFO = { name: "remocn", version: "1.0.0" };

const COMPONENT_INDEX = `${SITE_URL}/llms-components.txt`;

const INSTRUCTIONS = `Remocn is a shadcn registry of Remotion video components. Find components with search_components: describe what the scene should show or say (in any language), or pass a name or keywords; for several scenes or effects, pass one per item in \`queries\` and get a group for each. Read one with get_component before writing code against it, and use plan_video to turn a brief into a beat-by-beat storyboard. When you pick components, show the user their preview links (the "Preview & customize" URLs) so they can watch and tweak each one. Install with \`npx shadcn@latest add @remocn/<name>\`. If the task covers the whole catalog or dozens of scenes at once, read ${COMPONENT_INDEX} first (every component in one table, with descriptions and lengths) and call get_component only for the ones you pick, instead of a search and a fetch per component.`;

const MAX_PROPS_JSON = 4000;
// The endpoint is public and unauthenticated; every text input is bounded so
// one request can't hold the event loop.
const MAX_NAME = 200;
const MAX_QUERY = 500;
const MAX_BRIEF = 2000;
const MAX_SUGGEST_INPUT = 64;
/**
 * `queries`: one scene or effect per item. Five groups of three rows, each
 * row in the full format, already fill a screen of the agent's context.
 */
const MAX_QUERIES = 5;
const MAX_QUERY_ITEM = 200;
const GROUP_RESULTS = 3;
const MAX_GROUP_RESULTS = 10;

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

// The title goes in the annotations too: the directory and clients on the
// 2025-03-26 spec read `annotations.title`, newer ones the tool's own `title`.
function readOnly(title: string) {
  return { ...READ_ONLY, title };
}

type TextResult = {
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

function text(body: string, structuredContent?: Record<string, unknown>) {
  const result: TextResult = { content: [{ type: "text", text: body }] };
  if (structuredContent) result.structuredContent = structuredContent;
  return result;
}

function errorText(body: string): TextResult {
  return { content: [{ type: "text", text: body }], isError: true };
}

function callerUserAgent(): string {
  return mcpRequestContext.getStore()?.userAgent ?? "";
}

function callerSource(): string {
  return mcpAgentSource(classifyAgentClient(callerUserAgent()));
}

function trackFetch(
  tool: "get_component" | "preview_component",
  input: string,
  record: ComponentRecord | undefined,
): void {
  trackAgentComponentFetch({
    tool,
    userAgent: callerUserAgent(),
    component: record?.name ?? input,
    found: Boolean(record),
  });
}

/** Resolve user input (name, `@remocn/name`, docs path, or title) to a documented component. */
function resolveComponent(input: string): ComponentRecord | undefined {
  const { byName, records } = getCatalog();
  const exact = byName.get(input.trim());
  if (exact) return exact;
  const normalized = normalizeName(input);
  const byNormalized = byName.get(normalized);
  if (byNormalized) return byNormalized;
  const lowered = input.trim().toLowerCase();
  return records.find((r) => r.title.toLowerCase() === lowered);
}

function unknownComponent(input: string): TextResult {
  const { records, registry } = getCatalog();
  const normalized = normalizeName(input);
  const registryOnly = registry.get(normalized);
  if (registryOnly) {
    const hint =
      registryOnly.tier === "remocn-icons"
        ? `Icons are documented as a gallery: ${SITE_URL}/docs/icons/gallery.md`
        : "It is a shared library pulled in by other components, not used on its own.";
    return text(
      `\`${normalized}\` is a registry item without its own docs page. ${hint}\nInstall: \`${installCommand(normalized)}\``,
    );
  }
  // Edit distance against every name is quadratic in the input; a name this
  // long is no typo of a component, so skip the suggestions.
  const matches =
    input.length > MAX_SUGGEST_INPUT
      ? []
      : closestNames(
          records.map((r) => r.name),
          input,
        );
  const suggestion = matches.length
    ? `Did you mean: ${matches.map((m) => `\`${m}\``).join(", ")}?`
    : "Try search_components to find it by what it does.";
  return errorText(`No Remocn component named "${input}". ${suggestion}`);
}

function compactRow(r: ComponentRecord, source: string) {
  return {
    name: r.name,
    title: r.title,
    section: r.section,
    docs: r.docs,
    page: previewLink(r, source),
    vibe: r.vibe ?? null,
    length: r.length ?? null,
    tier: r.tier ?? null,
    useWhen: r.useWhen.slice(0, 2),
    avoidWhen: r.avoidWhen.slice(0, 2),
    install: r.install,
  };
}

/**
 * The answer to `queries`: one section per query, in order, headed by the
 * query and how well its best component fits. A weak group says plainly that
 * nothing close exists, so the agent does not take its first row for a match.
 */
function formatGroups(
  groups: GroupSearch[],
  header: string,
  source: string,
): string {
  const lines = [header];
  groups.forEach((group, i) => {
    const fit = group.top
      ? ` — ${group.top.weak ? "weak match" : "match"} ${group.top.score.toFixed(2)}`
      : "";
    lines.push("", `## ${i + 1}. ${group.query}${fit}`);
    if (group.results.length === 0) {
      lines.push("No components match.");
      return;
    }
    if (group.top?.weak) lines.push("No close component. Nearest:");
    for (const record of group.results) lines.push(formatRow(record, source));
  });
  return lines.join("\n");
}

function previewFor(name: string, props?: Record<string, unknown>) {
  const entry = sitePreview(name);
  if (!entry) return undefined;
  return {
    name,
    embedUrl: embedUrl(name, props),
    durationInFrames: entry.durationInFrames,
    fps: entry.fps,
    width: entry.compositionWidth,
    height: entry.compositionHeight,
  };
}

function beatOptions(beat: PlanBeat) {
  return beat.components.map((name) => ({
    name,
    embedUrl: previewManifest[name] ? embedUrl(name) : null,
    docs: getCatalog().byName.get(name)?.docs ?? null,
  }));
}

function formatFrames(beat: PlanBeat): string {
  return beat.startFrame !== undefined && beat.endFrame !== undefined
    ? ` (${beat.startFrame}–${beat.endFrame}f)`
    : "";
}

/**
 * `_meta.ui` for the view (McpUiResourceMeta in ext-apps). Hosts read it from
 * the `resources/read` content item, falling back to the `resources/list`
 * entry, so it is set on both. The view only nests iframes of the embed
 * origin; it loads no remote scripts and makes no network calls itself.
 */
function previewResourceMeta() {
  return {
    ui: {
      csp: {
        frameDomains: [embedBaseUrl()],
        resourceDomains: [],
        connectDomains: [],
      },
      permissions: { clipboardWrite: {} },
      prefersBorder: false,
    },
  };
}

export function createRemocnMcpServer(): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });

  server.registerTool(
    "search_components",
    {
      title: "Search Remocn components",
      description: `Search Remocn Remotion components by what they do or by the need they serve; matches by meaning as well as by words. Returns name, docs .md URL, a preview page link to show the user, vibe, length (frames @30fps; double it in a 60 fps composition), use/avoid notes and install command. Put one scene or effect per item in \`queries\` (2–8 words each). For a whole video brief, call plan_video instead. To go through the whole catalog, read ${COMPONENT_INDEX} rather than searching component by component.`,
      inputSchema: z.object({
        query: z
          .string()
          .max(MAX_QUERY)
          .optional()
          .describe(
            "What the component should do or what the scene should say, in any language, e.g. 'typewriter headline' or 'show that setup takes five minutes'",
          ),
        queries: z
          .array(z.string().trim().min(1).max(MAX_QUERY_ITEM))
          .min(1)
          .max(MAX_QUERIES)
          .optional()
          .describe(
            "Several scenes or effects at once, one per item (2–8 words each), e.g. ['end card with logo and url', 'lower third name plate']. Each item gets its own group of results. Used instead of query when both are given",
          ),
        vibe: z.enum(VIBES).optional().describe("Tonal tag to match the brand"),
        maxLength: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Max motion length in frames @30fps"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(MAX_LIMIT)
          .optional()
          .describe(
            `Results to return; with queries, per group (default ${GROUP_RESULTS}, at most ${MAX_GROUP_RESULTS})`,
          ),
      }),
      annotations: readOnly("Search Remocn components"),
    },
    async ({ query, queries, vibe, maxLength, limit }) => {
      const started = performance.now();
      const filters = [
        vibe && `vibe=${vibe}`,
        maxLength !== undefined && `maxLength=${maxLength}f`,
      ]
        .filter(Boolean)
        .join(", ");
      const timing =
        "Lengths are frames of motion @30fps — a floor for the Sequence, add hold on top. Components keep their timing at any frame rate: in a 60 fps composition hand Remotion twice the length.";
      const source = callerSource();

      if (queries) {
        const { mode, groups } = await searchCatalogGroups({
          queries,
          vibe,
          maxLength,
          limit: Math.min(limit ?? GROUP_RESULTS, MAX_GROUP_RESULTS),
        });
        trackAgentSearch({
          surface: "mcp",
          userAgent: callerUserAgent(),
          query: queries.join(" | "),
          results: [
            ...new Set(groups.flatMap((g) => g.results.map((r) => r.name))),
          ],
          mode,
          segments: groups,
          latencyMs: performance.now() - started,
          vibe,
          maxLength,
        });
        const ignored = query?.trim()
          ? " The query string was ignored because queries was given."
          : "";
        const survey = surveyHint({ queries, limit }, COMPONENT_INDEX);
        const header = `${groups.length} searches, one group per item of queries${filters ? ` (${filters})` : ""}.${ignored} ${timing}${survey ? `\n${survey}` : ""}`;
        return text(formatGroups(groups, header, source), {
          groups: groups.map((group) => ({
            query: group.query,
            ...(group.top ? topMatchShape(group.top) : {}),
            results: group.results.map((r) => compactRow(r, source)),
          })),
        });
      }
      if (query === undefined) {
        return errorText(
          "Pass query (one need) or queries (several scenes or effects, one per item).",
        );
      }

      const { results, mode, top } = await searchCatalog({
        query,
        vibe,
        maxLength,
        limit,
      });
      const hint = results.length ? weakHint(query, top) : undefined;
      trackAgentSearch({
        surface: "mcp",
        userAgent: callerUserAgent(),
        query,
        results: results.map((r) => r.name),
        mode,
        top,
        hint: hint?.kind,
        latencyMs: performance.now() - started,
        vibe,
        maxLength,
      });
      if (results.length === 0) {
        return text(
          `No components match "${query}"${filters ? ` (${filters})` : ""}. Try fewer words${filters ? " or drop the filters" : ""}. Vibes: ${VIBES.join(", ")}. Full index: ${COMPONENT_INDEX}`,
          { results: [] },
        );
      }
      const survey = surveyHint({ limit }, COMPONENT_INDEX);
      const header = `${results.length} Remocn components for "${query}"${filters ? ` (${filters})` : ""}. ${timing}${hint ? `\n${hint.text}` : ""}${survey ? `\n${survey}` : ""}`;
      return text(
        `${header}\n\n${results.map((r) => formatRow(r, source)).join("\n")}`,
        { results: results.map((r) => compactRow(r, source)) },
      );
    },
  );

  server.registerTool(
    "get_component",
    {
      title: "Get a Remocn component's docs",
      description:
        "Full markdown docs for one Remocn component: props, usage example, use/avoid notes and install command.",
      inputSchema: z.object({
        name: z
          .string()
          .max(MAX_NAME)
          .describe("Component name, e.g. 'kinetic-center-build'"),
      }),
      annotations: readOnly("Get a Remocn component's docs"),
    },
    async ({ name }) => {
      const record = resolveComponent(name);
      trackFetch("get_component", name, record);
      if (!record) return unknownComponent(name);
      const markdown = await getComponentMarkdown(record.name);
      if (!markdown) return unknownComponent(name);
      const deps = getCatalog().registry.get(record.name)?.deps ?? [];
      const depsLine = deps.length
        ? `\n\nRegistry dependencies (installed automatically): ${deps.map((d) => `\`${d}\``).join(", ")}`
        : "";
      const source = callerSource();
      return text(
        withPreviewLink(
          tagAgentLinks(`${markdown}${depsLine}`, source),
          record,
          source,
        ),
      );
    },
  );

  server.registerTool(
    "plan_video",
    {
      title: "Plan a Remocn video",
      description:
        "Turn a video brief into a storyboard: picks an archetype, returns its recipe and a beat list with suggested Remocn components per beat.",
      inputSchema: z.object({
        brief: z
          .string()
          .min(1)
          .max(MAX_BRIEF)
          .describe("What the video is about, e.g. 'launch video for our CLI'"),
        archetype: z
          .enum(ARCHETYPES)
          .optional()
          .describe("Force an archetype instead of picking by keywords"),
        durationSeconds: z
          .number()
          .positive()
          .max(600)
          .optional()
          .describe("Target length; picks the closest recipe variant"),
      }),
      annotations: readOnly("Plan a Remocn video"),
      _meta: { ui: { resourceUri: PREVIEW_RESOURCE_URI } },
    },
    async ({ brief, archetype, durationSeconds }) => {
      const pick = archetype
        ? { archetype, matched: [] as string[], fallback: false }
        : pickArchetype(brief);
      const chosen: Archetype = pick.archetype;
      const recipe = readArchetypeRecipe(chosen);
      if (!recipe) {
        return errorText(
          `The ${chosen} recipe is not available on this server. Use search_components and the index at ${SITE_URL}/llms-components.txt instead.`,
        );
      }

      const catalog = getCatalog();
      const plan = parseRecipe(
        recipe,
        catalog.registry.keys(),
        durationSeconds,
      );
      const beats = plan.beats.map((beat) => {
        const primary = beat.components.find((n) => previewManifest[n]);
        return {
          ...beat,
          preview: primary ? previewFor(primary) : null,
          options: beatOptions(beat),
        };
      });
      const picked = [
        ...new Set([
          ...beats.flatMap((b) => (b.preview ? [b.preview.name] : [])),
          ...plan.transitions.slice(0, 1),
        ]),
      ];
      const install = picked.length
        ? `npx shadcn@latest add ${picked.map((n) => `@remocn/${n}`).join(" ")}`
        : "";
      const prompts = {
        claudeCode: `/remocn:video ${brief}`,
        generic: `Build a ${chosen} video in this Remotion project with Remocn components (${SITE_URL}/llms.txt): ${brief}`,
      };

      const why = archetype
        ? "requested"
        : pick.fallback
          ? "default — no archetype keywords matched; pass `archetype` to override"
          : `matched: ${pick.matched.join(", ")}`;
      const lines: string[] = [
        `# Video plan: ${chosen} (${why})`,
        "",
        `Brief: ${brief}`,
        `Recipe default duration: ${plan.meta.defaultduration ?? "see recipe"}${plan.variant ? ` · variant: ${plan.variant}` : ""}${plan.totalFrames ? ` · beats total ${plan.totalFrames}f` : ""}`,
        "",
        "## Beats",
        "The first component of each beat is the suggested pick; the rest are recipe alternatives.",
        "",
      ];
      beats.forEach((beat, i) => {
        lines.push(`${i + 1}. **${beat.name}**${formatFrames(beat)}`);
        if (beat.what) lines.push(`   ${beat.what}`);
        if (beat.components.length)
          lines.push(
            `   Components: ${beat.components.map((c) => `\`${c}\``).join(", ")}`,
          );
        if (beat.buildNew.length)
          lines.push(
            `   Build new (not in catalog): ${beat.buildNew.map((c) => `\`${c}\``).join(", ")}`,
          );
      });
      if (plan.transitions.length)
        lines.push(
          "",
          `Transitions: ${plan.transitions.map((c) => `\`${c}\``).join(", ")}`,
        );
      if (plan.extras.length) {
        lines.push("", "Optional:");
        for (const extra of plan.extras) {
          const parts = [
            ...extra.components.map((c) => `\`${c}\``),
            ...extra.buildNew.map((c) => `build \`${c}\``),
          ];
          lines.push(
            `- ${extra.label}${parts.length ? `: ${parts.join(", ")}` : ""}`,
          );
        }
      }
      for (const note of plan.notes) lines.push("", `Note: ${note}`);
      if (install) lines.push("", "## Install", "", `\`${install}\``);
      lines.push(
        "",
        "## Next step",
        "",
        `Claude Code with the Remocn plugin: \`${prompts.claudeCode}\``,
        `Other agents: ${prompts.generic}`,
        "Read each component's docs (get_component) before writing code against its props.",
        "",
        "---",
        "",
        `## Recipe: ${chosen} (authoritative — follow it over the summary above)`,
        "",
        recipe.trim(),
      );
      const anatomy = readAnatomy();
      const qualityBar = anatomy ? extractQualityBar(anatomy) : undefined;
      if (qualityBar)
        lines.push(
          "",
          "---",
          "",
          "## Quality bar (from anatomy.md)",
          "",
          qualityBar,
        );

      return text(lines.join("\n"), {
        kind: "plan",
        brief,
        archetype: chosen,
        archetypeReason: why,
        variant: plan.variant ?? null,
        defaultDuration: plan.meta.defaultduration ?? null,
        totalFrames: plan.totalFrames ?? null,
        beats,
        transitions: plan.transitions,
        extras: plan.extras,
        notes: plan.notes,
        install,
        prompts,
      });
    },
  );

  server.registerTool(
    "preview_component",
    {
      title: "Preview a Remocn component",
      description:
        "Live in-chat preview of a Remocn component with optional props. Also returns its docs URL and install command.",
      inputSchema: z.object({
        name: z
          .string()
          .max(MAX_NAME)
          .describe("Component name, e.g. 'kinetic-center-build'"),
        props: z
          .record(z.string(), z.unknown())
          .optional()
          .describe("Props merged over the component's demo defaults"),
      }),
      annotations: readOnly("Preview a Remocn component"),
      _meta: { ui: { resourceUri: PREVIEW_RESOURCE_URI } },
    },
    async ({ name, props }) => {
      const record = resolveComponent(name);
      trackFetch("preview_component", name, record);
      if (!record) return unknownComponent(name);
      if (props && JSON.stringify(props).length > MAX_PROPS_JSON) {
        return errorText(
          `props is too large to preview (max ${MAX_PROPS_JSON} chars of JSON).`,
        );
      }
      const preview = previewFor(record.name, props);
      const docsPage = agentLink(
        customizedDocsUrl(componentPage(record), record.name, props),
        callerSource(),
      );
      if (!preview) {
        return text(
          `\`${record.name}\` has no live preview. Docs: ${record.docs}\nInstall: \`${record.install}\``,
        );
      }
      return text(
        [
          `Live preview of \`${record.name}\` (${record.title}): ${preview.embedUrl}`,
          `${preview.durationInFrames}f @ ${preview.fps}fps, ${preview.width}×${preview.height}${props ? ", custom props applied over demo defaults" : ""}.`,
          `Docs: ${record.docs}`,
          ...(props ? [`Tweak these props in the docs: ${docsPage}`] : []),
          `Install: \`${record.install}\``,
        ].join("\n"),
        {
          kind: "preview",
          ...preview,
          title: record.title,
          docs: record.docs,
          docsPage,
          install: record.install,
          props: props ?? null,
        },
      );
    },
  );

  server.registerResource(
    "remocn-preview",
    PREVIEW_RESOURCE_URI,
    {
      title: "Remocn live preview",
      description: "Plays Remocn components and video plans in the chat.",
      mimeType: MCP_APP_MIME_TYPE,
      _meta: previewResourceMeta(),
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: MCP_APP_MIME_TYPE,
          text: PREVIEW_WIDGET_HTML,
          _meta: previewResourceMeta(),
        },
      ],
    }),
  );

  return server;
}
