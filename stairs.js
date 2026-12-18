import * as T from 'three'
import {blaster,gallery,grenade} from './arcade.js'
import {makePedestrian} from './pedestrian.js'

const clamp=T.MathUtils.clamp
const floor=z=>.12+clamp(Math.floor((z-16)/.42),0,20)*.19
const cardX=1.24,cardZ=20.83
export function stairwell(rink,blue){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100)
 const hall=rink.clone()
 hall.position.set(0,0,0);hall.visible=true
 hall.traverse(o=>{if(o.name==='ceiling')o.visible=false})
 scene.background=new T.Color(0x303643)
 scene.add(hall,new T.HemisphereLight(0xffffff,0xbac8ed,2.5))
 const sun=new T.DirectionalLight(0xfff4da,2)
 sun.position.set(-4,10,5);scene.add(sun)
 function box(x,y,z,w,h,d,color,parent=scene){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
  o.position.set(x,y,z);parent.add(o);return o
 }
 box(0,-.04,21,65,.28,12,0x293754)
 box(0,2,26,12,3.84,3.2,0x404c68)
 for(let i=0;i<20;i++){
  const z=16+(i+.5)*.42,y=floor(z)
  box(0,y/2,z,5,y,.42,i%2?0x607393:0x70819a)
  box(0,y,z-.184,5,.018,.05,i%5?0xb5c5d7:0xffcc36)
  if(i%3===0)for(const s of [-1,1])box(s*2.42,y+.51,z,.08,1.06,.08,0x253047)
 }
 for(const s of [-1,1]){
  box(s*2.42,3,20.2,.13,.11,9.4,0xffb326).rotation.x=-Math.atan(.19/.42)
  box(s*3,2,20.2,1,4,8.4,0x243354)
  box(s*2.55,4,20.2,.1,.04,8.4,0x69eaff)
 }
 const card=new T.Group()
 scene.add(card)
 card.position.set(cardX,floor(cardZ)+.84,cardZ)
 box(0,0,0,.84,.54,.05,0xd1ff38,card)
 box(0,.13,.028,.84,.087,.01,0x12284a,card)
 box(-.245,-.06,.03,.17,.13,.012,0xffad00,card)
 for(let i=0;i<3;i++)box(.13,-.025-i*.055,.03,.35,.022,.015,0x12284a,card)
 const ring=new T.Mesh(new T.RingGeometry(.34,.4,40),new T.MeshBasicMaterial({color:0xceff39}))
 ring.rotation.x=-Math.PI/2;ring.position.set(cardX,floor(cardZ)+.12,cardZ);scene.add(ring)
 const rack=new T.Group()
 scene.add(rack)
 rack.position.set(-1.37,floor(cardZ)+.8,cardZ)
 for(const heavy of [false,true]){
  const item=blaster(heavy)
  item.position.y=heavy?-.29:.31
  item.rotation.z=.12
  rack.add(item)
  box(0,item.position.y-.29,0,1.45,.045,.42,heavy?0xff8035:0x31dfff,rack)
 }
 const pickup=grenade()
 pickup.scale.setScalar(1.65)
 pickup.position.set(1.32,floor(cardZ)+.68,cardZ+1.05)
 scene.add(pickup)
 const targets=gallery(scene)
 const player=makePedestrian(blue)
 player.visible=true;scene.add(player)
 let x,z,y,dist,gear
 function reset(){x=0;z=25;y=floor(z);dist=0}
 function near(){return Math.abs(z-cardZ)<1.85}
 function step(dt,forward,right,lift,crawl){
  const flying=lift||y>floor(z)+.21
  const speed=(flying?7:crawl?1.05:2.7)*dt/Math.max(1,Math.hypot(forward,right))
  const oldX=x,oldZ=z
  // Fly over the glass only when high enough, through the stair opening.
  const next=z-speed*forward
  if(z<14 && (y<3.2||Math.abs(x)>1.95))z=clamp(next,-12,13.99)
  else z=clamp(next,y>3.2||z<15? -12:15.65,25.7)
  const limit=z<14?20:1.95
  x=clamp(x+speed*right,-limit,limit)
  y=clamp(y+dt*(lift?5:-4),floor(z),7)
  dist+=Math.hypot(x-oldX,z-oldZ)
  if(right||forward)player.rotation.y=Math.atan2(-right,forward)
  if(!lift&&z>=14&&z<15.65&&y<3.2)z=13.99
  return !lift&&y<=.13&&z<15.7
 }
 function equip(kit){
  player.position.set(x,y+.02,z)
  gear=kit
  kit.attach(player,scene,targets)
 }
 function render(renderer,aspect,owned,crawl,dab){
  pickup.visible=rack.visible=!owned
  for(const t of targets)t.visible=owned
  card.visible=ring.visible=!owned
  card.rotation.y=Math.sin(performance.now()*.002)*.55
  card.rotation.x=-.35
  player.position.set(x,y+.02,z)
  player.pose(dist,false,y>floor(z)+.21,owned&&gear?.selected()>=0,crawl,dab);dist=0
  camera.aspect=aspect;camera.fov=aspect<.8?76:60;camera.updateProjectionMatrix()
  camera.position.set(x,Math.max(y+3.35,floor(z+4)+1.6),z+4)
  camera.lookAt(x,y+.45,z-1.9)
  renderer.render(scene,camera)
 }
 return {reset,near,step,render,equip}
}
