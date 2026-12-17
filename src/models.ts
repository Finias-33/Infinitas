import * as T from "three";
import { world, shape as m, group, batch, hero, cam, renderer } from "./scene";
import { pads, dist, road, type Point } from "./map";
import { towers, monsters, wave } from "./config";
import type { Game, Event } from "./game";
import type { Building } from "./build";
const stone = 0xffe3b5,
  shade = 0xcfa485,
  iron = 0x354056,
  wood = 0x904529,
  blue = 0x2455ce,
  gold = 0xffb21b,
  red = 0xe53335;
const keep = group(world);
function spire(x: number, z: number, h: number, r: number) {
  const g = group(keep, x, 0, z);
  m(g, stone, 0, h / 2, 0, r, h, r, 10, 0.89);
  for (const y of [0.38, h - 0.4, h])
    m(g, y === h ? wood : shade, 0, y, 0, r * 1.1, 0.24, r * 1.1, 10);
  for (let i = 0; i < 8; i++) {
    const w = group(g);
    w.rotation.y = (i * Math.PI) / 4;
    m(w, iron, 0, h - 0.99, r * 0.45, r * 0.12, 0.64, 0.1, 8);
    m(w, stone, 0, h - 1.34, r * 0.47, r * 0.17, 0.1, 0.16);
  }
  for (let j = 0; j < 3; j++) {
    const d = r * (1.4 - 0.4 * j);
    m(
      g,
      [0x183984, blue, 0x4385ff][j],
      0,
      h + 0.24 + j * r * 0.24,
      0,
      d,
      0.3 + r * 0.19,
      d,
      10,
      j === 2 ? 0 : 0.54,
    );
  }
  m(g, gold, 0, h + r * 0.78, 0, 0.32, 0.39, 0.32, -1);
}
m(keep, shade, 0, 0.3, 0, 6, 0.6, 6, 12);
m(keep, stone, 0, 1.5, 0, 4.1, 2.65, 4);
spire(0, -0.4, 5.4, 2.76);
for (const a of [-1, 1])
  for (const b of [-1, 1])
    spire(a * 1.86, b * 1.79, b === 1 ? 3.18 : 4.2, 1.56);
for (let i = 0; i < 4; i++) {
  const g = group(keep);
  g.rotation.y = (i * Math.PI) / 2;
  m(g, shade, 0, 2.63, 2, 3.4, 0.23, 0.38);
  for (let j = -2; j <= 2; j++) m(g, stone, j * 0.62, 2.95, 2, 0.4, 0.48, 0.38);
  for (let j = -3; j <= 3; j++)
    m(g, wood, j * 0.2, 0.97, 2.09, 0.18, 1.78 - j * j * 0.048, 0.18);
  for (const y of [0.57, 1.23]) m(g, iron, 0, y, 2.21, 1.36, 0.11, 0.12);
  for (let j = -5; j <= 5; j++) {
    const t = (j * Math.PI) / 10;
    m(
      g,
      stone,
      Math.sin(t) * 0.88,
      1.46 + Math.cos(t) * 0.88,
      2.21,
      0.25,
      0.33,
      0.42,
    ).rotation.z = -t;
  }
  for (const a of [-1, 1]) m(g, stone, a * 0.88, 0.8, 2.2, 0.29, 1.4, 0.39);
  m(g, gold, 0, 1.02, 2.33, 0.21, 0.21, 0.13, -1);
}
m(keep, wood, 0, 8.13, -0.4, 0.084, 1.72, 0.084, 8);
m(keep, gold, 0, 9, -0.4, 0.22, 0.22, 0.22, -1);
const flag = group(world, 0, 8.58, -0.4);
m(flag, red, 0.72, 0, 0, 1.44, 0.72, 0.08);
m(flag, gold, 0.68, 0, 0.05, 0.34, 0.34, 0.05).rotation.z = 0.785;
for (const i of [-1, 1])
  m(flag, red, 1.54, i * 0.19, 0, 0.55, 0.25, 0.08).rotation.z = i * 0.32;
