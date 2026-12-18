import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modelURL from './assets/bmw-x3.glb?url&inline'

// CadNav model 11112, non-commercial. Use the same GLB as martin-game.
// Inline the binary and its textures so the standalone file works offline.
const {scene:source}=await new GLTFLoader().loadAsync(modelURL)
const bounds=new T.Box3().setFromObject(source,true)
const scale=4.57/(bounds.max.z-bounds.min.z)
const center=bounds.getCenter(new T.Vector3())

// Bright sky and a darker horizon give the paint and windows a reflection.
function skyReflection(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=256
 const g=canvas.getContext('2d'),gradient=g.createLinearGradient(0,0,0,256)
 for(const [at,color] of [[0,'#519eda'],[.37,'#d5ebff'],[.46,'#ffffff'],[.5,'#485669'],[1,'#282733']])gradient.addColorStop(at,color)
 g.fillStyle=gradient;g.fillRect(0,0,512,256)
 for(let i=0;i<24;i++){
  g.fillStyle=i%2?'#506277':'#ab9786'
  g.fillRect(i*22,100+10*Math.sin(i*9),19,36)
 }
 const env=new T.CanvasTexture(canvas)
 env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
 return env
}
const environment=skyReflection()
const shadowMap=(()=>{
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),fill=g.createRadialGradient(64,64,18,64,64,64)
 fill.addColorStop(0,'#101223ee');fill.addColorStop(.65,'#101223aa');fill.addColorStop(1,'#10122300')
 g.fillStyle=fill;g.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
})()

export function makeCar(){
 const car=new T.Group(),model=source.clone()
 model.scale.setScalar(scale)
 model.position.set(-center.x*scale,.03-bounds.min.y*scale,-center.z*scale)
 car.add(model)
 const paints=[],lamps=[],wheels=[]
 model.traverse(m=>{
  if(!m.isMesh)return
  m.castShadow=true
  const mat=m.material=m.material.clone()
  const name=mat.name.split('_F')[0]
  mat.metalness=0;mat.roughness=.68
  if(name==='x3-main body'){
   paints.push(mat)
   mat.envMap=environment;mat.metalness=.45;mat.roughness=.22;mat.envMapIntensity=.82
  }else if(name==='x3-shields'||name==='x3-rubber'){
   mat.color.setHex(0x242833);mat.roughness=.78
  }else if(name==='x3-glass'){
   mat.color.setHex(0x233348);mat.opacity=.93;mat.depthWrite=false
   mat.envMap=environment;mat.roughness=.13;mat.envMapIntensity=.8
  }else if(['x3-chrome','x3-mirror','x3-alu'].includes(name)){
   mat.color.setHex(0xb8c2ce);mat.metalness=.72;mat.roughness=.24;mat.envMap=environment
  }else if(name.startsWith('x3-red lights')||name==='x3-3stop'){
   lamps.push(mat);mat.emissiveMap=mat.map;mat.emissive.setHex(0xff4222)
  }
 })
 // Rim, tyre, centre cap and brake share a hub in each corner of the GLB.
 const hubs=new Map()
 for(const part of [...model.children]){
  if(!/Felge|RAD_VL|_logo|bremse/.test(part.name))continue
  const {x,y,z}=part.position,key=Math.sign(x)+','+Math.sign(z)
  if(!hubs.has(key)){
   const swivel=new T.Group(),wheel=new T.Group()
   swivel.position.set(x,y,z);model.add(swivel);swivel.add(wheel)
   hubs.set(key,{swivel,wheel,front:z<0})
  }
  const hub=hubs.get(key)
  part.position.sub(hub.swivel.position)
  ;(part.name.startsWith('bremse')?hub.swivel:hub.wheel).add(part)
 }
 wheels.push(...hubs.values())
 const plate=document.createElement('canvas')
 plate.width=384;plate.height=90
 const g=plate.getContext('2d')
 g.fillStyle='#fcf9e9';g.fillRect(0,0,384,90)
 g.fillStyle='#0b50a0';g.fillRect(0,0,43,90)
 g.fillStyle='#ffffff';g.font='bold 35px Arial';g.fillText('N',9,65)
 g.fillStyle='#121a21';g.font='bold 79px Arial';g.fillText('LØKKA',71,74)
 const tag=new T.Mesh(new T.PlaneGeometry(.635,.145),new T.MeshBasicMaterial({map:new T.CanvasTexture(plate)}))
 tag.rotation.x=-.16;tag.position.set(0,1.281,2.844);model.add(tag)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.8,5.9),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.06;car.add(shadow)
 const last=new T.Vector3()
 car.paint=color=>paints.forEach(m=>m.color.setHex(color))
 car.animate=(steer,braking,height=0)=>{
  shadow.visible=height<.15
  car.rotation.order='YXZ'
  car.rotation.z=-steer*.18*Math.min(1,height/3)
  const dx=car.position.x-last.x,dz=car.position.z-last.z
  const travel=dx*Math.sin(car.rotation.y)+dz*Math.cos(car.rotation.y)
  for(const {swivel,wheel,front} of wheels){
   if(front)swivel.rotation.y=-steer*.5
   if(Math.abs(travel)<14)wheel.rotation.x+=travel/.36
  }
  last.copy(car.position)
  for(const mat of lamps)mat.emissiveIntensity=braking?2.3:.48
 }
 return car
}
