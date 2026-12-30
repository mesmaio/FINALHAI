"use client";

import { useEffect, useRef } from "react";

/** The colours of one section at this minute. `from` and `to` are the ends of its background. */
export type Part = { from: string; to: string; hold: number; fg: string; light: boolean };

declare global {
  interface Window {
    /** The site's clock: public/time.js. It loads before the first paint. */
    taksh?: {
      parts: Record<string, Part>;
      /** Runs `f` each time the page moves on a few seconds. Returns a function that stops it. */
      watch: (f: () => void) => () => void;
      blend: (a: string, b: string, t: number) => string;
      lum: (color: string) => number;
      /** Puts the sky into a first screen: public/sky.js. Returns a function that takes it out again. */
      scene?: (box: HTMLElement) => () => void;
    };
  }
}

/** Takshashila in the light of this minute. Put it in a `.hero` that has a `.facts`: the sky stays calm behind those words. */
export function Sky({ label }: { label?: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let leave: (() => void) | undefined;
    const enter = () => {
      leave = window.taksh?.scene?.(box.current!);
    };
    enter();
    // sky.js is still on its way
    if (!leave) addEventListener("taksh-sky", enter, { once: true });
    return () => {
      removeEventListener("taksh-sky", enter);
      leave?.();
    };
  }, []);

  return (
    <>
      <script async src="/sky.js" />
      {/* sky.js does not wait for React, so that the picture comes early. React must leave what it finds in here alone. */}
      <div
        ref={box}
        className="scene"
        {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: "" }}
      />
    </>
  );
}
