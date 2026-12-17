import {towers} from './config'
import {pads,blocked,dist,type Point} from './map'
export type Building={i:number,k:number,lv:number,branch:number,hp:number,cd:number}
export class Base{
 p:Point={x:0,z:4};gold=340
 buildings:Record<number,Building>={}
 max(b:Building){return Math.round(towers[b.k][2]*(1+(b.lv-1)*.55+b.branch*.0+(b.branch?.35:0)))}
 cost(k:number,b?:Building,action=0){
 const price=towers[k][1]
 return Math.ceil(price*(!b?1:action===-1?(1-b.hp/this.max(b))*.48:action?1.6:.58*b.lv))
 }
 buy(i:number,k:number,action=0){
 const b=this.buildings[i],cost=this.cost(k,b,action)
 if(!pads[i]||pads[i].wall!==(k>=6)||cost>this.gold)return false
 if(!b){
 if(blocked(this.p,i))return false
 const a={i,k,lv:1,branch:0,hp:0,cd:0};a.hp=this.max(a);this.buildings[i]=a
 }else{
 if(k!==b.k)return false
 if(action===-1){if(b.hp>=this.max(b))return false;b.hp=this.max(b)}
 else{
 const old=this.max(b)
 if(action===0&&b.lv<3)b.lv++
 else if(action>0&&action<=2&&b.lv===3&&!b.branch&&k<6)b.branch=action
 else return false
 b.hp+=this.max(b)-old
 }
 }
 this.gold-=cost;return true
 }
 spec(b:Building){
 const {k,lv,branch:q}=b,t=towers[k]
 const aura=Math.max(0,...Object.values(this.buildings).filter(a=>a.k===5&&a!==b&&dist(pads[b.i],pads[a.i])<=9+a.lv-1).map(a=>a.branch===1?.4:.2))
 return {damage:Math.round(t[3]*(1+.52*(lv-1))*(1+aura)),rate:t[4]*(1+.12*(lv-1)),range:t[5]?t[5]+lv-1:0}
 }
}
