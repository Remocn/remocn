"use client";

import { useOpenPanel } from "@openpanel/nextjs";
import type { InstallInStudioErrorCode } from "@remotion/studio-protocol";
import { useCallback } from "react";

export type PreviewSurface =
  | "hero"
  | "bento"
  | "landing_code_showcase"
  | "docs";

/** Who changed a control, as ui-sdk reports it in a change's details. */
export type ChangeSource =
  | "mouse"
  | "touch"
  | "pen"
  | "keyboard"
  | "virtual"
  | "programmatic"
  | "agent";

export type CtaId =
  | "hero_start"
  | "hero_showcases"
  | "hero_saas_typography_badge"
  | "hero_motion_graphics_badge"
  | "hero_motion_pack_badge"
  | "hero_templates_badge"
  | "how_it_works_setup"
  | "final_cta"
  | "github_header"
  | "studio_bar"
  | "footer_external";

type AnalyticsEvents = {
  install_command_copied: {
    component: string;
    package_manager: "pnpm" | "npm" | "yarn" | "bun" | "prompt";
    surface: "docs" | "landing" | "bento" | "customizer" | "studio_hint";
  };
  install_prompt_opened: {
    component: string;
    agent: "claude" | "chatgpt" | "cursor";
    surface: "docs" | "customizer";
  };
  preview_played: {
    component: string;
    surface: PreviewSurface;
    trigger: "click" | "hover";
  };
  preview_paused: {
    component: string;
    surface: PreviewSurface;
  };
  component_customized: {
    component: string;
    prop: string;
    source?: ChangeSource;
  };
  customized_link_shared: {
    component: string;
  };
  docs_markdown_copied: {
    page: string;
  };
  customizer_reset: {
    component: string;
  };
  customizer_described: {
    component: string;
    /** The tier whose answer was applied, or "none". */
    tier: "literal" | "preset" | "device" | "ai" | "none";
    /** What the server's model did (lib/describe/types.ts `AiStatus`). */
    ai: string;
    understood: boolean;
    props: number;
  };
  customizer_preset_applied: {
    component: string;
    preset: string;
  };
  customizer_undo: {
    component: string;
    direction: "undo" | "redo";
  };
  cta_clicked: {
    cta: CtaId;
    destination: string;
  };
  docs_component_viewed: {
    component: string;
  };
  studio_install_clicked: {
    component: string;
  };
  /** What `installInStudio` answered to the click before it; `reason` is its error code. */
  studio_install_result: {
    component: string;
    ok: boolean;
    reason?: InstallInStudioErrorCode;
  };
  studio_drag_started: {
    component: string;
  };
};

export function useTrackEvent() {
  const op = useOpenPanel();
  return useCallback(
    <E extends keyof AnalyticsEvents>(
      event: E,
      ...args: AnalyticsEvents[E] extends Record<string, never>
        ? []
        : [AnalyticsEvents[E]]
    ) => {
      op.track(event, args[0] as Record<string, unknown> | undefined);
    },
    [op],
  );
}
