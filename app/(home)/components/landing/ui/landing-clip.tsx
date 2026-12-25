"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import type { LandingClip as Clip } from "../baked/resolve";
import { ClipVideo } from "./clip-video";
import { useNear } from "./use-near";

type Playing = {
  /** False keeps the clip mounted but paused (prepared ahead of its turn). */
  active?: boolean;
};

const Nothing = () => null;

const ClipShader = dynamic(
  // A chunk that fails to load leaves the clip's background, not a crash.
  () => import("./clip-shader").catch(() => ({ default: Nothing })),
  { ssr: false },
);
const LiveClip = dynamic(
  () => import("./live-clip").catch(() => ({ default: Nothing })),
  { ssr: false },
);

/** A clip the page draws itself: a shader, or its components in Remotion. */
function DrawnClip({ clip, active }: { clip: Clip } & Playing) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const near = useNear(boxRef);
  return (
    <span
      ref={boxRef}
      className="absolute inset-0 block"
      style={{ background: clip.background }}
    >
      {near &&
        (clip.kind === "shader" ? (
          <ClipShader clip={clip} active={active} />
        ) : (
          <LiveClip id={clip.id} active={active} />
        ))}
    </span>
  );
}

/** One of the landing page's clips, by whatever means it plays best. */
export function LandingClip({ clip, active }: { clip: Clip } & Playing) {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);

  return clip.kind === "video" && !failed ? (
    <ClipVideo clip={clip} active={active} onFail={fail} />
  ) : (
    <DrawnClip clip={clip} active={active} />
  );
}
