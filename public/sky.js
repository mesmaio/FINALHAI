/* The sky over Takshashila. The scene is our own 3D model, rendered once for each place of the sun and moon
   (public/assets/taxila). This file works out where the sun really is over Pune at the visitor's time, how sunlight
   scatters in the air at that angle, and mixes the renders under that light. Nothing here jumps: it is one day.
   Two steps draw it. The light on the court is worked out every few seconds. Clouds, mist, water, flags, birds and
   lamps are drawn over it about 30 times a second, only while the picture is on the screen. */
(() => {
  const { sin, cos, PI, min, max, abs, exp, sqrt, pow, floor } = Math, RAD = PI / 180;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---- Air: Rayleigh, haze and ozone, with light that has bounced more than once ---- */
  const RG = 6360, RT = 6460, bR = [5.802e-3, 13.558e-3, 33.1e-3], bM = 5.2e-3, bMa = 5.9e-3, bO = [0.65e-3, 1.881e-3, 0.085e-3];
  const airAt = (h) => [exp(-h / 8), exp(-h / 1.2), max(0, 1 - abs(h - 25) / 15)];
  const ext = (a) => [0, 1, 2].map((i) => bR[i] * a[0] + bMa * a[1] + bO[i] * a[2]);
  const edge = (r, mu, R) => { const d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + sqrt(d); };
  const hits = (r, mu) => mu < 0 && r * r * (mu * mu - 1) + RG * RG >= 0;
  const TW = 128, TH = 32, trans = new Float32Array(TW * TH * 3);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const r = RG + 0.02 + (RT - RG - 0.04) * pow(j / (TH - 1), 2), u = i / (TW - 1) * 2 - 1, mu = u * abs(u);
    const o = (j * TW + i) * 3; if (hits(r, mu)) continue;
    const far = edge(r, mu, RT), n = 40, d = far / n, s = [0, 0, 0];
    for (let k = 0; k < n; k++) { const t = (k + 0.5) * d, h = sqrt(r * r + t * t + 2 * r * t * mu) - RG, e = ext(airAt(h)); for (let c = 0; c < 3; c++) s[c] += e[c] * d; }
    for (let c = 0; c < 3; c++) trans[o + c] = exp(-s[c]);
  }
  const T = (h, mu, out) => {
    const y = sqrt(clamp(h / 100)) * (TH - 1), x = (clamp(Math.sign(mu) * sqrt(abs(mu)), -1, 1) * 0.5 + 0.5) * (TW - 1);
    const i = min(TW - 2, floor(x)), j = min(TH - 2, floor(y)), f = x - i, g = y - j, o = (j * TW + i) * 3, q = o + TW * 3;
    for (let c = 0; c < 3; c++) out[c] = mix(mix(trans[o + c], trans[o + 3 + c], f), mix(trans[q + c], trans[q + 3 + c], f), g);
    return out;
  };
  const phR = (c) => 3 / (16 * PI) * (1 + c * c), phM = (c, g = 0.78) => 3 / (8 * PI) * (1 - g * g) * (1 + c * c) / ((2 + g * g) * pow(1 + g * g - 2 * g * c, 1.5));
  const t3 = [0, 0, 0];
  const MW = 32, MH = 8, multi = new Float32Array(MW * MH * 3);
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const h0 = 0.1 + 60 * pow(j / (MH - 1), 2), r = RG + h0, ms = i / (MW - 1) * 2 - 1, L = [0, 0, 0], F = [0, 0, 0], N = 6;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const mu = 1 - 2 * (a + 0.5) / N, ph = 2 * PI * (b + 0.5) / N, cs = mu * ms + sqrt(max(0, 1 - mu * mu)) * sqrt(max(0, 1 - ms * ms)) * cos(ph);
      const ground = hits(r, mu), far = ground ? edge(r, mu, RG) < 0 ? 0 : -r * mu - sqrt(max(0, r * r * (mu * mu - 1) + RG * RG)) : edge(r, mu, RT), n = 14, d = far / n, tr = [1, 1, 1];
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) * d, rr = sqrt(r * r + t * t + 2 * r * t * mu), h = rr - RG, air = airAt(h), e = ext(air), m2 = (r * ms + t * cs) / rr; T(h, m2, t3);
        for (let c = 0; c < 3; c++) { const s = bR[c] * air[0] + bM * air[1], q = exp(-e[c] * d), w = tr[c] * (1 - q) / max(1e-9, e[c]); L[c] += w * s * t3[c] / (4 * PI); F[c] += w * s; tr[c] *= q; }
      }
      if (ground) { const m2 = max(0, (r * ms + far * cs) / RG); T(0, m2, t3); for (let c = 0; c < 3; c++) L[c] += tr[c] * t3[c] * m2 * 0.25 / PI; }
    }
    for (let c = 0; c < 3; c++) multi[(j * MW + i) * 3 + c] = L[c] / (N * N) / (1 - min(0.92, F[c] / (N * N)));
  }
  const M = (h, ms, out) => { const y = sqrt(clamp((h - 0.1) / 60)) * (MH - 1), x = (ms * 0.5 + 0.5) * (MW - 1), i = min(MW - 2, floor(x)), j = min(MH - 2, floor(y)), f = x - i, g = y - j, o = (j * MW + i) * 3, q = o + MW * 3; for (let c = 0; c < 3; c++) out[c] = mix(mix(multi[o + c], multi[o + 3 + c], f), mix(multi[q + c], multi[q + 3 + c], f), g); return out; };
  /* Sky brightness in one direction, for a light at the given height (unit: light above the air = 1) */
  const EYE = 0.25, m3 = [0, 0, 0];
  const look = (mu, cosAz, ms, out) => {
    const r = RG + EYE, far = edge(r, mu, RT), cs = mu * ms + sqrt(1 - mu * mu) * sqrt(max(0, 1 - ms * ms)) * cosAz, R = phR(cs), P = phM(cs), n = 26, tr = [1, 1, 1]; out[0] = out[1] = out[2] = 0; let t0 = 0;
    for (let k = 1; k <= n; k++) {
      const t1 = far * pow(k / n, 2.2), d = t1 - t0, t = (t0 + t1) / 2, rr = sqrt(r * r + t * t + 2 * r * t * mu), h = rr - RG, air = airAt(h), e = ext(air), m2 = clamp((r * ms + t * cs) / rr, -1, 1); T(h, m2, t3); M(h, m2, m3); t0 = t1;
      for (let c = 0; c < 3; c++) { const sR = bR[c] * air[0], sM = bM * air[1], q = exp(-e[c] * d); out[c] += tr[c] * (1 - q) / max(1e-9, e[c]) * ((sR * R + sM * P) * t3[c] + (sR + sM) * m3[c]); tr[c] *= q; }
    }
    return out;
  };
  /* A small table of the whole sky: across = angle from the sun, up = height */
  const GW = 48, GH = 40, elev = (j) => 90 * pow(j / (GH - 1), 2) * RAD;
  const dome = (altDeg) => { const g = new Float32Array(GW * GH * 3), ms = sin(altDeg * RAD), o = [0, 0, 0]; for (let j = 0; j < GH; j++) { const mu = max(0.002, sin(elev(j))); for (let i = 0; i < GW; i++) { look(mu, cos(PI * pow(i / (GW - 1), 1.5)), ms, o); g.set(o, (j * GW + i) * 3); } } return g; };


  /* Skies are worked out once at set heights of the sun, then blended, so moving through a day stays light work */
  const KEYS = [-18, -15, -12.5, -10.5, -9, -7.5, -6, -4.5, -3, -2, -1, 0, 1, 2.5, 4, 6, 9, 13, 18, 25, 35, 48, 62], cache = {};
  const key = (i) => cache[i] ||= dome(KEYS[i]).map((v) => Math.log(max(v, 1e-12)));
  const skyAt = (alt) => { alt = clamp(alt, -18, 62); let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1] < alt) i++; const f = (alt - KEYS[i]) / (KEYS[i + 1] - KEYS[i]), a = key(i), b = key(i + 1); const w = step(1.5, -4, alt); return a.map((v, k) => { const c = k % 3, high = w * step(8, 17, floor(k / 3 / GW)); return exp(mix(v, b[k], f)) * (c === 0 ? 1 - 0.34 * high : c === 1 ? 1 + 0.16 * high : 1); }); };
  const texel = (g, el, az) => { const y = clamp(sqrt(max(0, el) / 90)) * (GH - 1), x = pow(abs(az) / 180, 1 / 1.5) * (GW - 1), i = min(GW - 2, floor(x)), j = min(GH - 2, floor(y)), f = x - i, h = y - j, o = (j * GW + i) * 3, q = o + GW * 3; return [0, 1, 2].map((c) => mix(mix(g[o + c], g[o + 3 + c], f), mix(g[q + c], g[q + 3 + c], f), h)); };
  const mean = (g) => { const s = [0, 0, 0]; let w = 0; for (let e = 4; e < 90; e += 9) for (let a = 7; a < 180; a += 24) { const k = sin(e * RAD) * cos(e * RAD), t = texel(g, e, a); w += k; for (let c = 0; c < 3; c++) s[c] += t[c] * k; } return s.map((v) => v / w); };
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

  /* ---- Where the sun and moon stand. We look north: the sun rises on the right, crosses behind us, so the front of
     the court is always lit, and sets on the left ---- */
  const P = (() => { const h = [-0.012, 0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.115, 0.13, 0.15, 0.17, 0.2, 0.235, 0.27, 0.31, 0.35, 0.4, 0.45, 0.5]; return [...h, ...h.slice(0, -1).reverse().map((v) => 1 - v)]; })();
  const Q = [0, 0.05, 0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88, 0.95, 1];
  const VIEWS = { wide: { f: 0.985, cx: 0, yh: 0.13, part: 0.40625, moon: [23, -19], high: 5.6 }, tall: { f: 1.7, cx: 0, yh: 0.24, part: 1.125, moon: [15, -17], high: 8.4 } };
  const path = (p) => { const h = (p - 0.5) * 168 * RAD, a = Math.atan2(sin(h), 0.3176 * cos(h) + 0.308) / RAD; return a > 0 ? a - 180 : 180 + a; };
  const aim = (az, alt) => [sin(az * RAD) * cos(alt * RAD), sin(alt * RAD), -cos(az * RAD) * cos(alt * RAD)];
  const pair = (list, v) => { v = clamp(v, list[0], list[list.length - 1]); let i = 0; while (i < list.length - 2 && list[i + 1] < v) i++; return [i, i + 1, (v - list[i]) / (list[i + 1] - list[i])]; };

  /* ---- All the light there is at one moment ---- */
  const MOON = 2.4e-6;
  const light = (day, hour, view) => {
    const v = VIEWS[view], h = ((hour % 24) + 24) % 24, len = day.set - day.rise, real = day.alt(h), up = h > day.rise && h < day.set;
    let p = (h - day.rise) / len; if (!up) p = h >= day.set ? 1 + (h - day.set) / len : h < day.rise - 6 ? 1 + (h + 24 - day.set) / len : p;
    const alt = up ? 62 * sin(PI * p) : max(-18, real), az = path(clamp(p, -0.03, 1.03)), side = p < 0.5 || p > 1.5 ? 1 : -1;
    const q = (h > 12 ? h - day.set : h + 24 - day.set) / (24 - len), night = q > 0 && q < 1, mAlt = night ? v.high * pow(sin(PI * q), 0.8) : 0, mAz = mix(v.moon[0], v.moon[1], clamp(q));
    const air = skyAt(alt), avg = mean(air), lift = mix(1, 1.6, step(14, 50, alt)), sky = air.map((x) => x * lift), sunG = [0, 0, 0], sunC = [0, 0, 0], moonT = [0, 0, 0], MC = [0.62, 0.78, 1.12];
    if (alt > -1) T(0.03, sin(max(alt, 0) * RAD), sunG); const s0 = step(-0.5, 0.6, alt); T(4.5, max(-0.04, sin(alt * RAD)), sunC); const c0 = step(-3.4, -0.6, alt);
    T(0.03, sin(max(mAlt, 15) * RAD), moonT);
    const mk = MOON * step(0, 1.8, mAlt) * 26, msky = skyAt(max(mAlt + 5, 9)).map((x) => x * 0.55), mavg = mean(msky).map((x) => x * 1.7);
    const glow = texel(sky, 5, 12).map((x, i) => max(0, x - avg[i]) * 0.34 * step(24, 7, alt)), east = side > 0;
    const Y = lum(sunG) * s0 / PI * 0.42 * step(-2, 26, alt) + lum(avg) + lum(glow) * 0.5 + lum(mavg) * mk + 1.5e-7;
    const expo = 0.143 * pow(Y / 0.12, 0.135) / Y * mix(1.2, 2.55, step(1, 20, alt)) * mix(1, 1.1, step(25, 55, alt)), E = (c, k = 1) => c.map((x) => x * expo * k);
    const lamp = step(3.5, -5, real) * 1.0, stars = step(-6.5, -14, real);
    return { view, v, hour: h, p, q, alt, real, az, glowAz: side * mix(56, abs(az), step(7, 26, alt)), up, east, mAlt, mAz, night, expo, lamp, stars, sky, msky, mk,
      sun: ((c) => { const y = lum(c), t = step(14, 1, alt); return c.map((x) => mix(x, y, 0.34 * t) * mix(1, 0.86, t)); })(E(sunG, s0 / PI)), cloud: ((c) => { const y = lum(c), t = step(12, 1, alt); return c.map((x) => mix(x, y, 0.28 * t) * mix(0.78, 0.60, t)); })(E(sunC, c0 / PI)), amb: avg.map((x, i) => (x + mavg[i] * mk * MC[i]) * expo * mix(1.7, 2.15, step(4, 24, alt)) + [0.0125, 0.0180, 0.0310][i] * step(0, -9, real)), glow: ((c) => { const y = lum(c); return c.map((x) => mix(x, y, 0.4)); })(E(glow, 1.05)),
      moon: moonT.map((x, i) => x * MC[i] * mk * expo / PI * 1.15), MC, haze: mix(660, 900, max(step(4, 30, alt), step(0.5, -5, alt) * 0.85)), halo: MC.map((x) => x * mk * expo * 0.09), disc: E(sunG, 26 * step(-0.6, 1.2, alt)), veil: 0.4 * step(0.8, 4.5, alt) };
  };

  /* The tone curve, here and in the shader: bright things roll off as they do on film */
  const curve = (x) => clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
  const CAP = 0.118;
  const vivid = (L) => mix(1.5, 1.08, max(0.64 * step(7, 22, L.alt), step(-6, -10, L.alt))); // a little more colour in the high sky, as film does; plain at night
  const topColour = (L) => { // the sky straight above the page: the menu bar and everything behind it
    const a = texel(L.sky, 40, L.up ? min(90, abs(L.glowAz)) : 56), b = texel(L.msky, 40, 40); let c = a.map((x, i) => curve((x + b[i] * L.mk * L.MC[i]) * L.expo + [0.0035, 0.0055, 0.0125][i] * step(0, -9, L.real)));
    const y = lum(c), k = y > 1e-6 ? pow(1 + pow(y / CAP, 4), -0.25) : 1, s = vivid(L); return c.map((x) => max(0, mix(y, x, s)) * k); };
  const lowColour = (L) => { const a = texel(L.sky, 9, L.up ? min(120, abs(L.glowAz)) : 56), b = texel(L.msky, 9, 40); return a.map((x, i) => curve((x + b[i] * L.mk * L.MC[i]) * L.expo * 0.8 + [0.0035, 0.0055, 0.0125][i] * step(0, -9, L.real))); };
  const css = (c) => "#" + c.map((x) => Math.round(255 * clamp(x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("");

  const srgb = (x) => clamp(x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1 / 2.4) - 0.055), step2 = (a, b, x) => clamp((x - a) / (b - a));
  /* The air low over the fields, far away: the colour of distance and mist */
  const farLight = (L) => { const a = texel(L.sky, 4, min(100, abs(L.glowAz))), b = texel(L.msky, 4, 40); return a.map((x, i) => (x + b[i] * L.mk * L.MC[i]) * L.expo * 0.74 + [0.0035, 0.0055, 0.0125][i] * step(0, -9, L.real)); };
  /* How much of a light comes from the right, the left, above, the front and the back */
  const sixWays = ([x, y, z]) => [max(0, x) ** 2, max(0, -x) ** 2, max(0, y) ** 2, max(0, z) ** 2, max(0, -z) ** 2];
  /* The great doors are lit from inside by day as well */
  const GLOW = 1.3;
  const START = { near: 0.34, far: 0.1 };
  /* Where the flags and the flames are in the picture: [across, up, size of a metre, turn in the round] */
  const SPOTS = /*spots*/{"wide":{"lamps":[[0.6662,0.0772,0.01372,0.13,1,0],[0.5894,0.0834,0.01372,0.35,0,1],[0.6997,0.144,0.01219,0.27,0,0],[0.7422,0.1443,0.01246,0.24,0,0],[0.7821,0.1446,0.01271,0.21,0,0],[0.7441,0.1842,0.01241,0.07,1,0],[0.7156,0.1804,0.01223,0.26,0,0],[0.7699,0.1811,0.01257,0.22,0,0],[0.8254,0.1834,0.0125,0.23,0,0],[0.8463,0.1809,0.01221,0.24,0,0],[0.8009,0.1839,0.01293,0.21,0,0],[0.6592,0.1354,0.01297,0.14,1,0],[0.6803,0.1497,0.01295,0.28,0,0],[0.92,0.1497,0.01229,0.3,0,0],[0.9116,0.1312,0.01205,0.29,0,0],[0.9836,0.1311,0.01095,0.35,0,0],[1.0255,0.1311,0.01115,0.38,0,0],[0.918,0.0775,0.01459,0.3,0,0],[0.4844,0.1549,0.01105,0.43,0,0],[0.4819,0.1765,0.01099,0.43,0,0],[0.488,0.1766,0.01102,0.43,0,0],[0.5005,0.177,0.0111,0.42,0,0],[0.4894,0.1774,0.0112,0.43,0,0],[0.5119,0.1765,0.011,0.41,0,0],[0.4846,0.1236,0.0117,0.43,0,0],[0.5206,0.124,0.01195,0.4,0,0],[0.5705,0.1365,0.01075,0.36,0,0],[0.3811,0.1226,0.01239,0.35,1,0],[0.3615,0.1214,0.01224,0.52,0,0],[0.4186,0.1214,0.01233,0.48,0,0],[0.2272,0.1096,0.0098,0.62,0,0],[0.2555,0.1092,0.00998,0.6,0,0],[0.2631,0.109,0.01008,0.6,0,1],[0.2814,0.1093,0.00995,0.42,1,0],[0.1506,0.1049,0.00759,0.68,0,0],[0.4442,0.1178,0.01394,0.46,0,1],[0.553,0.1178,0.01394,0.38,0,1],[0.6255,0.1178,0.01394,0.32,0,1],[0.7035,0.1178,0.01394,0.26,0,1],[0.8778,0.1178,0.01394,0.27,0,1],[0.3283,0.1055,0.01253,0.55,0,1],[0.3691,0.1049,0.01286,0.52,0,1],[0.6515,0.1307,0.0123,0.3,0,0],[0.7838,0.1308,0.01316,0.2,0,0],[0.0058,0.0804,0.01901,0.79,0,0],[0.1388,0.0804,0.01901,0.69,0,1],[0.2529,0.0804,0.01901,0.6,0,1],[0.7436,0.0465,0.01949,0.23,0,1],[0.9775,0.0465,0.01949,0.34,0,0],[1.0847,0.0465,0.01949,0.42,0,0],[0.646,0.0657,0.01521,0.31,0,0],[0.7311,0.0657,0.01521,0.24,0,1],[0.8133,0.0657,0.01521,0.22,0,1],[0.9258,0.0657,0.01521,0.3,0,0],[0.1193,0.0629,0.01586,0.7,0,0],[0.2541,0.0629,0.01586,0.6,0,0]],"flags":[]},"tall":{"lamps":[[0.3872,0.1424,0.02535,0.22,1,0],[0.2452,0.1538,0.02535,0.54,0,1],[0.4491,0.2659,0.02253,0.31,0,0],[0.5276,0.2665,0.02303,0.22,0,0],[0.6012,0.267,0.02349,0.26,0,0],[0.5311,0.3402,0.02292,0.06,1,0],[0.4784,0.3331,0.0226,0.28,0,0],[0.5787,0.3345,0.02322,0.23,0,0],[0.6813,0.3386,0.02309,0.34,0,0],[0.7199,0.3341,0.02256,0.39,0,0],[0.636,0.3397,0.0239,0.29,0,0],[0.3741,0.2501,0.02396,0.23,1,0],[0.4131,0.2764,0.02393,0.35,0,0],[0.8561,0.2763,0.02271,0.54,0,0],[0.8406,0.2422,0.02226,0.52,0,0],[0.9736,0.242,0.02023,0.67,0,0],[1.051,0.2421,0.02061,0.75,0,0],[0.8523,0.143,0.02696,0.53,0,0],[0.0511,0.2859,0.02041,0.75,0,0],[0.0465,0.3259,0.0203,0.75,0,0],[0.0579,0.3262,0.02037,0.74,0,0],[0.081,0.3268,0.02052,0.72,0,0],[0.0604,0.3276,0.0207,0.74,0,0],[0.102,0.326,0.02033,0.69,0,0],[0.0516,0.2281,0.02163,0.75,0,0],[0.1181,0.229,0.02209,0.68,0,0],[0.2102,0.2519,0.01987,0.57,0,0],[-0.0704,0.2241,0.02278,0.88,0,0],[-0.023,0.2174,0.02576,0.83,0,0],[0.1779,0.2174,0.02576,0.61,0,1],[0.3118,0.2174,0.02576,0.46,0,1],[0.4561,0.2174,0.02576,0.3,0,1],[0.778,0.2174,0.02576,0.45,0,1],[0.3599,0.2413,0.02273,0.41,0,0],[0.6043,0.2414,0.02431,0.26,0,0],[0.5302,0.0856,0.03602,0.22,0,1],[0.9624,0.0856,0.03602,0.65,0,0],[0.3498,0.1211,0.0281,0.42,0,0],[0.5071,0.1211,0.0281,0.25,0,1],[0.6588,0.1211,0.0281,0.32,0,1],[0.8668,0.1211,0.0281,0.55,0,0]],"flags":[]}}/*spots*/;

  /* ---- Drawing ---- */
  const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D tMask,tSky,tGlow,tS0,tS1,tM0,tM1,tDome,tNight,tMoon;
uniform vec2 size; uniform float f,cx,yh,part,sf,mf,veil,vivid,stars,haze,calm,ramp,cap,spin,ready,noon,deep;
uniform vec3 sunD,moonD,sun,amb,glow,moon,halo,disc,base,top; uniform float edge,soft,quiet;
vec3 dec(vec3 t){vec3 y=pow(t,vec3(2.2));return y/max(vec3(1.0)-y,vec3(.004));}
vec3 look(sampler2D t,vec3 d,vec3 s){float el=degrees(asin(clamp(d.y,0.,1.)));vec2 a=normalize(d.xz+1e-6),b=normalize(s.xz+1e-6);float az=acos(clamp(dot(a,b),-1.,1.))/3.14159265;vec2 q=vec2(pow(az,1./1.5)*47.,sqrt(el/90.)*39.);return texture(t,(q+.5)/vec2(48.,40.)).rgb;}
float h1(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 starry(vec3 d){float c=cos(spin),s=sin(spin);vec3 ax=normalize(vec3(.25,.55,-.8));vec3 r=d*c+cross(ax,d)*s+ax*dot(ax,d)*(1.-c);vec3 acc=vec3(0);
 for(int l=0;l<2;l++){float k=l==0?70.:150.;vec3 p=r*k,i=floor(p),q=fract(p)-.5;float h=h1(i+float(l)*31.);if(h>(l==0?.955:.93)){vec3 j=vec3(h1(i+3.),h1(i+5.),h1(i+7.))-.5;float dd=length(q-j*.6);float w=size.x>0.?k*1.05/(f*size.x):.01;float b=l==0?pow(h1(i+9.),5.)*2.2+.16:.13;acc+=b*smoothstep(w*1.25,w*.2,dd)*mix(vec3(1.,.86,.72),vec3(.78,.88,1.),h1(i+11.));}}return acc;}
void main(){
 vec2 g=vec2(uv.x,uv.y*size.y/size.x); vec3 d=normalize(vec3(g.x-.5+cx,g.y-yh,-f)); float el=max(d.y,.002); vec3 dd=normalize(vec3(d.x,el,d.z));
 vec3 sk=look(tDome,dd,sunD)+look(tNight,dd,moonD)+base; float below=g.y/part; bool in_=below<1.&&ready>0.; vec2 q=vec2(uv.x,1.-below),gx=dFdx(q),gy=dFdy(q);
 vec3 mk=in_?textureGrad(tMask,q,gx,gy).rgb:vec3(0,0,1); float al=smoothstep(.02,.98,mk.r);
 float as_=degrees(acos(clamp(dot(d,sunD),-1.,1.))),am=degrees(acos(clamp(dot(d,moonD),-1.,1.))); float px=57.3/(f*size.x);
 vec3 bg=sk; bg+=starry(d)*stars*smoothstep(.01,.16,d.y)*smoothstep(1.9,7.,am)*1.15;
 bg+=disc*smoothstep(.62+px,.62-px,as_);
 float mr=1.72,md=0.; if(am<mr+.2&&any(greaterThan(moon,vec3(0)))){vec3 ux=normalize(cross(vec3(0,1,0),moonD)),uy=cross(moonD,ux);vec2 m=vec2(dot(d,ux),dot(d,uy))/sin(radians(mr));float e=smoothstep(1.+px/mr,1.-px/mr,length(m));vec3 t=texture(tMoon,vec2(-m.x,-m.y)*.5+.5).rgb;t*=t;md=e*(1.-al); bg=mix(bg,sk*.5+t*vec3(.86,.93,1.)*1.05*clamp(dot(moon,vec3(30.)),0.,1.),e*clamp(dot(moon,vec3(60.)),0.,1.));}
 vec3 col=vec3(0);
 if(in_){ vec3 S=mix(dec(textureGrad(tS0,q,gx,gy).rgb),dec(textureGrad(tS1,q,gx,gy).rgb),sf),N=mix(dec(textureGrad(tM0,q,gx,gy).rgb),dec(textureGrad(tM1,q,gx,gy).rgb),mf);
  vec3 nl=N*moon; nl=mix(nl,vec3(dot(nl,vec3(.25,.6,.15)))*vec3(.9,1.,1.14),.62); vec3 lit=(1.+.24*noon)*(S*sun+nl+dec(textureGrad(tSky,q,gx,gy).rgb)*amb+dec(textureGrad(tGlow,q,gx,gy).rgb)*glow)/max(mk.r,.08); vec3 hd=normalize(vec3(d.x,max(d.y,.0)*.5+.055,d.z)); vec3 far=(look(tDome,hd,sunD)+look(tNight,hd,moonD))*mix(vec3(.56,.47,.66),vec3(.43,.53,.70),noon)+base;
  float dist=(exp2(mk.b*8.)-1.)*50.; float hz=(1.-exp(-max(0.,dist-90.)/haze))*mix(1.,deep,smoothstep(900.,2600.,dist)); col=lit*quiet*(1.-hz)+far*hz;
 }
 vec3 sp=vec3(sunD.xy/max(-sunD.z,.01)*f,0.); vec2 su=vec2(sp.x+.5-cx,1.-(sp.y+yh)/part); float vis=sunD.z<0.&&ready>0.&&su.y>0.&&su.x<1.&&su.x>0.?1.-.86*smoothstep(.1,.9,textureLod(tMask,clamp(su,0.,1.),4.5).r):1.;
 vec3 bl=disc/26.*(.55*exp(-as_*as_/3.2)+.16*exp(-as_/3.6)+.035*exp(-as_/11.)); bg+=bl*mix(.55,1.,vis)*1.5; col+=bl*veil*vis*1.5;
 vec2 mu=vec2(moonD.x/max(-moonD.z,.01)*f+.5-cx,1.-(moonD.y/max(-moonD.z,.01)*f+yh)/part); float mv=ready>0.&&mu.y>0.?1.-smoothstep(.1,.9,textureLod(tMask,clamp(mu,0.,1.),4.).r):1.;
 vec3 mh=halo*(.55*exp(-am*am/7.)+.20*exp(-am/4.)); bg+=mh*mix(.35,1.,mv); col+=mh*.3*mv; float mo=max(md,smoothstep(6.5,1.7,am)*step(1e-5,halo.b)*smoothstep(calm-.005,calm-.07,g.y));
 vec3 c=clamp((bg*(2.51*bg+.03))/(bg*(2.43*bg+.59)+.14),0.,1.); float up=smoothstep(calm-ramp,calm,g.y)*(1.-mo); float Y=dot(c,vec3(.2126,.7152,.0722)); float lim=exp(mix(log(1.6),log(cap),up)); float kk=pow(1.+pow(Y/lim,4.),-.25); float Yt=max(dot(top,vec3(.2126,.7152,.0722)),1e-4); c=max(mix(vec3(Y),c,mix(1.,vivid,up)),0.); c=mix(c*kk,top*(Y*kk/Yt),clamp((1.-kk)*1.25,0.,.72)*up*max(noon,clamp((vivid-1.08)*2.4,0.,1.)));
 c=mix(c,top,smoothstep(soft,0.,edge-g.y)); float n=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 o0=vec4(mix(12.92*c,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c))+n,up);
 c=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);
 o1=vec4(mix(12.92*c,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c))+n,al);
}`;
  /* The camera leans a little. How far each thing slides: near (1 is 60 m away or less) moves most, the sky (0) not at all */
  const LEAN = `vec2 lean(vec2 q,vec2 g){vec2 r=(eye.xy*f-eye.z*(g-vec2(.5,yh)))/60.;r*=min(1.,(part>1.?.022:.012)/max(length(r),1e-6))*smoothstep(0.,.045,min(min(q.x,1.-q.x),(1.-q.y)*part));return vec2(r.x,-r.y/part);}`;
  /* The light pass, many times a second: clouds behind the court, mist on the fields, the moving water, the lamps */
  const LIVE = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
uniform sampler2D tBack,tLand,tMask,tLamp,tNA,tNB,tNC,tFA,tFB,tFC,tOrder,tNoise,tNear;
uniform vec2 size,gap,shift,shown,rest; uniform float wind,f,yh,high,part,t,lamp,glow,lit,calm,ramp,cap,mist;
uniform vec4 streak; uniform vec3 wa,ma,cloud,moon,amb,farc,mistc,eye; uniform vec2 wb,mb;
const vec3 LU=vec3(.2126,.7152,.0722);
${LEAN}
vec3 dec(vec3 v){vec3 y=pow(v,vec3(2.2));return y/max(vec3(1.)-y,vec3(.004));}
vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 enc(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 back(vec3 s){vec3 y=min(mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(.04045,s)),.985),a=2.51-2.43*y,b=.03-.59*y;return(-b+sqrt(max(b*b+4.*a*.14*y,0.)))/(2.*a);}
/* One long row of clouds. Six pictures of light, mixed for where the sun and moon stand now */
vec4 puff(sampler2D A,sampler2D B,sampler2D C,vec2 q,vec2 gx,vec2 gy,float hz,float lim){float a=textureGrad(C,q,gx,gy).r;if(a<.006)return vec4(0);vec3 p=dec(textureGrad(A,q,gx,gy).rgb),r=dec(textureGrad(B,q,gx,gy).rgb);
 vec3 l=((dot(p,wa)+dot(r.xy,wb))*cloud+(dot(p,ma)+dot(r.xy,mb))*moon*.55+r.z*amb)/a;l=tone(mix(l,farc,hz));float Y=dot(l,LU);return vec4(enc(l*pow(1.+pow(Y/lim,4.),-.25)),a);}
void main(){
 vec2 g=vec2(uv.x,uv.y*size.y/size.x),q=vec2(uv.x,1.-g.y/part); ivec2 px=ivec2(gl_FragCoord.xy); vec4 s=texelFetch(tBack,px,0); vec3 c=s.rgb;
 if(q.y<=0.){o=vec4(c,1.);return;}
 vec2 at=uv; float al=texelFetch(tLand,px,0).a;
 if(any(notEqual(eye,vec3(0)))){ vec2 ray=lean(q,g),n=q; for(int i=0;i<5;i++)n=q+ray*textureLod(tNear,n,0.).r; at+=(n-q)*vec2(1.,-part*size.x/size.y); q=n; al=texture(tLand,at).a; }
 vec3 mk=texture(tMask,q).rgb; float k=.42826/f;
 if(al<.995){ float s1=.24+.62*uv.x,edge=mix(rest.x,rest.y,smoothstep(gap.x,gap.y,g.x)),side=1.-smoothstep(gap.x-.03,gap.x+.13,g.x)*smoothstep(gap.y+.03,gap.y-.17,g.x),up=smoothstep(edge-.058,edge-.006,g.y+(texture(tNoise,g*vec2(2.6,3.4)+vec2(t*.0004,.13)).r*.7+texture(tNoise,g*vec2(8.,10.)+.6).r*.3-.32)*.075*step(gap.x,1.)); float lim=exp(mix(log(1.6),log(cap),up*side)),keep=1.-up*side*.94,h=.004+(g.y-yh)*k/s1,u0=log(s1/.55)/.62*k;
  vec2 r=vec2(.5+u0,1.-h/.13043),gx=vec2(k/s1/size.x,0.),gy=vec2(0.,k/s1/(.13043*size.x)); float top=smoothstep(0.,.06,r.y)*step(r.y,1.)*smoothstep(part,part-.05,g.y);
  if(streak.a>.001){ vec2 p=vec2((g.x-.5)*.985/f+.5,(g.y-yh)*.985/f); p.y-=p.x*.36+.10*p.x*p.x; p.x-=t*.0005*(1.+5.*wind); vec2 wv=vec2(texture(tNoise,p*vec2(1.1,1.9)).r,texture(tNoise,p*vec2(1.3,2.3)+.4).r)-.5; p+=wv*vec2(.10,.045);
   float m=smoothstep(.50,.66,texture(tNoise,p*vec2(.62,1.7)+vec2(.21,.47)).r),a=texture(tNoise,p*vec2(1.7,9.)+.37).r*.50+texture(tNoise,p*vec2(4.1,21.)+.71).r*.30+texture(tNoise,p*vec2(9.7,47.)).r*.20;
   float e=smoothstep(.47,.74,a)*m*smoothstep(.03,.09,g.y-yh)*smoothstep(high+.01,high-.05,g.y); vec3 l=tone(streak.rgb); float Y=dot(l,LU); c=mix(c,enc(l*pow(1.+pow(Y/lim,4.),-.25)),e*streak.a*keep*min(1.,.985/f)); }
  if(wind>0.) r+=(vec2(texture(tNoise,r*vec2(3.,.9)+vec2(t*.006,0.)).r,texture(tNoise,r*vec2(4.,1.1)+vec2(.4,t*.008)).r)-.5)*vec2(.010,.075)*wind*smoothstep(1.,.75,r.y);
  vec2 rf=vec2((r.x-.5)*1.25+.5-shift.y,1.-(h*1.25-.004)/.13043); vec4 w=puff(tFA,tFB,tFC,rf,gx*1.25,gy*1.25,.46,lim); c=mix(c,w.rgb,w.a*shown.y*keep*top*.92*step(0.,rf.y));
  w=puff(tNA,tNB,tNC,vec2(r.x-shift.x,r.y),gx,gy,.24,lim); c=mix(c,w.rgb,w.a*shown.x*keep*top); }
 if(al>0.){ vec2 p=at,m=q;
  if(mk.g>.02){ float dn=max(yh-g.y,.004),d=1./dn,x=g.x-.5; vec2 v=vec2(.30,1.)*(sin(d*2.9-t*1.25+x*d*1.7)+.7*sin(d*5.3+t*1.9-x*d*3.1)+.45*sin(d*9.1-t*2.7+x*d*6.3))*dn*.0062; vec2 m2=q+vec2(v.x,-v.y/part); float wet=smoothstep(.86,1.,texture(tMask,m2).g)*smoothstep(.86,1.,mk.g); p=at+v*vec2(1.,size.x/size.y)*wet; m=q+(m2-q)*wet; }
  vec3 l=texture(tLand,p).rgb;
  if(lamp+glow>.002){ vec3 or=texture(tOrder,q).rgb; float on=smoothstep(or.r*.9,or.r*.9+.1,lit),fl=1.+.30*(texture(tNoise,vec2(or.g*7.+q.x*1.5,t*.11+or.g*3.)).g-.5)+.12*(texture(tNoise,vec2(or.g*13.+q.x*3.,t*.43)).g-.5); l=enc(tone(back(l)+dec(texture(tLamp,m).rgb)*vec3(1.,.47,.15)*max(lamp*on,glow*smoothstep(.30,.75,or.b))*fl)); }
  float dist=(exp2(mk.b*8.)-1.)*50.; if(dist>230.&&mk.g<.5){ float n=texture(tNoise,vec2(g.x*.55/f-t*.0021,(g.y-yh)*2.2+.2)).r*.62+texture(tNoise,vec2(g.x*1.3/f-t*.0034,(g.y-yh)*4.6+.55)).r*.38; float a=smoothstep(270.,1100.,dist)*(1.-.45*smoothstep(1800.,5200.,dist))*exp(-max(0.,g.y-yh)*15./f)*smoothstep(.22,.72,n); l=mix(l,mistc,clamp(a*mist,0.,.9)); }
  c=mix(c,l,al); }
 o=vec4(c,1.);
}`;
  /* Flags, birds and flames: a few small shapes on top */
  const VBIT = `#version 300 es
precision highp float;in vec4 a,b;uniform sampler2D tNear;uniform vec3 eye;uniform float ar,f,yh,part;out vec2 q;flat out vec4 k;
${LEAN}
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);q=c*2.-1.;k=b;vec2 p=a.xy+q*a.zw*.5;if(b.x!=1.){vec2 n=vec2(b.x<.5?a.x-a.z*.5:a.x,1.-a.y/part);p-=lean(n,a.xy)*textureLod(tNear,n,0.).r*vec2(1.,-part);}gl_Position=vec4(p.x*2.-1.,p.y*2.*ar-1.,0,1);}`;
  const BITS = `#version 300 es
precision highp float;in vec2 q;flat in vec4 k;out vec4 o;uniform float t;uniform vec3 cloth,wing;
void main(){ float a=0.;vec3 c=vec3(0);
 if(k.x<.5){float x=q.x*.5+.5,w=sin(x*7.-t*4.1+k.y)*.17*x+sin(x*12.-t*6.3+k.y*2.)*.05*x+x*.10,h=.44*(1.-.84*x),y=q.y+w;float e=fwidth(y)*.9,ex=fwidth(x);a=smoothstep(h+e,h-e,abs(y))*smoothstep(0.,ex,x)*smoothstep(1.,1.-ex*2.,x);c=cloth*(1.+.26*cos(x*7.-t*4.1+k.y));}
 else if(k.x<1.5){float s=.42+.58*sin(t*k.z+k.y),x=abs(q.x),y=q.y-(s*.55*x*(1.6-x)-.12*s-.05);float e=max(fwidth(q.y)*.9,.02),th=.16*(1.-x)+.05;a=smoothstep(th+e,th-e,abs(y))*smoothstep(1.,.85,x)*k.w;c=wing;}
 else{float r=length(q);a=0.;float n=.86+.14*sin(t*(5.+k.y*3.)+k.y*40.)*sin(t*(3.1+k.y*2.)+k.y*11.);c=vec3(1.,.55,.20)*pow(max(0.,1.-r),2.6)*k.w*n;o=vec4(c,0.);return;}
 o=vec4(c*a,a);}`;
  const VERT = "#version 300 es\nin vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}";
  const NAMES = ["tMask", "tSky", "tGlow", "tS0", "tS1", "tM0", "tM1", "tDome", "tNight", "tMoon"];

  function painter(canvas, opts) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true, preserveDrawingBuffer: !!opts.keep }); if (!gl) return null;
    const make = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const program = (vert, frag, binds = ["a"]) => {
      const p = gl.createProgram(), at = {}; gl.attachShader(p, make(gl.VERTEX_SHADER, vert)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag)); binds.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]) || "sky: no shader"); return null; }
      const u = (n) => (at[n] ??= gl.getUniformLocation(p, n)); return { use: () => gl.useProgram(p), one: (n, x) => gl.uniform1f(u(n), x), two: (n, x, y) => gl.uniform2f(u(n), x, y), four: (n, x) => gl.uniform4f(u(n), ...x), three: (n, x) => gl.uniform3f(u(n), ...x), unit: (n, i) => gl.uniform1i(u(n), i) };
    };
    const calmly = program(VERT, FRAG), live = program(VERT, LIVE), bits = program(VBIT, BITS, ["a", "b"]); if (!calmly || !live || !bits) return null;
    const all = gl.createBuffer(), few = gl.createBuffer(), vFull = gl.createVertexArray(), vFew = gl.createVertexArray();
    gl.bindVertexArray(vFull); gl.bindBuffer(gl.ARRAY_BUFFER, all); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(vFew); gl.bindBuffer(gl.ARRAY_BUFFER, few); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
    calmly.use(); NAMES.forEach((n, i) => calmly.unit(n, i));
    const PARTS = ["tBack", "tLand", "tMask", "tLamp", "tNA", "tNB", "tNC", "tFA", "tFB", "tFC", "tOrder", "tNoise", "tNear"]; live.use(); PARTS.forEach((n, i) => live.unit(n, i)); bits.use(); bits.unit("tNear", PARTS.length - 1);
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const black = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const domes = [tex(), tex()], store = new Map();
    /* Two grains of soft noise that repeat, for the mist and the flames */
    const noise = tex(); { const N = 128, d = new Uint8Array(N * N * 4), rnd = (x, y, s) => { const v = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - floor(v); }, at = (x, y, n, s) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), r = (p, q) => rnd(((p % n) + n) % n, ((q % n) + n) % n, s); return mix(mix(r(i, j), r(i + 1, j), a), mix(r(i, j + 1), r(i + 1, j + 1), a), b); };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, w = 0, k = 0.5; for (let o = 0; o < 4; o++) { const n = 4 << o; v += k * at(x / N * n, y / N * n, n, o); w += k; k *= 0.55; } const i = (y * N + x) * 4; d[i] = 255 * v / w; d[i + 1] = 255 * at(x / N * 32, y / N * 32, 32, 9); d[i + 3] = 255; }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); }
    /* Which lamp lights which place: a small map of [turn in the round, which flame] */
    const orders = {}, order = (view) => orders[view] ??= (() => { const W = 96, H = view === "wide" ? 45 : 125, part = VIEWS[view].part, d = new Uint8Array(W * H * 4), list = SPOTS[view].lamps;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + 0.5) / W, v = (1 - (y + 0.5) / H) * part; let s = 1e-9, a = 0, b = 0, c = 0; for (const [lx, ly, , o, day] of list) { const w = 1 / pow((u - lx) ** 2 + (v - ly) ** 2 * 1.6 + 2e-5, 2); s += w; a += w * o; b += w * ((lx * 37 + ly * 91) % 1); if (day) c = max(c, clamp(1.9 - sqrt((u - lx) ** 2 + (v - ly) ** 2) / (view === "wide" ? 0.022 : 0.042))); } const i = (y * W + x) * 4; d[i] = 255 * a / s; d[i + 1] = 255 * b / s; d[i + 2] = 255 * c; d[i + 3] = 255; }
      const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); return t; })();
    /* Sky and court for this minute wait here, for the light pass to draw over */
    const frame = gl.createFramebuffer(); let sheets = null; const room = (w, h) => { if (sheets?.w === w && sheets.h === h) return; sheets?.t.forEach((t) => gl.deleteTexture(t)); sheets = { w, h, t: [tex(), tex()] }; gl.bindFramebuffer(gl.FRAMEBUFFER, frame); sheets.t.forEach((t, i) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); }); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
    /* How near each part of the view is, from the blue of the mask. Reaches a little past every outline and is then
       softened, so that the camera moves whole things and never tears their edges */
    const nearness = (img) => {
      const k = 320 / max(img.width, img.height), w = Math.round(img.width * k), h = Math.round(img.height * k), c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); const pic = g.getImageData(0, 0, w, h);
      let a = new Float32Array(w * h).map((_, i) => { const b = pic.data[i * 4 + 2] / 255; return b > 0.88 ? 0 : min(1, 60 / max(1, (pow(2, b * 8) - 1) * 50)); });
      const pass = (r, dx, join, end) => { const out = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let o = -r; o <= r; o++) v = join(v, a[clamp(y + (dx ? 0 : o), 0, h - 1) * w + clamp(x + (dx ? o : 0), 0, w - 1)]); out[y * w + x] = end(v); } a = out; };
      for (const dx of [1, 0]) pass(7, dx, max, (v) => v);
      for (const dx of [1, 0, 1, 0]) pass(2, dx, (v, n) => v + n, (v) => v / 5);
      a.forEach((v, i) => { pic.data[i * 4] = v * 255; pic.data[i * 4 + 3] = 255; });
      const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); return t;
    };
    /* Pictures: fetched once, kept while they are near in time */
    const get = (name) => { let e = store.get(name); if (e) { e.used = performance.now(); return e; } e = { used: performance.now(), tex: null }; store.set(name, e);
      e.wait = (async () => { const img = new Image(); img.decoding = "async"; img.src = opts.url(name); await img.decode(); const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); if (/^\w+-(sun|moon\d|sky|lamp|east|west|mask|[abc]$)/.test(name)) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } if (/^(near|far)/.test(name)) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); if (/-mask-/.test(name)) e.near = nearness(img); e.tex = t; e.since = performance.now(); })().catch(() => { store.delete(name); throw 0; }); return e; };
    const need = (L) => { const z = opts.size(), n = (s) => `${L.view}-${s}-${z}`, a = pair(P, L.p > 1.5 ? L.p - 1.5 : L.p), b = pair(Q, L.q), sunOn = max(...L.cloud, ...L.sun) > 1e-4, moonOn = max(...L.moon) > 1e-4;
      return { a, b, lamp: n("lamp"), list: { tMask: n("mask"), tSky: n("sky"), tGlow: max(...L.glow) > 1e-4 ? n(L.east ? "east" : "west") : "", tS0: sunOn ? n("sun" + a[0]) : "", tS1: sunOn ? n("sun" + a[1]) : "", tM0: moonOn ? n("moon" + b[0]) : "", tM1: moonOn ? n("moon" + b[1]) : "", tMoon: moonOn ? "moon" : "" } }; };
    const ROWS = ["near-a", "near-b", "near-c", "far-a", "far-b", "far-c"], load = (L) => { const m = need(L); return Promise.all([...Object.values(m.list), m.lamp].filter(Boolean).map((n) => get(n).wait)); };
    const float = (t, g, k, m) => { const d = new Float32Array(GW * GH * 4); for (let i = 0; i < GW * GH; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = g[i * 3 + c] * k * (m ? m[c] : 1); d[i * 4 + 3] = 1; } gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GW, GH, 0, gl.RGBA, gl.FLOAT, d); };
    const draw = (L, calm) => {
      const { a, b, list, lamp } = need(L), v = L.v, w = canvas.width, h = canvas.height; let ready = 1;
      room(w, h); calmly.use(); gl.bindVertexArray(vFull); gl.disable(gl.BLEND);
      float(domes[0], L.sky, L.expo); float(domes[1], L.msky, L.expo * L.mk, L.MC);
      NAMES.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); let t = n === "tDome" ? domes[0] : n === "tNight" ? domes[1] : black;
        if (list[n]) { t = store.get(list[n])?.tex; if (!t) { t = black; if (n !== "tMoon") ready = 0; } }
        gl.bindTexture(gl.TEXTURE_2D, t); });
      const { one, two, three } = calmly; two("size", w, h); one("f", v.f); one("cx", v.cx); one("yh", v.yh); one("part", v.part); one("sf", a[2]); one("mf", b[2]); one("veil", L.veil); one("vivid", vivid(L)); one("noon", 0.9 * step(12, 34, L.alt)); one("stars", L.stars); one("haze", L.haze); one("deep", mix(0.5, 0.38, step(-1, 5, L.alt)) + 0.07 * step(12, 34, L.alt)); one("ready", ready); one("quiet", mix(1.0, 0.96, step(4, 20, L.alt)));
      one("calm", calm.y); one("ramp", calm.ramp); one("cap", CAP + 0.022); one("spin", L.hour * 15 * RAD); one("edge", calm.edge ?? h / w); one("soft", calm.soft ?? 0.38 * h / w); three("top", topColour(L));
      three("sunD", aim(L.glowAz, L.alt)); three("moonD", aim(L.mAz, L.mAlt)); three("sun", L.sun); three("amb", L.amb); three("glow", L.glow); three("moon", L.moon); three("disc", L.disc); three("halo", L.halo); three("base", [0.0035, 0.0055, 0.0125].map((x) => x * step(0, -9, L.real)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      now = { L, calm, w, h, mask: store.get(list.tMask)?.tex, near: store.get(list.tMask)?.near, lamp: store.get(lamp)?.tex, far: farLight(L), sunW: sixWays(aim(L.az, max(L.alt, 4))), moonW: sixWays(aim(L.mAz, L.mAlt + 4)) }; return ready;
    };
    /* move(): the light pass. `s` is the time in seconds, `still` leaves out what only makes sense in motion.
       `eye` is where the camera stands, in metres from its place: right, up, forward */
    let now = null, begun = 0;
    const move = (s, still, eye) => {
      if (!now || !sheets || !now.mask || sheets.w !== canvas.width || sheets.h !== canvas.height) return; const { L, calm, w, h, far } = now, v = L.v, tall = L.view === "tall", t = still ? 40 : s % 7200, spots = SPOTS[L.view];
      if (L.lamp > 0.002) begun ||= s; else begun = 0; // on a night visit the lamps are lit one after another, once
      const lit = min(step2(2.6, -4.4, L.real), still ? 1 : (s - begun) / 6), rows = ROWS.map((n) => store.get(n)?.tex), age = (n) => still ? 1 : clamp((performance.now() - (store.get(n)?.since ?? 1e15)) / 1400);
      const shown = [rows[0] && rows[1] && rows[2] ? age("near-c") : 0, rows[3] && rows[4] && rows[5] ? age("far-c") : 0];
      if (still) eye = [0, 0, 0];
      live.use(); live.three("eye", eye); gl.bindVertexArray(vFull); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h);
      [sheets.t[0], sheets.t[1], now.mask, now.lamp || black, ...rows.map((x) => x || black), order(L.view), noise, now.near || black].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
      live.two("size", w, h); live.two("gap", ...(calm.gap || [0.36, 0.72])); live.one("wind", still ? 0 : calm.wind || 0); live.two("shift", (START.near + s * (calm.wind ? (tall ? 0.013 : 0.0095) : 0.0018)) % 1, (START.far + s * (calm.wind ? (tall ? 0.007 : 0.005) : 0.0011)) % 1); live.two("shown", ...shown);
      live.one("f", v.f); live.one("yh", v.yh); live.one("high", min(calm.high ?? v.part, v.part - 0.012)); live.one("part", v.part); live.one("t", t); live.one("lamp", now.lamp ? 1.15 * mix(0.55, 1, L.lamp) * step(0, 0.02, L.lamp) : 0); live.one("glow", now.lamp ? GLOW * step(-6, 3, L.real) : 0); live.one("lit", lit); live.two("rest", ...(calm.rest || [calm.y, calm.y])); live.one("calm", calm.y); live.one("ramp", calm.ramp); live.one("cap", CAP + 0.022);
      live.one("mist", mix(0.62, 0.34, step(8, 30, L.alt))); live.three("wa", now.sunW.slice(0, 3)); live.two("wb", now.sunW[3], now.sunW[4]); live.three("ma", now.moonW.slice(0, 3)); live.two("mb", now.moonW[3], now.moonW[4]);
      live.three("cloud", L.cloud.map((x) => x * mix(1, 1.75, step(4, 24, L.alt)))); live.three("moon", L.moon); live.three("amb", L.amb.map((x, i) => x * [0.9, 1, 1.12][i] + L.glow[i] * 0.7)); live.four("streak", [...L.cloud.map((x, i) => x * 0.62 + L.amb[i] * 0.8 + L.glow[i] * 0.9 + L.moon[i] * 0.25), 0.75 * (1 - 0.6 * L.stars)]); live.three("farc", far); live.three("mistc", far.map((x) => srgb(curve(x * 1.05)))); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (still) return;
      /* small shapes */
      const list = [], add = (...x) => list.push(...x), lightOn = L.sun.map((x, i) => x * 1.1 + L.amb[i] * 0.9 + L.glow[i] * 0.4 + L.moon[i] * 0.4);
      for (const [x, y, k] of spots.flags) add(x + 2.05 * k, y - 1.15 * k, 4.1 * k, 3 * k, 0, x * 40, 0, 1);
      if (L.alt > 3) {
        const [g0, g1] = calm.gap || [0.36, 0.72], under = min(...(calm.rest || [calm.y])) - 0.02, open = !tall && g1 - g0 > 0.2, box = tall ? [0.06, 0.40, v.yh + 0.17, calm.y - 0.035] : open ? [g0 + 0.05, g1 - 0.05, v.yh + 0.105, max(under, (calm.high ?? 0.34) - 0.02)] : [0.30, 0.62, v.yh + 0.07, under];
        const cx = (box[0] + box[1]) / 2, rx = (box[1] - box[0]) / 2, cy = (box[2] + box[3]) / 2, ry = max(0.004, (box[3] - box[2]) / 2), big = tall ? 1.7 : 1;
        [[0.55, 0.62, 1, 0, 61], [0.74, 0.30, 0.62, 2.3, 74], [0.40, -0.35, 0.5, 4.1, 53], [0.62, -0.05, 0.74, 5.4, 83]].forEach(([ox, oy, size, turn, time], i) => { const a = s / time * 2 * PI + turn, z = 0.0235 * big * size * (1 + 0.16 * sin(a)); add(cx + rx * ox * cos(a) + rx * 0.2 * sin(a * 0.37 + turn), cy + ry * (oy + 0.32 * sin(a)), z, z * 0.62, 1, turn, 2.4 + i * 0.35, 0.92); });
      }
      if (now.lamp) for (const [x, y, k, o, , see] of spots.lamps) if (see) { const on = step(o * 0.9, o * 0.9 + 0.1, lit); if (on > 0) { const z = max(k * 3.4, 7 / w); add(x, y, z, z, 2, (x * 37 + y * 91) % 1, 0, on * 0.42 * mix(0.3, 1, L.lamp)); } }
      if (!list.length) return; const cloth = [0.105, 0.022, 0.026].map((x, i) => srgb(curve(x * lightOn[i] + far[i] * 0.10))), wing = lightOn.map((x) => srgb(curve(x * 0.95)));
      bits.use(); bits.three("eye", eye); bits.one("f", v.f); bits.one("yh", v.yh); bits.one("part", v.part); gl.bindVertexArray(vFew); gl.bindBuffer(gl.ARRAY_BUFFER, few); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); bits.one("t", t); bits.one("ar", w / h); bits.three("cloth", cloth); bits.three("wing", wing); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 8); gl.disable(gl.BLEND);
    };
    const rows = () => Promise.all(ROWS.map((n) => get(n).wait)).catch(() => {});

    const tidy = () => { const old = [...store].filter(([n, e]) => e.tex && !/^(near|far)|moon$/.test(n)).sort((x, y) => x[1].used - y[1].used); while (old.length > 9) { const [n, e] = old.shift(); gl.deleteTexture(e.tex); gl.deleteTexture(e.near ?? null); store.delete(n); } };
    return { gl, load, rows, draw, move, tidy };
  }

  /* ---- On the page: one canvas behind the first screen, redrawn every few seconds as the real light changes.
     Next.js keeps earlier pages in the document, so the canvas moves to the page that is showing (components/Sky.tsx) ---- */
  const begin = () => {
    const site = window.taksh; if (!site || site.scene) return;
    const small = matchMedia("(max-width:700px)"), view = () => (small.matches ? "tall" : "wide"), DIR = "/assets/taxila/";
    const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
    let paint = null, L = null, box = null, top = null, end = null, home = false, plain = false, seen = true, turn = 0, wait = 0, fine = 1, slow = 0, last = 0, loop = 0;
    const lightAt = (h) => (L && L.hour === h && L.view === view() ? L : (L = light(site.day, h, view())));
    site.sky = (h) => { lightAt(h); return [css(topColour(L)), css(lowColour(L))]; };

    /* Without WebGL: a finished picture of the nearest hour instead */
    const still = () => {
      const h = site.hour, a = site.alt, am = h < 12.5, name = a < -9 ? "night" : a < -2 ? (am ? "first-light" : "dusk") : a < 6 ? (am ? "sunrise" : "sunset") : a < 24 && am ? "morning" : a < 24 ? "afternoon" : "noon";
      for (const el of [top, end]) el?.style.setProperty("--still", `linear-gradient(var(--top) 12%,transparent 42%),url(${DIR}still-${name}-${view()}.webp)`);
    };
    const simple = () => { paint = null; plain = true; canvas.remove(); still(); };
    const setup = () => {
      paint = painter(canvas, { url: (n) => DIR + n + ".avif", size: () => (view() === "wide" && canvas.width > 1500 ? 2 : 1) });
      if (!paint) simple();
    };

    const fit = () => {
      const w = canvas.clientWidth * min(devicePixelRatio || 1, 2), W = Math.round(min(w, view() === "wide" ? 2560 : 1080) * (moving() ? fine : 1)), H = Math.round(W * canvas.clientHeight / canvas.clientWidth);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const a = canvas.getBoundingClientRect(), wide = view() === "wide", wind = home ? 1 : 0, c = box.closest(".hero,.cta").getBoundingClientRect(), edge = min(H / W, (a.bottom - c.top) / a.width), soft = min(0.5, 260 / a.width);
      if (box === end) { const y = (a.bottom - box.parentElement.querySelector("p").getBoundingClientRect().bottom) / a.width; return { y, high: y, ramp: wide ? 0.2 : 0.4, rest: null, gap: [0.999, 1], edge, soft, wind }; }
      const facts = box.closest(".hero").querySelector(".facts"), b = facts.getBoundingClientRect();
      /* the free space between the two columns of words, where clouds may be brighter */
      const [l, r] = [facts.firstElementChild, facts.lastElementChild].map((el) => { const q = document.createRange(); q.selectNodeContents(el); return q.getBoundingClientRect(); });
      return { y: (a.bottom - b.bottom) / a.width, high: (a.bottom - b.top) / a.width, ramp: wide ? 0.1 : 0.3, rest: wide ? [l, r].map((q) => (a.bottom - q.bottom) / a.width) : null, gap: wide ? [(l.right - a.left) / a.width, (r.left - a.left) / a.width] : [2, 3], edge, soft, wind };
    };
    /* Movement: about 30 pictures a second, or every frame while the camera moves, only while this part of the page is on the screen. A slow computer gets fewer
       dots first, and a picture that stands still if that does not help. So does anyone who asked for less motion */
    const less = matchMedia("(prefers-reduced-motion:reduce)"), moving = () => !less.matches && fine > 0.5; let rowed = false;
    /* The camera leans with the mouse, rises as you scroll, and glides into its place when the picture first shows */
    const FROM = [-0.52, 0.21, -0.68]; let px = 0, py = 0, at0 = 0, glide = 0, fresh = true, sways = false, cam = [0, 0, 0], eye3 = cam;
    const lean = (at, dt) => {
      const a = box.closest(".hero,.cta").getBoundingClientRect().top, rise = clamp((72 - a) / max(1, box.getBoundingClientRect().bottom - a)), to = [px * 0.75, py * 0.3 + rise * 0.5, rise * 1.2], k = 1 - exp(-min(dt, 50) / 95);
      if (glide) glide = 1 - step(0, 1800, at - (at0 ||= at));
      const far = to.some((v, i) => abs(v - cam[i]) > 0.0005); sways = far || glide > 0; cam = far ? cam.map((v, i) => mix(v, to[i], k)) : to; eye3 = cam.map((v, i) => mix(v, FROM[i], glide));
    };
    const centre = () => { px = py = 0; };
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { px = clamp(2 * e.clientX / innerWidth - 1, -1, 1); py = clamp(1 - 2 * e.clientY / innerHeight, -1, 1); } }, { passive: true });
    document.documentElement.addEventListener("pointerleave", centre); addEventListener("blur", centre);
    const run = () => { if (!loop) { last = 0; loop = requestAnimationFrame(next30); } };
    const next30 = (at) => {
      loop = 0; if (!paint || !box || !seen || !moving() || !canvas.classList.contains("on")) return; loop = requestAnimationFrame(next30);
      const gone = at - last; if (gone < 31 && !sways) return; if (last && gone < 250) { slow = mix(slow, gone, 0.04); if (slow > 62) { slow = 34; fine -= 0.25; update(); return; } } last = at; lean(at, gone); paint.move(Date.now() / 1e3, false, eye3);
    };
    less.addEventListener("change", () => update());
    /* "Shaping Tomorrow" at the foot of the home page has the same sky. The two are never on the screen together, so the one
       canvas goes to whichever is near */
    const near = new Map(), find = () => { if (end || !home || !top) return; end = top.closest("main")?.querySelector(".cta .scene") || null; if (end) { eye.observe(end); size.observe(end); } };
    const update = async () => {
      find();
      if (plain) return still();
      if (!paint || !box || !seen || !canvas.clientWidth) return; const me = ++turn, l = lightAt(site.hour); fit();
      try { await paint.load(l); } catch { if (!canvas.classList.contains("on")) simple(); return; }
      if (me !== turn || !paint || !box || !canvas.clientWidth) return; paint.tidy();
      if (paint.draw(l, fit())) { if (fresh && moving()) { fresh = false; glide = 1; at0 = 0; eye3 = FROM; } paint.move(Date.now() / 1e3, !moving(), eye3); canvas.classList.add("on"); site.drawn = l.hour; run(); if (!rowed) { rowed = true; paint.rows().then(update); } }
    };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); paint = null; rowed = false; });
    canvas.addEventListener("webglcontextrestored", () => { setup(); update(); });
    const eye = new IntersectionObserver((list) => { for (const e of list) near.set(e.target, e.isIntersecting); const was = seen, to = near.get(top) ? top : near.get(end) ? end : null; seen = !!to; if (to && !plain && to !== box) { box = to; box.append(canvas); update(); } else if (seen && !was) update(); }, { rootMargin: "50% 0px" });
    const size = new ResizeObserver(() => { cancelAnimationFrame(wait); wait = requestAnimationFrame(update); });
    const leave = () => { eye.disconnect(); size.disconnect(); canvas.remove(); near.clear(); box = top = end = null; };

    /* Puts the sky in this first screen. Returns a function that takes it out again */
    site.scene = (el) => {
      if (el !== top) {
        if (top) leave();
        box = top = el; home = !el.closest(".intro"); seen = fresh = true;
        if (!plain) { box.append(canvas); if (!paint) setup(); eye.observe(el); size.observe(el); }
        update();
      }
      return () => { if (top === el) leave(); };
    };
    site.watch(update); document.fonts.ready.then(update);
    const first = () => { const el = document.querySelector(".site .hero .scene"); if (el && !box) { site.scene(el); site.tick(); } return el; };
    if (!first() && document.readyState === "loading") document.addEventListener("DOMContentLoaded", first);
    dispatchEvent(new Event("taksh-sky"));
    /* Work out the rest of the day's skies while the page is idle */
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200)); let next = 0; const more = () => { if (next < KEYS.length) { key(next++); idle(more); } }; setTimeout(() => idle(more), 2500);
  };
  if (window.taksh) begin(); else document.addEventListener("DOMContentLoaded", begin);
})();
