import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {HockeyMatch,levels} from './hockey-sim.mjs'

const clamp=T.MathUtils.clamp
function mesh(parent,geo,mat,x,y,z){
 const m=new T.Mesh(geo,mat)
 m.position.set(x,y,z);parent.add(m);return m
}
function block(parent,x,y,z,w,h,d,color,r=.03){
 return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),new T.MeshLambertMaterial({color}),x,y,z)
}
function line(parent,from,to,r,c){
 const a=new T.Vector3(...from),b=new T.Vector3(...to)
 const part=mesh(parent,new T.CylinderGeometry(r,r,a.distanceTo(b),8),new T.MeshLambertMaterial({color:c}),0,0,0)
 part.position.lerpVectors(a,b,.5)
 part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
}
function skater(scene,home,goalie=false){
 const root=new T.Group(),torso=new T.Group()
 root.scale.setScalar(1.15)
 scene.add(root);root.add(torso)
 const jersey=home?0x145dff:0xf93429,dark=0x131e35,white=0xffffff
 block(torso,.07,1.2,0,.52,.72,.76,jersey,.15).rotation.z=-.32
 block(torso,.01,.99,0,.56,.105,.76,white)
 block(torso,0,.84,0,.52,.31,.67,dark,.09)
 block(torso,.3,1.62,0,.42,.45,.4,0xca8761,.12)
 block(torso,.25,1.8,0,.55,.39,.54,jersey,.15)
 block(torso,.51,1.68,0,.12,.13,.48,dark)
 block(torso,.26,1.994,0,.39,.02,.075,white)
 if(goalie){
  block(torso,.26,1.88,0,.59,.36,.6,white,.14)
  for(const s of [-1,1]){
   block(torso,.3,.48,s*.22,.18,.76,.38,white,.07)
   block(torso,.4,.57,s*.22,.04,.09,.36,jersey)
   block(torso,.41,1.2,s*.48,.28,.44,.33,white,.08)
  }
 }
 const legs=[]
 for(const s of [-1,1]){
  const leg=new T.Group()
  leg.position.set(0,.82,s*.2);torso.add(leg);legs.push(leg)
  block(leg,.08,-.16,0,.35,.44,.31,dark,.08).rotation.z=.5
  block(leg,.09,-.48,0,.26,.37,.27,jersey,.06).rotation.z=-.28
  block(leg,.08,-.52,0,.28,.095,.29,white)
  block(leg,.07,-.69,0,.45,.2,.25,dark,.065)
  block(leg,.07,-.792,0,.43,.05,.055,0x8b97a1)
  const hand=s>0?[.58,1.09,.37]:[.29,1.34,.12]
  line(torso,[.15,1.42,s*.39],[.12,1.16,s*.5],.15,jersey)
  line(torso,[.12,1.16,s*.5],hand,.108,jersey)
  block(torso,...hand,.23,.23,.23,dark,.06)
 }
 line(torso,[.16,1.52,.07],[1.08,.09,.53],.044,dark)
 line(torso,[1.08,.09,.53],[1.08,.09,-.08],.074,dark)
 const shadow=mesh(root,new T.CircleGeometry(.67,32),new T.MeshBasicMaterial({color:0x10203c,transparent:true,opacity:.22}),0,.012,0)
 shadow.rotation.x=-Math.PI/2
 if(home){
  const marker=mesh(root,new T.RingGeometry(.78,.91,48),new T.MeshBasicMaterial({color:0x0050fc}),0,.022,0)
  marker.rotation.x=-Math.PI/2
  const pointer=mesh(root,new T.ConeGeometry(.21,.35,4),new T.MeshBasicMaterial({color:0x0045ff}),0,2.48,0)
  pointer.rotation.z=Math.PI
 }
 return (p,t,checking)=>{
  root.visible=!!p
  if(!p)return
  root.position.set(p.x,.11,p.z)
  torso.rotation.y=-p.heading
  const push=Math.min(1,Math.hypot(p.vx,p.vz)/6)
  torso.rotation.z=checking?-.18:0
  legs.forEach((l,i)=>{
   const stride=Math.sin(t*10+i*Math.PI)*push
   l.rotation.z=.48*stride;l.rotation.x=(i?1:-1)*(.12+.32*Math.max(0,-stride))
  })
 }
}

