import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, FogExp2, HemisphereLight,
  LinearFilter, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PointLight, Points, PointsMaterial, RepeatWrapping, Scene,
  ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { cameraAt } from "./monument-camera";
import { plant } from "./monument-trees";

const NOISE = `
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+17.;a*=.5;}return v;}`;

const CLOUDS = "/assets/taxila/";

/** The sky of this minute, with the mountains and clouds of the first screen. It ends in the page's own colours. */
const sky = () => new ShaderMaterial({
  side: BackSide, depthWrite: false,
  uniforms: {
    top: { value: new Color() }, low: { value: new Color() }, sun: { value: new Vector3() }, warm: { value: new Color() }, cloud: { value: new Color() }, night: { value: 0 }, time: { value: 0 }, puffs: { value: 0 },
    nearA: { value: null }, nearB: { value: null }, nearC: { value: null },
  },
  vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `uniform vec3 top,low,sun,warm,cloud;uniform float night,time,puffs;uniform sampler2D nearA,nearB,nearC;varying vec3 d;${NOISE}
  float peak(float a,float at,float w,float h){float x=abs(mod(a-at+3.14159,6.28318)-3.14159)/w;return h*pow(max(0.,1.-x),1.35);}
  vec3 dec(vec3 v){vec3 y=pow(v,vec3(2.2));return y/max(vec3(1.)-y,vec3(.004));}
  // Six pictures of light in one row of clouds, mixed for where the sun stands now
  vec4 puff(vec2 q,vec3 to){
    if(q.y<0.||q.y>1.)return vec4(0.);
    float a=textureLod(nearC,q,0.).r;if(a<.006)return vec4(0.);
    vec3 p=dec(textureLod(nearA,q,0.).rgb),r=dec(textureLod(nearB,q,0.).rgb),f=normalize(vec3(to.x,0.,to.z));
    vec3 s=vec3(dot(sun,vec3(-f.z,0.,f.x)),max(sun.y,0.),-dot(sun,f)),k=s*s;
    float lit=p.r*step(0.,s.x)*k.x+p.g*step(s.x,0.)*k.x+p.b*k.y+r.r*step(0.,s.z)*k.z+r.g*step(s.z,0.)*k.z;
    vec3 l=(lit*cloud+r.b*mix(low,top,.35)*1.5)/a;
    return vec4(l*(2.51*l+.03)/(l*(2.43*l+.59)+.14),a);
  }
  void main(){
    vec3 v=normalize(d);float h=max(v.y,0.),a=atan(v.z,v.x);
    vec3 c=mix(low,top,smoothstep(.0,.55,h));
    float s=max(dot(v,sun),0.);
    c+=warm*(pow(s,6.)*.14+pow(s,60.)*.22+smoothstep(.99935,.9997,s)*(1.-night))*(1.-night*.75);
    vec2 at=v.xz/(h+.35)*130.;float star=hash(floor(at));
    c+=vec3(.85,.92,1.)*step(.9955,star)*smoothstep(.32,.08,length(fract(at)-.5))*smoothstep(.1,.45,h)*night*(.65+.35*sin(time*1.6+star*4e3));
    vec2 q=mat2(.86,.5,-.5,.86)*(v.xz/(h+.22))+vec2(time*.003,0.);q+=(vec2(noise(q*1.6),noise(q*1.6+7.))-.5)*.5;
    float wisp=smoothstep(.52,.86,fbm(q*vec2(1.1,7.)))*smoothstep(.42,.7,noise(q*vec2(.8,1.2)+3.))*smoothstep(.12,.24,h)*(1.-smoothstep(.36,.7,h));
    c=mix(c,mix(low,cloud*.42,.6),wisp*mix(.75,.12,night));
    if(puffs>0.){vec4 w=puff(vec2(a*.47746-time*.0009,1.-(asin(v.y)-.004)/.30),v);c=mix(c,mix(w.rgb,low,.12),w.a*puffs);}
    float rough=(fbm(vec2(cos(a),sin(a))*9.)-.5)*.022+(noise(vec2(cos(a),sin(a))*46.)-.5)*.006;
    float r1=max(max(peak(a,-1.92,.34,.112),peak(a,-1.42,.30,.10)),max(max(peak(a,-1.2,.24,.082),peak(a,-.62,.42,.118)),max(peak(a,.25,.36,.09),max(peak(a,1.1,.5,.104),max(peak(a,1.9,.34,.08),max(peak(a,2.7,.44,.116),peak(a,-2.6,.38,.09)))))));
    r1=max(r1,.03)+rough*smoothstep(0.,.06,r1);
    vec3 blue=mix(low,top,.55)*mix(.8,.62,night),hill=mix(mix(low,blue,.62),blue,smoothstep(.0,.085,v.y))*(.94+.14*fbm(vec2(a*16.,v.y*60.)));
    c=mix(c,hill,smoothstep(.0018,-.0018,v.y-r1));
    c=mix(c,low,smoothstep(.05,-.004,v.y)*.6);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`,
});

