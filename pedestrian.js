import * as T from 'three'
export {makePedestrian} from './driver.js'
import data from './map.json'
import {inMap} from './bounds.mjs'
import {parkPoint} from './sports.js'

// Index footprints separately from the road-centre driving constraint.
const cells=new Map(),roofs=new WeakMap()
export function setRoof(p,height){roofs.set(p,height)}
export function roofAt(x,z,padding=0){
 const cell=cells.get(Math.floor(x/16)*1000+Math.floor(z/16))
 let top=0
 if(cell)for(const {p} of cell){
  const h=roofs.get(p)
  if(h&&crosses(x,z,p,padding))top=Math.max(top,typeof h==='function'?h(x,z):h)
 }
 return top
}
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
obstacle(data.arena);setRoof(data.arena,10.65)
obstacle(data.blaa);setRoof(data.blaa,7.25)
obstacle(data.river,true)
obstacle([[90,-288],[135,-288],[135,-246],[90,-246]])
const hall=[[-70,-54.5],[-44,-54.5],[-44,14.5],[-70,14.5]].map(([x,z])=>{
 const point=parkPoint(x,0,z)
 return [point.x,point.z]
})
obstacle(hall);setRoof(hall,11.405)
export function registerRoof(p,h){obstacle(p);setRoof(p,h)}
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
