import {walk,dist,start,road,edge,pads,gate,blocked,type Point} from './map'
import {wave,monsters,economy,heroStats} from './config'
export type Enemy=Point&{type:number,id:number,hp:number,max:number,side:number,lane:number,d:number,l:number,elite:boolean,cd:number,slow:number,ice:number,burn:number,dot:number,flash:number,skill:number}
type Shot=Point&{target:number,damage:number,speed:number,pierce:number,splash:number,chain:number,kind:number,crit:boolean,hits:number[]}
export type Event={name:string,p:Point,to?:Point,value?:string,r?:number}
const origin={x:0,z:0}
export class Game{
 p={...start};hp=economy.keep;gold=economy.initial;points=0;w=1;phase:'ready'|'fight'|'lost'|'won'='ready'
 enemies:Enemy[]=[];shots:Shot[]=[];queue:ReturnType<typeof wave>['queue']=[]
 spawn=0;uid=0;cd=0;time=0;delay=1;levels=heroStats.map(()=>0)
 emit=(e:Event)=>{}
 begin(){
 if(this.phase!=='ready')return
 const plan=wave(this.w);this.queue=plan.queue;this.delay=plan.delay;this.phase='fight';this.spawn=0
 }
 add(){
 const {type,side,elite}=this.queue.shift()!,id=++this.uid,lane=(Math.floor(id/2)+id)%2?1:-1,l=lane*(.85+id%5*.31)
 const max=Math.round(monsters[type][1]*(1+.115*(this.w-1)+.005*this.w**2)*(elite&&type!==6?1.7:1))
 this.enemies.push({...road(side,edge,l),type,id,hp:max,max,side,lane,d:edge,l,elite,cd:0,slow:0,ice:0,burn:0,dot:0,flash:0,skill:3})
 if(type===6)this.emit({name:'boss',p:origin})
 }
 damage(e:Enemy,n:number,kind:number,crit=false){
 if(e.hp<=0)return
 n=Math.round(n*(e.type===2&&kind<2?.62:1))
 e.hp-=n;e.flash=.095
 this.emit({name:crit?'crit':'hit',p:e,value:String(n)})
 if(e.hp<=0){
 const pay=monsters[e.type][4]
 this.gold+=pay;this.emit({name:'coin',p:e,value:'+'+pay})
 }
 }
 stats(){return heroStats.map((s,i)=>s[1]+this.levels[i]*s[2])}
 fire(p:Point,e:Enemy,damage:number,speed:number,pierce=0,splash=0,chain=0,kind=0,crit=false){
 this.shots.push({x:p.x,z:p.z,target:e.id,damage,speed,pierce,splash,chain,kind,crit,hits:[]})
 this.emit({name:'shot',p})
 }
 near(p:Point,r:number){return this.enemies.filter(e=>e.hp>0&&dist(e,p)<=r).sort((a,b)=>dist(p,a)-dist(p,b))}
 project(dt:number){
 for(const b of this.shots){
 const e=this.enemies.find(e=>e.id===b.target&&e.hp>0)
 if(!e){b.target=-1;continue}
 const d=dist(e,b),step=b.speed*dt
 if(d>step){b.x+=(e.x-b.x)*step/d;b.z+=(e.z-b.z)*step/d;continue}
 b.x=e.x;b.z=e.z
 this.damage(e,b.damage,b.kind,b.crit);b.hits.push(e.id)
 if(b.splash){
 this.emit({name:'blast',p:e,r:b.splash})
 for(const a of this.near(e,b.splash))if(a!==e)this.damage(a,b.damage*.64,b.kind)
 }
 const next=this.near(e,4).find(a=>!b.hits.includes(a.id))
 b.target=-1
 if(next&&(b.pierce||b.chain)){
 if(b.pierce)b.pierce--
 else{b.chain--;b.kind=3;b.damage*=.7;b.speed=55;this.emit({name:'bolt',p:e,to:next})}
 b.target=next.id
 }
 }
 this.shots=this.shots.filter(b=>b.target>=0)
 }
 advance(e:Enemy,dt:number){
 const m=monsters[e.type]
 e.cd-=dt;e.skill-=dt;e.flash-=dt;e.slow-=dt;e.ice-=dt;e.burn-=dt
 if(e.burn>0)e.hp-=e.dot*dt
 if(e.ice>0)return
 if(e.skill<=0&&(e.type===5||e.type===6)){
 e.skill=4
 for(const a of this.near(e,5))if(a!==e)a.hp=Math.min(a.max,a.hp+a.max*.13)
 this.emit({name:'heal',p:e,r:5})
 }
 const step=m[2]*dt*(e.slow>0?.54:1)*(e.elite?1.1:1)
 const atk=m[3]*(1+.07*this.w)*(e.elite?1.4:1)
 if(e.d<=2.85){
 if(e.cd<=0){this.hp=Math.max(0,this.hp-Math.round(atk));e.cd=1;this.emit({name:'hurt',p:origin})}
 return
 }
 e.d-=step
 Object.assign(e,road(e.side,e.d,e.l))
 }
 step(dt:number,x=0,z=0){
 const s=this.stats(),v=dt*s[3]/Math.max(1,Math.hypot(x,z))
 walk(this.p,x*v,z*v,()=>false)
 if(this.phase!=='fight')return
 this.time+=dt;this.spawn-=dt;this.cd-=dt
 if(this.spawn<=0&&this.queue.length){this.add();this.spawn=this.delay}
 if(this.cd<=0){
 for(const a of this.near(this.p,s[2]).slice(0,s[4])){
 const c=Math.random()*100<s[6]
 this.fire(this.p,a,s[0]*(c?s[7]/100:1),s[8],s[5],s[9],s[10],0,c)
 this.cd=1/s[1]
 }
 }
 this.project(dt)
 for(const a of this.enemies)if(a.hp>0)this.advance(a,dt)
 this.enemies=this.enemies.filter(a=>a.hp>0)
 if(!this.hp)this.phase='lost'
 else if(!this.enemies.length&&!this.queue.length){
 this.shots=[];this.gold+=economy.reward;this.points+=this.w%5?1:economy.techBoss
 this.phase=this.w===economy.final?'won':'ready';this.w++
 }
 }
}