type Clock = { hour: number; alt: number; night: number; top: string; low: string; day: { noon: number }; watch: (f: () => void) => () => void };

/** Where the flames of the pot lamps burn, as x, height, z. */
const LAMPS = [
  -34, 5.3, 29.4, -17.6, 5.3, 29.4, -23, 5.3, 23.4, 13, 5.3, 23.2, 22.2, 5.3, 23.2, 41, 5.3, 23.2, -3.7, 10.7, 9.3, -10.4, 5.3, 17.9, 7.4, 10.7, 9.3, 35.4, 10.7, 9.3, -23.2, 5.3, 18.6, -17, 5.3, 18.6,
  8.2, 6.1, 39.2, -8.2, 6.1, 39.2, 45.4, 10.7, -29.2, -9.3, 10.7, -29.2, -45.2, 5.3, -31.2, -45.2, 5.3, 23.2, 18, 10.7, -29.2,
];

/** The hill campus, live. `progress` is how far the film has played, from 0 to 1. */
export async function startMonument(canvas: HTMLCanvasElement, progress: () => number, signal: AbortSignal, onReady: () => void, onLost: () => void) {
  const small = matchMedia("(max-width:700px)").matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const loads: { dispose(): void }[] = [renderer];
  signal.addEventListener("abort", () => loads.forEach((item) => item.dispose()));
  canvas.addEventListener("webglcontextlost", () => { if (!signal.aborted) onLost(); }, { signal });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // only the hour moves the shadows

  const textures = new TextureLoader(), at3d = "/assets/3d/";
  const [model, ...maps] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${at3d}campus.glb`),
    ...["ashlar", "ashlar-n", "rock", "rock-n"].map((name) => textures.loadAsync(`${at3d}${name}.webp`)),
  ]);
  if (signal.aborted) return;
  maps.forEach((map, i) => {
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.setScalar(i < 2 ? 1 / 6 : 1 / 3); // how many metres each drawing covers
    map.anisotropy = 8;
    if (i % 2 === 0) map.colorSpace = SRGBColorSpace;
    loads.push(map);
  });
  const [ashlar, joints, rock, grain] = maps;

  const scene = new Scene(), camera = new PerspectiveCamera(34, 1, 1, 1500), haze = scene.fog = new FogExp2("#fff", .0021);
  // Behind each great door burns a warm light, by day as well
  const curtain = document.createElement("canvas");
  curtain.width = 32; curtain.height = 64;
  const brush = curtain.getContext("2d")!, warmth = brush.createLinearGradient(0, 0, 0, 64);
  [["#7a3f0c", 0], ["#d9811f", .22], ["#f2a033", .6], ["#a85a14", 1]].forEach(([tone, at]) => warmth.addColorStop(at as number, tone as string));
  brush.fillStyle = warmth; brush.fillRect(0, 0, 32, 64);
  for (let x = 0; x < 32; x += 4) { brush.fillStyle = `rgb(60 24 4/${.08 + (x * 7 % 5) * .05})`; brush.fillRect(x, 0, 2, 64); }
  const amber = new CanvasTexture(curtain);
  amber.colorSpace = SRGBColorSpace;
  loads.push(amber);
  const bump = new Vector2(1.25, 1.25);
  const materials: Record<string, MeshStandardMaterial> = {
    ashlar: new MeshStandardMaterial({ color: "#eccba1", map: ashlar, normalMap: joints, normalScale: bump, vertexColors: true, roughness: .96 }),
    rock: new MeshStandardMaterial({ color: "#efcfa6", map: rock, normalMap: grain, normalScale: bump, vertexColors: true, roughness: .96 }),
    pave: new MeshStandardMaterial({ color: "#cdb491", map: ashlar, normalMap: joints, vertexColors: true, roughness: 1 }),
    grass: new MeshStandardMaterial({ color: "#6d7f3c", map: rock, vertexColors: true, roughness: 1 }),
    niche: new MeshStandardMaterial({ color: "#2a1c12", roughness: 1, side: DoubleSide }),
    door: new MeshStandardMaterial({ color: "#201208", emissive: "#fff", emissiveMap: amber, roughness: 1 }),
    gold: new MeshStandardMaterial({ color: "#eda92f", roughness: .34, metalness: .45, emissive: "#5a3200" }),
    glow: new MeshStandardMaterial({ color: "#5a4128", emissive: "#ffb85c" }),
  };
  model.scene.updateMatrixWorld(true);
  model.scene.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const name = (part.material as Material).name, shade = part.geometry.getAttribute("color");
    // The baked shade is soft. Lift it, because the sun's own shadows come on top.
    if (shade) for (let i = 0; i < shade.count; i++) for (let k = 0; k < 3; k++) shade.setComponent(i, k, .3 + .7 * Math.sqrt(shade.getComponent(i, k)));
    part.material = materials[name];
    part.castShadow = part.receiveShadow = name !== "glow" && name !== "door";
    loads.push(part.geometry, materials[name]);
  });
  scene.add(model.scene);

  const woods = plant(small);
  scene.add(...woods.all);
  for (const mesh of woods.all) loads.push(mesh, mesh.geometry, mesh.material as Material);

  // The fields round the city, greener here and drier there
  const fields = new MeshStandardMaterial({ color: "#5f7337", roughness: 1 });
  fields.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec2 field;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nfield=position.xy;");
    shader.fragmentShader = `varying vec2 field;${NOISE}\n${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      float patchy=fbm(field*.035),blades=noise(field*2.3)*.35+noise(field*7.)*.35+noise(field*vec2(31.,19.))*.3;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.10),smoothstep(.48,.78,patchy)*.6)*(.38+.5*patchy+.8*blades);`);
  };
  const land = new Mesh(new CircleGeometry(900, 64), fields);
  land.rotation.x = -Math.PI / 2;
  land.receiveShadow = true;
  scene.add(land);
  loads.push(fields, land.geometry);

  const spot = document.createElement("canvas");
  spot.width = spot.height = 64;
  const pen = spot.getContext("2d")!, soft = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, "rgb(255 214 150)"); soft.addColorStop(.18, "rgb(255 170 80/.55)"); soft.addColorStop(1, "rgb(255 140 50/0)");
  pen.fillStyle = soft; pen.fillRect(0, 0, 64, 64);
  const halo = new PointsMaterial({ map: new CanvasTexture(spot), size: 7, transparent: true, blending: AdditiveBlending, depthWrite: false });
  const halos = new Points(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(LAMPS, 3)), halo);
  scene.add(halos);
  loads.push(halo, halo.map!, halos.geometry);

  const heaven = sky(), dome = new Mesh(new SphereGeometry(1000, 48, 32), heaven);
  scene.add(dome);
  loads.push(heaven, dome.geometry);
  // The clouds may come a moment later than the rest
  Promise.all(["near-a", "near-b", "near-c"].map((name) => textures.loadAsync(`${CLOUDS}${name}.avif`))).then((rows) => {
    if (signal.aborted) return rows.forEach((row) => row.dispose());
    rows.forEach((row, i) => { row.wrapS = RepeatWrapping; row.generateMipmaps = false; row.minFilter = LinearFilter; row.flipY = false; heaven.uniforms[["nearA", "nearB", "nearC"][i]].value = row; loads.push(row); });
    heaven.uniforms.puffs.value = 1;
    dirty = 1;
  }, () => {});

  const sun = new DirectionalLight(), air = new HemisphereLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 62, bottom: -62, near: 20, far: 300 });
  sun.shadow.normalBias = .12;
  sun.shadow.bias = -.0004;
  scene.add(sun, air);
  const fires = [[1, 12, 13], [20, 16, 2], [-20, 9, 13], [1, 9, 34], [20, 12, -27]].map(([x, y, z]) => {
    const fire = new PointLight("#ffb068", 0, 46, 1.4);
    fire.position.set(x, y, z);
    scene.add(fire);
    return fire;
  });

  const clock = window.taksh as unknown as Clock | undefined, white = new Color("#fff"), gold = new Color("#ff9a4d"), moon = new Color("#8fb4ff");
  const light = () => {
    const { hour = 11, alt = 45, night = 0, top = "#2a548f", low = "#5d8bb4", day = { noon: 12.6 } } = clock ?? {};
    // The real sun, but never flat behind the hills or straight overhead. At night, the moon.
    const up = night > .5 ? 48 : Math.min(58, Math.max(9, alt)), side = night > .5 ? .7 : Math.max(-1.25, Math.min(1.25, (hour - day.noon) * .26));
    const e = up * Math.PI / 180, low1 = 1 - Math.min(1, Math.max(0, (alt - 4) / 26)), dusk = 1 - Math.min(1, Math.abs(night - .5) * 2);
    sun.position.set(Math.sin(side) * Math.cos(e), Math.sin(e), Math.cos(side) * Math.cos(e)).multiplyScalar(150);
    sun.color.copy(night > .5 ? moon : white.clone().lerp(gold, low1 * .8));
    sun.intensity = night > .5 ? .7 + night * .6 : (4.3 - low1 * .9) * (1 - night * 1.4);
    air.color.set(low).lerp(night > .5 ? moon : white, .5 - night * .2);
    air.groundColor.set("#7c654b").lerp(new Color(top), night * .8);
    air.intensity = 2.5 - night * .7 + dusk * .4;
    const u = heaven.uniforms;
    u.top.value.set(top); u.low.value.set(low); u.night.value = night;
    u.sun.value.copy(sun.position).normalize();
    u.warm.value.copy(night > .5 ? moon : white).lerp(gold, night > .5 ? 0 : low1);
    u.cloud.value.copy(sun.color).multiplyScalar(night > .5 ? .07 : 1.5 * (1 - night * 1.5));
    haze.color.set(low);
    const lamps = Math.min(1, Math.max(night, low1 * .55));
    materials.door.emissiveIntensity = .8 + lamps * .5;
    materials.glow.emissiveIntensity = .5 + lamps * 1.6;
    halo.opacity = .12 + lamps * .8;
    fires.forEach((fire) => { fire.intensity = lamps * 190; });
    renderer.shadowMap.needsUpdate = true;
  };
  light();
  if (clock) signal.addEventListener("abort", clock.watch(light));

  // ---- Turning it by hand ----
  let yaw = 0, spin = 0, held: number | null = null, lastX = 0, dirty = 1;
  const stage = canvas.parentElement!;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || held !== null) return;
    held = e.pointerId; lastX = e.clientX; spin = 0;
    canvas.setPointerCapture(held);
    stage.classList.add("held");
  }, { signal });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== held) return;
    const by = (e.clientX - lastX) * -.0055;
    lastX = e.clientX; yaw += by; spin = by; dirty = 1;
  }, { signal });
  const drop = (e: PointerEvent) => {
    if (e.pointerId !== held) return;
    held = null;
    stage.classList.remove("held");
    stage.classList.add("turned");
  };
  canvas.addEventListener("pointerup", drop, { signal });
  canvas.addEventListener("pointercancel", drop, { signal });
  canvas.addEventListener("keydown", (e) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (way) { spin = way * .05; e.preventDefault(); }
  }, { signal });

  // ---- Size, and drawing only while it is on screen ----
  let raf = 0, last = 0, at = progress(), slow = 0, ratio = Math.min(devicePixelRatio, small ? 1.75 : 2), odd = false, seen = false;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Words sit on the left of a wide screen and at the foot of a tall one, so the monument makes room for them.
    if (w > 900) camera.setViewOffset(w, h, -w * .17, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * .12, w, h);
    camera.updateProjectionMatrix();
    dirty = 1;
  };
  const draw = (now: number) => {
    raf = 0;
    if (!seen || document.hidden || signal.aborted) { last = 0; return; }
    raf = requestAnimationFrame(draw);
    const dt = last ? Math.min(.1, (now - last) / 1000) : .016, to = progress();
    last = now;
    at += (to - at) * (1 - Math.exp(-dt * 7));
    if (held === null && spin) { yaw += spin * dt * 60; spin *= Math.exp(-dt * 3.2); if (Math.abs(spin) < 1e-4) spin = 0; }
    const moving = dirty || spin || held !== null || Math.abs(to - at) > 2e-4;
    dirty = 0;
    if (!moving && (odd = !odd)) return; // at rest only leaves and clouds move: half the frames will do
    const time = now / 1000;
    heaven.uniforms.time.value = woods.time.value = time;
    halo.size = 7 + Math.sin(time * 9) * .25 + Math.sin(time * 5.3) * .3;
    cameraAt(camera, at, yaw, camera.aspect);
    dome.position.copy(camera.position).setY(0);
    renderer.render(scene, camera);
    // A slow machine gets fewer pixels, never fewer frames
    if (moving && dt > .024) { if (++slow > 24 && ratio > 1) { ratio = Math.max(1, ratio * .75); slow = 0; size(); } } else if (slow) slow -= .5;
  };
  const wake = () => { if (seen && !document.hidden) raf ||= requestAnimationFrame(draw); };
  const eye = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); });
  const resized = new ResizeObserver(() => { size(); wake(); });
  signal.addEventListener("abort", () => { eye.disconnect(); resized.disconnect(); cancelAnimationFrame(raf); });
  document.addEventListener("visibilitychange", wake, { signal });
  size();
  cameraAt(camera, at, yaw, camera.aspect);
  dome.position.copy(camera.position).setY(0);
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) return;
  renderer.render(scene, camera);
  eye.observe(stage);
  resized.observe(stage);
  onReady();
}