export function hockeyView(rink,root,releaseControls){
 const scene=new T.Scene(),camera=new T.OrthographicCamera()
 scene.background=new T.Color(0x172338)
 const arena=rink.clone()
 arena.visible=true;arena.position.set(0,0,0)
 arena.traverse(m=>{if(['ceiling','staticClock'].includes(m.name))m.visible=false})
 scene.add(arena,new T.HemisphereLight(0xffffff,0xb9d5fe,2.1))
 const sun=new T.DirectionalLight(0xfffaff,1.85)
 sun.position.set(5,9,4);scene.add(sun)
 block(scene,0,-.2,0,85,.3,46,0x374464)
 const one=skater(scene,true),two=skater(scene,false)
 const rookie=skater(scene,false,true)
 const keeper={x:25.75,z:0,heading:Math.PI,vx:0,vz:0}
 const shield=new T.Group()
 scene.add(shield)
 shield.position.set(26,.12,0)
 const shell=new T.MeshBasicMaterial({color:0x00e7ff,transparent:true,opacity:.38,depthWrite:false})
 const dome=mesh(shield,new T.SphereGeometry(1.6,24,12),shell,0,0,0)
 dome.scale.set(.83,1,1.1)
 const rim=mesh(shield,new T.TorusGeometry(1.6,.07,6,48),new T.MeshBasicMaterial({color:0x008aff}),0,.05,0)
 rim.rotation.x=Math.PI/2
 const segments=[]
 for(let i=-1;i<=1;i++)segments.push(mesh(shield,new T.BoxGeometry(.19,.13,.68),new T.MeshBasicMaterial({color:0xffffff}),i*.32,1.58,0))
 const disc=mesh(scene,new T.CylinderGeometry(.235,.235,.16,24),new T.MeshBasicMaterial({color:0x090c1d}),0,0,0)
 const halo=mesh(scene,new T.RingGeometry(.28,.39,32),new T.MeshBasicMaterial({color:0xffb421}),0,0,0)
 halo.rotation.x=-Math.PI/2
 halo.material.depthTest=disc.material.depthTest=false
 halo.renderOrder=10;disc.renderOrder=11
 const $=s=>root.querySelector(s)
 const board=$('.hockeyScore'),banner=$('.hockeyMessage'),hint=$('.hockeyHint')
 const menu=$('.difficulty')
 let match
 function start(){
  releaseControls()
  match=new HockeyMatch()
  menu.hidden=false
  root.classList.add('choosing')
 }
 for(const [i,name] of Object.keys(levels).entries()){
  const button=document.createElement('button')
  button.textContent=name
  button.style.setProperty('--tier',['#98ef75','#59dcff','#ffce55','#ff9146','#ff5674','#c897ff'][i])
  const meter=document.createElement('span')
  meter.setAttribute('aria-hidden','true')
  for(let j=0;j<6;j++){
   const bar=document.createElement('i')
   if(j<=i)bar.className='lit'
   meter.append(bar)
  }
  button.append(meter)
  button.onclick=()=>{
   releaseControls()
   match=new HockeyMatch(name)
   $('.levelName').textContent=name
   menu.hidden=true
   root.classList.remove('choosing')
  }
  $('.levelChoices').append(button)
 }
 function render(renderer,aspect,second){
  const {home,away,puck,score,status,clock,owner}=match
  one(home,clock,match.check>.26);two(away,clock,false)
  shield.visible=match.shield>0
  if(shield.visible){
   shell.opacity=match.feedback>.86?.85:.42+.1*Math.sin(clock*6)
   segments.forEach((s,i)=>s.visible=i<match.shield)
  }
  keeper.z=match.goalieZ
  rookie(match.shield===0?keeper:null,clock,false)
  if(match.shield!==null){
   $('.levelName').textContent=match.shield?'Hacker • Force field '+(3-match.shield)+'/3 hits':'Hacker • Rookie goalie'
  }
  disc.position.set(puck.x,.21,puck.z)
  halo.position.set(puck.x,.122,puck.z)
  // Keep both the puck and the controlled skater in view, even in portrait.
  const width=Math.max(Math.min(36,aspect*26),20,Math.abs(puck.x-home.x)*1.32+8,(Math.abs(puck.z-home.z)+12)*aspect)
  const height=width/aspect
  const x=clamp((home.x+puck.x)*.5+3,-Math.max(0,32-width/2),Math.max(0,32-width/2))
  const z=clamp((home.z+puck.z)*.5,-Math.max(0,18-height*.52),Math.max(0,18-height*.52))
  Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2,near:.1,far:165})
  camera.position.set(x,49,z+31);camera.lookAt(x,0,z);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  board.textContent='YOU   '+score[0]+'   –   '+score[1]+'   CPU'
  const over=status==='over'
  const key=second?'Enter':'Space'
  banner.textContent=over?(score[0]===3?'You win!':'CPU wins'):status==='goal'?(match.scorer?'CPU scores':'Goal!'):match.feedback>0?match.notice:status==='ready'?(match.shield?'Shoot the field →':'Attack →   •   First to 3'):''
  hint.textContent=over?'':(second?'Arrows':'WASD / arrows')+' to skate   •   '+key+' to '+(owner===home?'shoot':'steal')
  $('.hockeyShot').textContent=owner===home?'Shoot':'Steal'
  $('.rematch').hidden=!over
 }
 return {start,render,step:(...args)=>{if(menu.hidden)match.step(...args)}}
}
