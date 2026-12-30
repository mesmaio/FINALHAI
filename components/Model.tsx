"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { follow, motion } from "./motion";

async function frames(url: string, count: number, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error();
  const file = await response.blob(), header = 4 * (count + 1);
  const table = new DataView(await file.slice(0, header).arrayBuffer());
  if (table.getUint32(0, true) !== count) throw Error();
  let end = header;
  return Array.from({ length: count }, (_, i) => {
    const start = end;
    end += table.getUint32(4 * (i + 1), true);
    if (end === start || end > file.size) throw Error();
    return file.slice(start, end, "image/avif");
  });
}

function player(canvas: HTMLCanvasElement) {
  const box = canvas.parentElement!;
  const allowed = matchMedia(motion + " and (width > 1000px)");
  let run: AbortController | undefined, near = false;
  const stop = () => { run?.abort(); run = undefined; };
  const fail = () => { stop(); box.classList.add("still"); };
  const start = async () => {
    if (!allowed.matches) return stop();
    if (!near || run || document.hidden || !box.offsetWidth || box.classList.contains("still")) return;
    const g = canvas.getContext("2d");
    if (!g || !window.createImageBitmap) return fail();
    run = new AbortController();
    const { signal } = run;
    const url = `/assets/3d/mark-${box.clientWidth * devicePixelRatio <= 320 ? 320 : 640}.bin`;
    try {
      const files = await frames(url, 41, signal);
      if (signal.aborted) return;
      const cache = new Map<number, ImageBitmap>(), pending = new Set<number>();
      let wanted = -1, shown = -1, direction = 1;
      signal.addEventListener("abort", () => {
        cache.forEach((image) => image.close());
        canvas.width = 0;
        box.classList.remove("ready");
      });
      // Bound both the decoded window and outstanding decodes, even during a fast fling.
      const paint = () => {
        if (signal.aborted) return;
        const image = cache.get(wanted);
        if (image && shown !== wanted) {
          if (!canvas.width) {
            canvas.width = image.width; canvas.height = image.height;
            g.globalCompositeOperation = "copy";
          }
          g.drawImage(image, 0, 0);
          if (shown < 0) box.classList.add("ready");
          shown = wanted;
        }
        for (const [i, bitmap] of cache) {
          if (Math.abs(i - wanted) > 2) { bitmap.close(); cache.delete(i); }
        }
        for (const step of [0, 1, -1, 2, -2]) {
          if (pending.size >= 2) break;
          const i = wanted + step * direction;
          if (!files[i] || cache.has(i) || pending.has(i)) continue;
          pending.add(i);
          createImageBitmap(files[i]).then((bitmap) => {
            if (signal.aborted) return bitmap.close();
            pending.delete(i);
            cache.set(i, bitmap);
            paint();
          }).catch(() => { if (!signal.aborted) fail(); });
        }
      };
      follow(box, "turn", (frame) => {
        const i = Math.round(frame);
        if (i === wanted) return;
        direction = i > wanted ? 1 : -1;
        wanted = i;
        paint();
      }, signal);
    } catch { if (!signal.aborted) fail(); }
  };
  const eye = new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (!box.offsetWidth) stop();
    else start();
  }, { rootMargin: `${innerHeight}px 0px` });
  eye.observe(box);
  window.addEventListener("taksh-sky", start);
  allowed.addEventListener("change", start);
  document.addEventListener("visibilitychange", start);
  return () => {
    stop(); eye.disconnect();
    window.removeEventListener("taksh-sky", start);
    allowed.removeEventListener("change", start);
    document.removeEventListener("visibilitychange", start);
  };
}

/** The TAKSH mark in 3D. It turns with the mouse. */
export function Model() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => player(canvas.current!), []);
  return (
    <div className="model seal" aria-hidden="true">
      <Image src="/assets/3d/mark.webp" width={800} height={712} alt="" aria-hidden="true" unoptimized />
      <canvas ref={canvas} width={0} height={0} />
    </div>
  );
}
