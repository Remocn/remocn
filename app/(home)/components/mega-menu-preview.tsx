"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { useRef } from "react";
import registry from "@/lib/previews";
import { sitePreview } from "@/lib/previews/site-preview";
import { useAutoplay } from "./use-autoplay";

export default function MegaMenuPreview({ name }: { name: string }) {
  const entry = registry[name];
  const preview = sitePreview(name);
  const playerRef = useRef<PlayerRef>(null);
  const { containerRef } = useAutoplay(playerRef);

  if (!entry || !preview) return null;

  const backdrop = preview.previewBackdrop;
  const background =
    backdrop && backdrop.type !== "image" ? backdrop.value : "#f5f5f5";

  // The panel slot is always 16:9, compositions are not (icons are 48×48). The
  // player gets a box with the composition's aspect fitted into the slot;
  // otherwise Remotion crops it.
  const wide = preview.compositionWidth / preview.compositionHeight >= 16 / 9;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none flex size-full items-center justify-center"
    >
      <Player
        ref={playerRef}
        lazyComponent={entry.load}
        inputProps={preview.defaults}
        durationInFrames={preview.durationInFrames}
        fps={preview.fps}
        compositionWidth={preview.compositionWidth}
        compositionHeight={preview.compositionHeight}
        style={{
          aspectRatio: `${preview.compositionWidth} / ${preview.compositionHeight}`,
          width: wide ? "100%" : "auto",
          height: wide ? "auto" : "100%",
          borderRadius: 8,
          background,
        }}
        controls={false}
        loop
        acknowledgeRemotionLicense
      />
    </div>
  );
}
