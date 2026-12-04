# Personal motion library

The public site has two sections: Components (the original `/docs/` category pages) and `/showcases`. Only published entries from `config/personal-library.ts` are shown. Upstream component sources are retained; their former public navigation and pages are hidden. Showcases are local data and no longer require the upstream manager API.

## Components

- `character-blur-cycle`: text only, character focus reveal → hold → seeded random exit. New copy determines the entrance length; exit preserves each character's advance.
- `soft-blue-background`: SVG shapes, gradients and blurred light bands only. Entrance → drift → blur/fade exit. No raster background or image layer.
- `logo-focus-cycle`: the owner-provided MerchUp Figma vector paths → focus reveal → hold → center zoom, blur and complete fade. A `text` mode is available. The preview's solid blue background is not part of the exported component.

Each component has `index.tsx`, `timing.ts` and `config.ts` under `registry/remocn/`. Time parameters use explicit `*Frames` props on the 30 fps reference timeline. Playback uses the repository's 30 fps-normalized clock, so 30 fps and 60 fps renders have the same timing. The player ruler also uses reference frames (0f, 30f, 60f), and the parameter panel recalculates preview duration when copy, hold or speed changes.

The original docs shell, category sidebar and live card gallery, player, Code tab, transport and Customize controls are reused without a separate personal gallery layout. Detail pages include the full default phase record. Gallery posters are generated stills, not image layers used by the effects.

Reference: owner-supplied product-film screen recording. The visual timing is an approximation from the recording, not the original author's source parameters. MerchUp artwork comes from the owner's Figma node `16:162`; it is represented as SVG path data in `merchup-paths.ts`. The illustrative blue background is reconstructed procedurally.

- `soft-focus-dissolve`: standalone TransitionPresentation for the opening text-to-brand handoff.
- `white-zoom-dissolve`: standalone TransitionPresentation for the brand-to-white-scene handoff.

## Publishing more work

Add a finished component to the registry and its documentation, then add a `published: true` entry to `PERSONAL_COMPONENTS`. Add complete videos to `PERSONAL_SHOWCASES` with `published: true`; draft entries remain hidden. Set `NEXT_PUBLIC_SITE_URL` to the deployment URL when publishing the site.

## Checks

```sh
bun run typecheck
bun test lib/docs-meta.test.ts registry/remocn/motion-lifecycle.test.ts
bun run manifest:build
bun run registry:build
bun dev
```

Browser smoke test against the running local server:

```sh
CHROME_PATH=/path/to/chromium node scripts/check-personal-library.mjs
```
