import type { CSSProperties } from "react";
import type { Speaker } from "@/lib/speakers-data";

/** Frames the face inside the round portrait. */
export function getPortraitVars(speaker: Speaker): CSSProperties {
  return {
    objectPosition: speaker.objectPosition ?? "50% 25%",
    "--base-scale": speaker.baseScale ?? 1,
    "--origin": speaker.origin ?? "50% 50%",
  } as CSSProperties;
}

/** "Name, role, company", without the parts that are not known yet. */
export function speakerLabel(speaker: Speaker): string {
  return [speaker.name, speaker.role, speaker.org].filter(Boolean).join(", ");
}
