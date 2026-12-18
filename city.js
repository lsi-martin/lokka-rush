import {registerTrunk,setRoof,registerRoof} from './pedestrian.js'
import {buildBlaa} from './blaa.js'
import * as T from 'three'
import {buildSchool,schoolAnnex} from './school.js'
import {buildSportsPark} from './sports.js'
import data from './map.json'
export const roads=[]
for(const [name,p] of data.roads) segments(p,(x,z,u,v,d)=>roads.push({name,x,z,u,v,d}))
function segments(p,fn){
 for(let i=1;i<p.length;i++){
  const [x,z]=p[i-1],[a,b]=p[i],d=Math.hypot(a-x,b-z)
  if(d>.01)fn(x,z,(a-x)/d,(b-z)/d,d)
 }
}
export function nearest(x,z){
 let dist=Infinity,hit
 for(const s of roads){
  const t=T.MathUtils.clamp((x-s.x)*s.u+(z-s.z)*s.v,0,s.d)
  const a=s.x+s.u*t,b=s.z+s.v*t,q=(x-a)**2+(z-b)**2
  if(q<dist){dist=q;hit={x:a,z:b,name:s.name,heading:Math.atan2(s.u,-s.v)}}
 }
 return {...hit,d:Math.sqrt(dist)}
}
let seed=87
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const pick=a=>a[Math.floor(rand()*a.length)]
function facade(){
 const c=document.createElement('canvas'); c.width=256;c.height=512
 const g=c.getContext('2d')
 function rect(color,...a){g.fillStyle=color;g.fillRect(...a)}
 for(let i=0;i<2;i++){
  g.save();g.translate(0,i*256)
  rect('#ffffff',0,0,256,256)
  if(i)for(let y=0;y<256;y+=32)rect('#c2bfbe',0,y,256,2)
  const x=i?24:76,w=256-2*x
  rect('#b5ada8',x-11,41,w+23,178)
  rect('#fff',x-7,34,w+14,178)
  rect('#283950',x,40,w,164)
  rect('#54728a',x+5,46,w-10,151)
  g.fillStyle='#3e5269';g.beginPath();g.moveTo(x+5,120);g.lineTo(x+w-5,65);g.lineTo(x+w-5,197);g.lineTo(x+5,197);g.fill()
  rect('#fff',125,40,6,164);rect('#fff',x,92,w,6)
  rect('#9d9597',x-15,216,w+30,9);rect('white',x-15,206,w+30,10)
  rect('#d6d0ca',0,0,256,5)
  g.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
export function buildCity(scene){
 const tiles=new Map(),dummy=new T.Object3D()
 function tile(x,z){
  const k=Math.floor(x/65)+','+Math.floor(z/65)
  if(!tiles.has(k))tiles.set(k,{boxes:[],leaves:[],walls:[],uv:[],colors:[],roof:[]})
  return tiles.get(k)
 }
 function box(x,y,z,w,h,l,c,a=0,leaf=false){
  dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,l);dummy.updateMatrix()
  tile(x,z)[leaf?'leaves':'boxes'].push([dummy.matrix.clone(),new T.Color(c)])
 }
 function polygon(p,y,arr){
  const pts=p.map(([x,z])=>new T.Vector2(x,z))
  for(const face of T.ShapeUtils.triangulateShape(pts,[]))for(const i of face)arr.push(p[i][0],y,p[i][1])
 }
 function mesh(pos,color,lit=false){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  m.receiveShadow=true;m.castShadow=lit;scene.add(m);return m
 }
 box(0,-.24,0,2000,.4,2000,0xd7cbc1)
 const grass=[]
 for(const p of data.parks){
  polygon(p,-.02,grass)
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,l=Math.max(...zs)-z
  for(let i=0;i<Math.min(260,w*l/95);i++){
   const a=x+rand()*w,b=z+rand()*l
   let inside=false
   segments(p,(x,z,u,v,d)=>{if((z>b)!=(z+v*d>b)&&a<x+u*(b-z)/v)inside=!inside})
   if(inside&&nearest(a,b).d>7)tree(a,b)
  }
 }
 mesh(grass,0x91cf63)
 function tree(x,z){
  registerTrunk(x,z)
  const h=3.4+rand()*3,c=pick([0x66b640,0x8dc83e,0x419955,0xa2c944,0x2e9965])
  box(x,h*.37,z,.32,h*.74,.32,0x765348)
  box(x,h,z,h*.48,h*.59,h*.48,c,rand()*4,true)
  box(x+.9,h*.8,z+.5,h*.36,h*.36,h*.38,c,rand()*4,true)
 }
 for(const p of data.paths)segments(p,(x,z,u,v,d)=>box(x+u*d/2,-.015,z+v*d/2,1.7,.025,d+.25,0xeadcc5,Math.atan2(u,v)))
 for(const {x,z,u,v,d} of roads){
  const a=Math.atan2(u,v),X=x+u*d/2,Z=z+v*d/2
  box(X,0,Z,9,.05,d+1,0x535967,a)
  if(d<14)continue
  for(const s of [-1,1]){
   const side=(t,r,y,w,h,l,c)=>box(x+t*u+s*r*v,y,z+t*v-s*r*u,w,h,l,c,a)
   side(d/2,4.1,.033,.1,.01,d-6,0xf6edd9)
   side(d/2,4.56,.07,.24,.16,d-7,0xb8b4ac)
   for(let t=12;t<d-6;t+=30){
    side(t,5.3,2.5,.1,5,.1,0x293745)
    side(t,5.3,.5,.21,1,.21,0x293745)
    side(t,4.6,5,1.5,.1,.12,0x293745)
    side(t,3.9,4.93,.85,.16,.35,0x273141)
   }
  }
  for(let t=6;t<d-5;t+=7)box(x+t*u,.032,z+t*v,.14,.01,2.8,0xffe5a0,a)
  if(d>50)for(let i=-5;i<=5;i++)box(x+u*4+v*i*.73,.04,z+v*4-u*i*.73,.4,.012,2,0xfff8e7,a)
 }
 for(const [levels,p] of data.buildings){
  const h=Math.min(8,Number(levels)||pick([3,4,5]))*3.15
  const color=new T.Color(pick([0xe8a16e,0xffcf75,0xffe7bc,0xd48574,0xb7daca,0xf7c0a6,0xe3d4b8,0xaac5d3]))
  if(schoolAnnex(p))continue
  setRoof(p,h)
  const tileData=tile(...p[0]);polygon(p,h,tileData.roof)
  segments([...p,p[0]],(x,z,u,v,d)=>{
   const a=Math.atan2(u,v),X=x+u*d/2,Z=z+v*d/2
   box(X,h,Z,.64,.42,d+.2,0x40465a,a)
   box(X,h-.44,Z,.42,.45,d+.1,0xfff1dc,a)
   if(d>5 && h>4 && nearest(X,Z).d<12){
    box(X,3.18,Z,.44,.29,d,0xffefd6,a)
    const c=pick([0xb24235,0x176563,0xec942f,0x274665])
    for(let j=0;j<Math.floor(d/4);j++){
     const t=(j+.5)*d/Math.floor(d/4)
     box(x+t*u,2.65,z+t*v,2.2,.33,3.3,c,a)
     box(x+t*u,2.49,z+t*v,2.21,.06,3.3,0xfff4cf,a)
    }
   }
   const cols=Math.max(1,Math.round(d/3.35))
   for(let j=0;j<cols;j++)for(let y=0;y<h;y+=3.15){
    for(const [r,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     const t=(j+r)*d/cols
     tileData.walls.push(x+t*u,y+b*3.15,z+t*v)
     tileData.uv.push(r,(y===0?0:.5)+.5*b)
     tileData.colors.push(color.r,color.g,color.b)
    }
   }
  })
 }
 // Along the footpath at Olaf Ryes plass
 for(const z of [87,99,112,132,145,158]){
  const x=-142+(z-87)*.022
  tree(x+2,z)
  for(const dz of [-1,1])box(x,.38,z+dz,.55,.75,.1,0x30373c)
  for(let j=0;j<4;j++)box(x+j*.17-.25,.78,z,.14,.1,2.55,0xba683a)
  for(let j=0;j<3;j++)box(x+.27,1+j*.17,z,.1,.14,2.55,0xd38148)
 }
 buildBlaa(scene,box,polygon,mesh)
 buildSchool(scene,box,registerRoof)
 buildSportsPark(scene,box)
 const tex=facade(),cube=new T.BoxGeometry(),sphere=new T.DodecahedronGeometry(1),mat=new T.MeshLambertMaterial()
 for(const t of tiles.values()){
  for(const [items,geo] of [[t.boxes,cube],[t.leaves,sphere]]){
   if(!items.length)continue
   const m=new T.InstancedMesh(geo,mat,items.length)
   items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
   m.castShadow=m.receiveShadow=true;scene.add(m)
  }
  if(t.walls.length){
   const m=mesh(t.walls,0xffffff,true)
   m.material.map=tex;m.material.vertexColors=true
   m.geometry.setAttribute('uv',new T.Float32BufferAttribute(t.uv,2))
   m.geometry.setAttribute('color',new T.Float32BufferAttribute(t.colors,3))
   mesh(t.roof,0x544f58,true)
  }
 }
}
