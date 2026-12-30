"use client";

import { useEffect, useRef } from "react";
import { startHero } from "./start-hero";

/** Put this in the same shell as the hero. */
export function HeroEffects() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => startHero(marker.current!.closest(".site")!), []);
  return <span ref={marker} hidden />;
}
