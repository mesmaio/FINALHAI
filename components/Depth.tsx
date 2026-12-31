"use client";

import { useEffect, useRef } from "react";

/** Tickets, cards and photos lean towards the mouse. */
function depth(site: HTMLElement) {
  const mouse = matchMedia("screen and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
  const ends = new AbortController(), { signal } = ends;
  const moving = new Map<HTMLElement, number[]>();
  let over: HTMLElement | null = null, x = 0, y = 0, raf = 0, last = 0;
  const clear = (el: HTMLElement) => {
    el.classList.remove("tilting");
    for (const name of ["--x", "--y", "--lift"]) el.style.removeProperty(name);
    moving.delete(el);
  };
  const frame = (now: number) => {
    raf = 0;
    const t = (last ? now - last : 16) / 65, k = Math.exp(-t);
    last = now;
    for (const [el, at] of moving) {
      const goal = el === over ? [x, y, 1] : [0, 0, 0];
      let settled = true;
      // Two equal dampers give a critically damped spring, even on a long frame.
      for (let i = 0; i < 3; i++) {
        const d = at[i + 3] - goal[i];
        at[i] = goal[i] + (at[i] - goal[i] + t * d) * k;
        at[i + 3] = goal[i] + d * k;
        if (Math.abs(at[i] - goal[i]) + Math.abs(d) > .001) settled = false;
      }
      if (settled && el !== over) { clear(el); continue; }
      const [a, b, lift] = settled ? goal : at;
      el.style.setProperty("--x", a.toFixed(4));
      el.style.setProperty("--y", b.toFixed(4));
      el.style.setProperty("--lift", lift.toFixed(4));
      el.classList.add("tilting");
      if (!settled) raf ||= requestAnimationFrame(frame);
    }
    if (!raf) last = 0;
  };
  const leave = () => { if (over) { over = null; raf ||= requestAnimationFrame(frame); } };
  const stop = () => {
    cancelAnimationFrame(raf); raf = last = 0; over = null;
    for (const el of moving.keys()) clear(el);
  };
  // offsetLeft and offsetTop stay put when a corner lifts past the pointer.
  const inside = (el: HTMLElement, e: PointerEvent) => {
    const parent = el.offsetParent;
    if (!parent) return false;
    const box = parent.getBoundingClientRect();
    x = 2 * (e.clientX - box.left - parent.clientLeft - el.offsetLeft) / el.offsetWidth - 1;
    y = 2 * (e.clientY - box.top - parent.clientTop - el.offsetTop) / el.offsetHeight - 1;
    return Math.max(Math.abs(x), Math.abs(y)) <= 1;
  };
  site.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !mouse.matches) return;
    if (!over || !inside(over, e)) {
      const el = (e.target as Element).closest<HTMLElement>(".pass,.card,.feature .card-top,.people li,.gallery figure");
      if (!el || !inside(el, e)) return leave();
      over = el;
      if (!moving.has(el)) moving.set(el, [0, 0, 0, 0, 0, 0]);
    }
    raf ||= requestAnimationFrame(frame);
  }, { signal });
  site.addEventListener("pointerleave", leave, { signal });
  site.addEventListener("keydown", stop, { signal });
  window.addEventListener("scroll", leave, { signal, passive: true });
  window.addEventListener("resize", leave, { signal });
  window.addEventListener("blur", stop, { signal });
  mouse.addEventListener("change", stop, { signal });
  return () => { ends.abort(); stop(); };
}

/** Put this once in each shell. */
export function Depth() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => depth(marker.current!.closest<HTMLElement>(".site")!), []);
  return <span ref={marker} hidden />;
}
