"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "./motion";
import { BAYER } from "@/components/dots";

const COVER = 250;
const OPEN = 300;

type Layer = { color: string; late: number };

/** Group equal start times so a whole band of tiles shares one angle and one shade. */
function play(canvas: HTMLCanvasElement, x0: number, y0: number, ms: number, layers: Layer[], open: boolean) {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  const tile = w < 700 ? 14 : 20, side = Math.round(tile * dpr);
  if (!open || canvas.width !== Math.ceil(w * dpr) || canvas.height !== Math.ceil(h * dpr)) {
    canvas.width = Math.ceil(w * dpr);
    canvas.height = Math.ceil(h * dpr);
  }
  const g = canvas.getContext("2d")!;
  if (open) { g.fillStyle = layers[0].color; g.fillRect(0, 0, canvas.width, canvas.height); }
  const far = Math.hypot(Math.max(x0, w - x0), Math.max(y0, h - y0));
  const bands = Array.from({ length: 701 }, () => [] as number[]);
  for (let y = 0; y < canvas.height; y += side)
    for (let x = 0; x < canvas.width; x += side) {
      const i = x / side, j = y / side;
      const r = Math.hypot((i + .5) * tile - x0, (j + .5) * tile - y0) / far;
      const wait = r * .5 + BAYER[(j % 8) * 8 + (i % 8)] * .2;
      bands[Math.min(700, Math.round(wait * 1000))].push(x, y);
    }
  const paints = layers.map(({ color, late }) => {
    const rgb = parseInt(color.trim().slice(1), 16);
    const shades = Array.from({ length: side + 1 }, (_, i) => {
      const light = 1 - .18 * Math.sqrt(1 - (i / side) ** 2);
      return `rgb(${[16, 8, 0].map((shift) => Math.round(((rgb >> shift) & 255) * light)).join(",")})`;
    });
    return { shades, late };
  });
  return new Promise<void>((done) => {
    let start = 0, previous = -1;
    const frame = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / ms);
      for (const { shades, late } of paints) {
        let lastSize = -1;
        for (let i = 0; i < bands.length; i++) {
          const wait = i / 1000;
          // Once flat (or gone), leave the pixels alone for the rest of the wipe.
          if (t <= wait + late) break;
          if (previous >= wait + .3) continue;
          const grown = Math.min(1, Math.max(0, (t - wait - late) / (.3 - late)));
          const size = Math.round(side * Math.sin((open ? 1 - grown : grown) * Math.PI / 2));
          if (open && size === side) continue;
          const inset = Math.floor((side - size) / 2), cells = bands[i];
          if (lastSize !== size) { g.fillStyle = shades[size]; lastSize = size; }
          for (let j = 0; j < cells.length; j += 2) {
            const x = cells[j], y = cells[j + 1];
            if (open) g.clearRect(x, y, side, side);
            if (!size) continue;
            if ((x + y) / side % 2) g.fillRect(x + inset, y, size, side);
            else g.fillRect(x, y + inset, side, size);
          }
        }
      }
      previous = t;
      if (t < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });
}

/**
 * Between two pages: tiles spread from the clicked link and fill the screen, then open from the centre.
 * It stays covered while the next page loads.
 * Back and Forward, new tabs, links in the same page and the admin panel change at once.
 */
export function PageWipe() {
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [pending, go] = useTransition();
  const arrived = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!pending) arrived.current?.();
  }, [pending]);

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a");
      if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target || link.hasAttribute("download") || link.origin !== location.origin) return;
      if (link.pathname === location.pathname || [link.pathname, location.pathname].some((p) => p.startsWith("/admin"))) return;
      if (!matchMedia(motion).matches) return;
      e.preventDefault();
      const el = box.current!;
      if (el.dataset.state) return;

      const canvas = el.querySelector("canvas")!;
      const css = getComputedStyle(el);
      const ice = css.getPropertyValue("--ice"), berry = css.getPropertyValue("--berry");

      // A click from the keyboard has no position, so start from the link itself.
      const at = link.getBoundingClientRect();
      const x = e.detail ? e.clientX : at.x + at.width / 2, y = e.detail ? e.clientY : at.y + at.height / 2;
      el.dataset.state = "cover";
      await play(canvas, x, y, COVER, [{ color: ice, late: 0 }, { color: berry, late: 0.1 }], false);

      const here = new Promise<void>((done) => { arrived.current = done; });
      const href = link.pathname + link.search + link.hash;
      go(() => router.push(href));
      await here;
      arrived.current = null;

      el.dataset.state = "open";
      await play(canvas, innerWidth / 2, innerHeight / 2, OPEN, [{ color: berry, late: 0 }], true);
      delete el.dataset.state;
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div ref={box} className="wipe" aria-hidden="true">
      <canvas />
    </div>
  );
}
