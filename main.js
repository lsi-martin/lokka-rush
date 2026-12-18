import * as T from 'three'
import {buildCity,roads,nearest} from './city.js'
import {schoolX,schoolZ} from './school.js'
import {arsenal} from './arcade.js'
import {stairwell} from './stairs.js'
import {hockeyView} from './hockey.js'
import {parkPoint,entrances} from './sports.js'
import {inMap} from './bounds.mjs'
import mapData from './map.json'
import {makePedestrian,walkable,roofAt,drawWalkingMap} from './pedestrian.js'
import {makeCar} from './car.js'

const $=q=>document.querySelector(q),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,240)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.domElement.id='world'
document.body.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/(document.body.classList.contains("split")?2:1)/innerHeight;camera.fov=camera.aspect<.8?78:60;camera.updateProjectionMatrix()
}
onresize=resize;resize()
const sky=document.createElement('canvas')
sky.width=8;sky.height=512
const ctx=sky.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,215)
gradient.addColorStop(0,'#47abfa');gradient.addColorStop(1,'#c2ebff')
ctx.fillStyle=gradient;ctx.fillRect(0,0,8,512)
scene.background=new T.CanvasTexture(sky)
scene.background.colorSpace=T.SRGBColorSpace
scene.fog=new T.FogExp2(0xbbe0f6,.009)
scene.add(new T.HemisphereLight(0xfffaff,0xc5c3df,1.85))
const sun=new T.DirectionalLight(0xffefd5,2.2)
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:160})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.045;sun.shadow.bias=-.00025;sun.castShadow=true
scene.add(sun,sun.target)
buildCity(scene)
const raceGates=[[-151.6,64],[-44.3,66.3],[-46.2,-61.5],[-156.3,-63.3],[-159.8,-168.3],[63.6,-171.9],[65.7,186.8],[-41.4,184.7],[-39.2,325.7],[-145.8,324.2]]
const blaaGates=[[-145.8,324.2],[-376.3,315.4],[-397.1,380.2],[-427.5,429.9]]
let gates=raceGates
const start=[-149.55,108]
const addresses=$('meta[name="race-ips"]')?.content
const offline=location.protocol==='file:'
const useServer=offline||import.meta.env.DEV
const addressText=addresses?'Local IP   '+addresses:offline?'Offline • Open LAN game':'Local IP unavailable'
$('#hostIP').textContent=addressText
$('#menuIP').textContent=addressText
$('#hostIP').toggleAttribute('data-offline',offline)
if(offline)$('#hostIP').onclick=()=>location.assign('http://localhost:8080/')
const dialog=$('dialog'),keys=new Set()
const clamp=T.MathUtils.clamp,angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const format=t=>new Date(Math.floor(t*100)*10).toISOString().slice(14,22)
let mode='solo',seat=0,dirty=true,round=0,socket,remote,countdown=0,times=[null,null]
let best=Number(localStorage.getItem('lokka-best'))||0
const hud=$('.hud'),second=hud.cloneNode(true)
hud.after(second)
const drivers=[driver(hud,0),driver(second,1)]
function driver(root,id){
 const $=q=>root.querySelector(q)
 const car=makeCar(),gate=new T.Group()
 const person=makePedestrian(id===1)
 scene.add(car,person)
 let parked=null,blocked=false,parking=false,stride=0,sprinting=false
 const button=$('.door')
 let stairs,onSteps=false,card=false,altitude=0
 let hockey,inside=false,remoteInside=false,shot=false,exitPoint
 let crawl=false,dabTime=0
 const airborne=()=>altitude>0&&altitude>roofAt(x,z)+.001
 function gesture(dab){
  if(!parked||inside&&!onSteps||finished)return
  if(dab){dabTime=1.45;crawl=false}
  else{crawl=!crawl;dabTime=0}
  dirty=true
 }
 function dabPose(){return clamp(Math.min(1.45-dabTime,dabTime)*5,0,1)}
 const kit=arsenal()
 let launch=false,rifle=false,burst=false,touchMini=false,tapStart=null
 const armed=()=>card&&parked&&(!inside||onSteps)
 const secondSeat=()=>mode==='split'&&id===1
 function clearFire(){
  launch=rifle=burst=touchMini=false;tapStart=null
 }
 function weaponKey(code,down){
  if(!armed())return
  if(code===(secondSeat()?'KeyJ':'KeyA')){
   if(down)tapStart=performance.now()
   else{
    if(tapStart!==null&&performance.now()-tapStart<180)rifle=true
    tapStart=null
   }
  }
  if(down&&code===(secondSeat()?'KeyK':'KeyU'))launch=true
  if(down&&code===(secondSeat()?'KeyI':'KeyY'))burst=true
 }
 $('.grenade').onclick=()=>{if(armed()){launch=true;dirty=true}}
 $('.rifle').onclick=()=>{if(armed()){rifle=true;dirty=true}}
 $('.mini').onpointerdown=e=>{
  e.currentTarget.setPointerCapture(e.pointerId)
  burst=touchMini=dirty=true
 }
 $('.mini').onlostpointercapture=()=>{touchMini=false;dirty=true}
 function fire(dt){
  if(!armed())return
  if(onSteps)stairs.equip(kit)
  else kit.attach(person,scene,null)
  const busy=crawl||dabTime>0
  kit.update(dt,!busy&&rifle,!busy&&(burst||touchMini||keys.has(secondSeat()?'KeyI':'KeyY')),!busy&&launch)
  kit.holster(busy)
  launch=rifle=burst=false
 }
 function closestDoor(){
  if(!parked||altitude)return null
  return entrances.find(d=>Math.hypot(x-d.point.x,z-d.point.z)<7)
 }
 function atEntrance(){
  altitude=0;crawl=false;dabTime=0
  const p=parkPoint(54,0,-59),ahead=parkPoint(54,0,-60)
  parked={x:p.x,z:p.z,yaw:Math.atan2(ahead.x-p.x,p.z-ahead.z)}
  const a=parkPoint(46,0,-59),b=entrances[0].point
  x=a.x;z=a.z;yaw=camYaw=Math.atan2(b.x-x,z-b.z)
  speed=steer=stride=0;parking=false;dirty=true
 }
 function releaseControls(){
  kit.cancelThrow()
  clearFire()
  for(const key of keys){
   const right=key.startsWith('Arrow')||key==='Enter'||key==='ShiftRight'||key==='KeyJ'||key==='KeyK'||key==='KeyI'
   if(mode!=='split'||(id===1)===right)keys.delete(key)
  }
 }
 function enterIce(door){
  if(!door||inside||finished)return
  releaseControls()
  exitPoint=door.out
  stairs??=stairwell(rink,id===1)
  stairs.reset()
  onSteps=inside=true;shot=false;dirty=true
  root.classList.add('playing','stairs')
  $('.skipStairs').hidden=false
  document.body.classList.add('iceActive')
 }
 function playHockey(){
  releaseControls()
  onSteps=false;shot=false;crawl=false;dabTime=0
  root.classList.remove('stairs')
  $('.cardAction').hidden=$('.skipStairs').hidden=true
  $('.hockeyShot').disabled=false
  hockey??=hockeyView(rink,root,releaseControls)
  hockey.start()
 }
 function takeCard(){
  if(onSteps&&stairs.near())card=true
 }
 $('.cardAction').onclick=takeCard
 $('.skipStairs').onclick=playHockey
 function leaveIce(){
  if(!inside)return
  releaseControls()
  inside=false;dirty=true;shot=false
  x=exitPoint.x;z=exitPoint.z
  yaw=camYaw=Math.atan2(parked.x-x,z-parked.z)
  onSteps=false
  $('.difficulty').hidden=true
  root.classList.remove('playing','stairs','choosing')
  document.body.classList.toggle('iceActive',!!document.querySelector('.hud.playing'))
 }
 $('.enterHall').onclick=()=>enterIce(closestDoor())
 $('.cancelLevel').onclick=$('.leaveIce').onclick=leaveIce
 $('.rematch').onclick=()=>{shot=false;hockey.start()}
 function shoot(){if(inside&&!onSteps&&$('.difficulty').hidden)shot=true}
 for(const b of root.querySelectorAll('[data-ice]')){
  b.onpointerdown=e=>{
   b.setPointerCapture(e.pointerId)
   if(b.dataset.ice==='Space'&&!onSteps)shoot()
   else keys.add(b.dataset.ice)
  }
  b.onlostpointercapture=()=>keys.delete(b.dataset.ice)
 }

 function distanceToCar(){
  return parked?Math.hypot(x-parked.x,z-parked.z):0
 }
 function returnToCar(){
  kit.cancelThrow()
  clearFire()
  altitude=0;crawl=false;dabTime=0
  x=parked.x;z=parked.z;yaw=camYaw=parked.yaw
  parked=null;speed=steer=stride=0
  dirty=true
 }
 function stepOut(){
  blocked=false;parking=false;speed=steer=0
  const pose={x,z,yaw}
  // Prefer the driver's door, with alternatives for walls and parked cars.
  for(const offset of [-1.68,1.68,-2.2,2.2,0]){
   const a=x+Math.cos(yaw)*offset-Math.sin(yaw)*(offset?0:2.95)
   const b=z+Math.sin(yaw)*offset+Math.cos(yaw)*(offset?0:2.95)
   if(!walkable(a,b,pose))continue
   if(mode!=='solo'){
    const other=drivers[1-id].car.position
    if(Math.hypot(other.x-a,other.z-b)<1.35)continue
   }
   parked=pose;x=a;z=b;stride=0
   return
  }
  blocked=true
 }
 function toggleCar(){
  if(finished||dialog.open||visiting||countdown>0)return
  if(onSteps){takeCard();return}
  if(inside){leaveIce();return}
  const door=closestDoor()
  if(door){enterIce(door);return}
  dirty=true
  if(!parked&&altitude)return
  if(parked){
   if(distanceToCar()<=3.4)returnToCar()
  }else if(Math.abs(speed)<.25)stepOut()
  else parking=!parking
 }
 button.onclick=()=>{
  button.blur()
  if(parked&&distanceToCar()>3.4)returnToCar()
  else toggleCar()
 }
 const lifting=()=>card&&keys.has(mode==='split'&&id?'Enter':'Space')
 function walk(dt,acc,dir){
  if(card){
   const roof=roofAt(x,z)
   const floor=roof||(!walkable(x,z,parked)?Math.min(roofAt(x,z,.28)||28,altitude):0)
   altitude=clamp(altitude+dt*(lifting()?11:-9),floor,48)
  }
  sprinting=keys.has(mode==='split'&&id?'ShiftRight':'ShiftLeft')||(mode!=='split'&&keys.has('ShiftRight'))
  yaw+=dir*dt*2.7
  camYaw+=angle(yaw-camYaw)*Math.min(1,dt*12)
  const flying=airborne()
  const step=acc*dt*(flying?14:crawl?1.05:sprinting?5.6:2.25)
  const a=x+Math.sin(yaw)*step,b=z-Math.cos(yaw)*step
  const ox=x,oz=z
  const clear=(u,v)=>{
   if(!inMap(u,v))return false
   const h=roofAt(u,v,.28)
   if(h)return altitude>0&&h<=altitude+.09
   return altitude>=28||walkable(u,v,parked)
  }
  if(clear(a,z))x=a
  if(clear(x,b))z=b
  if(!flying&&altitude){
   const next=roofAt(x,z)
   if(next&&Math.abs(next-altitude)<.1)altitude=next
  }
  stride+=Math.sign(acc)*Math.hypot(x-ox,z-oz)
  const door=closestDoor()
  if(door&&Math.hypot(x-door.point.x,z-door.point.z)<1.6)enterIce(door)
 }

 const map=$('#map').getContext('2d')
 let x,z,yaw,camYaw,speed,index,time,running,turn,finished,steer
scene.add(gate)
function beam(x,y,w,h,l,opacity=1){
 const obj=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshBasicMaterial({color:0xceff39,transparent:opacity<1,opacity,depthWrite:opacity===1}))
 obj.position.set(x,y,0);gate.add(obj)
}
for(const s of [-1,1]){
 beam(s*4,2.6,.19,5.2,.19);beam(s*4,2.6,.72,5.2,.72,.15)
 beam(s*4,.34,.62,.68,.62)
}
beam(0,.07,8,.03,.4);beam(0,2.6,8,5.2,.04,.1)
function nextGate(){
 const [a,b]=gates[index], [u,v]=gates[index-1]||start,[p,q]=gates[index+1]||[a,b]
 gate.position.set(a,0,b);gate.rotation.y=Math.atan2(u-a,v-b)
 turn=Math.sign((a-u)*(q-b)-(b-v)*(p-a))
 $('#count').textContent=String(index).padStart(2,'0')
}
function reset(){
 altitude=0
 parked=null;blocked=false;parking=false;stride=0
 ;[x,z]=gates[index-1]||start
 yaw=camYaw=Math.atan2(gates[index][0]-x,z-gates[index][1])
 if(!index&&mode!=='solo')x+=id?1.55:-1.55
 speed=steer=0
}

