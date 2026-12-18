import * as T from 'three'

const navy=0x17243c,steel=0x55627c
export function blaster(heavy){
 const group=new T.Group(),accent=heavy?0xff8035:0x31dfff
 function part(x,y,z,w,h,d,color){
  const obj=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
  obj.position.set(x,y,z);group.add(obj)
 }
 part(-.16,0,0,.59,.2,.18,navy)
 part(-.26,-.16,0,.11,.2,.13,steel)
 part(-.15,.03,0,.42,.08,.19,accent)
 if(heavy){
  part(-.08,-.16,0,.23,.22,.24,accent)
  part(-.24,.16,0,.28,.09,.15,steel)
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   part(.36,.104*Math.cos(a),.104*Math.sin(a),.6,.054,.054,steel)
  }
  for(const x of [.12,.53])part(x,0,0,.09,.285,.285,navy)
  part(.57,0,0,.035,.29,.29,accent)
 }else{
  part(-.55,0,0,.29,.15,.13,steel)
  part(-.68,0,0,.06,.22,.16,accent)
  part(.24,0,0,.38,.12,.14,steel)
  part(.53,0,0,.28,.065,.07,navy)
  part(.67,0,0,.08,.092,.095,accent)
  part(-.03,.15,0,.32,.085,.1,steel)
  part(.035,-.185,0,.13,.19,.13,navy)
 }
 return group
}

// The three floating plates are part of the stairwell scene only.
export function gallery(scene){
 const plates=[]
 for(const x of [-4,0,4]){
  const plate=new T.Group()
  plate.position.set(x,3.7,9)
  for(const [i,color] of [navy,0xffffff,0xff4c34,0xffffff,0xff4c34].entries()){
   const disk=new T.Mesh(new T.CircleGeometry(.94-i*.18,32),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
   disk.position.z=i*.006;plate.add(disk)
  }
  plates.push(plate);scene.add(plate)
 }
 return plates
}

export function grenade(){
 const g=new T.Group()
 function part(geo,color,x,y){
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color}))
  mesh.position.set(x,y,0);g.add(mesh)
 }
 part(new T.DodecahedronGeometry(.2),0x357359,0,0)
 part(new T.CylinderGeometry(.19,.19,.064,12),0xffca31,0,.02)
 part(new T.BoxGeometry(.16,.1,.11),navy,0,.19)
 part(new T.TorusGeometry(.069,.016,6,16),0xffe987,.105,.255)
 return g
}

function throwEffect(){
 const group=new T.Group(),ball=grenade()
 const material=new T.MeshBasicMaterial({color:0xffbc32,transparent:true,depthWrite:false})
 const wave=new T.Mesh(new T.SphereGeometry(1,24,16),material)
 const ring=new T.Mesh(new T.TorusGeometry(1,.024,6,48),new T.MeshBasicMaterial({color:0xffef8d}))
 group.add(ball,wave,ring)
 const start=new T.Vector3(),end=new T.Vector3()
 let age=Infinity
 function clear(){age=Infinity;group.visible=false}
 function step(dt,launch,person,plates){
  if(launch&&age>=1.6){
   age=0
   person.localToWorld(start.set(.32,1.48,-.38))
   if(plates)end.copy(plates[1].position)
   else{
    person.localToWorld(end.set(0,0,-13))
    end.y=.2
   }
  }
  const before=age
  age+=dt
  group.visible=age<1.3
  if(!group.visible)return false
  const t=Math.min(1,age/.85)
  ball.visible=t<1
  ball.position.lerpVectors(start,end,t)
  ball.position.y+=9*t*(1-t)
  ball.rotation.x=-t*Math.PI*4
  ring.visible=wave.visible=t===1
  if(t===1){
   const progress=(age-.85)/.45
   for(const m of [wave,ring]){
    m.position.copy(end)
    m.scale.setScalar(.2+4.2*Math.sqrt(progress))
   }
   material.opacity=.75*(1-progress)
  }
  return before<.85&&age>=.85
 }
 return {group,step,clear,cooling:()=>age<1.6}
}

export function arsenal(){
 const toss=throwEffect()
 const gun=new T.Group()
 const weapons=[blaster(false),blaster(true)]
 gun.add(...weapons)
 const beam=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial())
 const flash=new T.Mesh(new T.OctahedronGeometry(.18),beam.material)
 const fx=new T.Group()
 fx.add(beam,flash)
 let selected,delay,glow,hits,plates,life
 function reset(){
  toss.clear();toss.group.removeFromParent()
  gun.removeFromParent();fx.removeFromParent()
  selected=-1;delay=glow=hits=0;life=[5,5,5]
 }
 reset()
 function attach(person,scene,targets){
  if(gun.parent===person)return
  person.add(gun);scene.add(fx,toss.group);toss.clear()
  plates=targets
  gun.position.set(.28,1.18,-.48)
  gun.visible=fx.visible=false
  selected=-1;delay=0
  glow=0
 }
 function update(dt,rifle,mini,launch=false){
  if(toss.step(dt,launch,gun.parent,plates)&&plates){
   hits+=plates.length
   life.fill(5)
  }
  delay-=dt;glow-=dt
  if((rifle||mini)&&delay<=0){
   selected=rifle?0:1
   delay=rifle?.27:.074
   glow=rifle?.155:.06
   beam.material.color.setHex(rifle?0x40eaff:0xffac32)
   gun.visible=true
   weapons.forEach((w,i)=>w.visible=i===selected)
   if(plates)gun.parent.rotation.y=0
   const origin=gun.getWorldPosition(new T.Vector3())
   let end=gun.parent.localToWorld(new T.Vector3(.28,1.18,-40))
   if(plates){
    const i=hits%plates.length
    end=plates[i].position.clone()
    life[i]-=rifle?5:1
    if(life[i]<=0){hits++;life[i]=5}
   }
   const dir=end.clone().sub(origin).normalize()
   gun.lookAt(end);gun.rotateY(-Math.PI/2)
   flash.position.copy(origin).addScaledVector(dir,.71)
   beam.position.lerpVectors(flash.position,end,.5)
   beam.lookAt(end)
   const size=rifle?.065:.042
   beam.scale.set(size,size,end.distanceTo(flash.position))
  }
  fx.visible=glow>0
  if(plates)plates.forEach((p,i)=>{
   const active=i===hits%plates.length
   p.children[0].material.color.setHex(active?0xcaff30:navy)
   p.scale.setScalar(active?.77+.055*life[i]:.74)
  })
 }
 return {reset,attach,update,holster:hidden=>{gun.visible=!hidden&&selected>=0},score:()=>hits,cancelThrow:toss.clear,cooling:toss.cooling,active:()=>glow>0||toss.cooling(),selected:()=>selected}
}
