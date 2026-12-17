import { Pool } from "./pool";
import { Base, type Building } from "./build";
import {
  walk,
  dist,
  start,
  road,
  edge,
  pads,
  gate,
  blocked,
  type Point,
} from "./map";
import { wave, boons, vitality, monsters, economy, heroStats } from "./config";
export type Enemy = Point & {
  type: number;
  id: number;
  hp: number;
  max: number;
  side: number;
  lane: number;
  d: number;
  l: number;
  elite: boolean;
  cd: number;
  slow: number;
  ice: number;
  burn: number;
  dot: number;
  flash: number;
  skill: number;
  siege: number;
};
type Shot = Point & {
  dx: number;
  dz: number;
  wait: number;
  target: number;
  damage: number;
  speed: number;
  pierce: number;
  splash: number;
  chain: number;
  kind: number;
  crit: boolean;
  hits: number[];
};
export type Event = {
  name: string;
  p: Point;
  to?: Point;
  value?: string;
  r?: number;
};
const origin = { x: 0, z: 0 };
export class Game extends Base {
  p = { ...start };
  hp = economy.keep;
  gold = economy.initial;
  points = 0;
  w = 1;
  phase: "ready" | "fight" | "lost" | "won" = "ready";
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  queue: ReturnType<typeof wave>["queue"] = [];
  spawn = 0;
  uid = 0;
  cd = 0;
  time = 0;
  delay = 1;
  levels = heroStats.map(() => 0);
  emit = (e: Event) => {};
  offers: number[] = [];
  perks = boons.map(() => 0);
  roll() {
    const options = boons
      .map((_, i) => i)
      .filter(
        (i) =>
          !(i === 2 && this.hp === this.capacity) &&
          !(
            i === 4 &&
            !Object.values(this.buildings).some((b) => b.hp < this.max(b))
          ),
      );
    this.offers = [];
    while (this.offers.length < 3)
      this.offers.push(
        options.splice(Math.floor(Math.random() * options.length), 1)[0],
      );
  }
  choose(i: number) {
    if (!this.offers.includes(i)) return false;
    this.perks[i]++;
    this.offers = [];
    if (i === 1) this.gold += 125;
    if (i === 2) this.hp = Math.min(this.capacity, this.hp + 160);
    if (i === 4)
      for (const b of Object.values(this.buildings))
        b.hp = Math.min(this.max(b), b.hp + this.max(b) * 0.5);
    if (i === 5) this.points++;
    return true;
  }
  override haste() {
    return super.haste() + this.perks[3] * 0.06;
  }
  #mobs = new Pool<Enemy>();
  #missiles = new Pool<Shot>();
  #lanes: Enemy[][] = [[], [], [], []];
  #targets = new Map<number, Enemy>();
  index() {
    this.#targets.clear();
    for (const list of this.#lanes) list.length = 0;
    for (const e of this.enemies) {
      this.#lanes[e.side].push(e);
      this.#targets.set(e.id, e);
    }
  }
  override buy(i: number, k: number, action = 0) {
    if (!this.buildings[i] && this.enemies.some((e) => blocked(e, i)))
      return false;
    return super.buy(i, k, action);
  }
  begin() {
    if (this.phase !== "ready" || this.offers.length) return;
    const plan = wave(this.w);
    this.queue = plan.queue;
    this.delay = plan.delay;
    this.emergency = true;
    this.phase = "fight";
    this.spawn = 0;
  }
  spawnOffset() {
    const id = this.uid + 1;
    return ((Math.floor(id / 2) + id) % 2 ? 1 : -1) * (0.85 + (id % 5) * 0.31);
  }
  add() {
    const { type, side, elite } = this.queue.shift()!,
      l = this.spawnOffset(),
      id = ++this.uid,
      lane = Math.sign(l);
    const max = vitality(type, this.w, elite);
    this.enemies.push(
      this.#mobs.take({
        ...road(side, edge, l),
        type,
        id,
        hp: max,
        max,
        side,
        lane,
        d: edge,
        l,
        elite,
        cd: 0,
        slow: 0,
        ice: 0,
        burn: 0,
        dot: 0,
        flash: 0,
        skill: 3,
        siege: 0,
      }),
    );
    if (type === 6) this.emit({ name: "boss", p: origin });
  }
  damage(e: Enemy, n: number, kind: number, crit = false) {
    if (e.hp <= 0) return;
    n = Math.round(
      n *
        (e.elite ? 1 + 0.35 * this.has(5) : 1) *
        (kind === 4 ? 1 + 0.3 * this.has(24) : 1) *
        (kind >= 2
          ? (1 + 0.4 * this.has(31)) * (e.slow > 0 ? 1 + 0.4 * this.has(30) : 1)
          : 1) *
        (e.type === 2 && kind < 2 ? 0.62 : 1),
    );
    e.hp -= n;
    e.flash = 0.095;
    this.emit({ name: crit ? "crit" : "hit", p: e, value: String(n) });
    if (e.hp <= 0) {
      const pay =
        Math.round(
          monsters[e.type][4] * (1 + 0.2 * this.has(16) + 0.3 * this.has(23)),
        ) + (e.elite ? 20 * this.has(21) : 0);
      this.gold += pay;
      this.emit({ name: "coin", p: e, value: "+" + pay });
    }
  }
  pools: (Point & { t: number; damage: number })[] = [];
  emergency = true;
  get capacity() {
    return economy.keep + 300 * this.has(12);
  }
  override research(id: number) {
    if (!super.research(id)) return false;
    if (id === 12) this.hp += 300;
    return true;
  }
  price(i: number) {
    return Math.ceil(
      (44 + this.levels[i] * 31) * (i === 4 || i === 10 ? 2.5 : 1),
    );
  }
  upgrade(i: number) {
    if (this.levels[i] >= heroStats[i][3] || this.gold < this.price(i))
      return false;
    this.gold -= this.price(i);
    this.levels[i]++;
    return true;
  }
  stats() {
    const s = heroStats.map((s, i) => s[1] + this.levels[i] * s[2]);
    s[2] += this.perks[0];
    s[7] += 25 * this.perks[6];
    s[0] *= this.power();
    s[1] *= this.haste();
    s[5] += this.has(4);
    s[6] += 15 * this.has(2);
    return s;
  }
  fire(
    p: Point,
    e: Enemy,
    damage: number,
    speed: number,
    pierce = 0,
    splash = 0,
    chain = 0,
    kind = 0,
    crit = false,
    wait = 0,
  ) {
    this.shots.push(
      this.#missiles.take({
        x: p.x,
        z: p.z,
        dx: e.x - p.x,
        dz: e.z - p.z,
        wait,
        target: e.id,
        damage,
        speed: speed * (1 + 0.4 * this.has(3)),
        pierce,
        splash,
        chain,
        kind,
        crit,
        hits: [],
      }),
    );
    this.emit({ name: "shot", p });
  }
  near(p: Point, r: number) {
    return this.enemies
      .filter((e) => e.hp > 0 && dist(e, p) <= r)
      .sort((a, b) => dist(p, a) - dist(p, b));
  }
  project(dt: number) {
    for (const b of this.shots) {
      if (b.wait > 0) {
        b.wait -= dt;
        continue;
      }
      const e = this.#targets.get(b.target);
      if (!e || e.hp <= 0) {
        b.target = -1;
        continue;
      }
      const d = dist(e, b),
        step = b.speed * dt;
      if (d > step) {
        b.x += ((e.x - b.x) * step) / d;
        b.z += ((e.z - b.z) * step) / d;
        continue;
      }
      b.x = e.x;
      b.z = e.z;
      this.damage(e, b.damage, b.kind, b.crit);
      b.hits.push(e.id);
      if (b.splash) {
        this.emit({ name: "blast", p: e, r: b.splash });
        for (const a of this.near(e, b.splash))
          if (a !== e)
            this.damage(
              a,
              b.damage * (b.kind === 0 ? 0.26 : 0.64) * (1 + 0.4 * this.has(6)),
              b.kind,
            );
      }
      const candidates =
        b.pierce || b.chain
          ? this.near(e, 4).filter((a) => !b.hits.includes(a.id))
          : [];
      const through = b.pierce
        ? candidates.find(
            (a) =>
              (a.x - e.x) * b.dx + (a.z - e.z) * b.dz >
              0.55 * dist(a, e) * Math.hypot(b.dx, b.dz),
          )
        : undefined;
      const next = through || (b.chain ? candidates[0] : undefined);
      b.target = -1;
      if (next && (b.pierce || b.chain)) {
        if (through) {
          b.pierce--;
          if (b.kind === 0) b.damage *= 0.62;
        } else {
          b.pierce = 0;
          b.chain--;
          b.damage *= b.kind === 0 ? 0.42 : 0.7;
          b.kind = 3;
          b.speed = 55;
          this.emit({ name: "bolt", p: e, to: next });
        }
        b.target = next.id;
      }
    }
    this.#missiles.compact(this.shots, (b) => b.target >= 0);
  }
  hurt(b: Building, n: number) {
    b.hp -= Math.ceil(
      n * (b.k < 6 ? 1 - 0.3 * this.has(13) : 1) * (1 - 0.25 * this.has(15)),
    );
    if (b.hp <= 0) delete this.buildings[b.i];
    this.emit({ name: b.hp <= 0 ? "destroy" : "hurt", p: pads[b.i] });
  }
  defend(dt: number) {
    for (const b of Object.values(this.buildings)) {
      if (this.has(11)) b.hp = Math.min(this.max(b), b.hp + 3 * dt);
      b.cd -= dt;
      if (b.k === 5 && b.branch === 2 && b.cd <= 0) {
        for (const a of Object.values(this.buildings))
          if (dist(pads[b.i], pads[a.i]) <= this.spec(b).range)
            a.hp = Math.min(this.max(a), a.hp + 18);
        b.cd = 1;
      }
      if (b.cd > 0 || b.k === 6 || b.k === 7 || b.k === 5) continue;
      if (!this.enemies.length) {
        b.cd = 0.1;
        continue;
      }
      const p = pads[b.i],
        { damage, range, rate } = this.spec(b);
      const targets = this.near(p, range),
        e = targets[0];
      if (!e) {
        b.cd = 0.1;
        continue;
      }
      b.cd = b.k === 8 ? 0.3 : 1 / rate;
      if (b.k === 8) {
        for (const a of targets) a.slow = 0.6;
        continue;
      }
      const q = b.branch,
        k = b.k,
        duration = 2 + this.has(29);
      if (k === 0)
        for (const a of targets.slice(0, q === 1 ? 3 : 1))
          this.fire(p, a, damage, 22, (q === 2 ? 3 : 0) + this.has(4));
      if (k === 1)
        for (let i = 0; i < (q === 2 ? 3 : 1); i++)
          this.fire(
            p,
            targets[i % targets.length],
            damage,
            14,
            0,
            q === 1 ? 4 : 2.6,
            0,
            1,
            false,
            i * 0.16,
          );
      if (k === 3) {
        for (const a of q === 2 ? targets : [e]) {
          this.emit({ name: "bolt", p, to: a });
          this.fire(
            p,
            a,
            damage,
            55,
            0,
            0,
            (q === 1 ? 6 : q === 2 ? 0 : 2) + this.has(26),
            3,
          );
        }
      }
      if (k === 2 || k === 4) {
        const r = k === 2 && q === 2 ? 3.3 : 2.2;
        this.emit({ name: k === 2 ? "ice" : "fire", p: e, to: p, r });
        if (k === 4 && q === 2)
          this.pools.push({ x: e.x, z: e.z, t: duration, damage });
        for (const a of k === 4 && q === 1 ? targets : this.near(e, r)) {
          if (k === 2) {
            a.slow = duration;
            if (q === 1 && Math.random() < 0.3) a.ice = 1.4;
          } else {
            if (
              q === 1 &&
              (a.x - p.x) * (e.x - p.x) + (a.z - p.z) * (e.z - p.z) <
                0.73 * dist(a, p) * dist(e, p)
            )
              continue;
            a.burn = duration;
            a.dot = damage * 0.6 * (1 + 0.5 * this.has(27));
          }
          this.damage(a, damage, k);
        }
      }
    }
  }
  advance(e: Enemy, dt: number) {
    const m = monsters[e.type];
    const atk = m[3] * (1 + 0.07 * this.w) * (e.elite ? 1.4 : 1);
    e.cd -= dt;
    e.skill -= dt;
    e.flash -= dt;
    e.slow -= dt;
    e.ice -= dt;
    e.burn -= dt;
    if (e.burn > 0) {
      const tick =
        e.dot * dt * (1 + 0.3 * this.has(24)) * (1 + 0.4 * this.has(31));
      if (e.hp <= tick) {
        this.damage(e, Math.ceil(e.hp) + 1, 4);
        return;
      }
      e.hp -= tick;
    }
    if (e.ice > 0) return;
    if (e.skill <= 0 && (e.type === 5 || e.type === 6)) {
      e.skill = 4;
      if (e.type === 6) {
        for (const b of Object.values(this.buildings))
          if (dist(e, pads[b.i]) < 7) this.hurt(b, atk * 0.74);
        this.emit({ name: "blast", p: e, r: 7 });
      }
      for (const a of this.near(e, 5))
        if (a !== e) a.hp = Math.min(a.max, a.hp + a.max * 0.13);
      this.emit({ name: "heal", p: e, r: 5 });
    }
    const step =
      m[2] *
      dt *
      (e.slow > 0 ? 0.54 - 0.24 * this.has(25) : 1) *
      (e.elite ? 1.1 : 1);
    if (e.d <= 2.85) {
      if (e.cd <= 0) {
        this.hp = Math.max(0, this.hp - Math.round(atk));
        e.cd = 1;
        this.emit({ name: "hurt", p: origin });
      }
      return;
    }
    const wall = (lane: number) =>
      this.buildings[e.side * 8 + (lane === 1 ? 7 : 3)];
    const barrier = wall(e.lane);
    if (e.d >= gate + 1 && barrier) {
      if (!wall(-e.lane) && e.d < gate + 4) {
        if (Math.abs(e.l + e.lane * 1.45) < 0.13) e.lane *= -1;
        else {
          e.l -= e.lane * step;
          Object.assign(e, road(e.side, e.d, e.l));
          return;
        }
      } else if (e.d <= gate + 1.12) {
        if (e.cd <= 0) {
          this.hurt(
            barrier,
            atk * (e.type === 4 ? 3 : 1) * (1 + 0.12 * e.siege++),
          );
          e.cd = 1;
        }
        return;
      }
    }
    if (e.type === 4 && e.cd <= 0) {
      const target = Object.values(this.buildings).find(
        (b) => b.k < 6 && dist(pads[b.i], e) < 4.5,
      );
      if (target) {
        this.hurt(target, atk * 2);
        e.cd = 1;
      }
    }
    if (
      this.#lanes[e.side].some(
        (a) =>
          a.hp > 0 &&
          a.d < e.d &&
          a.d > e.d - 0.89 &&
          Math.abs(a.l - e.l) < 0.77,
      )
    )
      return;
    e.d -= step;
    Object.assign(e, road(e.side, e.d, e.l));
  }
  step(dt: number, x = 0, z = 0) {
    const s = this.stats(),
      v = (dt * s[3]) / Math.max(1, Math.hypot(x, z));
    walk(this.p, x * v, z * v, (i) => !!this.buildings[i]);
    if (this.phase !== "fight") return;
    this.time += dt;
    this.spawn -= dt;
    this.cd -= dt;
    if (this.spawn <= 0 && this.queue.length) {
      const side = this.queue[0].side;
      if (
        !this.enemies.some(
          (e) =>
            e.side === side &&
            e.d > edge - 0.78 &&
            Math.abs(e.l - this.spawnOffset()) < 0.76,
        )
      ) {
        this.add();
        this.spawn = this.delay;
      }
    }
    this.index();
    if (this.cd <= 0) {
      for (const a of this.near(this.p, s[2]).slice(0, s[4])) {
        const c = Math.random() * 100 < s[6];
        this.fire(
          this.p,
          a,
          s[0] * (c ? s[7] / 100 : 1),
          s[8],
          s[5],
          s[9],
          s[10],
          0,
          c,
        );
        this.cd = 1 / s[1];
      }
    }
    if (this.emergency && this.has(14) && this.hp < this.capacity * 0.25) {
      this.emergency = false;
      this.hp += 100;
    }
    for (const f of this.pools) {
      f.t -= dt;
      for (const a of this.near(f, 2.2)) {
        a.burn = Math.max(0.4, a.burn);
        a.dot = f.damage * (1 + 0.5 * this.has(27));
      }
    }
    this.pools = this.pools.filter((f) => f.t > 0);
    this.defend(dt);
    this.project(dt);
    for (const a of this.enemies) if (a.hp > 0) this.advance(a, dt);
    this.#mobs.compact(this.enemies, (a) => a.hp > 0);
    if (!this.hp) this.phase = "lost";
    else if (!this.enemies.length && !this.queue.length) {
      this.pools = [];
      this.shots = [];
      this.gold +=
        economy.reward +
        35 * this.has(20) +
        Math.min(80, Math.floor(this.gold * 0.08)) * this.has(22);
      this.points += this.w % 5 ? 1 : economy.techBoss;
      if (this.w % 3 === 0 && this.w !== economy.final) this.roll();
      this.phase = this.w === economy.final ? "won" : "ready";
      this.w++;
    }
  }
}
