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
