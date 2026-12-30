import { BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from "three";

/** Trees as [x, ground, z, crown radius, trunk height]. The front of the campus is +z. */
const TREES = [
  [25, 3.4, 17.5, 5, 5.4], [-52, 0, 27, 7, 5.4], [-27, 0, 39, 4.6, 3.4], [23, 0, 42, 4.8, 3], [51, 0, 24, 6.4, 4.6], [56, 0, -14, 7.6, 7], [52, 0, -38, 7, 6.4],
  [22, 0, -43, 7, 7.4], [-4, 0, -40, 6, 6], [-30, 0, -40, 7, 6.4], [-56, 0, -4, 7, 6], [-57, 0, -27, 6.4, 6], [-27.6, 3.4, -8.6, 3.2, 3.6], [38, 0, 40, 5.4, 3.8],
  [-41, 0, 36, 4.4, 2.6], [-68, 0, 12, 7, 5.6], [70, 0, 8, 7.4, 6], [2, 0, -58, 7, 6.6], [40, 0, -58, 7.4, 7], [-62, 0, -50, 7.4, 7],
];
/** Bushes stand straight on the ground. */
const BUSHES = [
  [-12.6, 0, 27.4, 2.3], [11.6, 0, 27.2, 2.2], [27, 0, 27.6, 2.6], [34, 0, 27, 2], [43.5, 0, 17, 2.6], [-41, 0, 27, 2.2], [-36.4, 0, 32.6, 2.4], [-13.6, 0, 33.6, 2.6], [12.4, 0, 37, 2.6],
  [-28.6, 3.4, 15.4, 1.7], [-26, 3.4, 14.2, 1.4], [-13, 3.4, 12.6, 1.7], [-31, 3.4, 20.6, 1.6], [2, 3.4, 13.2, 1.5], [11.6, 3.4, 12.8, 1.4], [33, 3.4, 17.6, 1.8], [38.6, 3.4, 20.6, 1.6], [-44, 3.4, 1.4, 1.5],
  [48.6, 0, 4, 2.4], [49, 0, -22, 2.6], [32, 0, -34.6, 2.4], [8, 0, -34.8, 2.6], [-16, 0, -34.6, 2.3], [-42, 0, -34.6, 2.6], [-48.6, 0, 14, 2.4], [-48.8, 0, -14, 2.6], [-22, 0, 45, 2.4], [5, 0, 46, 2.6], [-8, 0, 47, 2.2],
];

export function plant(small: boolean) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a: number, b: number) => a + (b - a) * rnd();
  const spots: Matrix4[] = [], tints: Color[] = [], cores: Matrix4[] = [], shades: Color[] = [], wood: Matrix4[] = [];
  const it = new Object3D(), up = new Vector3(0, 1, 0), front = new Vector3(0, 0, 1), turn = new Quaternion(), dir = new Vector3(), at = new Vector3();
  const leaf = small ? .84 : .56, thick = small ? 1.05 : 1.55;

  const crown = (x: number, y: number, z: number, r: number, flat: number, hue: number) => {
    const puffs = [[x, y, z, r * .62]], n = Math.round(5 + r * 1.3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + rnd(), e = between(-.35, .95), d = r * between(.5, .68);
      puffs.push([x + Math.cos(a) * Math.cos(e) * d, y + Math.sin(e) * d * flat, z + Math.sin(a) * Math.cos(e) * d, r * between(.34, .5)]);
    }
    puffs.forEach(([px, py, pz, pr], me) => {
      it.position.set(px, py, pz); it.quaternion.identity(); it.scale.setScalar(pr * .9); it.updateMatrix();
      cores.push(it.matrix.clone()); shades.push(new Color().setHSL(hue, .5, .045));
      const count = Math.round(4 * Math.PI * pr * pr * thick / (leaf * leaf));
      for (let i = 0; i < count; i++) {
        const v = 1 - 2 * (i + .5) / count, a = i * 2.39996; // spread evenly over the ball
        dir.set(Math.cos(a) * Math.sqrt(1 - v * v), v, Math.sin(a) * Math.sqrt(1 - v * v));
        if (dir.y < -.75) continue;
        at.set(px, py, pz).addScaledVector(dir, pr * between(.88, 1.1));
        if (puffs.some(([qx, qy, qz, qr], other) => other !== me && (at.x - qx) ** 2 + (at.y - qy) ** 2 + (at.z - qz) ** 2 < (qr * .84) ** 2)) continue;
        const open = Math.min(1, Math.max(0, .42 + dir.y * .34 + (at.y - y) / r * .3));
        dir.x += between(-.55, .55); dir.y += between(-.2, .75); dir.z += between(-.55, .55);
        turn.setFromAxisAngle(front, between(0, 6.28));
        it.position.copy(at); it.quaternion.setFromUnitVectors(front, dir.normalize()).multiply(turn); it.scale.setScalar(leaf * between(.75, 1.3)); it.updateMatrix();
        spots.push(it.matrix.clone()); tints.push(new Color().setHSL(hue + between(-.018, .02), between(.44, .62), (.05 + .155 * open) * between(.8, 1.2)));
      }
    });
  };
  const branch = (a: Vector3, b: Vector3, r: number) => {
    it.position.copy(a).add(b).multiplyScalar(.5); it.quaternion.setFromUnitVectors(up, dir.copy(b).sub(a).normalize()); it.scale.set(r, a.distanceTo(b), r); it.updateMatrix(); wood.push(it.matrix.clone());
  };
  for (const [x, y, z, r, h] of TREES) {
    const fork = new Vector3(x + between(-.3, .3), y + h * .62, z + between(-.3, .3));
    branch(new Vector3(x, y - .4, z), fork, r * .085 + .12);
    for (let i = 0; i < 5; i++) branch(fork.clone().setY(fork.y - .2), new Vector3(x + Math.cos(i * 1.26 + r) * r * .48, y + h + r * .5, z + Math.sin(i * 1.26 + r) * r * .48), r * .042 + .05);
    crown(x, y + h + r * .55, z, r, .82, between(.205, .262));
  }
  for (const [x, y, z, r] of BUSHES) crown(x, y + r * .3, z, r, .7, between(.2, .268));
  // Woods in the distance, round shapes only. On a narrow screen the camera stands further back, so they do too
  for (let i = 0; i < (small ? 420 : 1100); i++) {
    const a = rnd() * 6.283, far = (small ? 230 : 100) + 480 * rnd() ** 1.35, r = between(3, 6.5);
    it.position.set(Math.cos(a) * far, r * .45, Math.sin(a) * far); it.rotation.set(0, rnd() * 6, 0); it.scale.set(r * between(1, 1.7), r * between(.75, 1.15), r * between(1, 1.7)); it.updateMatrix();
    cores.push(it.matrix.clone()); shades.push(new Color().setHSL(between(.2, .27), .46, between(.07, .13)));
  }

  const time = { value: 0 };
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute([0, -.5, 0, .36, .02, -.14, 0, .6, .02, 0, -.5, 0, 0, .6, .02, -.36, .02, -.14], 3));
  shape.computeVertexNormals();
  const green = new MeshStandardMaterial({ color: "#fff", roughness: .72, side: DoubleSide });
  green.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec3 home=vec3(instanceMatrix[3]);float gust=sin(time*.9+home.x*.13+home.z*.09)*.5+.5;transformed.z+=sin(time*(2.1+fract(home.x)*1.6)+home.y*3.)*.10*(.4+gust);`)
      .replace("#include <project_vertex>", `mvPosition=vec4(transformed,1.);mvPosition=instanceMatrix*mvPosition;mvPosition.xz+=vec2(sin(time*.7+home.x*.1),cos(time*.6+home.z*.1))*.07*gust;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)
      .replace("void main() {", "void main() {\nvec4 mvPosition;");
  };
  const ball = new IcosahedronGeometry(1, 3), p = ball.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + .09 * Math.sin(x * 5 + y * 3) * Math.sin(z * 6 + x * 2) + .07 * Math.sin(y * 9 + z * 7) * Math.sin(x * 11);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  ball.setAttribute("normal", new IcosahedronGeometry(1, 3).getAttribute("normal")); // round shading, no facets
  const bark = new MeshStandardMaterial({ color: "#5b4433", roughness: 1 }), body = new MeshStandardMaterial({ roughness: 1 });
  // Leafy light and dark, so far trees do not look like stones
  body.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 spot;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nspot=(instanceMatrix*vec4(position,1.)).xyz;");
    shader.fragmentShader = `varying vec3 spot;\n${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      vec3 s=spot*1.5+sin(spot.yzx*2.7)*.8;float leafy=sin(s.x*2.1)*sin(s.y*2.3)*sin(s.z*1.9)+.6*sin(s.x*5.3+s.y)*sin(s.y*4.7+s.z)*sin(s.z*5.1);diffuseColor.rgb*=clamp(1.+leafy*1.1,.35,2.);`);
  };
  const all = [new InstancedMesh(shape, green, spots.length), new InstancedMesh(ball, body, cores.length), new InstancedMesh(new CylinderGeometry(.72, 1, 1, 9, 1), bark, wood.length)];
  spots.forEach((m, i) => { all[0].setMatrixAt(i, m); all[0].setColorAt(i, tints[i]); });
  cores.forEach((m, i) => { all[1].setMatrixAt(i, m); all[1].setColorAt(i, shades[i]); });
  wood.forEach((m, i) => all[2].setMatrixAt(i, m));
  for (const mesh of all) { mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; }
  return { all, time };
}
