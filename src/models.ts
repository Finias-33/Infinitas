import * as T from 'three'
import {world,shape as m,group,batch,hero,cam,renderer} from './scene'
import {pads,dist,road,type Point} from './map'
import {towers,monsters,wave} from './config'
import type {Game,Event} from './game'
import type {Building} from './build'
const stone=0xffe3b5,shade=0xcfa485,iron=0x354056,wood=0x904529,blue=0x2455ce,gold=0xffb21b,red=0xe53335
const keep=group(world)
function spire(x:number,z:number,h:number,r:number){
 const g=group(keep,x,0,z)
 m(g,stone,0,h/2,0,r,h,r,10,.89)
 for(const y of [.38,h-.4,h])m(g,y===h?wood:shade,0,y,0,r*1.1,.24,r*1.1,10)
 for(let i=0;i<8;i++){
 const w=group(g);w.rotation.y=i*Math.PI/4
 m(w,iron,0,h-.99,r*.45,r*.12,.64,.1,8)
 m(w,stone,0,h-1.34,r*.47,r*.17,.1,.16)
 }
 for(let j=0;j<3;j++){
 const d=r*(1.4-.4*j)
 m(g,[0x183984,blue,0x4385ff][j],0,h+.24+j*r*.24,0,d,.3+r*.19,d,10,j===2?0:.54)
 }
 m(g,gold,0,h+r*.78,0,.32,.39,.32,-1)
}
m(keep,shade,0,.3,0,6,.6,6,12)
m(keep,stone,0,1.5,0,4.1,2.65,4)
spire(0,-.4,5.4,2.76)
for(const a of [-1,1])for(const b of [-1,1])spire(a*1.86,b*1.79,b===1?3.18:4.2,1.56)
for(let i=0;i<4;i++){
 const g=group(keep);g.rotation.y=i*Math.PI/2
 m(g,shade,0,2.63,2,3.4,.23,.38)
 for(let j=-2;j<=2;j++)m(g,stone,j*.62,2.95,2,.4,.48,.38)
 for(let j=-3;j<=3;j++)m(g,wood,j*.2,.97,2.09,.18,1.78-j*j*.048,.18)
 for(const y of [.57,1.23])m(g,iron,0,y,2.21,1.36,.11,.12)
 for(let j=-5;j<=5;j++){
 const t=j*Math.PI/10
 m(g,stone,Math.sin(t)*.88,1.46+Math.cos(t)*.88,2.21,.25,.33,.42).rotation.z=-t
 }
 for(const a of [-1,1])m(g,stone,a*.88,.8,2.2,.29,1.4,.39)
 m(g,gold,0,1.02,2.33,.21,.21,.13,-1)
}
m(keep,wood,0,8.13,-.4,.084,1.72,.084,8)
m(keep,gold,0,9,-.4,.22,.22,.22,-1)
const flag=group(world,0,8.58,-.4)
m(flag,red,.72,0,0,1.44,.72,.08)
m(flag,gold,.68,0,.05,.34,.34,.05).rotation.z=.785
for(const i of [-1,1])m(flag,red,1.54,i*.19,0,.55,.25,.08).rotation.z=i*.32
const castle=batch(keep);castle.material=castle.material.clone();castle.material.transparent=true
function fighter(g:T.Group,k:number){
 const c=k<0?blue:monsters[k][5],skin=k<0?0xffbd7b:c
 for(const a of [-1,1])m(g,iron,.21*a,.18,0,.34,.35,.42,7)
 m(g,c,0,.59,0,.87,.65,.69,8,.82)
 m(g,iron,0,.43,0,.91,.13,.73,8)
 m(g,gold,0,.43,.37,.22,.17,.1)
 m(g,skin,0,1.07,0,1, .89,.9,-1)
 for(const a of [-1,1]){
 m(g,iron,a*.174,1.06,.41,.085,.16,.08)
 m(g,k<0?gold:stone,a*.17,1.17,.41,.22,.064,.07).rotation.z=k<0?0:a*.29
 m(g,k===2?iron:c,a*.46,.76,0,.36,.45,.53,-1)
 if(k>=0&&k!==5)m(g,stone,a*.44,1.39,0,.27,k===6?.95:.42,.27,6,0).rotation.z=-a*.46
 }
 m(g,k===2?iron:c,0,1.4,0,1.1,.46,1,9,.58)
 m(g,k<0?gold:iron,0,1.26,0,1.14,.11,1.04,9)
 if(k<0||k===6){
 m(g,red,0,1.72,-.06,.26,.62,.69,-1)
 m(g,red,0,.73,-.44,.89,.9,.16).rotation.x=.38
 }
 if(k===5||k<0||k===4){
 m(g,wood,.56,.8,.39,.11,1.37,.11,7)
 m(g,k===4?iron:gold,.56,1.48,.39,k===4?.72:.4,.45,.42,k===4?0:-1)
 }
 if(k===5)for(let i=0;i<2;i++)m(g,0xffffff,0,1.48,.44,i?.13:.39,i?.38:.12,.08)
 batch(g)
}
fighter(hero,-1);hero.scale.setScalar(1.22)
function structure(b:Building){
 const {i,k,lv,branch:q}=b,p=pads[i],g=group(world,p.x,0,p.z),c=towers[k][6]
 if(k>=6){
 g.rotation.y=p.side*Math.PI/2
 for(let j=-2;j<=2;j++){
 const h=1+lv*.26+(j%2===0?.22:0)
 m(g,c,j*.56,h/2,0,.548,h,.72,k===6?7:0)
 m(g,k===8?gold:shade,j*.56,h,0,.55,.32,.78,5,k===6?0:.93)
 }
 m(g,iron,0,.77,0,2.95,.19,.85)
 }else{
 const h=1.27+.33*lv
 m(g,stone,0,h/2+.28,0,2.18,h,2.18,9,.72)
 for(let a=0;a<lv;a++)m(g,a===2?gold:wood,0,.6+a*.52,0,2.2-.16*a,.16,2.2-.16*a,9)
 m(g,iron,0,h+.28,0,2.36,.35,2.36,9)
 m(g,c,0,h+.5,0,2.27,.23,2.27,9)
 const t=group(g,0,h+1,0);t.rotation.y=Math.atan2(-p.x,-p.z)
 if(k===0||k===1){
 for(let a=0;a<(q===k+1?3:1);a++){
 const w=group(t,(a===0?0:a===1?-.59:.59),0,0)
 m(w,k?iron:wood,0,.16,.22,k?.73:.21,1.86,k?.73:.21,8,.78).rotation.x=1.27
 m(w,gold,0,.39,.91,k?.73:.28,.16,k?.73:.28,8).rotation.x=1.27
 if(!k)for(const side of [-1,1])m(w,wood,side*.47,.14,.18,1,.14,.2).rotation.y=side*.42
 }
 }else{
 for(let a=0;a<(q===1?4:1);a++){
 const w=group(t,Math.sin(a*2)*.65,0,(1-Math.cos(a*2))*.35)
 m(w,k===4?gold:c,0,.48,0,.9,1.59,.9,5,.04)
 m(w,c,0,0,0,1,.95,1,6,.32).rotation.x=Math.PI
 }
 for(const s of [-1,1])m(t,iron,s*.68,.05,0,.26,1,.31,6).rotation.z=-s*.35
 }
 if(q===2)m(t,gold,0,.43,0,2.16,.14,2.16,12)
 if(q)for(const s of [-1,1])m(t,gold,s*.91,.01,-.72,.26,1.86,.26,6,0)
 }
 batch(g);return g
}
const cache=new Map<string,T.Group>(),counts=new Map<string,number>()
function instance(key:string,create:()=>T.Group){
 const i=counts.get(key)||0;counts.set(key,i+1)
 let g=cache.get(key+i)
 if(!g){g=i?cache.get(key+0)!.clone():create();world.add(g);cache.set(key+i,g)}
 g.visible=true;return g
}
const ring=new T.Mesh(new T.RingGeometry(.98,1,80),new T.MeshBasicMaterial({color:0xfffd9b,side:T.DoubleSide}))
ring.rotation.x=-Math.PI/2;world.add(ring)
const caster=new T.Raycaster()
export function pick(x:number,y:number){
 caster.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam)
 const v=new T.Vector3();caster.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.36),v)
 let best=-1,d=1.55
 pads.forEach((p,i)=>{const r=dist(p,v);if(r<d){best=i;d=r}})
 for(const [key,g] of built)if(g.visible&&caster.intersectObject(g).length)return key
 return best
}
const built=new Map<number,T.Group>()
export function project(p:Point,h=1){
 const a=new T.Vector3(p.x,h,p.z).project(cam)
 return [(a.x+1)*innerWidth/2,(1-a.y)*innerHeight/2]
}
const sparks:{p:Point,to?:Point,t:number,name:string,r:number}[]=[]
export function effect(e:Event){
 if(['bolt','ice','blast','fire','heal','build'].includes(e.name))sparks.push({p:{x:e.p.x,z:e.p.z},to:e.to,t:.32,name:e.name,r:e.r||1})
}
export function models(game:Game,dt:number,selected:number,radius:number,moving:boolean,menu:boolean){
 counts.clear();cache.forEach(g=>g.visible=false)
 const time=performance.now()/1000
 castle.material.opacity=!menu&&Math.abs(game.p.x)<3.4&&game.p.z<0&&game.p.z>-9?.27:1
 flag.rotation.y=Math.sin(time*3)*.23
 hero.position.y=Math.abs(Math.sin(time*(moving?13:3)))*(moving?.23:.05)
 hero.rotation.z=moving?Math.sin(time*14)*.11:0
 hero.rotation.x=game.cd>.4?-.19:0
 hero.visible=!menu
 for(const [i,g] of built)if(!game.buildings[i]){world.remove(g);(g.children[0] as T.Mesh).geometry.dispose();built.delete(i)}
 for(const b of Object.values(game.buildings)){
 const key=[b.k,b.lv,b.branch].join('-')
 let g=built.get(b.i)
 if(g?.name!==key){
 if(g){world.remove(g);(g.children[0] as T.Mesh).geometry.dispose()}
 g=structure(b);g.name=key;built.set(b.i,g);g.scale.y=.03
 }
 g.scale.y=Math.min(1,g.scale.y+dt*4)
 }
 ring.visible=selected>=0&&radius>0
 if(ring.visible){const p=pads[selected];ring.position.set(p.x,.19,p.z);ring.scale.setScalar(radius)}
 for(const e of game.enemies){
 const g=instance('mob'+e.type+'-',()=>{const g=group(world);fighter(g,e.type);return g})
 g.position.set(e.x,Math.abs(Math.sin(game.time*(5+e.type)+e.id))*.13,e.z)
 g.scale.setScalar(monsters[e.type][6]*(e.elite?1.15:1)*(e.flash>0?1.16:1))
 g.rotation.y=-e.side*Math.PI/2;g.rotation.z=e.ice>0?0:Math.sin(game.time*9+e.id)*.09
 }
 function particle(c:number,p:Point,h:number,size:number){
 const g=instance('fx'+c+'-',()=>{const g=group(world);m(g,c,0,0,0,1,1,1,-1);return g})
 g.position.set(p.x,h,p.z);g.scale.setScalar(size);return g
 }
 for(const b of game.shots)particle([gold,iron,blue,0xc892ff][b.kind],b,1.4,b.kind===1?.63:.36)
 for(const f of game.pools)particle(0xff5000,f,.13,4.4).scale.y=.15
 for(let j=sparks.length-1;j>=0;j--){
 const f=sparks[j];f.t-=dt;if(f.t<0){sparks.splice(j,1);continue}
 const c=f.name==='ice'?0x69ffff:f.name==='bolt'?0xe5adff:f.name==='heal'?0x55ff84:f.name==='fire'?red:gold
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6,r=(1-f.t/.32)*f.r
 particle(c,f.to&&f.name==='bolt'?{x:f.p.x+(f.to.x-f.p.x)*i/12,z:f.p.z+(f.to.z-f.p.z)*i/12}:{x:f.p.x+Math.cos(a)*r,z:f.p.z+Math.sin(a)*r},.7+Math.sin(a*5+time)*.32+f.t*3,f.t*1.23)
 }
 }
}