function restart(){
 leaveIce();crawl=false;dabTime=0;remoteInside=false;card=false;altitude=0;clearFire();kit.reset()
 car.paint(mode==='solo'?0x252a31:id?0x007af5:0xed321c)
 finished=running=false;time=index=0
 nextGate();reset()
 $('#stats em').textContent=' / '+gates.length
 $('#stats small').textContent=gates===blaaGates?'TO BLÅ':mode==='solo'?'TIME TRIAL':id?'P2 • BLUE':'P1 • RED'
 $('#target').hidden=false
}
$('.pause').onclick=menu
const held=(k,a)=>(mode!=='split'||!id)&&keys.has('Key'+k)||(mode!=='split'||id)&&keys.has('Arrow'+a)
function drive(dt){
 dabTime=Math.max(0,dabTime-dt)
 const tapping=tapStart!==null&&!secondSeat()&&performance.now()-tapStart<180
 const left=tapping?mode!=='split'&&keys.has('ArrowLeft'):held('A','Left')
 const acc=held('W','Up')-held('S','Down'),dir=held('D','Right')-left
 if(inside){
  if(mode!=='solo')time+=dt
  if(onSteps){
   if(stairs.step(dt,acc,dir,lifting(),crawl))playHockey()
   else fire(dt)
   return
  }
  hockey.step(dt,dir,-acc,shot)
  shot=false
  return
 }
 if(parked){
  if(running||mode!=='solo')time+=dt
  document.querySelector('footer').style.opacity=0
  walk(dt,acc,dir)
  if(!inside)fire(dt)
  return
 }
 const lift=lifting()
 if((acc||lift||mode!=='solo')&&!running){running=true;document.querySelector('footer').style.opacity=0}
 if(!running)return
 time+=dt
 const flying=lift||altitude>0
 if(flying)parking=blocked=false
 const brake=parking||keys.has(mode==='split'&&id?'ShiftRight':'ShiftLeft')||(!card&&keys.has(mode==='split'&&id?'Enter':'Space'))
 if(acc)blocked=false
 if(!parking)speed+=acc*(acc*speed<0?23:10)*dt
 speed=Math.sign(speed)*clamp(Math.abs(speed)-(brake?20:acc ? .6 : flying?12:5)*dt,0,speed<0?9:27)
 if(parking&&speed===0){stepOut();return}
 steer+=(dir-steer)*Math.min(1,dt*12)
 yaw+=steer*(flying?1.75:clamp(speed/4,-1,1)*(brake?3.3:2.3))*dt
 camYaw+=angle(yaw-camYaw)*Math.min(1,dt*8)
 const a=x+Math.sin(yaw)*speed*dt,b=z-Math.cos(yaw)*speed*dt
 if(!flying||inMap(a,b)){x=a;z=b}
 else speed=0
 if(flying){
  // Travel above the roofs. On release, glide to a street before descending.
  altitude=clamp(altitude+dt*(lift?15:-11),0,48)
  if(altitude>=28)return
  const road=nearest(x,z)
  if(!lift&&road.d>3.52+27*dt&&altitude+11*dt>=28){
   altitude=28
   const glide=Math.min(1,dt*19/road.d)
   x+=(road.x-x)*glide;z+=(road.z-z)*glide
   speed*=Math.exp(-dt*6)
   return
  }
  if(road.d>3.52){
   x=road.x+(x-road.x)*3.52/road.d
   z=road.z+(z-road.z)*3.52/road.d
  }
  if(altitude)return
 }
 const edge=nearest(x,z)
 // Ease onto the road heading when releasing steering after a corner.
 const delta=angle(edge.heading-yaw)
 const correction=delta-Math.round(delta/Math.PI)*Math.PI
 if(!dir&&Math.abs(correction)<.41)yaw+=correction*Math.min(1,dt*Math.abs(speed)*.36)

 if(edge.d>3.52){
  x=edge.x+(x-edge.x)*3.52/edge.d;z=edge.z+(z-edge.z)*3.52/edge.d
  speed*=Math.exp(-dt*2)
 }
 if(!inMap(x,z))reset()
 if(Math.hypot(gate.position.x-x,gate.position.z-z)<7){
  if(++index<gates.length)nextGate()
  else{
   running=false;finished=true;$('#count').textContent=gates.length

   speed=0
   if(mode==='solo'){
    if(gates===blaaGates){visit('blaa');return}
    best=Math.min(best||Infinity,time);localStorage.setItem('lokka-best',best);menu()
   }else if(mode==='split')times[id]=time
  }
 }
}
function minimap(){
 const c=map;c.fillStyle='#142336';c.fillRect(0,0,400,400)
 c.save();c.translate(200,200);c.rotate(-camYaw);const zoom=parked?4:1.25;c.scale(zoom,zoom);c.translate(-x,-z)
 if(parked)drawWalkingMap(c)
 else if(x< -90&&z> -320){
  c.beginPath()
  for(const v of mapData.river)c.lineTo(...v)
  c.closePath();c.fillStyle='#23859c';c.fill()
 }
 c.beginPath()
 for(const s of roads){c.moveTo(s.x,s.z);c.lineTo(s.x+s.u*s.d,s.z+s.v*s.d)}
 c.lineWidth=parked?8:10;c.strokeStyle='#526177';c.lineCap='round';c.stroke()
 if(parked&&distanceToCar()>6){
  const d=distanceToCar()
  const k=Math.min(1,41/d)
  c.save();c.translate(x+(parked.x-x)*k,z+(parked.z-z)*k);c.rotate(camYaw)
  c.fillStyle='#3285e8';c.fillRect(-4,-4,8,8)
  c.fillStyle='white';c.font='bold 6px Arial';c.fillText('P',-2,2.2);c.restore()
 }else if(!parked){
 c.beginPath();c.moveTo(...(gates[index-1]||start))
 for(const p of gates.slice(index))c.lineTo(...p)
 c.lineWidth=5;c.strokeStyle='#ceff39';c.stroke()
 c.beginPath();c.arc(gate.position.x,gate.position.z,10,0,7);c.fillStyle='#ceff39';c.fill()
 }
 if(x< -250&&z>260){
  c.fillStyle='#25b6ff';c.beginPath();c.arc(-404,433,parked?2:8,0,7);c.fill()
  c.save();c.translate(-404,433);c.rotate(camYaw);c.font='bold 22px Arial';c.fillStyle='white';c.fillText('BLÅ',-20,-14);c.restore()
 }
 if(mode!=='solo'){
  const other=drivers[1-id].state()
  c.beginPath();c.arc(other.x,other.z,parked?2.6:9,0,7);c.fillStyle=id?'#ff5326':'#39c4ff';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke()
 }
 c.save()
 const entry=entrances[0].point
 c.translate(entry.x,entry.z);c.rotate(camYaw);c.scale(1/zoom,1/zoom)
 c.fillStyle='#ceff39';c.beginPath();c.arc(0,0,11,0,7);c.fill()
 c.font='bold 20px Arial';c.fillText('HOCKEY',-42,-17)
 c.restore()
 c.restore();c.save();c.translate(200,200);c.rotate(yaw-camYaw)
 c.beginPath();c.moveTo(0,-22);c.lineTo(16,16);c.lineTo(0,10);c.lineTo(-16,16);c.closePath()
 c.fillStyle=id?'#39c4ff':'#ff4b22';c.fill();c.strokeStyle='white';c.lineWidth=4;c.stroke();c.restore()
}
function place(){
 person.visible=!!parked&&!inside&&!remoteInside
 if(parked){
  person.position.set(x,.03+altitude,z);person.rotation.y=-yaw;person.pose(stride,sprinting,airborne(),kit.selected()>=0,crawl,dabPose())
  stride=0
  car.position.set(parked.x,0,parked.z);car.rotation.y=-parked.yaw
 }else{
  car.position.set(x,altitude,z);car.rotation.y=-yaw
 }
 const local=mode!=='network'||seat===id
 const braking=keys.has(mode==='split'&&id?'ShiftRight':'ShiftLeft')||(!card&&keys.has(mode==='split'&&id?'Enter':'Space'))||speed>0&&held('S','Down')
 car.animate(steer,!parked&&local&&braking,parked?0:altitude)
}
function render(){
 const width=root.clientWidth
 renderer.setViewport(root.offsetLeft,0,width,innerHeight)
 renderer.setScissor(root.offsetLeft,0,width,innerHeight)
 const secondPlayer=mode==='split'&&id===1
 const flyKey=secondPlayer?'Enter':'Space'
 $('.arsenal').hidden=!armed()
 if(armed()){
  $('.rifle').textContent=(secondPlayer?'J':'A')+' · Rifle'
  $('.mini').textContent=(secondPlayer?'I':'Y')+' · Minigun'
  $('.grenade').textContent=(secondPlayer?'K':'U')+' · Grenade'
  $('.grenade').disabled=kit.cooling()
  $('.rifle').classList.toggle('chosen',kit.selected()===0)
  $('.mini').classList.toggle('chosen',kit.selected()===1)
  $('.arsenal span').textContent=onSteps?'Hits '+kit.score():''
 }
 if(onSteps){
  stairs.render(renderer,width/innerHeight,card,crawl,dabPose())
  $('.hockeyMessage').textContent=card?'Flight unlocked  •  Hold '+flyKey:'Walk down to collect your gear'
  $('.hockeyHint').textContent=(secondPlayer?'Arrows':'WASD / arrows')+' to move  •  Reach the ice to play'
  $('.leaveIce').textContent='Go outside'
  $('.cardAction').hidden=card||!stairs.near()
  $('.cardAction').textContent=(secondPlayer?'O':'E')+' · Card + guns + grenade'
  $('.hockeyShot').disabled=!card
  $('.hockeyShot').textContent='Fly'
  return
 }
 if(inside){
  $('.leaveIce').textContent='Leave ice'
  hockey.render(renderer,width/innerHeight,mode==='split'&&id===1)
  return
 }
 const opponent=drivers[1-id].state()
 $('.rival').textContent=finished?'Finished • '+format(times[id]??time):(id?'Red':'Blue')+' • '+(opponent.index===10?'Finished':opponent.inside?'Hockey':opponent.parked?'On foot':opponent.index+' / 10 gates')
 $('#target').hidden=finished
 gate.visible=!finished&&!parked
 root.classList.toggle('walking',!!parked)
 const blue=mode==='split'&&id
 $('.fly').hidden=!card||finished
 $('.fly').textContent='Hold '+flyKey+' · Fly'+(altitude?' · '+Math.ceil(altitude)+' m':'')
 const door=closestDoor()
 $('.enterHall').hidden=!door
 $('.enterHall').textContent=(blue?'O':'E')+' · Play hockey'
 button.hidden=finished||!!door||(!parked&&altitude>0)
 const far=parked&&distanceToCar()>3.4
 $('.footInfo small').textContent=dabTime?'DAB':airborne()?'FLYING':crawl?'CRAWLING':altitude?'ON ROOF':'ON FOOT'
 button.textContent=blocked?'Move to an open spot':far?(blue?'L':'R')+' · Return to X3':(blue?'O':'E')+' · '+(parked?'Enter X3':parking?'Cancel stop':'Exit car')
 $('.footInfo').hidden=!parked
 if(parked){
  const bearing=angle(Math.atan2(parked.x-x,z-parked.z)-camYaw)
  const arrow='↑↗→↘↓↙←↖'[(Math.round(bearing*4/Math.PI)+8)%8]
  $('.footInfo span').textContent=arrow+'  X3 · '+Math.round(distanceToCar())+' m'
 }
 const dx=Math.sin(camYaw),dz=-Math.cos(camYaw)
 if(altitude>0&&!parked){
  const back=7.85+altitude*.13
  camera.position.set(x-dx*back,altitude+3.4+altitude*.19,z-dz*back)
  camera.lookAt(x+dx*7,altitude+1.08,z+dz*7)
 }else if(parked&&keys.has('KeyV')){
  // Hold V for a reverse view, keeping the camera clear of nearby walls.
  let front=.42
  while(front<1.48&&(altitude>3||walkable(x+dx*(front+.1),z+dz*(front+.1))))front+=.1
  camera.position.set(x+dx*front,altitude+(crawl?.78:1.6),z+dz*front)
  camera.lookAt(x,altitude+(crawl?.42:1.34),z)
 }else if(airborne()){
  const back=4+altitude*.13
  camera.position.set(x-dx*back,altitude+3+altitude*.14,z-dz*back)
  camera.lookAt(x+dx*2,altitude+.65,z+dz*2)
 }else if(parked){
  let back=.5
  const limit=door?Math.min(3.45,Math.hypot(x-door.point.x,z-door.point.z)-.7):3.45
  while(back<limit&&(altitude?roofAt(x-dx*(back+.2),z-dz*(back+.2))<=altitude+.7:walkable(x-dx*(back+.2),z-dz*(back+.2))))back+=.2
  const near=Math.hypot(parked.x-x,parked.z-z)<6
  camera.position.set(x-dx*back,altitude+(crawl?1.38:near?2.36:2.08),z-dz*back)
  camera.lookAt(x+dx*.7,altitude+(crawl?.49:1.01),z+dz*.7)
 }else{
 let back=7.85
 while(back>2.5&&nearest(x-back*dx,z-back*dz).d>5.3)back-=.5
 camera.position.set(x-dx*back,3.4,z-dz*back)
 camera.lookAt(x+dx*7,1.08,z+dz*7)
 }
 sun.target.position.set(x+dx*12,0,z+dz*12)
 sun.position.copy(sun.target.position).add(new T.Vector3(38,65,24))
 renderer.render(scene,camera);gate.visible=false
 const a=gate.position.x-x,b=gate.position.z-z,d=Math.hypot(a,b)
 const point=gate.position.clone();point.y=4.7;point.project(camera)
 const side=angle(Math.atan2(a,-b)-camYaw)
 const off=Math.abs(side)>Math.PI/2||Math.abs(point.x)>.88
 const left=off?(side<0?48:width-48):(point.x+1)*width/2
 $('#target').style.left=left+'px'
 $('#target').style.top=clamp(off?innerHeight*.47:(1-point.y)*innerHeight/2,Math.min(175,innerHeight*.42),innerHeight*.65)+'px'
 $('#distance').textContent=Math.round(d)+' m'
 $('#arrow').textContent=off?(side<0?'←':'→'):gates===blaaGates&&index===2?'↑':turn===1?'↱':turn===-1?'↰':'⚑'
 $('#speed').textContent=Math.round(Math.abs(speed)*3.6)
 $('#rpm').setAttribute('stroke-dasharray',(6+Math.abs(speed)*13.4)+' 500')
 $('#gear').textContent=speed<0?'R':speed?Math.ceil(speed/6):'N'
 $('#time').textContent=format(time);$('#street').textContent=nearest(x,z).name
 minimap()
}

