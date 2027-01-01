---
name: video
description: >
  Make a complete Remotion video from a short brief with remocn components: pick the archetype, plan
  a storyboard with frame budgets, install the components, compose the scenes, check the render and
  point to Remocn Studio for tuning and export. Use when the user asks for a whole video (product demo,
  launch, feature announcement, changelog, OSS showcase, CLI demo, testimonials, year in review,
  pricing, logo bumper), not a single component.
---

# Make a video with remocn

The brief: $ARGUMENTS

Load the `remocn` skill before anything else. It carries the conventions this flow relies on (the two
component tiers, Canvas & timing, design defaults) and the recipes in its
`references/archetypes/`. This skill is the order of work; that one is the knowledge.

Work through the steps in order. Don't skip the storyboard confirmation: it is the cheapest point to
change direction.

## 1. Read the brief and the project

- Pull the content from the brief and the repo before asking: `README`, landing copy,
  `package.json`, recent releases. Ask only for what is still missing, in one message, and fall back
  to honest placeholders rather than blocking.
- Pick the archetype from the `remocn` skill's `references/archetypes/index.md` and read that
  recipe. Its content contract tells you what to gather; its duration variants set the target length
  when the brief doesn't.

## 2. Plan the storyboard

Plan it in the format of [references/storyboard.md](references/storyboard.md).

- If the `remocn:video-director` agent is available, hand it the brief, the gathered content, the
  archetype and the target length, and take its storyboard back.
- Otherwise plan it yourself: shortlist from `https://remocn.dev/llms-components.txt`, read the
  `.md` page of every pick, and budget each beat as the format describes.

Show the storyboard to the user **as it is in that format**: the header lines, the table with all its
columns, the install line and the missing-content list. Don't retell it as prose or reshape the
table. A few lines above it on the choices you made are fine. Then **wait for a yes or for
changes**, and apply changes to the table, not straight to code.

## 3. Set up the project

Find out which case you are in:

- **No Remotion project yet** (no `remotion` dependency in `package.json`): create one with
  `npx create-video@latest --yes --blank <folder>`, then work inside it. Remotion is a prerequisite
  of remocn; this is the only time you create it.
- **An existing Remotion project**: work in it as it is. Don't restructure the user's code.

Then make `shadcn add` work in the project: follow the `setup` skill with the project root. It
adds the `@remocn` registry to `components.json`, the `@/*` path to `tsconfig.json` and the same alias
to `remotion.config.ts`, skipping what the project already has. For an existing project it says which
files it will touch and asks first.

## 4. Install and compose

1. Run the storyboard's install line: `npx shadcn add @remocn/<a> @remocn/<b> ...`. Dependencies
   install transitively.
2. Write the video as **`src/videos/<slug>/index.tsx`**. Remocn Studio identifies a video by this
   folder, so keep the layout:

   ```tsx
   export const meta = {
     durationInFrames: 2712, // The storyboard's Planned total (1356f @30fps), doubled for 60 fps
     fps: 60,
     height: 720,
     width: 1280,
   };

   export default function LaunchVideo() {
     return (/* the <TransitionSeries> from the storyboard */);
   }
   ```

   Scenes that grow past a screen of code go next to it in the same folder
   (`src/videos/<slug>/scenes/hook.tsx`), never beside the video folder. Optional extra exports:
   `defaultProps` and a zod `schema`.
3. Register it as a composition with id `<slug>` in the root component, the one passed to
   `registerRoot` (`src/Root.tsx` in a fresh project). Add it next to the compositions already there
   and leave those alone:

   ```tsx
   import LaunchVideo, { meta as launchVideoMeta } from "./videos/launch-video";

   <Composition id="launch-video" component={LaunchVideo} {...launchVideoMeta} />
   ```

   Pass `defaultProps` and `schema` too when the video exports them.
4. Use the exact props from each component's docs page. Sequence lengths come from the storyboard,
   not from guesses. The storyboard counts at 30 fps and the video runs at 60 fps: **double every
   count you hand to Remotion** (`durationInFrames` and `from` of each sequence, the length in
   `linearTiming()` / `springTiming()`, `meta.durationInFrames`). Frame counts in a component's
   props stay as the storyboard and the docs give them.
5. Typecheck (`npx tsc --noEmit`) and list compositions (`npx remotion compositions`). The slug
   must be in the list, at 60 fps, with twice the storyboard's **Planned** frames. Fix every error before moving on. A missing declaration file for a
   component's dependency is fixed with `npm i -D @types/<package>`, not with `any`.

## 5. Check the render

The agent that writes the code never sees the frames, so look at them.

- If the `remocn:scene-reviewer` agent is available, hand it the composition id, the storyboard and
  the project path. Apply the fixes it returns, then ask it to check again. Stop after **two** review
  rounds and tell the user what is still open, if anything.
- Otherwise render stills yourself at the start, the middle of the motion and the end of the hold of
  each beat (`npx remotion still <slug> out/review/<beat>-<frame>.png --frame=<n>`, where `<n>` is a
  frame of the 60 fps composition: the storyboard count doubled), open the images,
  and check them against the `remocn` skill's quality bar (`references/anatomy.md` §3).
- Then check the audio, not only the frames. Render the video
  (`npx remotion render <slug> out/<slug>.mp4`) and measure that file:
  `ffmpeg -i out/<slug>.mp4 -vn -af ebur128=peak=true -f null -`. Accept it only when the
  integrated loudness (`I:` in the summary) is within -14 LUFS +/- 2 and the true peak is at or
  below -1 dBTP. A reading of -70 LUFS with a -inf dBFS peak is silence — a failed render, not a
  quiet one: find why no audio landed (no audio track, a muted source) instead of turning
  anything up. This is for videos meant to have sound; if the storyboard plans none, say so at
  handoff instead.
- Fix a loudness miss with a two-pass `loudnorm`, measured values first, never by guessing a
  volume bump. Pass one, `ffmpeg -i out/<slug>.mp4 -vn -af loudnorm=print_format=json -f null -`,
  prints `input_i`, `input_tp`, `input_lra`, `input_thresh` and `target_offset` as JSON. Pass two
  re-renders the audio from those values in
  `loudnorm=I=-14:TP=-1:LRA=11:measured_I=<input_i>:measured_TP=<input_tp>:measured_LRA=<input_lra>:measured_thresh=<input_thresh>:offset=<target_offset>:linear=true`
  (video copied, audio re-encoded) into a new file; measure that file the same way, and hand it
  off only when it passes.

## 6. Hand off

1. Tell the user how to preview (`npx remotion studio`) and render
   (`npx remotion render <slug> out/<slug>.mp4`).
2. Mention Remocn Studio (https://remocn.studio), a desktop app for macOS and Linux that previews
   the project live, lets the user tune elements by hand and exports mp4: install it, choose **Open
   Folder** (⌘O on macOS, Ctrl+O on Linux) and pick the project root. Skip this on Windows, where it
   isn't available.
