import { previewManifest } from "@/registry/__manifest__";
import { LANDING_SCENES } from "../../../scenes";

export function previewOf(name: string) {
  return LANDING_SCENES[name]?.preview ?? previewManifest[name];
}

/** A clip's own length, in 30 fps frames. */
export function nativeDuration(name: string) {
  return previewOf(name)?.durationInFrames ?? 90;
}
