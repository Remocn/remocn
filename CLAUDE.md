# remocn

shadcn registry of ready-made animations, transitions and backgrounds for Remotion.

## What this is

A set of production-ready components for making videos in Remotion. Users install components via `npx shadcn add remocn/<component>` and build videos from ready-made blocks.

## Audience

Solo builders and small teams (1-2 people), a frontend developer familiar with the shadcn ecosystem. Typical scenario: built a product → need a demo video → reach for remocn.

## Architecture

A flat Next.js app at the repository root, package manager is bun. No monorepo, workspaces or turborepo.

- `app/` — Next.js App Router. `app/(home)/` — landing and standalone pages (`sponsors`, `changelog`), `app/docs/` — Fumadocs, `app/r/` — serving registry artifacts, `app/api/` — rendering and other endpoints
- `content/docs/` — MDX docs (fumadocs collection `docs`), `content/changelog/` — changelog entries (flat collection `changelog`)
- `registry/` — component sources: `remocn/` (animations, transitions, backgrounds), `remocn-ui/` (UI primitives), `remocn-icons/` (icons), `remocn-templates/` (ready-made videos). Each namespace has its own `registry.json`; `registry/__index__.tsx` is a separate preview registry for the site
- `registry-artifacts/` — the built shadcn registry (`bun run registry:build`), committed to the repository
- `public/_previews/` — the built preview registry, not in git. See "Previews are built separately"
- `components/`, `lib/`, `config/`, `hooks/` — site code

## Component levels

- **Primitives** — individual animations, transitions, backgrounds
- **Compositions** — ready-made scenes assembled from primitives
- **Templates** — full videos you can install and use as-is

## Key decisions

- Flat namespace: `remocn/fade-in`, `remocn/intro-scene`
- Remotion is a prerequisite; we don't bootstrap it
- Own your code (shadcn philosophy) — files are copied into the user's project
- All components are written from scratch on the Remotion API (`useCurrentFrame()`, `interpolate()`, `spring()`)
- We take ideas from reactbits.dev as inspiration but do NOT copy code (their MIT + Commons Clause license forbids porting)
- Previews on the site via `@remotion/player` — an interactive player in the browser
- License: MIT

## Docs are the source of truth for agents

Docs describe components for both humans and AI agents. The `remocn` skill keeps no copy of the catalog of its own; it reads the docs by URL, so the component page is the only place where its props, example and selection signal live.

- Every item in the registry must have a page with `component: <name>` in its frontmatter. Exceptions are listed in `UNDOCUMENTED` in `lib/docs-meta.test.ts` and need a reason — these are libs, internal primitives and sub-items folded into a container page. Icons are documented with a gallery, not a page each
- Component frontmatter: `component`, `vibe` (one of the seven values in `lib/docs-schema.ts`), `length`, `useWhen`, `avoidWhen` and `askedAs` — lists of double-quoted strings. The fields are machine-facing and are not rendered on the page
- `askedAs` — 5–8 phrasings a person who hasn't seen the catalog would use to ask for the component: a couple of short queries of 2–5 words, a couple of "I want…" phrases, a couple about the scene's job. No component name and no words from `description` where an everyday synonym exists ("subtitles", not "captions") — the field's value is exactly the vocabulary the description lacks. In English, up to 90 characters, no double quotes inside. Search runs on these strings, see "Component search"
- `length` — frames of the component's **own motion** at 30fps: for a transition this is the value for `linearTiming`/`springTiming`, for everything else the moment the animation ends. It is the lower bound for the `Sequence`, not the length of the beat: the hold on top is added separately. So `length` deliberately differs from `durationInFrames` in `config.ts` — that is the length of the demo composition including the hold. `"state-driven"` — the component renders from the `state` prop and has no duration of its own
- In `avoidWhen`, name the replacement component in backticks. The test fails the build if that name is not in the registry
- A docs MDX page contains no `import` or `export`. The `docs` collection compiles at runtime (`dynamic: true` in `source.config.ts`): a page is built when it is rendered — on request in dev and during prerender in `next build`. Otherwise the first docs request in dev compiles all ~900 pages. A component needed by a single page is registered in `components/docs/mdx-page-components.ts`, one shared by all pages — in `mdx-components.tsx`. Blog and changelog are built by the bundler; imports are allowed there
- `lib/docs-meta.test.ts` runs in the blocking `bun run test` CI step; `bun test lib/docs-meta.test.ts` runs it alone
- Agent artifacts are generated from this frontmatter: `/llms-components.txt` (a router across all components) and `/docs/**.md` (the page as clean markdown, see `lib/mdx-to-markdown.ts`)

## Previews are built separately

`registry/__index__.tsx` lists ~900 previews, each with a lazy import of the component and its config. Turbopack compiles lazy imports eagerly, so with this index in the site graph the first request to any page with previews compiled all previews. Now Bun builds the index and the site loads the result by URL.