const castle = batch(keep);
castle.material = castle.material.clone();
castle.material.transparent = true;
function fighter(g: T.Group, k: number) {
  const c = k < 0 ? blue : monsters[k][5],
    skin = k < 0 ? 0xffbd7b : c;
  for (const a of [-1, 1]) m(g, iron, 0.21 * a, 0.18, 0, 0.34, 0.35, 0.42, 7);
  m(g, c, 0, 0.59, 0, 0.87, 0.65, 0.69, 8, 0.82);
  m(g, iron, 0, 0.43, 0, 0.91, 0.13, 0.73, 8);
  m(g, gold, 0, 0.43, 0.37, 0.22, 0.17, 0.1);
  m(g, skin, 0, 1.07, 0, 1, 0.89, 0.9, -1);
  for (const a of [-1, 1]) {
    m(g, iron, a * 0.174, 1.06, 0.41, 0.085, 0.16, 0.08);
    m(
      g,
      k < 0 ? gold : stone,
      a * 0.17,
      1.17,
      0.41,
      0.22,
      0.064,
      0.07,
    ).rotation.z = k < 0 ? 0 : a * 0.29;
    m(g, k === 2 ? iron : c, a * 0.46, 0.76, 0, 0.36, 0.45, 0.53, -1);
    if (k >= 0 && k !== 5)
      m(
        g,
        stone,
        a * 0.44,
        1.39,
        0,
        0.27,
        k === 6 ? 0.95 : 0.42,
        0.27,
        6,
        0,
      ).rotation.z = -a * 0.46;
  }
  m(g, k === 2 ? iron : c, 0, 1.4, 0, 1.1, 0.46, 1, 9, 0.58);
  m(g, k < 0 ? gold : iron, 0, 1.26, 0, 1.14, 0.11, 1.04, 9);
  if (k < 0 || k === 6) {
    m(g, red, 0, 1.72, -0.06, 0.26, 0.62, 0.69, -1);
    m(g, red, 0, 0.73, -0.44, 0.89, 0.9, 0.16).rotation.x = 0.38;
  }
  if (k === 5 || k < 0 || k === 4) {
    m(g, wood, 0.56, 0.8, 0.39, 0.11, 1.37, 0.11, 7);
    m(
      g,
      k === 4 ? iron : gold,
      0.56,
      1.48,
      0.39,
      k === 4 ? 0.72 : 0.4,
      0.45,
      0.42,
      k === 4 ? 0 : -1,
    );
  }
  if (k === 5)
    for (let i = 0; i < 2; i++)
      m(g, 0xffffff, 0, 1.48, 0.44, i ? 0.13 : 0.39, i ? 0.38 : 0.12, 0.08);
  batch(g);
}
fighter(hero, -1);
hero.scale.setScalar(1.22);
function structure(b: Building) {
  const { i, k, lv, branch: q } = b,
    p = pads[i],
    g = group(world, p.x, 0, p.z),
    c = towers[k][6];
  if (k >= 6) {
    g.rotation.y = (p.side * Math.PI) / 2;
    for (let j = -2; j <= 2; j++) {
      const h = 1 + lv * 0.26 + (j % 2 === 0 ? 0.22 : 0);
      m(g, c, j * 0.56, h / 2, 0, 0.548, h, 0.72, k === 6 ? 7 : 0);
      m(
        g,
        k === 8 ? gold : shade,
        j * 0.56,
        h,
        0,
        0.55,
        0.32,
        0.78,
        5,
        k === 6 ? 0 : 0.93,
      );
    }
    m(g, iron, 0, 0.77, 0, 2.95, 0.19, 0.85);
  } else {
    const h = 1.27 + 0.33 * lv;
    m(g, stone, 0, h / 2 + 0.28, 0, 2.18, h, 2.18, 9, 0.72);
    for (let a = 0; a < lv; a++)
      m(
        g,
        a === 2 ? gold : wood,
        0,
        0.6 + a * 0.52,
        0,
        2.2 - 0.16 * a,
        0.16,
        2.2 - 0.16 * a,
        9,
      );
    m(g, iron, 0, h + 0.28, 0, 2.36, 0.35, 2.36, 9);
    m(g, c, 0, h + 0.5, 0, 2.27, 0.23, 2.27, 9);
    const t = group(g, 0, h + 1, 0);
    t.rotation.y = Math.atan2(-p.x, -p.z);
    if (k === 0 || k === 1) {
      for (let a = 0; a < (q === k + 1 ? 3 : 1); a++) {
        const w = group(t, a === 0 ? 0 : a === 1 ? -0.59 : 0.59, 0, 0);
        m(
          w,
          k ? iron : wood,
          0,
          0.16,
          0.22,
          k ? 0.73 : 0.21,
          1.86,
          k ? 0.73 : 0.21,
          8,
          0.78,
        ).rotation.x = 1.27;
        m(
          w,
          gold,
          0,
          0.39,
          0.91,
          k ? 0.73 : 0.28,
          0.16,
          k ? 0.73 : 0.28,
          8,
        ).rotation.x = 1.27;
        if (!k)
          for (const side of [-1, 1])
            m(w, wood, side * 0.47, 0.14, 0.18, 1, 0.14, 0.2).rotation.y =
              side * 0.42;
      }
    } else {
      for (let a = 0; a < (q === 1 ? 4 : 1); a++) {
        const w = group(
          t,
          Math.sin(a * 2) * 0.65,
          0,
          (1 - Math.cos(a * 2)) * 0.35,
        );
        m(w, k === 4 ? gold : c, 0, 0.48, 0, 0.9, 1.59, 0.9, 5, 0.04);
        m(w, c, 0, 0, 0, 1, 0.95, 1, 6, 0.32).rotation.x = Math.PI;
      }
      for (const s of [-1, 1])
        m(t, iron, s * 0.68, 0.05, 0, 0.26, 1, 0.31, 6).rotation.z = -s * 0.35;
    }
    if (q === 2) m(t, gold, 0, 0.43, 0, 2.16, 0.14, 2.16, 12);
    if (q)
      for (const s of [-1, 1])
        m(t, gold, s * 0.91, 0.01, -0.72, 0.26, 1.86, 0.26, 6, 0);
  }
  batch(g);
  return g;
}
const cache = new Map<string, T.Group>(),
  counts = new Map<string, number>();
