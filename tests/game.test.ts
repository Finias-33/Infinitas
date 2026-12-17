import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {wave} from '../src/config'
test('opening wave clears and pays',()=>{
 const g=new Game();g.p.z=-4;g.begin()
 for(let i=0;i<2000;i++)g.step(1/30)
 assert.equal(g.w,2);assert.equal(g.points,1);assert.ok(g.gold>340)
})
test('boss cadence and defeat',()=>{
 for(let i=1;i<=30;i++)assert.equal(wave(i).queue.some(e=>e.type===6),i%5===0)
 const g=new Game();g.w=30;g.begin()
 for(let i=0;i<2000;i++)g.step(1/30)
 assert.equal(g.phase,'lost')
})
test('single gate diverts, double gate breaks, repairs cost gold',()=>{
 for(const both of [true,false]){
 const g=new Game();g.p={x:16,z:0};g.begin();g.queue=[{side:0,type:4,elite:false}];g.add()
 const a=g.enemies[0];a.lane=1;a.l=1.4
 assert.ok(g.buy(7,6));if(both)g.buy(3,6)
 for(let i=0;i<900;i++)g.step(1/30)
 assert.ok(g.hp<700);assert.equal(!!g.buildings[7],!both)
 if(!both){g.hurt(g.buildings[7],100);const gold=g.gold;assert.ok(g.buy(7,6,-1));assert.ok(g.gold<gold)}
 }
})
test('technology parents, caps and exclusive paths',()=>{
 const g=new Game();g.gold=10000;g.points=36
 assert.ok(!g.research(1))
 for(let i=0;i<32;i++)assert.ok(g.research(i))
 assert.equal(g.points,0);assert.ok(g.stats()[0]>26);assert.equal(g.hp,1000)
 for(let j=0;j<4;j++)assert.ok(g.buy(0,0,j===3?2:0))
 assert.ok(!g.buy(0,0,1));assert.ok(g.spec(g.buildings[0]).damage>120)
 for(let j=0;j<3;j++)assert.ok(g.upgrade(4))
 assert.ok(!g.upgrade(4))
})