- `scripts/previews/build.mts` builds the index into `public/_previews/` in ~0.3 s: the dev build lives in `dev/`, production in `prod/`; they don't overwrite each other. The browser (`/_previews/…`) and the server (from disk) read the same set of files. All scripts are named by content hash. `react` and `remotion` are not in the build: previews take them from the page; the list of shared modules is `lib/previews/shared-modules.ts`
- Site code imports `@/lib/previews` and never `@/registry/__index__`: the exports are the same. A test in `lib/docs-meta.test.ts` checks this. Scripts and Remotion Studio still import the index itself
- `bun dev` (`scripts/dev.mts`) builds previews, starts `next dev` and rebuilds previews when their sources are saved. An open page receives the build over WebSocket and swaps changed previews in place, without a reload (`lib/previews/hot.ts`). A build error is printed in the `bun dev` terminal; the page stays on the last successful build
- `bun run build` builds previews first (`bun run previews:build`), then the site. `next build` without built previews fails at prerender with a hint. You can't rebuild previews after `next build` without rebuilding the site: pages reference the previous entry file
- `registry/__names__.ts` — a generated list of preview names, committed. Any preview build rewrites it when the keys of `registry/__index__.tsx` change; a test checks that it is not stale
- The server loads only configs. `load()` on the server rejects: the player with `lazyComponent={load}` mounts after hydration

## Component search

One search, two entry points: `searchCatalog` in `lib/search/components.ts` serves both the MCP tool `search_components` and `/api/search` (the ⌘K dialog in the docs). A query is a description of a need in any language, not just a name.

