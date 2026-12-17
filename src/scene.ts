import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {edge,gate,hills,pads,road,type Point} from './map'
export const world=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.2,180),renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
world.background=new T.Color(0x89d8fa)
world.fog=new T.FogExp2(0xb5ecff,.008)
const sun=new T.DirectionalLight(0xffedca,2.05)
sun.position.set(-18,32,12);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,far:95})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035
world.add(new T.HemisphereLight(0xfffaff,0xc7b9df,1.7),sun)
export function group(parent:T.Object3D,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
const mats=new Map<number,T.MeshStandardMaterial>()
export function shape(parent:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,n=0,top=1){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true}))
 const geo=n<0?new T.DodecahedronGeometry(.56):n?new T.CylinderGeometry(top*.5,.5,1,n):new T.BoxGeometry()
 const m=new T.Mesh(geo,mats.get(c));parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m
}
const mergedMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
export function batch(g:T.Group){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),list:T.BufferGeometry[]=[]
 g.traverse(m=>{
 if(!(m instanceof T.Mesh))return
 const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 a.applyMatrix4(inv.clone().multiply(m.matrixWorld))
 const col=new T.BufferAttribute(new Float32Array(a.attributes.position.count*3),3)
 for(let i=0;i<col.count;i++)m.material.color.toArray(col.array,i*3)
 a.setAttribute('color',col);list.push(a);m.geometry.dispose()
 })
 const m=new T.Mesh(mergeGeometries(list),mergedMat)
 m.castShadow=m.receiveShadow=true;g.clear().add(m);return m
}
const land=group(world)
let seed=334
const rand=()=> (seed=seed*16807%2147483647)/2147483647
export function tree(g:T.Group,x:number,y:number,z:number,s:number){
 shape(g,0x834629,x,y+s*.4,z,s*.24,s,s*.24,7,.65)
 for(let i=0;i<3;i++)shape(g,[0x14765b,0x219958,0x75bf37][i],x,y+s*(.84+i*.37),z,s*(1.4-i*.25),s,s*(1.4-i*.25),7,.04).rotation.y=i
}
shape(land,0x86c843,0,-.5,0,48,1,48)
shape(land,0x38bad9,0,-3,0,200,.2,200)
for(const h of hills){
 shape(land,0x71af36,h.x,-.24,h.z,h.r*2,h.r*1.26,h.r*2,-1)
 tree(land,h.x,h.r*.38,h.z,h.r*.94)
 tree(land,h.x+h.r*.54,h.r*.25,h.z+.7,h.r*.64)
}
for(let i=0;i<4;i++){
 const p=road(i,12,0)
 shape(land,0xedb96e,p.x,.01,p.z,i%2?24:6,.03,i%2?6:24)
 for(let j=-23;j<=23;j+=2){
 const a=road(i,24,j)
 shape(land,0x937061,a.x,-2.05,a.z,3.2,3.7,3.2,7,.87)
 shape(land,0x81c13e,a.x,-.33,a.z,2.95,.6,2.95,7,.9)
 if(Math.abs(j)>4)tree(land,a.x,0,a.z,1+rand()*1.9)
 }
}
for(let i=0;i<1650;i++){
 const x=rand()*48-24,z=rand()*48-24,m=Math.min(Math.abs(x),Math.abs(z)),r=rand()
 if(m<3)shape(land,r>.45?0xf8cf87:0xdda25b,x,.028,z,.16+r*.49,.015,.22,6)
 else if(r<.14)shape(land,0x959a94,x,.08,z,.55,.53,.48,-1)
 else if(r<.46){
 for(let j=-1;j<=1;j++)shape(land,j===0&&r<.27?0xffec83:0x589932,x+j*.1,.12,z,.11,.18+rand()*.22,.12,4,.25).rotation.z=-j*.4
 }else shape(land,r>.73?0x95d245:0x74b841,x,.003,z,r*1.75,.01,r,7)
}
for(const p of pads){
 if(p.wall){for(const t of [-1,1]){
 const a=road(p.side,gate,p.lane*1.5+t*1.3)
 shape(land,0x915f34,a.x,.22,a.z,.23,.45,.23,6)
 }shape(land,0xc68a50,p.x,.05,p.z,p.side%2?.7:2.7,.08,p.side%2?2.7:.7)}
 else{
 shape(land,0x71625c,p.x,.12,p.z,2.75,.32,2.75,10,.93)
 shape(land,0xffe1a2,p.x,.3,p.z,2.55,.16,2.55,10)
 shape(land,0xb88656,p.x,.39,p.z,2.15,.04,2.15,10)
 for(let j=0;j<2;j++)shape(land,0xfff6cf,p.x,.43,p.z,j?1.1:.32,.07,j?.32:1.1)
 }
}
batch(land)
export const hero=group(world)
shape(hero,0x226ada,0,.86,0,1,1,1,8)
export let zoom=20,overview=false
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)}
window.addEventListener('resize',resize);resize()
window.addEventListener('wheel',e=>{if(e.target===renderer.domElement)zoom=T.MathUtils.clamp(zoom+Math.sign(e.deltaY)*2,12,38)})
const focus=new T.Vector3(),offset=new T.Vector3(0,17,13)
export function render(p:Point,dt:number,menu=false,enemies:Point[]=[]){
 mobs.forEach(m=>m.visible=false);enemies.forEach((e,i)=>{const m=mobs[i]??=shape(world,0xef4444,0,0,0,1,1,1,-1);m.visible=true;m.position.set(e.x,.5,e.z)})
 hero.position.set(p.x,0,p.z)
 const k=1-Math.exp(-7*dt),s=Math.max(76,80/cam.aspect)
 focus.lerp(menu?new T.Vector3(-5,2,3):overview?new T.Vector3():new T.Vector3(p.x,0,p.z),k)
 offset.lerp(menu?new T.Vector3(9,9,17):overview?new T.Vector3(0,s,.32*s):new T.Vector3(0,.78*zoom,.626*zoom),k)
 cam.position.copy(focus).add(offset);cam.lookAt(focus);renderer.render(world,cam)
}
export function toggle(){overview=!overview}
const mobs:T.Mesh[]=[]
