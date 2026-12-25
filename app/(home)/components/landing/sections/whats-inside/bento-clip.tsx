"use client";

import dynamic from "next/dynamic";
import { createContext, type ReactNode, useContext } from "react";
import { cn } from "@/lib/utils";
import type { LandingClip as Clip } from "../../baked/resolve";
import { LandingClip } from "../../ui/landing-clip";
import type { BentoClips, BentoSlot } from "./bento-clips";

// Only the lab plays these; the page itself shows what was filmed.
const CatalogCard = dynamic(
  () => import("../../ui/catalog-card").then((m) => m.CatalogCard),
  { ssr: false },
);
const TypeRemix = dynamic(
  () => import("./type-remix").then((m) => m.TypeRemix),
  { ssr: false },
);

/** Specs to play live instead of the page's own clips. */
export const BentoClipsContext = createContext<BentoClips | null>(null);

function BentoFrame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none relative overflow-clip", className)}
    >
      {children}
    </div>
  );
}

export function BentoClip({
  slot,
  clip,
  className,
}: {
  slot: BentoSlot;
  clip: Clip;
  className?: string;
}) {
  const edited = useContext(BentoClipsContext);
  return (
    <BentoFrame className={className}>
      {edited ? (
        <CatalogCard spec={edited[slot]} />
      ) : (
        <LandingClip clip={clip} />
      )}
    </BentoFrame>
  );
}

export function BentoRemix({
  clip,
  className,
}: {
  clip: Clip;
  className?: string;
}) {
  const edited = useContext(BentoClipsContext);
  return (
    <BentoFrame className={className}>
      {edited ? (
        <TypeRemix specs={edited.typography} />
      ) : (
        <LandingClip clip={clip} />
      )}
    </BentoFrame>
  );
}