- Ranking is hybrid (`lib/search/hybrid.ts`): a lexical score over `name`/`title`/`description`/`useWhen`/`askedAs` and semantics, merged via reciprocal rank fusion. Words hold exact names; meaning holds queries that share no words with the catalog
- Semantics — the local model `multilingual-e5-small` in the server process (`@huggingface/transformers`), no API keys and no per-request cost. The model and dimension are hardcoded in `lib/search/model.ts`
- `bun run search:build` computes vectors (description + each `askedAs` string) into `.search/` and puts the model there too. The directory is not in git; the Dockerfile builds it before `next build`. No index, or the model failed to load — search silently works by words, so building the index in dev is optional
- `/api/search` returns results in fumadocs format: first the guides the query names in full (and only a couple of their lines), then components, then the remaining full-text matches (`lib/search/docs-merge.ts`)
- A multi-scene brief is split by the agent, not the server: `search_components` has `queries: string[]` (up to 5, one scene or effect per item), each gets its own group with its own `top`/`weak` (`searchGroups` in `lib/search/catalog-search.ts`). If both `query` and `queries` are given, we search by `queries`, and the response says `query` was skipped. There is deliberately no server-side splitting of the query by words and punctuation: conjunction dictionaries for every language can't be maintained
- ⌘K doesn't group: a long weak query (`DIVERSIFY_FROM_WORDS` words or more) is reordered with MMR over the components' own vectors (`lib/search/mmr.ts`), so the first results cover different topics of the query rather than being neighbors of one component. The first result doesn't move; the rest come from the hybrid's top-`MMR_POOL`. The threshold and `MMR_LAMBDA` are tuned on the eval (`--lambda` sweeps the weight): ordinary queries give exactly the same eval as without MMR
- Search analytics go to OpenPanel as a single `search_performed` event for everyone, with properties `actor` (`human` / `agent`) and `surface` (`docs_dialog` / `mcp` / `api`). Human: the dialog (`components/docs/search-dialog.tsx`) sends events from the browser — a query counts once the user has stopped on it (rules in `lib/search/dialog-session.ts`), plus `search_result_selected` and `search_abandoned`. Agent: the server sends `search_performed` from the MCP tool and from `/api/search` (everything that didn't come from the dialog) and `component_fetched` on `get_component` / `preview_component` — this is the equivalent of a click
- The hybrid always returns something, so `has_results` is always `true`. Catalog gaps show up as `weak` in the agent `search_performed`: `top_score` — how far top-1 is above the median component by cosine (`topMatch` in `lib/search/hybrid.ts`); in `keyword` mode — the share of query words that top-1 found; each mode has its own threshold (`WEAK_BELOW`). If you change the model, the index text or the ranking, recheck the threshold. `component_fetched{found=false}` records `requested` — the normalized name, up to 64 characters. A call with `queries` records `segments` (the length of `queries`; 1 for a regular call), `weak_segments` and `segment_scores` in order, and has no `top_score`/`weak` of its own: its weak share is `weak_segments / segments`
- The text of an agent's search query is written to analytics (up to 200 characters) — the privacy policy (`app/(home)/legal/content.tsx`, "MCP server") describes this. `plan_video` briefs and `preview_component` props are not recorded: recording can be extended only together with an edit to the policy
- OpenPanel browser events pass through `OPENPANEL_FILTER` (`lib/analytics-filter.ts`): `navigator.webdriver`, HeadlessChrome, crawlers and desktop Chrome older than 109 send nothing. `/embed/*` sends events only when opened as a separate tab (`window.top === window`), not inside a chat host's iframe, and `__path` is sent without the query: props from the URL are not recorded. Server events (`registry_install`, `search_performed{actor=agent}`, `component_fetched`, `markdown_read`) are not touched by this filter
- Links to the site's HTML pages in `.md`, `llms.txt`, `llms-full*` and MCP responses carry `utm_source=<client>|llms|mcp&utm_medium=agent` (`lib/agent-links.ts`); `search_components` and `get_component` return such a link as the `Preview & customize` line (`lib/mcp/format.ts`); a link from an `/embed/*` page in a separate tab gets `utm_source=embed`. The `crawler` property of server events is `isCrawlerUA` (`lib/search/analytics-shape.ts`): fetches started by a human (ChatGPT-User, Claude-User, Google-Agent…) don't count as crawlers, even though their UA links to a page about bots. Links the agent fetches as data (`.md`, `*.txt`, `/r/*.json`, `/mcp`) and the `URL:` line are not tagged
- `bun run search:eval` measures search on `evals/search/golden.json` (top-1/5/10 for words, hybrid, and hybrid with MMR). Entries with `kind: "brief"` are agent storyboards as a single line plus `queries`: the same storyboard split into scenes, as an agent would pass it to MCP, with an expected answer for each scene (`gap: true` — a scene the catalog doesn't have). The eval compares a scene's rank within its group to its rank in the results for the whole line, and for ⌘K — how many scenes the first 6 components cover without MMR and with MMR. If you change ranking, the model or the `askedAs` rules, check against it; new queries for the golden set are welcome

## The Describe field in the customizer

Above the controls of the Customize panel there is a field where people describe the look they want in words ("slower, dark background, serif"), and preset chips. Logic — `lib/describe/`, endpoints — `app/api/describe/`.

- Tiers by cost; the first one that explains the whole query answers: a parser of words and values EN/RU (`literals.ts`) → component presets and shared moods (`moods.ts`) by meaning via e5 from search (`MATCH_THRESHOLD` in `policy.ts`) → the browser's built-in model (Chrome `LanguageModel`, only if already downloaded) → Claude Haiku 5.5 on the server
- The model's answer is JSON following a schema built from the controls (`model-schema.ts`): an `on_topic` verdict and a list of `{ prop, value }`. Text and list props are not given to the model, so there is nowhere to coax code or text out of it. Text gets into props only from quotes in the query
- Protection: an attempt to rewrite the model's instructions ("ignore previous instructions") is an immediate strike. A request for code or text ("write me a program", "напиши сочинение" ("write me an essay")) is a strike before the model, only if nothing else in the query reads as a look and the component itself is not about code or messages; otherwise the model decides. Its `on_topic: false` verdict and a refusal are also strikes. 3 strikes in 30 days — a ban from the model (not from the site) for 30 days. A visitor is an IP hash salted with `DESCRIBE_IP_SALT` (without it the model is off in production), IPv6 by /64 (`client-key.ts`). The IP is taken from the last `X-Forwarded-For` entry, the one Traefik appended: the app port must not be exposed bypassing the proxy. Also a per-minute limit (in memory), 30 model calls per day per visitor, a daily budget `DESCRIBE_DAILY_BUDGET_USD`, a 30-day answer cache, a request body up to 8 KB. The model sees only the query text and the values of the props it is allowed to change — the visitor's copy does not go into the prompt
- Route handlers run on the server build of React, where preview configs (they pull in Remotion) don't load. So the controls of all components are written to `.describe/controls.json` by the script `scripts/describe/build-controls.mts` — after `previews:build` and after every rebuild in `bun dev`
- State — Postgres via drizzle: schema `lib/db/schema.ts`, migrations in `drizzle/` (`bunx drizzle-kit generate` after editing the schema); the server applies them itself on the first request that needs the database (the free tiers don't wait for the database). No `DATABASE_URL` or `ANTHROPIC_API_KEY` — the field works without the model. Tests run the store on PGlite
- Component presets — `registry/presets/<name>.json`, generated by `bun run presets:build` via the Batch API (`--submit`, then `--collect --wait`; `--missing` for new components). A preset is about look and motion, not content; on load each one is validated against the controls
- The field is hidden from the agent bridge (`data-agent-hidden`): the agent changes props directly, and the field costs money
- The text of queries sent to the model is stored in `describe_answers` without being tied to a visitor; strike texts — for 30 days with the hash. This is described in the policy (`app/(home)/legal/content.tsx`, "The describe field"): extend what is recorded only together with it

## Launch Pack scene props

Launch Pack scenes (typography, numbers, product scenes, logo stings, social, media, ui-blocks…) share one set of props. A new scene gets them right away, not in a separate pass later.

- Shared props where they make sense: `fontFamily` (the main copy font; leave mono and the logo alone), `ink` (main text color), `background` (solid fill or `"transparent"`; on a scene with `GshGround` it replaces the gradient), `scale` (foreground around the center, background stays put), `delay` (frames before motion starts: `Math.max(0, useSceneFrame() - delay) * speed`), `speed`, `grain` (only where grain is drawn), `logo` (only where the remocn mark is drawn)
- `scale` — via a local `ScaleLayer` that returns `children` without a wrapper when `scale === 1`. An extra element, even without a transform, changes Chrome's layer tree and shifts antialiasing
- Default values equal the previous constants: a render with defaults doesn't change by a single pixel. Check — `bun run review:props` before and after the edit and `bun scripts/diff-stills.mts <before> <after>` ("tiny" — render noise, "DIFF" — regression)
- Config: `...sceneControls({ font: "<Family>", grain })` after your own fields and before `speed`; `ground: groundControl()`; a color taken from the theme — `{ type: "color", default: undefined }`, the panel shows Auto; `string[]` and string tuples — in `lists` next to `controls` (Remotion's schema has no string array)
- The preview loads the font from the panel itself (`lib/previews/fonts.ts`) and hands it to the component after loading: scenes measure text on mount

## Frame rate

Component timings are written in frames at 30 fps, while the user's composition runs at any frame rate. The component doesn't notice the difference: at 60 fps the scene lasts the same number of seconds and gets new in-between frames.

- The component takes the frame and config from `@/lib/remocn/frame-rate`: `useSceneFrame()` and `useSceneConfig()` instead of `useCurrentFrame()` and `useVideoConfig()` from `remotion`. They answer on a 30 fps scale at any composition frame rate: at 60 fps the frame goes 0, 0.5, 1, 1.5, `fps` equals 30, `durationInFrames` is the length in 30 fps frames. At 30 fps the values are the same as Remotion's. A test in `lib/docs-meta.test.ts` blocks direct imports of these two hooks in the registry
- All numbers in frames stay frames at 30 fps: scene constants, `delay`, props like `staggerFrames`, `length` in the docs
- What the component hands to Remotion itself is counted in composition frames: `from` and `durationInFrames` of `<Sequence>` and series, the transition length in `linearTiming`. Such numbers go through `useCompositionFrames()`: `<Sequence from={toFrames(24)}>`. Examples — `registry/remocn/terminal-simulator` and the transition demos (`registry/remocn/beam-sweep`)
- And the other way: a number Remotion gives the component arrives in composition frames. For a transition presentation this is `presentationDurationInFrames`: before comparing it with scene constants, convert it to 30 fps frames via `useSceneFrameCount()`, otherwise at 60 fps the transition phases stretch to twice as long. Example — `registry/remocn/card-swipe-cover`. A three-frame check misses this bug: the transition takes a small part of the demo, so capture it densely — `--at 0.4,0.425,0.45,…`
- A fractional frame is normal. Integer math on the frame (`Math.floor(frame)`, an array index, `frame % n`) is fine where the step is intended: typing per character, a word change. Elsewhere the in-between frame at 60 fps will repeat its neighbor
- Templates (`registry/remocn-templates`) carry their own frame rate and convert frames themselves (`atFps`); they don't need the `frame-rate` hooks. A registry component inside a template gets durations in 30 fps frames
- **The site plays previews at 60 fps.** Configs (`fps: FPS`, `durationInFrames`) and `registry/__manifest__.ts` stay in their own units, 30 fps; the conversion happens in one place, `lib/previews/frame-rate.ts`: `atPreviewRate()` in the docs player and `sitePreview(name)` for everything that reads the manifest. A new `<Player>` on the site takes its timing through them, and multiplies its own frame numbers (poster frame, `seekTo`) by `previewScale()`. Landing compositions count in 30 fps frames through the same `frame-rate` hooks
- **`previewFps: 30` in `config.ts`** — for a scene the browser can't yet draw at 60 fps: a steady 30 is better than a choppy 45. The field doesn't affect the component or the render. Set it based on a measurement; remove it once the scene is optimized
- **The player step is patched**: `patches/@remotion%2Fplayer@<version>.patch` (`patchedDependencies` in `package.json`). The Remotion player picked the frame by `performance.now()` rounded down, and playback started at an unlucky moment between screen refreshes ran in series of "frame twice — frame skipped". The patch takes the time from the screen refresh timestamp and adds half of its interval. When updating `@remotion/player`, carry the patch over to the new version (`bun patch @remotion/player@<version>`); `lib/previews/frame-rate.test.ts` fails if the patch didn't apply. Users don't have the patch in Remotion Studio: that is their own copy of Remotion
- **Docs are written at 60 fps.** In a code block the composition is `fps={60}`, and everything handed to Remotion is written in its frames, i.e. twice the 30 fps number. Component props in frames and `length` in frontmatter stay 30 fps frames. Agent skills plan the storyboard in 30 fps frames and double the numbers in the video file. The rule for readers is the Frame rate section in `content/docs/getting-started/installation.mdx`
- **The element for "Add to Studio"** gets the clip length for a 60 fps composition (`ELEMENT_FPS` in `scripts/build-elements.mts`): Studio inserts the number as is, without knowing the frame rate, and a clip sized for 30 fps would cut off the animation in a 60 fps composition
- **Live smoothness** is measured by `bun run audit:playback -- --names a,b --out out/playback`: the preview plays in Chrome in the same player as on the site, and screen refreshes without a new frame are counted. `ok` — the scene holds 60 fps; `SLOW` names the cause: `script` (the main thread doesn't fit in a frame), `pixels` (at a quarter of the pixels the scene keeps up — painting is expensive: blur, filters, shadows, a large canvas), `paint` (the sheer amount is expensive: layers, a chain of SVG filters, hundreds of nodes). Measure on an idle machine, one scene at a time: two measurements at once steal frames from each other. A new scene must give `ok`
- Check — two audit runs and a comparison: `bun run audit:jitter -- --names a,b --out out/fps/30 --at 0.25,0.5,0.75`, the same with `--fps-scale 2` into `out/fps/60`, then `bun scripts/compare-frame-rates.mts out/fps/30 out/fps/60`. `same` — the picture at 60 fps matches 30 fps at the same moments; `held in between` — in-between frames repeat their neighbors; `different` — the timing depends on the frame rate

## Element schedule (`timeline.ts`)

The animation schedule lives separately from drawing: a pure function of props in `registry/remocn/<name>/timeline.ts`; the component reads every frame number from it. From the schedule, remocn lab shows the animation by element (line, word, finale), and the `timing` prop moves, trims and stretches them one by one. An animation without `timeline.ts` works as before; the lab shows it as a single clip — the migration is gradual.

- Module — `@/lib/remocn/timeline` (`registry/remocn/timeline`), installed as a dependency, like `frame-rate`. `defineTimeline((props, { length }) => TimelineElement[])`; an element is `id`, `lane`, `label`, `start`, `length`, optionally `follows` and `beats`. All numbers are 30 fps frames on the scene scale, after `delay` and `speed`: those still apply to the whole animation, `timing` — inside it
- **Element ids are public API.** A saved `timing` refers to them: a released id is never renamed and never changes meaning. The type is a template literal: `` `entry:${number}` | "finale" ``
- Move into `timeline.ts` the same calculation that was in the component, almost verbatim. The function is pure: it imports only `@/lib/remocn/timeline`, no React, Remotion, DOM, `Math.random`. Defaults of the props the schedule depends on, and constants, live there too; the component imports them. Exported length helpers (`wordStreamLength`) stay exports of the component
- An element's `length` is its own motion (like `length` in the docs) or the time until the next element in the lane. A moment inside an element is a beat: a duration or an offset from `start` (`roll`, `travel`, `settle`). `stretch` multiplies `length` and all beats; an explicit `length` only trims. Elements are in time order; `follows` points to an earlier element, and the element moves along with its end. A list that runs in sequence (letters, words, lines) is a chain: each follows the previous one
- Component: `useTimeline(schedule, props, length, timing)` before any early `return`, then `tl.get(id)`, `tl.lane(name)`, `e.start`, `e.end`, `e.beat("roll")`. The schedule's `length` is the same length the component used before: usually `durationInFrames * speed`; for scenes where the exit is tied to the end of the composition without `speed` (`line-by-line-slide`) — `durationInFrames`. The `timing?: Timing<Id>` prop is optional
- The frame is computed the same way as before: `frame - e.start` instead of `frame - i * stagger`, `[e.start, e.end]` instead of `[at, at + 12]`. Without `timing` the picture doesn't change by a single pixel: `bun run review:props -- --names a,b --out out/frames/after --cases '{"default":{},"slow":{"speed":0.5},"odd":{"speed":1.7}}' --defaults --at all --scale 1` before and after the edit (before — from a separate worktree on the previous commit: an edit made during the bundle build ends up in the reference), then `bun scripts/diff-stills.mts out/frames/before/default out/frames/after/default` for each tempo. A batch of a dozen components at three tempos renders in a minute. A mismatch is a migration bug; the reference is not adjusted to fit. If a scene differs even from itself (the same code twice: 3D perspective, GPU blur), compare with `--concurrency 1`
- A scene that speeds up its own clock to fit the clip (`t = frame * speed * pace`) still returns the schedule in scene frames: the multiplier is computed in `timeline.ts` from props and `length`, and starts, lengths and beats are divided by it. Example — `registry/remocn/half-built`
- A schedule that depends on measurements (font, DOM) rather than only on props is not migrated: the component stays without `timeline.ts`. An offset from a measured position on top of an element's start (a letter along a line) is allowed and stays in the component
- Also not migrated: transitions (their timing is the `TransitionSeries` outside), subtitles (the timing is the subtitle data in props) and endless loops without events (marquee, shader)
- A component with `timeline.ts` is installed as a folder: `components/remocn/<name>/index.tsx` and `timeline.ts` (two files in `registry.json` and `@remocn/timeline` in `registryDependencies`); the import path is unchanged. The element for "Add to Studio" inlines `timeline.ts` into a single file
- A test in `lib/docs-meta.test.ts` checks that a component with `timeline.ts` calls `useTimeline`, that `timeline.ts` imports nothing extra, and that the schedule is deterministic, in time order and with unique ids

## Motion without jitter

Chrome rounds to a whole pixel in two places. Anything that moves slowly through either of them stands still for a few frames, then jumps a pixel; the lines of one block jump on different frames, and the block jitters. A new scene is written without this from the start, not fixed later.

- **Layout.** The text baseline (vertically) and the edges of a block with a background, border or shadow are rounded in the element's own coordinates. So motion is set only through `transform`: you can't animate `top`, `left`, `margin`, `gap` or reflow from a growing sibling — layout holds the rest position, the offset goes into `translate`. `Math.round` on an animated position is the same thing done by hand
- **Raster.** A glyph snaps to a whole screen pixel vertically while the matrix is axis-aligned. Text under `scale` or `translate` (and SVG text moved via attributes) clicks; blocks, images and SVG shapes under `transform` are antialiased and move smoothly. The cure is a tilt too small to see: it takes the text off the grid. Only text is tilted: a border, line or photo under a tilt shows a staircase
- **`useGlide()` from `@/lib/remocn/glide`.** The component only marks the `transform` that carries text and reports whether it is moving: `` `scale(${k})${glide(moving)}` ``. The mark is an identity matrix (one at rest, two in motion); by itself it changes nothing. After each frame the module gives every text block under the mark a CSS `rotate` property: around the block's center, by the smallest angle at which the matrix to the screen tilts `x` into `y` by 0.6/1024 of a screen pixel (Chrome's threshold is 0.5/1024), and in the direction the scene is already rotated itself. The angle is computed from the matrices, so the component knows neither the player's scale nor its own: no `0.05`, no `useCurrentScale`, no dividing by scale. Mark any `transform` with text, at any speed: from 0.5 to 2 px per frame, text without a tilt steps unevenly (1, 1, 0, 1). Example — `registry/remocn/achievement-pop`
- **The mark stays on every frame while the element is mounted**: you can't remove the `transform` when the offset is zero. Text is tilted while the `transform` above it moves, and stays tilted at rest if it rests off the pixel grid — under a scale, under a fractional-pixel offset, in a player smaller than the composition. Removing the tilt there means dropping the line to the nearest whole pixel, up to half a pixel per frame, and bringing it back on the next movement
- **One layout position for the element's whole life.** Layout rounds the baseline, `transform` doesn't, and the frame where one hands over to the other jumps by the difference. The element is laid out where it finally stops, and everywhere else it travels there via `translate`; at the end point that is `translate(0)`, and the frame matches what layout would give. Example — `registry/remocn/crew-of-one`
- The module looks for the mark only in an inline CSS `transform`. SVG text moved via attributes is marked on the style of the outer `<svg>`; each `<text>` gets the tilt, around its own center. Text inside `mask` and `clipPath` can't rotate itself; the whole drawing tilts for it. The module leaves text in real perspective alone: Chrome draws it on a separate layer. An offset along x only doesn't need the mark
- Under a tilt, letters still sit on a grid of a quarter of a screen pixel — that is Chrome's limit for text smaller than ~160 px. Only a render with `--scale 2` makes the step half as fine
- A rest frame matches the previous one pixel for pixel where the text sits on the grid. Where it rests under a scale or a fractional offset, the line is drawn at the exact position and with a tilt: such a frame differs on purpose; the audit reports it as `lean kept`. `carried` — in an intermediate rest frame the line stands where `translate` brought it, while layout used to round that spot differently, to the pixel
- `will-change: transform` on text is forbidden: the layer carries one texture, which depends on the frames the tab drew earlier, and `npx remotion render` splits frames across tabs — adjacent frames differ by up to a pixel, and the text gets blurry. On a photo without text, by contrast, the layer is needed: without it the image resampling quality depends on the tab's history (`registry/remocn/reel`). `will-change: opacity`, `backface-visibility`, `translateZ(0)`, `text-rendering` and `skewX` have no effect at all on text snapping
- Growth via `width`/`height` (a bar, a panel) also steps by a pixel, but reads as growth and is not fixed: `scale` and `clip` change how the rounded corners look
- **A block that expands in a column pinned to the bottom** (chat, feed, assistant answer). `grid-template-rows: Nfr` and an animated `maxHeight` push everything above via layout. The block is laid out expanded for its whole life, clipped from the bottom via `clip-path`, and, together with everything above it, shifted with `translateY` by the height not yet revealed; at rest this is `translateY(0)`. Heights are read in `useLayoutEffect` from `getComputedStyle` (transforms don't affect it), and the frame holds `delayRender` until the fonts arrive: without this, a frame rendered on its own measures text in the fallback font. An `Nfr` track at height `p` shows the top `p * p` of the content — the clip must replicate this. Examples — `registry/remocn/channel-reactions`, `registry/remocn/ai-answer-sources` and `registry/remocn/voice-agent`
- Check — `bun run audit:jitter -- --names a,b --out out/jitter/x` (click count by cause and the culprit element in `details/<name>.json`). With `--base <run folder before the edit> --stills` it prints a "before → after" verdict and compares pixel by pixel the frames where nothing moves. Screenshots aren't needed for the count; with one tab, all ~900 previews take about 40 minutes. Default props are measured; another tempo is checked via `--props '{"speed":0.5}'` on both runs
- A component is done when two runs with `--strict` print `ok` (on top of clicks, this counts uneven steps, jumps on tilt changes and text on a `will-change: transform` layer): at full size and with `--shown 0.5` — that is how a player half the size of the composition shows the scene. `--tabs 4` renders frames in one tab and in four and counts mismatches: a frame must not depend on what the tab drew before it. `snaps N` — frames where the tilt appeared or disappeared on text that is off the grid, or on the same frame where its layout position changed; `snapAt` in the details names the frame, the text and the cause. `one-off N` — single steps: the text stands still in the frame before and in the frame after (the line was re-laid out when its text changed); this is not motion, and they don't count toward the verdict. The audit's model is verified against pixels: `bun run audit:jitter-lab -- --lab cures|layers|angle|subtle` renders lines of text under each cure (`src/remotion/jitter-lab/`) and reads each letter's center of mass from the frames. All numbers in this section were taken on macOS; on a new Chrome or another platform, rerun the lab

## Landing clips are filmed

The home page plays its clips as video. They used to be up to fifteen Remotion players at once, which kept the main thread busy for as long as the page was open. A clip is still a registry component with a config saved in the lab, only filmed once; `/lab` and the docs keep playing components live.

- What is filmed, in what sizes and at what quality is in `app/(home)/components/landing/baked/jobs.ts`. `bun run landing:clips` films whatever is out of date at 60 fps into `public/landing/clips/` (AV1, plus H.264 for Apple devices that can't decode AV1) and rewrites `baked/clips.json`; commit both. It needs an ffmpeg with SVT-AV1, x264 and zscale in `PATH`: the one Remotion brings leaves tinted blocks on flat pale areas
- Film again after saving a clip in the lab and after changing a component the page shows. A clip whose config has changed plays live until then, and `baked.test.ts` fails on it. If only the code has changed, the test warns; `bun run landing:clips --check` lists such clips
- Grain isn't filmed: noise is what video keeps worst. The page draws it over the clip, with the component's own numbers mirrored in `baked/grain.ts` (a test compares the two)
- A scene that is one paper shader isn't filmed either: `ui/clip-shader.tsx` draws it without a player (`baked/shaders.ts`), in a web worker (`ui/shader-worker.ts`). Drawn by the page, each of its frames is a frame of the whole page: Chrome goes over the styles and layers of everything sixty times a second. A browser whose workers have no WebGL gets `ui/page-shader.tsx` instead
- In Low Power Mode Safari, on a Mac too, plays a video only within five seconds of a touch. There `ui/drawn-video.tsx` stands in for the `<video>`: a worker decodes the same H.264 file and draws it on a canvas thirty times a second (`ui/film-worker.ts`, `ui/film-player.ts`). Where it can't, the clip plays live. When testing this in Playwright's WebKit, `page.evaluate` and `page.screenshot` count as touches
- What the home page loads up front must not import `remotion`, `motion`, `zod`, `@base-ui/react`, `@paper-design/*`, `@/lib/previews` or the registry: `client-code.test.ts` names the file that does. Behind `next/dynamic` they are fine
- Links in the header, the footer and on the home page are `IntentLink` (`components/intent-link.tsx`): the page behind one is fetched when someone reaches for it. A plain `<Link>` fetches once it is on screen, and the closed Docs menu alone holds some sixty pages

## Changelog

Any branch that adds or noticeably changes registry components must include a changelog entry — in the same PR as the feature itself.

- One entry = one file `content/changelog/<YYYY-MM-DD>-<slug>.mdx`. The date in the file name is the merge date
- Frontmatter: `title`, `date`, plus optional `video` and `videoPoster` (no quotes, no `: ` inside values). `date` is parsed into a JS `Date`; `video`/`videoPoster` are full URLs to an external video host (`https://` doesn't break YAML, it has no `: `)
- An entry = a milestone, not a PR and not a calendar day
- Headings: `h1` and `h2` belong to the page (`h2` is rendered from `title`). Inside the body — only `h3` for the `New components` / `Improvements` / `Fixes` groups
- Live preview: `<ChangelogPreview name="component-name" />`, where `name` is a key from `registry/__index__.tsx`. Optional
- Links to component docs are welcome: `[Zoom Blur](/docs/transitions/zoom-blur)`
- All text is in English
- Published entries are not renamed: the file name is the anchor (`/changelog#2026-07-08-transitions-revamp`) that people share

Two views — `/changelog` (text) and `/changelog/video` (a feed of clips); both are built from one collection.

- Only entries with a `video` field get into the feed. No field — the entry simply isn't in the video feed; the build doesn't fail
- The video is a ready-made web mp4 file at an external URL. Storage, compression and posters are on the video service's side; the site doesn't do them
- CDN convention: `video: https://cdn.remocn.dev/videos/<name>.mp4`, `videoPoster: https://cdn.remocn.dev/posters/<name>.png`. `<name>` is arbitrary and doesn't have to match the entry slug — the mapping lives in frontmatter. The fields are written as a pair: if there is `video`, there is also `videoPoster`
- Player: `muted` + `playsInline` + `loop`, autoplay only for the most visible clip, the rest with `preload="none"`. Under `prefers-reduced-motion` autoplay is turned off

## Docs site UI on ui-sdk

The customizer controls (`components/docs/blocks/controls/`) and the panel around them are built on `@ui-sdk/react`. The ui-sdk agent bridge (`createAgent`, WebMCP) sees only ui-sdk components, so we don't write bare `<button>`, `<input>` and `role="slider"` divs there.

- Before working with ui-sdk: the `ui-sdk` skill, then `node_modules/@ui-sdk/react/docs/llms.txt` and the pages for the components you need from `docs/components/`. The version is beta, pinned exactly
- We don't include `web.css` — the styles are ours, Tailwind keyed on `data-slot` and state attributes. `@layer ui-sdk;` is the first line of `app/globals.css`
- `components/ui/*` (shadcn on base-ui) stays as is
- Component tests — vitest + jsdom (`bun run test:dom`, files `*.test.tsx` in `app/` and `components/`); `bun test` ignores them via `bunfig.toml`
- The bridge for the browser agent (WebMCP) — `components/docs/agent/`: loaded lazily from the Customize panel, only where `document.modelContext` exists (always in dev, as `window.remocnAgent`). The agent changes values, collapses groups and presses Reset, Undo and Redo; buttons that write to the clipboard or navigate away from the page are marked `data-agent-hidden`, and `allowStep` keeps it away from the other `button`s. A new button in the panel — decide whether the agent needs it, and update the test in `customize-panel.test.tsx`

### Reference: shuding/spec-01

[github.com/shuding/spec-01](https://github.com/shuding/spec-01) — a ui-sdk kit by the author of ui-sdk; we treat it as best practice. Before you consider ui-sdk code done, find the spec-01 component on the same primitive in `registry/hardware/ui/` and compare. Styles there are plain CSS via `data-kit`, ours are Tailwind — this difference is intentional; we compare composition and behavior, not styles. Their ui-sdk is a nightly build, ours is beta: check APIs against our `docs/`.

Checklist:
- A control's name comes from a visible `FieldLabel` inside `Field` (slider, number input, text, textarea). `aria-label` — only when there is no visible text or it lives inside the trigger (Select)
- Inside `Field`, don't pass the control your own `id`: it overrides the id from `Field`, and `<label for>` points at nothing. `Field` wraps `NumberInput` from outside (as in our docs); in spec-01 it is `Field` inside `NumberInput` plus `aria-label` — for us that makes `for`/`id` diverge. Verify the link by rendering to HTML (`renderToString`) or with a test using `getByLabelText`
- The value is shown by a ui-sdk part (`SliderValue` with `format`), not by your own copy of the text
- Decor (scales, ticks) — an `aria-hidden` span directly inside `SliderControl`, not inside `SliderTrack`
- Custom pointer code on top of ui-sdk is acceptable only as an extension: a drag threshold, `setPointerCapture`, a `pointerType` check, with the result going through the same controlled `onValueChange`. A comment explains why
- Popup (`*Content`): reset `right`/`bottom` and keep the height fitted to the content (`right-auto bottom-auto h-fit max-h-(--available-height) overflow-y-auto`) — otherwise in Safari the UA `inset: 0` stretches the popup to the bottom of the screen
- A draggable slider shows the press, not a focus ring
- ui-sdk overwrites `data-slot` with its own value (`button`, `switch`…). Your own hook for CSS/tests is a separate attribute (`data-copy-button`), not `data-slot`. When moving an element to ui-sdk, grep the CSS for its old `data-slot`
- Comments — only "why": a browser quirk, a trade-off, an APG rule

## Business model

Open core. Free primitives and basic compositions (MIT). In the future — premium blocks and a video builder.

## Commands

```bash
bun install              # install dependencies
bun dev                  # Next.js dev server and preview rebuild on save
bun run build            # production build of previews and the site
bun run previews:build   # previews only, into public/_previews
bun run typecheck        # tsc --noEmit
bun run lint             # biome check
bun run test:dom         # vitest + jsdom for the *.test.tsx files in app/ and components/
bun run report:customizer -- --days 30 --out report.md  # which props people tweak in the customizer (OpenPanel, keys from .env)
bun run review:props -- --names a,b --out out/after [--props '{"scale":0.8}'] [--cases '{"slow":{"speed":0.5}}'] [--defaults] [--at 0.6,0.25|all] [--concurrency 6]  # component frames for before/after comparison; --defaults — props from the config, --at all — every frame in one pass, --cases — several prop sets from one bundle
bun run audit:jitter -- --names a,b --out out/jitter/x [--base out/jitter/base --stills] [--strict] [--shown 0.5] [--tabs 4] [--props '{"speed":0.5}'] [--fps-scale 2] [--at 0.25,0.5,0.75] [--stills-only] [--window 150]  # pixel clicks: count, causes, before/after verdict
bun scripts/compare-frame-rates.mts out/fps/30 out/fps/60  # whether the picture at another frame rate matches at the same moments
bun run audit:playback -- --names a,b --out out/playback [--fps 60] [--props '{"grain":false}']  # whether the browser holds the scene at 60 fps live; the cause of the drop
bun run audit:jitter-lab -- --lab cures|layers|angle [--scale 2] [--concurrency 4]  # what Chrome does to text under a transform, from frame pixels
bun run landing:clips [-- --names hero-1-2] [--all] [--check] [--frames dir]  # film the home page's clips again after a config or a component changed
bun run registry:build   # rebuild registry-artifacts from registry/
bun run search:build     # semantic search index + model into .search/
bun run search:eval      # search quality on evals/search/golden.json
bun run presets:build -- --submit   # component presets via the Batch API, then --collect --wait
```

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
