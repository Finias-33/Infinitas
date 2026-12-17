import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { edge, gate, hills, pads, road, type Point } from "./map";
export const world = new T.Scene(),
  cam = new T.PerspectiveCamera(43, 1, 0.2, 180),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
world.background = new T.Color(0x89d8fa);
world.fog = new T.FogExp2(0xb5ecff, 0.012);
const sun = new T.DirectionalLight(0xffedca, 2.05);
sun.position.set(-18, 32, 12);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -35,
  right: 35,
  top: 35,
  bottom: -35,
  far: 95,
});
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.normalBias = 0.035;
world.add(new T.HemisphereLight(0xfffaff, 0xc7b9df, 1.7), sun);
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const mats = new Map<number, T.MeshStandardMaterial>();
export function shape(
  parent: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  n = 0,
  top = 1,
) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, flatShading: true }));
  const geo =
    n < 0
      ? new T.DodecahedronGeometry(0.56)
      : n
        ? new T.CylinderGeometry(top * 0.5, 0.5, 1, n)
        : new T.BoxGeometry();
  const m = new T.Mesh(geo, mats.get(c));
  parent.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const mergedMat = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
export function batch(g: T.Group) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    list: T.BufferGeometry[] = [];
  g.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    const a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    a.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    const col = new T.BufferAttribute(
      new Float32Array(a.attributes.position.count * 3),
      3,
    );
    for (let i = 0; i < col.count; i++)
      m.material.color.toArray(col.array, i * 3);
    a.setAttribute("color", col);
    list.push(a);
    m.geometry.dispose();
  });
  const m = new T.Mesh(mergeGeometries(list), mergedMat);
  m.castShadow = m.receiveShadow = true;
  g.clear().add(m);
  return m;
}
const land = group(world);
let seed = 334;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function tree(g: T.Group, x: number, y: number, z: number, s: number) {
  shape(g, 0x834629, x, y + s * 0.4, z, s * 0.24, s, s * 0.24, 7, 0.65);
  for (let i = 0; i < 3; i++)
    shape(
      g,
      [0x14765b, 0x219958, 0x75bf37][i],
      x,
      y + s * (0.84 + i * 0.37),
      z,
      s * (1.4 - i * 0.25),
      s,
      s * (1.4 - i * 0.25),
      7,
      0.04,
    ).rotation.y = i;
}
shape(land, 0x86c843, 0, -0.5, 0, 48, 1, 48);
shape(land, 0x38bad9, 0, -3, 0, 200, 0.2, 200);
for (const h of hills) {
  shape(land, 0x71af36, h.x, -0.24, h.z, h.r * 2, h.r * 1.26, h.r * 2, -1);
  tree(land, h.x, h.r * 0.38, h.z, h.r * 0.94);
  tree(land, h.x + h.r * 0.54, h.r * 0.25, h.z + 0.7, h.r * 0.64);
}
for (let i = 0; i < 4; i++) {
  const p = road(i, 12, 0);
  shape(land, 0xedb96e, p.x, 0.01, p.z, i % 2 ? 24 : 6, 0.03, i % 2 ? 6 : 24);
  for (let j = -23; j <= 23; j += 2) {
    const a = road(i, 24, j);
    shape(land, 0x937061, a.x, -2.05, a.z, 3.2, 3.7, 3.2, 7, 0.87);
    shape(land, 0x81c13e, a.x, -0.33, a.z, 2.95, 0.6, 2.95, 7, 0.9);
    if (Math.abs(j) > 4) tree(land, a.x, 0, a.z, 1 + rand() * 1.9);
  }
}
for (let i = 0; i < 1650; i++) {
  const x = rand() * 48 - 24,
    z = rand() * 48 - 24,
    m = Math.min(Math.abs(x), Math.abs(z)),
    r = rand();
  if (m < 3)
    shape(
      land,
      r > 0.45 ? 0xf8cf87 : 0xdda25b,
      x,
      0.028,
      z,
      0.16 + r * 0.49,
      0.015,
      0.22,
      6,
    );
  else if (r < 0.14) shape(land, 0x959a94, x, 0.08, z, 0.55, 0.53, 0.48, -1);
  else if (r < 0.46) {
    for (let j = -1; j <= 1; j++)
      shape(
        land,
        j === 0 && r < 0.27 ? 0xffec83 : 0x589932,
        x + j * 0.1,
        0.12,
        z,
        0.11,
        0.18 + rand() * 0.22,
        0.12,
        4,
        0.25,
      ).rotation.z = -j * 0.4;
  } else
    shape(
      land,
      r > 0.73 ? 0x95d245 : 0x74b841,
      x,
      0.003,
      z,
      r * 1.75,
      0.01,
      r,
      7,
    );
}
for (const p of pads) {
  if (p.wall) {
    for (const t of [-1, 1]) {
      const a = road(p.side, gate, p.lane * 1.5 + t * 1.3);
      shape(land, 0x915f34, a.x, 0.22, a.z, 0.23, 0.45, 0.23, 6);
    }
    shape(
      land,
      0xc68a50,
      p.x,
      0.05,
      p.z,
      p.side % 2 ? 0.7 : 2.7,
      0.08,
      p.side % 2 ? 2.7 : 0.7,
    );
  } else {
    shape(land, 0x71625c, p.x, 0.12, p.z, 2.75, 0.32, 2.75, 10, 0.93);
    shape(land, 0xffe1a2, p.x, 0.3, p.z, 2.55, 0.16, 2.55, 10);
    shape(land, 0xb88656, p.x, 0.39, p.z, 2.15, 0.04, 2.15, 10);
    for (let j = 0; j < 2; j++)
      shape(
        land,
        0xfff6cf,
        p.x,
        0.43,
        p.z,
        j ? 1.1 : 0.32,
        0.07,
        j ? 0.32 : 1.1,
      );
  }
}
batch(land);
// Distant silhouettes are only visible from the title camera.
const backdrop = group(world);
for (let i = -8; i <= 5; i++) {
  const h = 7 + rand() * 12;
  shape(
    backdrop,
    0x49878e,
    i * 9,
    -3,
    -51 + rand() * 8,
    27,
    h * 2,
    30,
    7,
    0.08,
  );
  shape(backdrop, 0x86b8a7, i * 9 + 3, -4, -40, 15, h * 1.45, 16, 6, 0.14);
  if (i % 3 === 0)
    for (let j = -1; j <= 1; j++)
      shape(
        backdrop,
        0xfffbed,
        i * 9 + j * 3,
        12 + Math.cos(i) * 2 - Math.abs(j),
        -30,
        7,
        4,
        6,
        -1,
      );
}
batch(backdrop).castShadow = false;
export const hero = group(world);
export let zoom = 24,
  overview = false;
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
}
window.addEventListener("resize", resize);
resize();
window.addEventListener("wheel", (e) => {
  if (e.target === renderer.domElement)
    zoom = T.MathUtils.clamp(zoom + Math.sign(e.deltaY) * 2, 12, 38);
});
const focus = new T.Vector3(),
  offset = new T.Vector3(0, 17, 13);
export function render(p: Point, dt: number, menu = false) {
  backdrop.visible = menu;
  hero.position.x = p.x;
  hero.position.z = p.z;
  (world.fog as T.FogExp2).density = menu ? 0.018 : 0.003;
  const k = menu ? 1 : 1 - Math.exp(-7 * dt),
    s = Math.max(84, 82 / cam.aspect);
  focus.lerp(
    menu
      ? new T.Vector3(-3.9, 3.23, 1.8)
      : overview
        ? new T.Vector3(0, 0, 2)
        : new T.Vector3(p.x, 0, p.z),
    k,
  );
  offset.lerp(
    menu
      ? new T.Vector3(6, 5, 15)
      : overview
        ? new T.Vector3(0, s, 0.32 * s)
        : new T.Vector3(0, 0.78 * zoom, 0.626 * zoom),
    k,
  );
  cam.position.copy(focus).add(offset);
  cam.lookAt(focus);
  renderer.render(world, cam);
}
export function toggle() {
  overview = !overview;
}
