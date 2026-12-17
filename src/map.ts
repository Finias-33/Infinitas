export type Point = { x: number; z: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const road = (side: number, d: number, l: number) =>
  [
    { x: l, z: -d },
    { x: d, z: l },
    { x: -l, z: d },
    { x: -d, z: -l },
  ][side];
export const edge = 24,
  gate = 10,
  start = { x: 0, z: 4 };
export const pads = [0, 1, 2, 3].flatMap((side) =>
  [-1, 1].flatMap((lane) =>
    [7, 13, 19, gate].map((d) => ({
      ...road(side, d, lane * (d === gate ? 1.5 : 4.6)),
      side,
      lane,
      wall: d === gate,
    })),
  ),
);
export const hills = [-1, 1].flatMap((i) =>
  [-1, 1].flatMap((j) =>
    [
      [11, 16, 3],
      [18, 9, 2.6],
      [20, 20, 4],
      [9, 9, 1.3],
    ].map(([x, z, r]) => ({ x: i * x, z: j * z, r })),
  ),
);
export function walk(
  p: Point,
  dx: number,
  dz: number,
  solid: (i: number) => boolean,
) {
  const valid = (q: Point) =>
    Math.max(Math.abs(q.x), Math.abs(q.z)) < edge - 0.5 &&
    Math.hypot(q.x, q.z) > 3.2 &&
    !hills.some((h) => dist(q, h) < h.r + 0.35) &&
    !pads.some((s, i) => solid(i) && blocked(q, i));
  if (valid({ ...p, x: p.x + dx })) p.x += dx;
  if (valid({ ...p, z: p.z + dz })) p.z += dz;
}
export function blocked(q: Point, i: number) {
  const s = pads[i],
    dx = Math.abs(q.x - s.x),
    dz = Math.abs(q.z - s.z);
  return s.wall
    ? s.side % 2
      ? dx < 1 && dz < 1.9
      : dz < 1 && dx < 1.9
    : dist(q, s) < 1.58;
}
