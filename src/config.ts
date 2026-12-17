export const economy={initial:340,keep:700,reward:45,techBoss:2,final:30}
export const heroStats=[['攻击力',26,7,8],['每秒攻击',1.7,.25,6],['射程',8,1,6],['移速',7,1,4],['弹道',1,1,3],['穿透',0,1,3],['暴击率 %',10,6,6],['暴伤 %',170,25,6],['弹速',17,4,5],['溅射半径',0,.45,5],['连锁',0,1,3]] as const
export const monsters=[
 ['兽兵',56,1.72,11,6,0xe04d48,1],['疾影',36,2.95,8,5,0xff9232,.75],['铁卫',136,1.18,17,9,0x526491,1.22],['虫群',22,2.24,6,3,0xb85ac7,.59],['破城者',158,1.38,16,11,0x863f34,1.32],['巫医',80,1.58,7,10,0x13b190,.96],['魔王',650,1.13,36,55,0x6934b2,1.85]
] as const
export const directions=['北','东','南','西']
export function wave(w:number){
 const sides=Array.from({length:Math.min(4,1+Math.floor((w-1)/4))},(_,i)=>(w-1+i*3)%4)
 const types=[0,0,0,1,3,2,0,5,4,1,2,4,5]
 const queue=[]
 for(let i=0;i<7+w*2;i++){
 const type=w%5===0&&i===3?6:types[(i*7+w)%Math.min(types.length,2+w)]
 for(let j=0;j<(type===3?3:1);j++)queue.push({type,side:sides[i%sides.length],elite:type===6||w>=8&&(i*13+w)%100<w*.7})
 }
 return {queue,sides,delay:Math.max(.16,.84/(1+w*.11))}
}
