import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/game";
import { wave } from "../src/config";
test("opening wave clears and pays", () => {
  const g = new Game();
  g.p.z = -4;
  g.begin();
  for (let i = 0; i < 2000; i++) g.step(1 / 30);
  assert.equal(g.w, 2);
  assert.equal(g.points, 1);
  assert.ok(g.gold > 340);
});
test("boss cadence and defeat", () => {
  for (let i = 1; i <= 30; i++)
    assert.equal(
      wave(i).queue.some((e) => e.type === 6),
      i % 5 === 0,
    );
  const g = new Game();
  g.w = 30;
  g.begin();
  for (let i = 0; i < 2000; i++) g.step(1 / 30);
  assert.equal(g.phase, "lost");
});
test("single gate diverts, double gate breaks, repairs cost gold", () => {
  for (const both of [true, false]) {
    const g = new Game();
    g.p = { x: 16, z: 0 };
    g.begin();
    g.queue = [{ side: 0, type: 4, elite: false }];
    g.add();
    const a = g.enemies[0];
    a.lane = 1;
    a.l = 1.4;
    assert.ok(g.buy(7, 6));
    if (both) g.buy(3, 6);
    for (let i = 0; i < 900; i++) g.step(1 / 30);
    assert.ok(g.hp < 700);
    assert.equal(!!g.buildings[7], !both);
    if (!both) {
      g.hurt(g.buildings[7], 100);
      const gold = g.gold;
      assert.ok(g.buy(7, 6, -1));
      assert.ok(g.gold < gold);
    }
  }
});
test("technology parents, caps and exclusive paths", () => {
  const g = new Game();
  g.gold = 10000;
  g.points = 36;
  assert.ok(!g.research(1));
  for (let i = 0; i < 32; i++) assert.ok(g.research(i));
  assert.equal(g.points, 0);
  assert.ok(g.stats()[0] > 26);
  assert.equal(g.hp, 1000);
  for (let j = 0; j < 4; j++) assert.ok(g.buy(0, 0, j === 3 ? 2 : 0));
  assert.ok(!g.buy(0, 0, 1));
  assert.ok(g.spec(g.buildings[0]).damage > 120);
  for (let j = 0; j < 2; j++) assert.ok(g.upgrade(4));
  assert.ok(!g.upgrade(4));
});
test("save round trip resumes active projectiles and decisions", () => {
  const g = new Game();
  g.begin();
  g.add();
  g.p = { x: 0, z: -20 };
  g.step(1 / 60);
  assert.ok(g.shots.length);
  const copy: Game = Object.assign(new Game(), JSON.parse(JSON.stringify(g)));
  for (let i = 0; i < 30; i++) copy.step(1 / 60);
  assert.ok(copy.enemies[0].hp < copy.enemies[0].max);
  g.roll();
  const saved: Game = Object.assign(new Game(), JSON.parse(JSON.stringify(g)));
  assert.equal(new Set(saved.offers).size, 3);
  const id = saved.offers[0];
  assert.ok(saved.choose(id));
  assert.ok(!saved.choose(id));
});
test("victory advances to endless waves and pays boss bonus", () => {
  const g = new Game();
  g.w = 30;
  g.begin();
  g.queue = [];
  g.step(1 / 60);
  assert.equal(g.phase, "won");
  assert.equal(g.w, 31);
  assert.equal(g.points, 2);
  g.phase = "ready";
  g.begin();
  assert.equal(g.phase, "fight");
  assert.ok(g.queue.length > 60);
});
test("player cannot cross walls, keep or boundary", () => {
  const g = new Game();
  g.p = { x: 1.4, z: -7 };
  g.buy(7, 6);
  for (let i = 0; i < 200; i++) g.step(1 / 60, 0, -1);
  assert.ok(g.p.z >= -9);
  for (let i = 0; i < 200; i++) g.step(1 / 60, 0, 1);
  assert.ok(g.p.z < 0);
  for (let i = 0; i < 600; i++) g.step(1 / 60, 1, 0);
  assert.ok(g.p.x < 24);
});
test("all twelve tower branches operate on a live wave", () => {
  for (let k = 0; k < 6; k++)
    for (const q of [1, 2]) {
      const g = new Game();
      g.gold = 10000;
      g.w = 10;
      g.begin();
      for (const a of [0, 0, 0, q]) assert.ok(g.buy(0, k, a));
      const b = g.buildings[0];
      g.queue = Array.from({ length: 4 }, () => ({
        type: 2,
        side: 0,
        elite: false,
      }));
      while (g.queue.length) {
        g.add();
        Object.assign(g.enemies.at(-1)!, { x: -2, z: -7, d: 7 });
      }
      if (k === 5) {
        g.buy(1, 0);
        const tower = g.buildings[1];
        g.hurt(tower, 100);
        const hp = tower.hp;
        g.defend(0.01);
        if (q === 2) assert.ok(tower.hp > hp);
        else assert.ok(g.spec(tower).damage > 27);
      } else {
        g.defend(0.01);
        g.index();
        for (let i = 0; i < 40; i++) g.project(1 / 60);
        assert.ok(g.enemies.some((e) => e.hp < e.max));
        assert.ok(b.cd > 0);
      }
    }
});
