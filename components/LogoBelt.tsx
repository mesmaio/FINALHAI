"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { PARTNERS } from "@/lib/taksh-data";

/** One row, moving left to right one logo at a time, with a rest between moves. */
export function LogoBelt() {
  const beltRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const REST = 2200, MOVE = 700;
    const belt = beltRef.current!, row = belt.firstElementChild!;
    const ends = new AbortController();
    let hold = false, shown = false;
    const motion = () => belt.classList.toggle("moving", !calm.matches);
    motion();
    calm.addEventListener("change", motion, { signal: ends.signal });
    belt.addEventListener("pointerenter", (e) => { hold = e.pointerType === "mouse"; }, { signal: ends.signal });
    belt.addEventListener("pointerleave", () => { hold = false; }, { signal: ends.signal });
    const observer = new IntersectionObserver(([e]) => { shown = e.isIntersecting; });
    observer.observe(belt);
    const timer = setInterval(() => {
      if (calm.matches || hold || !shown || document.hidden) return;
      const [first, second] = row.children as HTMLCollectionOf<HTMLElement>;
      const step = second.offsetLeft - first.offsetLeft;
      row.prepend(row.lastElementChild!);
      row.animate([{ transform: `translateX(${-step}px)` }, { transform: "none" }], { duration: MOVE, easing: "cubic-bezier(.65,0,.35,1)" });
    }, REST + MOVE);
    return () => {
      ends.abort();
      belt.classList.remove("moving");
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="belt" ref={beltRef}>
      <ul className="logos">
        {PARTNERS.map(({ name, logo, width, height }) => (
          <li key={name}>
            <Image className={width > 500 ? "wide" : undefined} src={logo} alt={name} width={width} height={height} loading="eager" />
          </li>
        ))}
      </ul>
    </div>
  );
}
