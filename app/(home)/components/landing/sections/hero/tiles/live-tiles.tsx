"use client";

import dynamic from "next/dynamic";

// The tiles as Remotion compositions, for the modes and browsers that need
// them. Loaded only when rendered.

export const LiveVideoTile = dynamic(
  () => import("./hero-tiles").then((m) => m.HeroVideoTile),
  { ssr: false },
);
export const LiveAeTile = dynamic(
  () => import("./hero-tiles").then((m) => m.HeroAeTile),
  { ssr: false },
);
