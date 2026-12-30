/* The sky over Takshashila. The scene is our own 3D model, rendered once for each place of the sun and moon
   (public/assets/taxila). This file works out where the sun really is over Pune at the visitor's time, how sunlight
   scatters in the air at that angle, and mixes the renders under that light. Nothing here jumps: it is one day. */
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

  /* ---- Where the sun and moon stand in the picture. It rises behind the stupa, passes overhead behind you, sets on the left ---- */
  const P = (() => { const h = [-0.012, 0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.115, 0.13, 0.15, 0.17, 0.2, 0.235, 0.27, 0.31, 0.35, 0.4, 0.45, 0.5]; return [...h, ...h.slice(0, -1).reverse().map((v) => 1 - v)]; })();
  const Q = [0, 0.05, 0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88, 0.95, 1];
  const VIEWS = { wide: { f: 0.985, cx: 0.004, yh: 0.15, part: 0.46875, rise: 10, set: -4, moon: [23, -19] }, tall: { f: 2.62, cx: 0.795, yh: 0.415, part: 1.3, rise: 19, set: 10, moon: [25, 9] } };
  const SU = [0, 0.03, 0.07, 0.11, 0.17, 0.3, 0.5], SG = [0, 0.1, 0.33, 0.5, 0.64, 0.83, 1], SD = SU.slice(1).map((u, i) => (SG[i + 1] - SG[i]) / (u - SU[i])), SM = SU.map((_, i) => i === 0 ? 2.8 : i === 6 ? 0.6 : 2 / (1 / SD[i - 1] + 1 / SD[i]));
  const swing = (u) => { u = clamp(u, 0, 0.5); let i = 0; while (i < 5 && SU[i + 1] < u) i++; const h = SU[i + 1] - SU[i], t = (u - SU[i]) / h, a = t * t, b = a * t; return SG[i] * (2 * b - 3 * a + 1) + SM[i] * h * (b - 2 * a + t) + SG[i + 1] * (3 * a - 2 * b) + SM[i + 1] * h * (b - a); };
  const path = (v, p) => { if (p < 0) return v.rise + (180 - v.rise) * 2.8 * p; if (p > 1) return v.set + (180 + v.set) * 2.8 * (p - 1); return p <= 0.5 ? v.rise + (180 - v.rise) * swing(p) : v.set - (180 + v.set) * swing(1 - p); };
  const aim = (az, alt) => [sin(az * RAD) * cos(alt * RAD), sin(alt * RAD), -cos(az * RAD) * cos(alt * RAD)];
  const pair = (list, v) => { v = clamp(v, list[0], list[list.length - 1]); let i = 0; while (i < list.length - 2 && list[i + 1] < v) i++; return [i, i + 1, (v - list[i]) / (list[i + 1] - list[i])]; };

  /* ---- All the light there is at one moment ---- */
  const MOON = 2.4e-6;
  const light = (day, hour, view) => {
    const v = VIEWS[view], h = ((hour % 24) + 24) % 24, len = day.set - day.rise, real = day.alt(h), up = h > day.rise && h < day.set;
    let p = (h - day.rise) / len; if (!up) p = h >= day.set ? 1 + (h - day.set) / len : h < day.rise - 6 ? 1 + (h + 24 - day.set) / len : p;
    const alt = up ? 62 * sin(PI * p) : max(-18, real), az = path(v, clamp(p, -0.03, 1.03));
    const q = (h > 12 ? h - day.set : h + 24 - day.set) / (24 - len), night = q > 0 && q < 1, mAlt = night ? (view === "wide" ? 6.5 : 8.4) * pow(sin(PI * q), 0.8) : 0, mAz = mix(v.moon[0], v.moon[1], clamp(q));
    const air = skyAt(alt), avg = mean(air), lift = mix(1, 1.6, step(14, 50, alt)), sky = air.map((x) => x * lift), sunG = [0, 0, 0], sunC = [0, 0, 0], moonT = [0, 0, 0], MC = [0.62, 0.78, 1.12];
    if (alt > -1) T(0.03, sin(max(alt, 0) * RAD), sunG); const s0 = step(-0.5, 0.6, alt); T(4.5, max(-0.04, sin(alt * RAD)), sunC); const c0 = step(-3.4, -0.6, alt);
    T(0.03, sin(max(mAlt, 15) * RAD), moonT);
    const mk = MOON * step(0, 1.8, mAlt) * 26, msky = skyAt(max(mAlt + 5, 9)).map((x) => x * 0.55), mavg = mean(msky).map((x) => x * 1.7);
    const glow = texel(sky, 5, 12).map((x, i) => max(0, x - avg[i]) * 0.34 * step(24, 7, alt)), east = p < 0.5 || p > 1.5;
    const Y = lum(sunG) * s0 / PI * 0.42 * step(-2, 26, alt) + lum(avg) + lum(glow) * 0.5 + lum(mavg) * mk + 1.5e-7;
    const expo = 0.143 * pow(Y / 0.12, 0.135) / Y * mix(1.2, 2.55, step(1, 20, alt)) * mix(1, 1.1, step(25, 55, alt)), E = (c, k = 1) => c.map((x) => x * expo * k);
    const lamp = step(3.5, -5, real) * 1.0, stars = step(-6.5, -14, real);
    return { view, v, hour: h, p, q, alt, real, az, up, east, mAlt, mAz, night, expo, lamp, stars, sky, msky, mk,
      sun: E(sunG, s0 / PI), cloud: ((c) => { const y = lum(c), t = step(12, 1, alt); return c.map((x) => mix(x, y, 0.28 * t) * mix(0.78, 0.60, t)); })(E(sunC, c0 / PI)), amb: avg.map((x, i) => (x + mavg[i] * mk * MC[i]) * expo * 1.45 + [0.0085, 0.0125, 0.0225][i] * step(0, -9, real)), glow: ((c) => { const y = lum(c); return c.map((x) => mix(x, y, 0.4)); })(E(glow, 1.05)),
      moon: moonT.map((x, i) => x * MC[i] * mk * expo / PI * 1.15), MC, haze: mix(mix(1250, 1650, step(0.3, 0.8, clamp(p))), 2700, max(step(4, 30, alt), step(0.5, -5, alt) * 0.85)), halo: MC.map((x) => x * mk * expo * 0.09), disc: E(sunG, 26 * step(-0.6, 1.2, alt)), veil: 0.4 * step(0.8, 4.5, alt) };
  };

  /* The tone curve, here and in the shader: bright things roll off as they do on film */
  const curve = (x) => clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
  const CAP = 0.118;
  const vivid = (L) => mix(1.5, 1.08, max(step(7, 22, L.alt), step(-6, -10, L.alt))); // low sun: a little more colour in the high sky, as film does
  const topColour = (L) => { // the sky straight above the page: the menu bar and everything behind it
    const a = texel(L.sky, 40, L.up ? min(90, abs(L.az)) : 40), b = texel(L.msky, 40, 40); let c = a.map((x, i) => curve((x + b[i] * L.mk * L.MC[i]) * L.expo + [0.0035, 0.0055, 0.0125][i] * step(0, -9, L.real)));
    const y = lum(c), k = y > 1e-6 ? pow(1 + pow(y / CAP, 4), -0.25) : 1, s = vivid(L); return c.map((x) => max(0, mix(y, x, s)) * k); };
  const lowColour = (L) => { const a = texel(L.sky, 9, L.up ? min(120, abs(L.az)) : 40), b = texel(L.msky, 9, 40); return a.map((x, i) => curve((x + b[i] * L.mk * L.MC[i]) * L.expo * 0.8 + [0.0035, 0.0055, 0.0125][i] * step(0, -9, L.real))); };
  const css = (c) => "#" + c.map((x) => Math.round(255 * clamp(x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("");

  /* ---- Drawing ---- */
  const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
uniform sampler2D tMask,tSky,tGlow,tLamp,tS0,tS1,tM0,tM1,tDome,tNight,tMoon;
uniform vec2 size; uniform float f,cx,yh,part,sf,mf,lamp,veil,vivid,stars,haze,calm,ramp,cap,spin,ready,noon;
uniform vec3 sunD,moonD,sun,cloud,amb,glow,moon,halo,disc,base,top; uniform float edge,soft;
vec3 dec(vec3 t){vec3 y=pow(t,vec3(2.2));return y/max(vec3(1.0)-y,vec3(.004));}
vec3 look(sampler2D t,vec3 d,vec3 s){float el=degrees(asin(clamp(d.y,0.,1.)));vec2 a=normalize(d.xz+1e-6),b=normalize(s.xz+1e-6);float az=acos(clamp(dot(a,b),-1.,1.))/3.14159265;vec2 q=vec2(pow(az,1./1.5)*47.,sqrt(el/90.)*39.);return texture(t,(q+.5)/vec2(48.,40.)).rgb;}
float h1(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 starry(vec3 d){float c=cos(spin),s=sin(spin);vec3 ax=normalize(vec3(.25,.55,-.8));vec3 r=d*c+cross(ax,d)*s+ax*dot(ax,d)*(1.-c);vec3 acc=vec3(0);
 for(int l=0;l<2;l++){float k=l==0?70.:150.;vec3 p=r*k,i=floor(p),q=fract(p)-.5;float h=h1(i+float(l)*31.);if(h>(l==0?.955:.93)){vec3 j=vec3(h1(i+3.),h1(i+5.),h1(i+7.))-.5;float dd=length(q-j*.6);float w=size.x>0.?k*1.05/(f*size.x):.01;float b=l==0?pow(h1(i+9.),5.)*2.2+.16:.13;acc+=b*smoothstep(w*1.25,w*.2,dd)*mix(vec3(1.,.86,.72),vec3(.78,.88,1.),h1(i+11.));}}return acc;}
void main(){
 vec2 g=vec2(uv.x,uv.y*size.y/size.x); vec3 d=normalize(vec3(g.x-.5+cx,g.y-yh,-f)); float el=max(d.y,.002); vec3 dd=normalize(vec3(d.x,el,d.z));
 vec3 sk=look(tDome,dd,sunD)+look(tNight,dd,moonD)+base; float below=g.y/part; bool in_=below<1.&&ready>0.; vec2 q=vec2(uv.x,1.-below),gx=dFdx(q),gy=dFdy(q);
 vec3 mk=in_?textureGrad(tMask,q,gx,gy).rgb:vec3(0,1,1); float al=smoothstep(.02,.98,mk.r),ct=in_?mix(1.,mk.g,smoothstep(1.,.93,below)):1.;
 float as_=degrees(acos(clamp(dot(d,sunD),-1.,1.))),am=degrees(acos(clamp(dot(d,moonD),-1.,1.))); float px=57.3/(f*size.x);
 vec3 bg=sk; bg+=starry(d)*stars*smoothstep(.01,.16,d.y)*smoothstep(1.9,7.,am)*1.15;
 bg+=disc*smoothstep(.62+px,.62-px,as_);
 float mr=1.72,md=0.; if(am<mr+.2&&any(greaterThan(moon,vec3(0)))){vec3 ux=normalize(cross(vec3(0,1,0),moonD)),uy=cross(moonD,ux);vec2 m=vec2(dot(d,ux),dot(d,uy))/sin(radians(mr));float e=smoothstep(1.+px/mr,1.-px/mr,length(m));vec3 t=texture(tMoon,vec2(-m.x,-m.y)*.5+.5).rgb;t*=t;md=e*ct*(1.-al); bg=mix(bg,sk*.5+t*vec3(.86,.93,1.)*1.05*clamp(dot(moon,vec3(30.)),0.,1.),e*clamp(dot(moon,vec3(60.)),0.,1.));}
 vec3 col=bg;
 if(in_){ vec3 S=mix(dec(textureGrad(tS0,q,gx,gy).rgb),dec(textureGrad(tS1,q,gx,gy).rgb),sf),N=mix(dec(textureGrad(tM0,q,gx,gy).rgb),dec(textureGrad(tM1,q,gx,gy).rgb),mf);
  float fade=smoothstep(1.,.93,below); vec3 nl=N*moon; nl=mix(nl,vec3(dot(nl,vec3(.25,.6,.15)))*vec3(.9,1.,1.14),.62*al); vec3 lit=S*mix(cloud,sun,al)+nl+dec(textureGrad(tSky,q,gx,gy).rgb)*amb+dec(textureGrad(tGlow,q,gx,gy).rgb)*glow; vec3 hd=normalize(vec3(d.x,max(d.y,.0)*.5+.055,d.z)); vec3 far=(look(tDome,hd,sunD)+look(tNight,hd,moonD))*.74+base;
  float dist=(exp2(mk.b*8.)-1.)*50.; float hz=1.-exp(-max(0.,dist-70.)/haze); float hc=mix(.24,hz,al); float cov=(1.-ct)*(1.-al); col=lit*(1.-hc)*mix(fade,1.,al)+far*(al*hz+cov*.24)+bg*ct*(1.-al)+dec(textureGrad(tLamp,q,gx,gy).rgb)*vec3(1.,.47,.15)*lamp;
 }
 vec3 sp=vec3(sunD.xy/max(-sunD.z,.01)*f,0.); vec2 su=vec2(sp.x+.5-cx,1.-(sp.y+yh)/part); float vis=sunD.z<0.&&ready>0.&&su.y>0.&&su.x<1.&&su.x>0.?1.-.86*smoothstep(.1,.9,textureLod(tMask,clamp(su,0.,1.),4.5).r):1.;
 vec3 bl=disc/26.*(.55*exp(-as_*as_/3.2)+.16*exp(-as_/3.6)+.035*exp(-as_/11.)); col+=bl*mix(mix(.55,1.,vis),veil*vis,al)*1.5; vec2 mu=vec2(moonD.x/max(-moonD.z,.01)*f+.5-cx,1.-(moonD.y/max(-moonD.z,.01)*f+yh)/part); float mv=ready>0.&&mu.y>0.?1.-smoothstep(.1,.9,textureLod(tMask,clamp(mu,0.,1.),4.).r):1.;
 col+=halo*(.55*exp(-am*am/7.)+.20*exp(-am/4.))*mix(mix(.35,1.,mv),.3*mv,al); float mo=max(md,smoothstep(6.5,1.7,am)*step(1e-5,halo.b)*smoothstep(calm-.005,calm-.07,g.y));
 vec3 c=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.); float up=smoothstep(calm-ramp,calm,g.y)*(1.-al)*(1.-mo); float Y=dot(c,vec3(.2126,.7152,.0722)); float lim=exp(mix(log(1.6),log(cap),up)); float kk=pow(1.+pow(Y/lim,4.),-.25); vec3 cs=(sk*(2.51*sk+.03))/(sk*(2.43*sk+.59)+.14); float Ys=max(dot(cs,vec3(.2126,.7152,.0722)),1e-4); cs=max(mix(vec3(Ys),cs,mix(1.,vivid,up)),0.)*pow(1.+pow(Ys/lim,4.),-.25); float Yt=max(dot(top,vec3(.2126,.7152,.0722)),1e-4); c=max(mix(vec3(Y),c,mix(1.,vivid,up)),0.); c=mix(c*kk,top*(Y*kk/Yt),clamp((1.-kk)*1.25,0.,.72)*up*ct*max(noon,clamp((vivid-1.08)*2.4,0.,1.)));
 c=mix(c,mix(c,cs,.85),(1.-ct)*(1.-al)*(1.-md)*clamp((1.-kk)*2.,0.,1.)*up);
 c=mix(c,top,smoothstep(soft,0.,edge-g.y));
 c=mix(12.92*c,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); o=vec4(c+(n-.5)/255.,1.);
}`;
  const VERT = "#version 300 es\nin vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}";
  const NAMES = ["tMask", "tSky", "tGlow", "tLamp", "tS0", "tS1", "tM0", "tM1", "tDome", "tNight", "tMoon"];

  function painter(canvas, opts) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true, preserveDrawingBuffer: !!opts.keep }); if (!gl) return null;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog) || "sky: no shader"); return null; }
    gl.useProgram(prog); const at = {}; const u = (n) => at[n] ??= gl.getUniformLocation(prog, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    NAMES.forEach((n, i) => gl.uniform1i(u(n), i));
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const black = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const domes = [tex(), tex()], store = new Map();
    /* Pictures: fetched once, kept while they are near in time */
    const get = (name) => { let e = store.get(name); if (e) { e.used = performance.now(); return e; } e = { used: performance.now(), tex: null }; store.set(name, e);
      e.wait = (async () => { const img = new Image(); img.decoding = "async"; img.src = opts.url(name); await img.decode(); const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); if (/^\w+-(sun|moon\d|sky|lamp|east|west|mask)/.test(name)) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } e.tex = t; })().catch(() => { store.delete(name); throw 0; }); return e; };
    const need = (L, mini) => { const z = mini ? "mini" : opts.size(), n = (s) => `${L.view}-${s}-${z}`, a = pair(P, L.p > 1.5 ? L.p - 1.5 : L.p), b = pair(Q, L.q), sunOn = max(...L.cloud, ...L.sun) > 1e-4, moonOn = max(...L.moon) > 1e-4;
      return { a, b, list: { tMask: n("mask"), tSky: n("sky"), tGlow: max(...L.glow) > 1e-4 ? n(L.east ? "east" : "west") : "", tLamp: L.lamp > 0.002 ? n("lamp") : "", tS0: sunOn ? n("sun" + a[0]) : "", tS1: sunOn ? n("sun" + a[1]) : "", tM0: moonOn ? n("moon" + b[0]) : "", tM1: moonOn ? n("moon" + b[1]) : "", tMoon: moonOn ? "moon" : "" } }; };
    const load = (L, mini) => Promise.all(Object.values(need(L, mini).list).filter(Boolean).map((n) => get(n).wait));
    const float = (t, g, k, m) => { const d = new Float32Array(GW * GH * 4); for (let i = 0; i < GW * GH; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = g[i * 3 + c] * k * (m ? m[c] : 1); d[i * 4 + 3] = 1; } gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GW, GH, 0, gl.RGBA, gl.FLOAT, d); };
    const draw = (L, calm) => {
      const { a, b, list } = need(L), v = L.v, w = canvas.width, h = canvas.height; let ready = 1;
      float(domes[0], L.sky, L.expo); float(domes[1], L.msky, L.expo * L.mk, L.MC);
      NAMES.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); let t = n === "tDome" ? domes[0] : n === "tNight" ? domes[1] : black;
        if (list[n]) { const name = list[n], small = name.replace(/-[^-]+$/, "-mini"); t = store.get(name)?.tex || store.get(small)?.tex; if (!t) { t = black; if (n !== "tMoon") ready = 0; } }
        gl.bindTexture(gl.TEXTURE_2D, t); });
      const one = (n, x) => gl.uniform1f(u(n), x), three = (n, x) => gl.uniform3f(u(n), ...x);
      gl.uniform2f(u("size"), w, h); one("f", v.f); one("cx", v.cx); one("yh", v.yh); one("part", v.part); one("sf", a[2]); one("mf", b[2]); one("lamp", L.lamp * 1.6); one("veil", L.veil); one("vivid", vivid(L)); one("noon", 0.9 * step(12, 34, L.alt)); one("stars", L.stars); one("haze", L.haze); one("ready", ready);
      one("calm", calm.y); one("ramp", calm.ramp); one("cap", CAP + 0.022); one("spin", L.hour * 15 * RAD); one("edge", calm.edge ?? h / w); one("soft", calm.soft ?? 0.38 * h / w); three("top", topColour(L));
      three("sunD", aim(L.az, L.alt)); three("moonD", aim(L.mAz, L.mAlt)); three("sun", L.sun); three("cloud", L.cloud); three("amb", L.amb); three("glow", L.glow); three("moon", L.moon); three("disc", L.disc); three("halo", L.halo); three("base", [0.0035, 0.0055, 0.0125].map((x) => x * step(0, -9, L.real)));
      gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); return ready;
    };
    const tidy = () => { const old = [...store].filter(([n, e]) => e.tex && !/mini|moon$/.test(n)).sort((x, y) => x[1].used - y[1].used); while (old.length > 9) { const [n, e] = old.shift(); gl.deleteTexture(e.tex); store.delete(n); } };
    /* Cut one big sheet of small pictures into its tiles, on the graphics chip so the page never stops */
    const cut = (sheet, w, h, cols, names) => {
      const big = tex(), from = gl.createFramebuffer(), to = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, big, 0); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
      names.forEach((n, i) => { const t = tex(), x = (i % cols) * w, y = floor(i / cols) * h; gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.blitFramebuffer(x, y, x + w, y + h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); store.set(n, { tex: t, used: 0 }); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(from); gl.deleteFramebuffer(to); gl.deleteTexture(big);
    };
    return { gl, load, draw, tidy, need, get, cut };
  }

  /* ---- On the page: one canvas behind the first screen, redrawn every few seconds as the real light changes.
     Next.js keeps earlier pages in the document, so the canvas moves to the page that is showing (components/Sky.tsx) ---- */
  const begin = () => {
    const site = window.taksh; if (!site || site.scene) return;
    const small = matchMedia("(max-width:700px)"), view = () => (small.matches ? "tall" : "wide"), DIR = "/assets/taxila/";
    const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
    let paint = null, L = null, box = null, hero = null, facts = null, plain = false, seen = true, turn = 0, wait = 0;
    const lightAt = (h) => (L && L.hour === h && L.view === view() ? L : (L = light(site.day, h, view())));
    site.sky = (h) => { lightAt(h); return [css(topColour(L)), css(lowColour(L))]; };

    /* Without WebGL: a finished picture of the nearest hour instead */
    const still = () => {
      const h = site.hour, a = site.alt, am = h < 12.5, name = a < -9 ? "night" : a < -2 ? (am ? "first-light" : "dusk") : a < 6 ? (am ? "sunrise" : "sunset") : a < 24 && am ? "morning" : a < 24 ? "afternoon" : "noon";
      box?.style.setProperty("--still", `linear-gradient(var(--top) 12%,transparent 42%),url(${DIR}still-${name}-${view()}.webp)`);
    };
    const simple = () => { paint = null; plain = true; canvas.remove(); still(); };
    const setup = () => {
      paint = painter(canvas, { url: (n) => DIR + n + ".avif", size: () => (view() === "wide" && canvas.width > 1500 ? 2 : 1) });
      if (!paint) simple();
    };

    const fit = () => {
      const w = canvas.clientWidth * min(devicePixelRatio || 1, 2), W = Math.round(min(w, view() === "wide" ? 2560 : 1080)), H = Math.round(W * canvas.clientHeight / canvas.clientWidth);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const a = canvas.getBoundingClientRect(), b = facts.getBoundingClientRect(), c = hero.getBoundingClientRect(); return { y: (a.bottom - b.bottom) / a.width, ramp: view() === "wide" ? 0.13 : 0.3, edge: min(H / W, (a.bottom - c.top) / a.width), soft: min(0.5, 260 / a.width) };
    };
    const update = async () => {
      if (plain) return still();
      if (!paint || !box || !seen || !canvas.clientWidth) return; const me = ++turn, l = lightAt(site.hour); fit();
      try { await paint.load(l); } catch { if (!canvas.classList.contains("on")) simple(); return; }
      if (me !== turn || !paint || !box || !canvas.clientWidth) return; paint.tidy();
      if (paint.draw(l, fit())) { canvas.classList.add("on"); site.drawn = l.hour; }
    };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); paint = null; });
    canvas.addEventListener("webglcontextrestored", () => { setup(); update(); });
    const eye = new IntersectionObserver((list) => { const was = seen; seen = list[list.length - 1].isIntersecting; if (seen && !was) update(); });
    const size = new ResizeObserver(() => { cancelAnimationFrame(wait); wait = requestAnimationFrame(update); });
    const leave = () => { eye.disconnect(); size.disconnect(); canvas.remove(); box = null; };

    /* Puts the sky in this first screen. Returns a function that takes it out again */
    site.scene = (el) => {
      if (el !== box) {
        if (box) leave();
        box = el; hero = el.closest(".hero"); facts = hero.querySelector(".facts"); seen = true;
        if (!plain) { box.append(canvas); if (!paint) setup(); eye.observe(el); size.observe(el); }
        update();
      }
      return () => { if (box === el) leave(); };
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
