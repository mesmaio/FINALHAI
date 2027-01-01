/* The site's clock. It loads in the page head (app/layout.tsx), so the first paint already has the colours of the hour. The page lives through one real day: this file knows when the sun rises and sets in Pune on
   today's date, and blends every section's colours for the exact minute. Nothing switches: Light at midday, Mix around
   sunrise and sunset, and the dark-to-light run at night are the three points it passes through.
   sky.js paints the sky and Takshashila for the same minute.
   To look at any hour, add ?time=17:40 to a link (or ?theme=dawn, day, evening or night). */
(() => {
  const { sin, cos, asin, acos, PI, min, max, floor, abs, cbrt } = Math, RAD = PI / 180;
  document.documentElement.classList.add("js");
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---- Sunrise, noon and sunset in Pune (18.52 N, 73.86 E), in hours. The morning is the real one. The evening keeps to
     the clock on every date: golden hour from 5:00 to 6:30 pm, then the sunset, and the sun is gone at 7:00 pm. So at(h)
     says how late it is for the sun when the clock says h, and everything about the light asks that ---- */
  const LAT = 18.52 * RAD;
  /* A smooth line through these points that never turns back; outside them the clock is the sun's own */
  const smooth = (X, Y) => {
    const n = X.length - 1, d = X.slice(1).map((x, i) => (Y[i + 1] - Y[i]) / (x - X[i])), m = X.map((_, i) => i % n ? 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) : 1);
    return (x) => {
      if (x <= X[0] || x >= X[n]) return x; let i = 0; while (X[i + 1] < x) i++; const w = X[i + 1] - X[i], t = (x - X[i]) / w, u = 1 - t;
      return Y[i] * u * u * (1 + 2 * t) + Y[i + 1] * t * t * (3 - 2 * t) + w * t * u * (m[i] * u - m[i + 1] * t);
    };
  };
  const sunDay = (date) => {
    const n = floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5);
    const b = 2 * PI * (n - 81) / 364.6, eot = 9.87 * sin(2 * b) - 7.53 * cos(b) - 1.5 * sin(b);
    const dec = -23.44 * RAD * cos(2 * PI * (n + 10) / 365.24), noon = 12 + 5.5 - 73.86 / 15 - eot / 60;
    const half = acos((sin(-0.833 * RAD) - sin(LAT) * sin(dec)) / (cos(LAT) * cos(dec))) / RAD / 15;
    const set = noon + half, low = (deg) => set - asin(deg / 62) / PI * 2 * half; // when the sun in the picture is this low (sky.js has it at 62 degrees at noon)
    const at = smooth([noon, 17, 17.5, 18, 18.5, 19, 19.75, 23], [noon, low(9.5), low(6.5), low(4.4), low(2.6), set, set + 0.65, 23]);
    const high = (h) => asin(sin(LAT) * sin(dec) + cos(LAT) * cos(dec) * cos((h - noon) * 15 * RAD)) / RAD + 0.833;
    return { noon, rise: noon - half, set, at, alt: (h) => high(at(h)) };
  };
  const day = sunDay(new Date());

  /* ---- Colours, mixed the way the eye sees them (oklab) ---- */
  const lin = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const hex = (c) => "#" + c.map((v) => Math.round(255 * clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("");
  const lab = ([r, g, b]) => { const l = cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  const unlab = ([L, a, b]) => { const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3; return [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2685 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s]; };
  const blend = (a, b, t) => { if (t <= 0 || a === b) return a; if (t >= 1) return b; const p = lab(lin(a)), q = lab(lin(b)); return hex(unlab(p.map((v, i) => mix(v, q[i], t)))); };
  const lum = (c) => { const [r, g, b] = lin(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { a = lum(a) + 0.05; b = lum(b) + 0.05; return max(a, b) / min(a, b); };
  /* Push a text colour towards white or midnight until it reads on every one of these backgrounds */
  const reads = (c, backs, need, tone) => { const end = tone ? "#050a1e" : "#ffffff"; for (let t = 0; t <= 1; t += 0.05) { const x = blend(c, end, t); if (backs.every((b) => contrast(x, b) >= need)) return x; } return end; };

  /* ---- Each section in the three looks. [from, to, title, text, line, coloured word] ---- */
  const PAPER = ["#e7eff6", "#e7eff6", "#1b2a5a", "#475785", "#b3c7de", "#963541"], BRIGHT = ["#f6f9fc", "#f6f9fc", "#1b2a5a", "#475785", "#b3c7de", "#963541"];
  const INK = ["#0a1230", "#0a1230", "#ffffff", "#adc0dc", "#30437f", "#9dc2e4"], SUN = ["#263b7a", "#263b7a", "#ffffff", "#ffffff", "#9dc2e4", "#d6e5f2"];
  const night = (from, to, dim, acc) => [from, to, "#ffffff", dim, "", acc], dawn = (from, to) => [from, to, "#0a1230", "#16224f", "", "#7a2832"];
  const PARTS = {
    "#manifesto": [PAPER, PAPER, night("#172554", "#20316b", "#c3d5ea", "#9dc2e4")],
    "#partners": [PAPER, PAPER, night("#20316b", "#233876", "#c3d5ea", "#9dc2e4")],
    "#past-speakers": [PAPER, PAPER, night("#233876", "#2c4890", "#d6e5f2", "#9dc2e4")],
    ".pass-wrap": [PAPER, PAPER, night("#2c4890", "#30509b", "#d6e5f2", "#9dc2e4")],
    "#events": [BRIGHT, INK, night("#30509b", "#3c61ad", "#eef4fa", "#d6e5f2")],
    "#agenda": [BRIGHT, INK, night("#3c61ad", "#486fb9", "#ffffff", "#d6e5f2")],
    ".campus": [BRIGHT, INK, night("#486fb9", "#668dca", "#ffffff", "#d6e5f2")],
    "#speakers": [PAPER, PAPER, dawn("#668dca", "#779ed2")],
    ".cta": [SUN, SUN, dawn("#779ed2", "#8cb2dc")],
    "#faq": [PAPER, PAPER, dawn("#8cb2dc", "#98bde2")],
    ".footer": [PAPER, PAPER, dawn("#98bde2", "#f2f7fc")], // pale, so the three logos read clearly without being recoloured
  };
  /* Inner pages: their light and dark sections. At night they stay dark blue, and the last one runs a little lighter
     and breaks up into the light footer */
  const DEEP = night("#172554", "#172554", "#d6e5f2", "#9dc2e4"), LAST = night("#172554", "#20316b", "#d6e5f2", "#9dc2e4");
  const PAGE = {
    ".page>.section.paper": [PAPER, PAPER, DEEP],
    ".page>.section.ink": [BRIGHT, INK, DEEP],
    ".page>.section.paper:last-of-type": [PAPER, PAPER, LAST],
    ".page>.section.ink:last-of-type": [BRIGHT, INK, LAST],
  };
  const HOLD = { ".campus": 0.25 }, tone = (c) => lum(c) > 0.2;
  /* From light to dark a section goes through blue, not grey, and passes the middle, where nothing reads well, in about two minutes */
  const HALF = "#5f84c6", across = (a, b, w) => tone(a) === tone(b) ? blend(a, b, w) : w < 0.5 ? blend(a, HALF, w * 2) : blend(HALF, b, w * 2 - 1);
  const cross = {};
  const quick = (id, a, b, w) => {
    if (tone(a[0]) === tone(b[0]) || w <= 0 || w >= 1) return w;
    const c = cross[a[0] + b[0]] ||= (() => { const at = (l) => { let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if ((lum(across(a[0], b[0], m)) > l) === (lum(a[0]) > lum(b[0]))) lo = m; else hi = m; } return lo; }; return [at(tone(a[0]) ? 0.34 : 0.12), at(tone(a[0]) ? 0.12 : 0.34)]; })();
    const mid = (c[0] + c[1]) / 2, D = 0.025; return w < mid - D ? c[0] * w / (mid - D) : w > mid + D ? mix(c[1], 1, (w - mid - D) / (1 - mid - D)) : mix(c[0], c[1], (w - mid + D) / (2 * D));
  };
  const part = (id, toMix, toDark) => {
    const looks = PARTS[id] || PAGE[id], a = toDark > 0 ? looks[1] : looks[0], b = toDark > 0 ? looks[2] : looks[1], w = a === b ? 0 : quick(id, a, b, toDark > 0 ? toDark : toMix);
    const from = across(a[0], b[0], w), to = across(a[1], b[1], w), bg = blend(from, to, 0.5), light = tone(from);
    const pick = (i) => tone(a[0]) === tone(b[0]) ? blend(a[i], b[i], w) : light === tone(a[0]) ? a[i] : b[i], backs = id === ".campus" ? [from] : [from, to];
    let fg = pick(2), dim = pick(3), acc = pick(5); if (w > 0 && w < 1) { fg = reads(fg, backs, 4.6, light); dim = reads(dim, backs, 4.6, light); acc = reads(acc, backs, 3.05, light); }
    const soft = light ? "rgb(10 18 48/.3)" : "rgb(255 255 255/.26)", line = a[4] && (w === 0 || !b[4]) && w < 0.02 ? a[4] : b[4] && w > 0.98 ? b[4] : soft;
    const panel = light ? w === 0 || (w === 1 && b[4]) ? "#d6e5f2" : "rgb(10 18 48/.07)" : w === 1 && b === INK || w === 0 && a === INK ? "#16224f" : "rgb(255 255 255/.07)";
    return { from, to, bg, hold: (HOLD[id] || 0) * toDark, fg, dim, line, panel, acc, light };
  };

  /* ---- The sky's own colours until sky.js has worked them out: [hours from sunrise or sunset, top, lower] ---- */
  const TABLE = /*sky*/[[[-6,"#09173a","#1b2f51"],[-4,"#091739","#1b2e50"],[-2.2,"#091738","#1b2e4f"],[-1.4,"#091738","#1b2e4f"],[-1.1,"#091738","#1b2e4e"],[-0.9,"#071330","#162644"],[-0.75,"#050b21","#151a31"],[-0.6,"#040d2a","#2d2844"],[-0.45,"#0c1333","#4f3c4e"],[-0.3,"#192855","#6c596c"],[-0.15,"#2f3457","#7e6768"],[0,"#343759","#7b6c6a"],[0.15,"#243559","#656b6d"],[0.3,"#17345e","#576975"],[0.5,"#0e3465","#4e687e"],[0.75,"#0a3367","#456482"],[1,"#0d3163","#3f5f82"],[1.5,"#103368","#42678d"],[2.2,"#15427f","#4f79a2"],[3.2,"#1c5091","#5b89b1"],[5.6,"#1f5495","#5d8bb4"]],[[-5.6,"#1f5495","#5d8bb4"],[-3.2,"#1c5091","#5b89b1"],[-2.2,"#15427f","#4f79a2"],[-1.5,"#103368","#42678d"],[-1,"#0d3163","#3f5f82"],[-0.75,"#0a3367","#456482"],[-0.5,"#0e3465","#4e687e"],[-0.3,"#17345e","#576975"],[-0.15,"#243559","#656b6d"],[0,"#343759","#7b6c6a"],[0.15,"#2f3457","#7e6768"],[0.3,"#192855","#6c596c"],[0.45,"#0c1333","#4f3c4e"],[0.6,"#040d2a","#2d2844"],[0.75,"#050b21","#151a31"],[0.9,"#071330","#162644"],[1.1,"#091738","#1b2e4e"],[1.4,"#091738","#1b2e4f"],[2.2,"#091738","#1b2e4f"],[4,"#091739","#1b2e50"],[7,"#09173a","#1b2f51"]]]/*sky*/;
  const early = (h) => {
    h = day.at(h);
    const side = abs(h - day.rise) < abs(h - day.set) || h < 3 ? 0 : 1, x = side ? h - day.set : day.rise - h > 12 ? h + 24 - day.rise : h - day.rise, list = TABLE[side]; if (!list) return ["#0e2a63", "#2f5f9e"];
    let i = 0; while (i < list.length - 2 && list[i + 1][0] < x) i++; const t = clamp((x - list[i][0]) / (list[i + 1][0] - list[i][0])); return [1, 2].map((k) => blend(list[i][k], list[i + 1][k], t));
  };

  /* ---- The lotus vine behind the home page: [hour, line on light sections, its strength, line on dark ones, its strength].
     Moonlit blue, rose at dawn, sandstone by day, orange and gold in the evening ---- */
  const VINE = [[0, "#0d1c4a", .2, "#cbdaf3", .26], [5, "#0d1c4a", .2, "#cbdaf3", .26], [6.6, "#c4626d", .3, "#f6b7a6", .3], [8.6, "#b8743c", .3, "#f3dfc3", .28], [16.3, "#b8743c", .3, "#f3dfc3", .28], [17.6, "#d0651f", .32, "#f7ae5c", .34], [18.6, "#c4552f", .32, "#f39a63", .32], [19.8, "#0d1c4a", .2, "#cbdaf3", .26], [24, "#0d1c4a", .2, "#cbdaf3", .26]];
  const line = (h, dark) => { let i = 0; while (i < VINE.length - 2 && VINE[i + 1][0] <= h) i++; const a = VINE[i], b = VINE[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), k = dark ? 3 : 1; return [blend(a[k], b[k], t), mix(a[k + 1], b[k + 1], t)]; };
  const over = (back, c, q) => "#" + [1, 3, 5].map((i) => Math.round(mix(parseInt(back.slice(i, i + 2), 16), parseInt(c.slice(i, i + 2), 16), q)).toString(16).padStart(2, "0")).join("");
  /* The vine gives way to the words: it gets fainter until small text right on top of a line still reads */
  const faint = ([c, q], backs, word) => { while (q > 0.06 && !backs.every((b) => contrast(word, over(b, c, q)) >= min(4.5, contrast(word, b) * 0.93))) q -= 0.02; return [c, q]; };
  const vine = (h, backs, word, sky) => {
    const dark = sky || lum(backs[0]) < 0.3, one = faint(line(h, dark), backs, word); if (sky || one[1] >= 0.16) return one;
    /* No room on that side: take light lines on a light section, or dark ones on a dark section. They help the words */
    const [c, q] = line(h, !dark), two = faint(dark ? [c, q] : [blend(c, "#ffffff", 0.38), q * 1.45], backs, word); return two[1] > one[1] ? two : one;
  };
  const art = ([c, q]) => `--art:${c};--much:${q.toFixed(3)}`;

  /* ---- Set the whole page to one moment ---- */
  const sheet = document.head.appendChild(document.createElement("style")), FIRST = Object.keys(PARTS);
  const real = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 36e5; };
  const wrap = (h) => ((h % 24) + 24) % 24, watchers = [];
  const now = { hour: 0, parts: {}, top: "#0e2a63" };
  let shift = 0, keep = -1;
  const period = (h) => h >= day.rise - 1 && h < day.rise + 1 ? "dawn" : h >= day.rise + 1 && h < 17 ? "day" : h >= 17 && h < 19.7 ? "evening" : "night";
  const NAMED = { dawn: day.rise + 0.2, day: 11, evening: 18, night: 23 };

  const show = (h) => {
    h = wrap(h); const alt = day.alt(h), toMix = h > day.noon ? step(16.75, 18, h) : 1 - step(4, 16, alt), toDark = step(-1, -7.5, alt);
    now.hour = h; now.alt = alt; now.period = period(h); now.night = toDark;
    [now.top, now.low] = now.sky ? now.sky(h) : early(h);
    for (const id in { ...PARTS, ...PAGE }) now.parts[id] = part(id, toMix, toDark);
    /* "Shaping Tomorrow" stands under the same sky as the first screen, with the same white words */
    now.parts[".cta"] = { from: now.top, to: now.top, bg: now.top, hold: 0, fg: "#ffffff", dim: "#ffffff", line: "rgb(255 255 255/.26)", panel: "rgb(255 255 255/.07)", acc: blend("#d6e5f2", "#9dc2e4", toDark), light: false };
    const p = now.parts, k = 1 - step(0.6, 1, toDark), old = k !== keep && keep >= 0 && scrollY > 200 ? [...document.querySelectorAll("main>section,.footer")].find((s) => s.getBoundingClientRect().bottom > innerHeight * 0.4) : null, was = old?.getBoundingClientRect().top;
    const belt = p["#partners"].light && lum(p["#partners"].from) > 0.82 ? "transparent" : blend(p["#partners"].from, "#ffffff", 1 - step(0.45, 0.82, lum(p["#partners"].from)));
    let css = `html:root{--top:${now.top};--low:${now.low};--floor:${blend("#1b2a5a", "#172554", toDark)};--pop:${blend("#d6e5f2", "#9dc2e4", toDark)};--k:${k.toFixed(3)};--belt:${belt};--third:${blend("#9dc2e4", "#f6f9fc", toDark)}}.site :is(.hero,.monument){--next:${p["#manifesto"].from}}.site{--glow:${line(h, false)[0]}}.site .hero{${art(vine(h, [now.top], "#ffffff", true))}}.site .intro{--next:${p[".page>.section.paper"].from}}.site .on-dusk{--next:${p[".page>.section.ink"].from}}`;
    Object.keys(p).forEach((id) => { const s = p[id], n = FIRST.indexOf(id), next = (n >= 0 && FIRST[n + 1]) || ".footer"; css += `.site ${id}{--from:${s.from};--to:${s.to};--hold:${(s.hold * 100).toFixed(1)}%;--bg:${s.bg};--fg:${s.fg};--dim:${s.dim};--line:${s.line};--panel:${s.panel};--acc:${s.acc};--next:${p[next].from};${art(id === "#past-speakers" ? vine(h, ["#050505"], "#96969c", true) : vine(h, [s.from, s.to], s.dim, id === ".cta"))}${id === ".cta" && s.light ? ";--btn:var(--berry);--btn-fg:#fff" : ""}}`; });
    sheet.textContent = css; keep = k;
    document.querySelectorAll("meta[name=theme-color]").forEach((m) => { m.content = now.top; }); // Next.js can replace it, so look again each time
    if (old) { const d = old.getBoundingClientRect().top - was; if (abs(d) > 0.5) scrollBy({ top: d, behavior: "instant" }); }
    [...watchers].forEach((f) => f(now));
  };

  const asked = new URLSearchParams(location.search), clock = /^(\d{1,2})(?:[:.](\d{2}))?$/.exec(asked.get("time") || ""), name = { dark: "night", light: "day", mix: "dawn" }[asked.get("theme")] || asked.get("theme");
  if (clock) shift = +clock[1] + (clock[2] || 0) / 60 - real(); else if (name in NAMED) shift = NAMED[name] - real();
  const tick = () => { if (!document.hidden) show(real() + shift); };
  window.taksh = Object.assign(now, { day, sunDay, show, tick, watch: (f) => { watchers.push(f); return () => { watchers.splice(watchers.indexOf(f), 1); }; }, blend, lum, contrast, reads });
  show(real() + shift);
  setInterval(tick, 5000); document.addEventListener("visibilitychange", tick);
})();
