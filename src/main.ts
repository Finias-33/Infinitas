import {Game} from './game'
const game=new Game();game.p=start;game.begin()
import {walk,start} from './map'
import {render,toggle} from './scene'
const keys=new Set<string>()
window.onkeydown=e=>{keys.add(e.code);if(e.code==='Tab'){e.preventDefault();toggle()}}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
let last=performance.now()
function frame(now:number){
const dt=Math.min(.05,(now-last)/1000);last=now
const axis=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
const x=axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft'),z=axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp'),step=dt*7/Math.max(1,Math.hypot(x,z))
game.step(dt,x,z)
render(start,dt,false,game.enemies);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
