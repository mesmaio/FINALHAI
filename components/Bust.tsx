"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { follow, motion } from "./motion";

let sheet: Promise<Uint8ClampedArray> | undefined;
async function dots() {
  const image = new window.Image();
  image.src = "/assets/3d/bust.png";
  await image.decode();
  const strip = document.createElement("canvas");
  strip.width = 40; strip.height = 1250;
  const g = strip.getContext("2d")!;
  g.drawImage(image, 0, 0);
  return g.getImageData(0, 0, 40, 1250).data;
}

export function Bust({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, portrait = canvas.parentElement!, g = canvas.getContext("2d");
    if (!g) return;
    const allowed = matchMedia(motion), ends = new AbortController();
    let run: AbortController | undefined, shown = -1;
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      eye.disconnect();
      (sheet ??= dots()).then((pixels) => {
        if (ends.signal.aborted) return;
        g.fillStyle = "#fff";
        g.globalAlpha = .86;
        const draw = (at: number) => {
          if (at === shown) return;
          const frame = Math.floor(at), f = at - frame;
          g.clearRect(0, 0, 720, 900);
          for (let i = 0; i < 2000; i++) {
            const p = (frame * 2000 + i) * 4;
            const size = (pixels[p] * (1 - f) + (pixels[p + 8000] || 0) * f) * 12 / 255;
            if (size) g.fillRect((i % 40) * 18 + 9 - size / 2, Math.floor(i / 40) * 18 + 9 - size / 2, size, size);
          }
          if (shown < 0) portrait.classList.add("ready");
          shown = at;
        };
        const change = () => {
          run?.abort();
          if (!allowed.matches) return draw(12);
          run = new AbortController();
          follow(portrait, "bust", draw, run.signal, 52 + index * 8);
        };
        allowed.addEventListener("change", change, { signal: ends.signal });
        change();
      }).catch(() => { sheet = undefined; });
    }, { rootMargin: "500px 0px" });
    eye.observe(portrait);
    return () => { eye.disconnect(); ends.abort(); run?.abort(); };
  }, [index]);
  return (
    <div className="portrait">
      <Image src="/assets/img/speaker-placeholder.svg" alt="" width={720} height={900} />
      <canvas ref={ref} aria-hidden="true" width={720} height={900} />
    </div>
  );
}