function instance(key: string, create: () => T.Group) {
  const i = counts.get(key) || 0;
  counts.set(key, i + 1);
  let g = cache.get(key + i);
  if (!g) {
    g = i ? cache.get(key + 0)!.clone() : create();
    world.add(g);
    cache.set(key + i, g);
  }
  g.visible = true;
  return g;
}
const ring = new T.Mesh(
  new T.RingGeometry(0.98, 1, 80),
  new T.MeshBasicMaterial({ color: 0xfffd9b, side: T.DoubleSide }),
);
ring.rotation.x = -Math.PI / 2;
world.add(ring);
const caster = new T.Raycaster();
export function pick(x: number, y: number) {
  caster.setFromCamera(
    new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
    cam,
  );
  const v = new T.Vector3();
  caster.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -0.36), v);
  let best = -1,
    d = 1.55;
  pads.forEach((p, i) => {
    const r = dist(p, v);
    if (r < d) {
      best = i;
      d = r;
    }
  });
  for (const [key, g] of built)
    if (g.visible && caster.intersectObject(g).length) return key;
  return best;
}
const built = new Map<number, T.Group>();
export function project(p: Point, h = 1) {
  const a = new T.Vector3(p.x, h, p.z).project(cam);
  return [((a.x + 1) * innerWidth) / 2, ((1 - a.y) * innerHeight) / 2];
}
const sparks: { p: Point; to?: Point; t: number; name: string; r: number }[] =
  [];
