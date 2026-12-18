import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import data from './map.json'
import {inMap} from './bounds.mjs'
import {parkPoint} from './sports.js'

// Index footprints separately from the road-centre driving constraint.
const cells=new Map()
function obstacle(p,water=false){
 const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
 for(let x=Math.floor((Math.min(...xs)-1)/16);x<=Math.floor((Math.max(...xs)+1)/16);x++){
  for(let z=Math.floor((Math.min(...zs)-1)/16);z<=Math.floor((Math.max(...zs)+1)/16);z++){
   const key=x*1000+z
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push({p,water})
  }
 }
}
for(const [,p] of data.buildings)obstacle(p)
obstacle(data.arena)
obstacle(data.blaa)
obstacle(data.river,true)
obstacle([[90,-288],[135,-288],[135,-246],[90,-246]])
obstacle([[-70,-54.5],[-44,-54.5],[-44,14.5],[-70,14.5]].map(([x,z])=>{
 const point=parkPoint(x,0,z)
 return [point.x,point.z]
}))
export function registerTrunk(x,z){
 obstacle([[x-.16,z-.16],[x+.16,z-.16],[x+.16,z+.16],[x-.16,z+.16]])
}
function crosses(x,z,p,r){
 let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[c,d]=p[i]
  const u=c-a,v=d-b
  if((b>z)!==(d>z)&&x<a+u*(z-b)/v)inside=!inside
  const t=T.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
  if((x-a-u*t)**2+(z-b-v*t)**2<r*r)return true
 }
 return inside
}
function onBridge(x,z){
 return Math.abs(z-318.2-.07*(x+338))<5.2&&Math.abs(x+338)<16 ||
  Math.abs(z-450.4-.615*(x+394.1))<1.42&&Math.abs(x+387)<9
}
export function walkable(x,z,car){
 if(!inMap(x,z))return false
 if(car){
  const dx=x-car.x,dz=z-car.z,c=Math.cos(car.yaw),s=Math.sin(car.yaw)
  if(Math.abs(dx*c+dz*s)<1.23&&Math.abs(dz*c-dx*s)<2.53)return false
 }
 const cell=cells.get(Math.floor(x/16)*1000+Math.floor(z/16))
 if(cell)for(const {p,water} of cell){
  if(water&&(!car||onBridge(x,z)))continue
  if(crosses(x,z,p,.27))return false
 }
 return true
}

export function makePedestrian(blue){
 const person=new T.Group(),body=new T.Group()
 person.add(body)
 const coat=blue?0x1289f5:0xed492c,navy=0x1c273e,skin=0xbb7751,sole=0xf5ecdf
 function part(parent,x,y,z,w,h,l,color,r=.04){
  const obj=new T.Mesh(new RoundedBoxGeometry(w,h,l,2,r),new T.MeshLambertMaterial({color}))
  obj.position.set(x,y,z);obj.castShadow=true;parent.add(obj)
  return obj
 }
 function joint(parent,x,y,z){
  const j=new T.Group();j.position.set(x,y,z);parent.add(j);return j
 }
 part(body,0,1.18,0,.46,.6,.29,coat,.09)
 part(body,0,.925,0,.43,.09,.3,navy)
 part(body,0,1.48,0,.18,.17,.18,skin)
 part(body,0,1.65,-.02,.29,.34,.29,skin,.1)
 part(body,0,1.69,.065,.31,.21,.18,0x392721,.07)
 part(body,0,1.8,0,.33,.15,.34,navy,.07)
 part(body,0,1.76,-.19,.3,.036,.18,navy)
 part(body,0,1.4,.1,.45,.18,.27,coat,.08)
 part(body,0,1.17,.22,.36,.44,.19,navy,.065)
 part(body,0,1.11,.31,.3,.18,.056,0x354561)
 part(body,0,1.29,.322,.14,.04,.01,0xd0ff42)
 const limbs=[]
 for(const s of [-1,1]){
  part(body,s*.061,1.666,-.161,.033,.038,.018,navy)
  part(body,s*.164,1.315,-.009,.052,.32,.325,navy)
  const arm=joint(body,s*.276,1.38,0),elbow=joint(arm,0,-.29,0)
  part(arm,0,-.125,0,.145,.335,.17,coat,.066)
  part(elbow,0,-.115,0,.13,.3,.15,coat,.052)
  part(elbow,0,-.28,0,.105,.14,.12,skin)
  const hip=joint(body,s*.117,.91,0),knee=joint(hip,0,-.41,0)
  part(hip,0,-.18,0,.195,.49,.235,0x324263,.062)
  part(knee,0,-.178,0,.162,.42,.185,0x2a3854)
  part(knee,0,-.36,-.05,.188,.145,.31,navy)
  part(knee,0,-.42,-.05,.192,.056,.32,sole)
  limbs.push({s,arm,elbow,hip,knee})
 }
 const shade=new T.Mesh(new T.CircleGeometry(.4,20),new T.MeshBasicMaterial({color:0x101628,transparent:true,opacity:.3}))
 shade.rotation.x=-Math.PI/2;shade.position.y=.041;person.add(shade)
 let phase=0
 person.pose=(distance,run,flying=false,aim=false)=>{
  shade.visible=!flying
  phase+=distance*(run?2.5:4)
  const swing=Math.min(1,Math.abs(distance)*180)
  body.position.y=swing*(.045-.034*Math.cos(2*phase))
  body.rotation.x=flying?-.34:run&&swing?-.14:0
  for(const {s,arm,elbow,hip,knee} of limbs){
   const stride=s*Math.sin(phase)*swing
   hip.rotation.x=stride*(run?.8:.5)+.09*swing
   knee.rotation.x=-Math.max(0,s*Math.cos(phase))*swing*(run?1.15:.62)
   arm.rotation.z=flying?s*1.28:0
   if(aim&&s===1){
    arm.rotation.set(1.03,0,0);elbow.rotation.x=.81
    continue
   }
   arm.rotation.x=-stride*(run?.83:.5)-.13
   elbow.rotation.x=.26+(run?.92:.15)*swing
  }
 }
 person.visible=false
 return person
}

// Cache the walking map at two pixels per metre. The HUD clips and rotates it.
let base
export function drawWalkingMap(c){
 if(!base){
  base=document.createElement('canvas')
  base.width=2048;base.height=2048
  const g=base.getContext('2d')
  g.scale(2,2);g.translate(550,430)
  function path(points,color,lineWidth=0){
   g.beginPath()
   for(const v of points)g.lineTo(...v)
   if(lineWidth){
    g.strokeStyle=color;g.lineWidth=lineWidth;g.stroke()
   }else{
    g.fillStyle=color;g.fill()
   }
  }
  for(const p of data.parks)path(p,'#245e4d')
  path(data.pitch,'#287357')
  path(data.river,'#23859c')
  for(const p of data.paths)path(p,'#7d8a98',1.25)
  for(const [,p] of data.buildings)path(p,'#3a4b62')
  for(const p of [data.blaa,data.arena])path(p,'#3a4b62')
 }
 c.drawImage(base,-550,-430,1024,1024)
}
