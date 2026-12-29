import type { ReactNode } from "react";
import type { SceneDef } from "./types";

const LIGHT = /^#(f|e)/i;

/** A scene that loops on its own and only needs to know when it's on. */
export function loopingScene(
  block: string,
  background: string | undefined,
  render: (active: boolean) => ReactNode,
): SceneDef {
  return {
    block,
    surface: "",
    dark: !LIGHT.test(background ?? ""),
    duration: 4,
    render: (_, active) => render(active),
  };
}