export function effect(e: Event) {
  if (["bolt", "ice", "blast", "fire", "heal", "build"].includes(e.name))
    sparks.push({
      p: { x: e.p.x, z: e.p.z },
      to: e.to,
      t: 0.32,
      name: e.name,
      r: e.r || 1,
    });
}
export function models(
  game: Game,
  dt: number,
  selected: number,
  radius: number,
  moving: boolean,
  menu: boolean,
) {
  counts.clear();
  cache.forEach((g) => (g.visible = false));
  const time = performance.now() / 1000;
  castle.material.opacity =
    !menu && Math.abs(game.p.x) < 3.4 && game.p.z < 0 && game.p.z > -9
      ? 0.27
      : 1;
  flag.rotation.y = Math.sin(time * 3) * 0.23;
  hero.position.y =
    Math.abs(Math.sin(time * (moving ? 13 : 3))) * (moving ? 0.23 : 0.05);
  hero.rotation.z = moving ? Math.sin(time * 14) * 0.11 : 0;
  hero.rotation.x = game.cd > 0.4 ? -0.19 : 0;
  hero.visible = !menu;
  for (const [i, g] of built)
    if (!game.buildings[i]) {
      world.remove(g);
      (g.children[0] as T.Mesh).geometry.dispose();
      built.delete(i);
    }
  for (const b of Object.values(game.buildings)) {
    const key = [b.k, b.lv, b.branch].join("-");
    let g = built.get(b.i);
    if (g?.name !== key) {
      if (g) {
        world.remove(g);
        (g.children[0] as T.Mesh).geometry.dispose();
      }
      g = structure(b);
      g.name = key;
      built.set(b.i, g);
      g.scale.y = 0.03;
    }
    g.scale.y = Math.min(1, g.scale.y + dt * 4);
  }
  ring.visible = selected >= 0 && radius > 0;
  if (ring.visible) {
    const p = pads[selected];
    ring.position.set(p.x, 0.19, p.z);
    ring.scale.setScalar(radius);
  }
  for (const e of game.enemies) {
    const g = instance("mob" + e.type + "-", () => {
      const g = group(world);
      fighter(g, e.type);
      return g;
    });
    g.position.set(
      e.x,
      Math.abs(Math.sin(game.time * (5 + e.type) + e.id)) * 0.13,
      e.z,
    );
    g.scale.setScalar(
      monsters[e.type][6] * (e.elite ? 1.15 : 1) * (e.flash > 0 ? 1.16 : 1),
    );
    if (e.burn > 0)
      particle(0xff6326, e, 1.68 + Math.sin(time * 10) * 0.21, 0.48);
    if (e.ice > 0) particle(0x6cdfff, e, 0.53, 1.42);
    g.rotation.y = (-e.side * Math.PI) / 2;
    g.rotation.z = e.ice > 0 ? 0 : Math.sin(game.time * 9 + e.id) * 0.09;
  }
  function particle(c: number, p: Point, h: number, size: number) {
    const g = instance("fx" + c + "-", () => {
      const g = group(world);
      m(g, c, 0, 0, 0, 1, 1, 1, -1);
      return g;
    });
    g.position.set(p.x, h, p.z);
    g.scale.setScalar(size);
    return g;
  }
  for (const b of game.shots)
    if (b.wait <= 0)
      particle(
        [gold, iron, blue, 0xc892ff][b.kind],
        b,
        1.4,
        b.kind === 1 ? 0.63 : 0.36,
      );
  for (const f of game.pools) particle(0xff5000, f, 0.13, 4.4).scale.y = 0.15;
  for (let j = sparks.length - 1; j >= 0; j--) {
    const f = sparks[j];
    f.t -= dt;
    if (f.t < 0) {
      sparks.splice(j, 1);
      continue;
    }
    const c =
      f.name === "ice"
        ? 0x69ffff
        : f.name === "bolt"
          ? 0xe5adff
          : f.name === "heal"
            ? 0x55ff84
            : f.name === "fire"
              ? red
              : gold;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        r = (1 - f.t / 0.32) * f.r;
      particle(
        c,
        f.to && f.name === "bolt"
          ? {
              x: f.p.x + ((f.to.x - f.p.x) * i) / 12,
              z: f.p.z + ((f.to.z - f.p.z) * i) / 12,
            }
          : { x: f.p.x + Math.cos(a) * r, z: f.p.z + Math.sin(a) * r },
        0.7 + Math.sin(a * 5 + time) * 0.32 + f.t * 3,
        f.t * 1.23,
      );
    }
  }
}