return {car,root,gate,gesture,place,render,restart,drive,toggleCar,atEntrance,shoot,leaveIce,weaponKey,clearFire,
 firing:()=>armed()&&(kit.active()||launch||rifle||burst||touchMini),
 reset(){if(!finished&&!inside){if(parked)returnToCar();else reset()}},
 state:()=>({x,z,yaw,index,time,finished,running,parked,altitude,crawl,dabTime,onSteps,inside:inside||remoteInside}),
 follow(m,dt){
  const changed=!!parked!==!!m.parked
  altitude=m.altitude||0;crawl=!!m.crawl;dabTime=m.dabTime||0
  parked=m.parked||null;remoteInside=!!m.inside
  const f=changed||Math.hypot(m.x-x,m.z-z)>7?1:1-Math.exp(-dt*22)
  if(parked&&!changed){
   const dist=Math.hypot(m.x-x,m.z-z)*f
   stride+=dist;sprinting=dist>dt*3.5
  }
  x+=(m.x-x)*f;z+=(m.z-z)*f;yaw+=angle(m.yaw-yaw)*f;index=m.index
 }}
}

function setup(kind,player=0,route=raceGates){
 gates=route
 $('#hostIP').hidden=kind==='split'||player===1
 mode=kind;seat=player;keys.clear();dirty=true;remote=null;times=[null,null];countdown=0
 document.body.classList.toggle('split',mode==='split')
 document.body.classList.toggle('racing',mode!=='solo')
 drivers.forEach((d,i)=>{
  d.root.hidden=mode!=='split'&&i!==seat
  d.car.visible=i===0||mode!=='solo';d.gate.visible=false
  d.restart();d.place()
 })
 $('footer').style.opacity=mode==='solo'?1:0
 $('#signal').textContent=''
 resize()
}
function show(title,message,buttons){
 drivers.forEach(d=>d.clearFire())
 keys.clear()
 $('#menuIP').hidden=mode==='split'||seat===1||title==='INVITE BLUE'||!addresses
 $('dialog small').textContent=mode==='solo'?'GRÜNERLØKKA • OSLO':'GRÜNERLØKKA • HEAD TO HEAD'
 $('h1').textContent=title;$('p').textContent=message;$('#links').replaceChildren()
 $('#codePanel').hidden=title!=='INVITE BLUE'
 $('#joinForm').hidden=!buttons.includes('join')
 for(const b of dialog.querySelectorAll('button'))b.hidden=!buttons.includes(b.id)
 if(!dialog.open)dialog.showModal()
}
function menu(){
 if(dialog.open)return
 const p=drivers[seat].state()
 if(p.onSteps){show('GRÜNERHALLEN','Press E by the card to collect your gear. Tap A for the rifle or hold Y for the minigun. Press U to throw a grenade. Hold Space to fly. Land on the ice to play hockey.',['resume']);return}
 if(p.inside){show('HOCKEY','Skate with WASD or the arrow keys. Shoot or steal with Space. First to 3 wins.',['resume']);return}
 if(gates===blaaGates){
  show('TO BLÅ','Follow the gates over Akerselva and down Brenneriveien.',['resume','restart','toIce'])
  return
 }
 if(mode==='solo')show(p.finished?'FINISH!':'PAUSED',p.finished?'Time  '+format(p.time)+'\nPersonal best  '+format(best):'Pass all 10 gates in order.\nUse WASD or arrow keys to drive.\nShift to brake • R to reset at the last gate.\nE to exit or enter • Shift to run • R to return.\nDrive through gates in your car.',p.finished?['restart','driveBlaa']:['resume','restart','visit','pitch','hall','driveBlaa','venue','toIce'])
 else if(mode==='split')show('PAUSED',controls,['resume','restart','exit'])
 else show('RACE IN PROGRESS','The clock keeps running for both drivers.',['resume','exit'])
}
const controls='Red   •   WASD to drive, Space to brake, R to reset, E to exit or enter\nBlue   •   Arrow keys to drive, Enter to brake, M to reset, O to exit or enter'
function begin(){
 setup(mode,seat);dialog.close();countdown=3;last=performance.now()
}
function leave(){
 const old=socket;socket=null;old?.close();round=0
 if(location.hash.startsWith('#join='))location.hash=''
 setup('solo');dialog.close()
}
function result(){
 const [red,blue]=times
 if(red===null||blue===null)return
 show(Math.round(red*100)===Math.round(blue*100)?'DRAW':red<blue?'RED WINS!':'BLUE WINS!',
 'Red   '+format(red)+'     •     Blue   '+format(blue)+(seat?'\nWaiting for the host to restart.':''),seat?['exit']:['go','exit'])
 $('#go').textContent='Race again'
}
$('#multi').onclick=()=>show('TWO PLAYERS',controls+'\n\n'+(useServer?'Host race opens the LAN game at localhost:8080. Start it with npm start if needed.':'Enter a six-letter code to join, or host a race.'),['split','host','resume','join'])
$('#joinForm').onsubmit=e=>{
 e.preventDefault()
 const code=$('#joinCode').value.toUpperCase()
 if(useServer)location.assign('http://localhost:8080/#join='+code)
 else connect(code)
}
$('#split').onclick=()=>{mode='split';begin()}
$('#restart').onclick=()=>mode==='split'?begin():leave()
$('#exit').onclick=leave
$('#resume').onclick=()=>dialog.close()
$('#go').onclick=()=>socket.send(JSON.stringify({type:'start'}))
dialog.oncancel=e=>{e.preventDefault();if(!$('#resume').hidden)dialog.close()}
onblur=()=>{keys.clear();drivers.forEach(d=>d.clearFire());if(!visiting&&mode!=='network'&&!dialog.open&&(mode==='split'||drivers[0].state().running||drivers[0].state().inside))menu()}
onkeydown=e=>{
 if(visiting){
  if(e.code==='Escape')closeLandmark()
  return
 }
 if(dialog.open||e.repeat&&!keys.has(e.code))return
 if(e.target.closest?.('.difficulty')&&['Space','Enter'].includes(e.code))return
 if(e.code==='Escape'&&drivers[seat].state().inside&&!e.repeat){
  e.preventDefault();drivers[seat].leaveIce();return
 }
 if(!e.repeat)for(const d of mode==='split'?drivers:[drivers[seat]])d.weaponKey(e.code,true)
 if(!e.repeat&&e.code==='Space')drivers[seat].shoot()
 if(!e.repeat&&e.code==='Enter'&&mode==='split')drivers[1].shoot()
 if(['KeyP','Escape'].includes(e.code)&&!e.repeat){e.preventDefault();menu();return}
 if(!e.repeat&&e.code==='KeyE')drivers[seat].toggleCar()
 if(!e.repeat&&e.code==='KeyO'&&mode==='split')drivers[1].toggleCar()
 if(!e.repeat&&e.code==='KeyR')drivers[seat].reset()
 if(!e.repeat){
  if(e.code==='KeyB')drivers[seat].gesture(true)
  if(e.code==='KeyM'){
   if(mode!=='split')drivers[seat].gesture(false)
   else if(drivers[1].state().parked)drivers[1].gesture(false)
   else drivers[1].reset()
  }
  if(mode==='split'){
   if(e.code==='KeyC')drivers[0].gesture(false)
   if(e.code==='KeyN')drivers[1].gesture(true)
   if(e.code==='KeyL')drivers[1].reset()
  }
 }
 if(['Space','Enter'].includes(e.code)||e.code.startsWith('Arrow'))e.preventDefault()
 keys.add(e.code);dirty=true
}
onkeyup=e=>{
 if(!dialog.open&&keys.has(e.code))for(const d of mode==='split'?drivers:[drivers[seat]])d.weaponKey(e.code,false)
 keys.delete(e.code);dirty=true
}
for(const button of document.querySelectorAll('[data-k]')){
 button.onpointerdown=e=>{
  button.setPointerCapture(e.pointerId);dirty=true
  if(button.dataset.k==='KeyR')drivers[seat].reset()
  else keys.add(button.dataset.k)
 }
 button.onlostpointercapture=()=>{keys.delete(button.dataset.k);dirty=true}
}
function connect(id){
 if(visiting)closeLandmark()
 show('CONNECTING','Opening a two-player race…',['exit'])
 const ws=socket=new WebSocket('ws://'+location.host+'/race')
 ws.onopen=()=>ws.send(JSON.stringify(id?{type:'join',id}:{type:'host'}))
 ws.onclose=e=>{
  if(socket!==ws)return
  socket=null;round=0
  if(e.code===4001){
   show('CANNOT JOIN','Check the code and make sure the race still has a free spot.',['join','exit'])
   $('#joinCode').select()
   return
  }
  show('RACE CLOSED',e.reason||'Connection lost. Open the game with npm start and host a new race.',['exit'])
 }
 ws.onmessage=e=>{
  if(socket!==ws)return
  const m=JSON.parse(e.data)
  if(m.type==='invite'){
   const local=m.links.every(url=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(url))
   show('INVITE BLUE',local?'Open the link in a second window. For Wi-Fi play use npm start and open localhost:8080.':'Share the code or an invite link on your Wi-Fi.\nWaiting for Blue to join…',['exit'])
   $('#roomCode').textContent=m.id
   for(const url of m.links){
    const {hostname}=new URL(url)
    const row=document.createElement('div')
    row.className='invite'
    const label=document.createElement('div')
    if(hostname==='localhost'||hostname==='127.0.0.1'){
     label.textContent='This computer only'
    }else if(/^\d+(\.\d+){3}$/.test(hostname)){
     const ip=document.createElement('strong')
     ip.textContent=hostname
     label.append('Local IP ',ip)
    }else label.textContent='Host name'
    const input=document.createElement('input')
    input.readOnly=true;input.value=url;input.onclick=()=>input.select()
    input.setAttribute('aria-label','Invite link • '+label.textContent)
    const copy=document.createElement('button');copy.textContent='Copy link'
    copy.onclick=async()=>{
     input.select()
     try{await navigator.clipboard.writeText(url);copy.textContent='Copied'}
     catch{copy.textContent=document.execCommand('copy')?'Copied':'Select and copy'}
    }
    row.append(label,input,copy)
    $('#links').append(row)
   }
  }
  if(m.type==='paired'){
   setup('network',m.seat)
   $('#go').textContent='Start race'
   show(seat?'YOU DRIVE BLUE':'BLUE JOINED',seat?'Waiting for Red to start the race.':'You drive Red. Both cars are ready.',seat?['exit']:['go','exit'])
  }
  if(m.type==='start'){round=m.round;begin()}
  if(m.type==='move')remote=m
  if(m.type==='results'){times=m.times;result()}
 }
}
$('#host').onclick=()=>{
 if(useServer)location.assign('http://localhost:8080/#host')
 else connect()
}
const locations={
 blaa:{name:'Blå',district:'Brenneriveien 9C',angles:['Entrance','Riverside']},
 school:{name:'Grünerløkka skole',district:'Birkelunden',angles:['Street view','Aerial view']},
 daelenenga:{name:'Dælenenga idrettsplass',district:'Grünerløkka',angles:['Pitch view','Aerial view']},
 grunerhallen:{name:'Grünerhallen',district:'Dælenenga',angles:['Rink view','Exterior']}
}
const rink=scene.getObjectByName('rink')
let visiting=null,alternate=false
function visit(place){
 if(mode!=='solo'||socket||drivers[0].state().inside)return
 dialog.close();keys.clear();visiting=place;dirty=true;alternate=false
 document.body.classList.add('visiting')
 $('#landmarkView').hidden=false
 $('#atHall').hidden=place!=='grunerhallen'
 $('#landmarkView small').textContent=locations[place].district.toUpperCase()+' • OSLO'
 $('#landmarkView div').textContent=locations[place].name
 $('#viewAngle').textContent=locations[place].angles[1]
}
function closeLandmark(){
 visiting=null;dirty=true;rink.visible=false
 if(gates===blaaGates&&drivers[0].state().finished)setup('solo')
 document.body.classList.remove('visiting')
 $('#landmarkView').hidden=true
 if(Object.hasOwn(locations,location.hash.slice(1)))history.replaceState(null,'',location.pathname+location.search)
}
$('#venue').onclick=()=>visit('blaa')
function driveBlaa(){
 if(mode!=='solo'||socket)return
 if(visiting)closeLandmark()
 dialog.close();setup('solo',0,blaaGates)
}
$('#driveBlaa').onclick=driveBlaa
$('#visit').onclick=()=>visit('school')
$('#pitch').onclick=()=>visit('daelenenga')
function toIce(){
 if(mode!=='solo'||socket)return
 if(visiting)closeLandmark()
 dialog.close();keys.clear()
 if(drivers[0].state().finished)setup('solo')
 drivers[0].atEntrance()
 $('footer').style.opacity=0
}
$('#toIce').onclick=$('#atHall').onclick=toIce
$('#hall').onclick=()=>visit('grunerhallen')
$('#backToRace').onclick=closeLandmark
$('#viewAngle').onclick=()=>{
 alternate=!alternate;dirty=true
 $('#viewAngle').textContent=locations[visiting].angles[alternate?0:1]
}
function renderLandmark(){
 renderer.setViewport(0,0,innerWidth,innerHeight)
 renderer.setScissor(0,0,innerWidth,innerHeight)
 const aspect=camera.aspect
 const overview=alternate&&visiting==='daelenenga'
 const view=new T.PerspectiveCamera(alternate?48:52,aspect,overview?4:.3,360)
 view.zoom=Math.min(1,aspect/1.32)
 rink.visible=visiting==='grunerhallen'&&!alternate
 if(visiting==='blaa'){
  if(alternate){
   view.position.set(-379,6,457)
   view.lookAt(-399,3.5,438)
  }else{
   view.position.set(-418,2.8,434.1)
   view.lookAt(-409.6,3.35,439.3)
   view.fov=67
  }
  sun.target.position.set(-406,3,437)
 }else if(visiting==='school'){
  if(alternate){
   view.position.set(schoolX-48,82,schoolZ+28)
   view.lookAt(schoolX-5,3,schoolZ)
  }else{
   view.position.set(schoolX-59,6.8,schoolZ+2)
   view.lookAt(schoolX-21,8.3,schoolZ)
  }
  sun.target.position.set(schoolX,6,schoolZ)
 }else{
  let pos,aim
  if(visiting==='daelenenga'){
   if(alternate){pos=[42,168,121];aim=[0,0,-11]}
   else{pos=[-30,12,46];aim=[0,3,-17];view.fov=60}
  }else if(alternate){
   pos=[-37,7,-9];aim=[-1,4,-54];view.fov=63
  }else{
   pos=[-26,5.1, -58.4];aim=[3,1.6,-73];view.fov=68
   view.zoom=Math.max(.79,view.zoom)
  }
  view.position.copy(parkPoint(...pos));view.lookAt(parkPoint(...aim))
  sun.target.position.copy(parkPoint(...aim))
 }
 view.updateProjectionMatrix()
 sun.position.copy(sun.target.position).add(new T.Vector3(-38,65,24))
 const density=scene.fog.density
 scene.fog.density=overview ? .001 : .003
 renderer.render(scene,view)
 scene.fog.density=density
}
setup('solo')
function visitFromLink(){
 const key=location.hash.slice(1)
 if(key==='hockey'){
  history.replaceState(null,'',location.pathname+location.search)
  toIce()
 }else if(key==='drive-blaa'){
  history.replaceState(null,'',location.pathname+location.search)
  driveBlaa()
 }else if(Object.hasOwn(locations,key))visit(key)
 else if(visiting)closeLandmark()
}
visitFromLink()
addEventListener('hashchange',visitFromLink)
if(location.hash==='#host'&&!useServer){
 history.replaceState(null,'',location.pathname)
 connect()
}
function joinFromLink(){
 if(!/^#join=[a-z]{6}$/i.test(location.hash)||offline||socket)return
 const id=location.hash.slice(6)
 history.replaceState(null,'',location.pathname+location.search)
 connect(id)
}
addEventListener('hashchange',joinFromLink)
joinFromLink()

let last=performance.now(),sent=0
renderer.setScissorTest(true)
addEventListener('resize',()=>dirty=true)
dialog.addEventListener('close',()=>dirty=true)
function frame(now){
 const elapsed=Math.max(0,(now-last)/1000);last=now
 if(visiting){
  if(dirty){renderLandmark();dirty=false}
  requestAnimationFrame(frame)
  return
 }
 const online=mode==='network'&&round>0
 if((!dialog.open||online)&&(dirty||mode!=='solo'||drivers[0].state().inside||drivers[0].state().running||(drivers[0].state().parked&&(keys.size||drivers[0].state().dabTime||drivers[0].state().altitude||drivers[0].firing())))){
  dirty=false
  let dt=Math.min(.5,Math.max(0,elapsed-countdown))
  countdown=Math.max(0,countdown-elapsed)
  $('#signal').textContent=countdown?Math.ceil(countdown):''
  const local=mode==='split'?drivers:[drivers[seat]]
  while(dt>0){
   const step=Math.min(dt,1/90)
   for(const d of local)if(!d.state().finished)d.drive(step)
   dt-=step
  }
  if(online){
   if(remote)drivers[1-seat].follow(remote,elapsed)
   if(now-sent>40&&socket?.readyState===1&&times[seat]===null&&socket.bufferedAmount<4096){
    socket.send(JSON.stringify({type:'move',round,...drivers[seat].state()}));sent=now
   }
  }
  for(const d of drivers)d.place()
  for(const d of local)d.render()
  if(mode==='split'&&times.every(t=>t!==null))result()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
