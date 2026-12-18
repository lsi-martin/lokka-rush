import * as T from 'three'
import data from './map.json'

// Use the northeast and southwest corners to orient the entire complex.
const [ne,nw,sw]=data.pitch
const W=Math.hypot(ne[0]-nw[0],ne[1]-nw[1]),L=Math.hypot(sw[0]-nw[0],sw[1]-nw[1])
const yaw=-Math.atan2(ne[1]-nw[1],ne[0]-nw[0])
const origin=new T.Vector3((ne[0]+sw[0])/2,0,(ne[1]+sw[1])/2)
const up=new T.Vector3(0,1,0)
export const parkPoint=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(up,yaw).add(origin)

export const entrances=[
 {point:parkPoint(40,0,-59),out:parkPoint(43,0,-59)},
 ...[-28,34].map(x=>({point:parkPoint(x,0,-53.55),out:parkPoint(x,0,-50.5)}))
]

function texture(w,h,paint){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function playingSurface(ice=false){
 const width=ice?60:W+4,length=ice?30:L+4
 return texture(ice?2048:1280,ice?1024:1920,(g,w,h)=>{
  g.translate(w/2,h/2);g.scale(w/width,h/length)
  function circle(x,y,r,from=0,to=2*Math.PI,fill=false){
   g.beginPath();g.arc(x,y,r,from,to);fill?g.fill():g.stroke()
  }
  if(!ice){
   for(let i=0;i<18;i++){
    g.fillStyle=i%2?'#388748':'#42934e'
    g.fillRect(-width/2,-length/2+i*length/18,width,length/18+.03)
   }
   g.fillStyle=g.strokeStyle='#fcfff7';g.lineWidth=.16
   g.strokeRect(-W/2,-L/2,W,L)
   g.fillRect(-W/2,-.08,W,.16)
   circle(0,0,9.15);circle(0,0,.2,0,7,true)
   for(let end=0;end<2;end++){
    g.rotate(Math.PI)
    g.strokeRect(-20.16,-L/2,40.32,16.5)
    g.strokeRect(-9.16,-L/2,18.32,5.5)
    const arc=Math.asin(5.5/9.15)
    circle(0,11-L/2,9.15,arc,Math.PI-arc)
    circle(0,11-L/2,.2,0,7,true)
    circle(-W/2,-L/2,1,0,Math.PI/2);circle(W/2,-L/2,1,Math.PI/2,Math.PI)
   }
  }else{
   const frost=g.createLinearGradient(0,-15,0,15)
   frost.addColorStop(0,'#a8c4df');frost.addColorStop(.18,'#dbe9f6')
   frost.addColorStop(.58,'#eff6fb');frost.addColorStop(1,'#c3d9ed')
   g.fillStyle=frost;g.fillRect(-30,-15,60,30)
   const red='#cb3345',blue='#367ab9'
   g.fillStyle=red;g.fillRect(-.14,-15,.28,30)
   g.strokeStyle=blue;g.lineWidth=.12;circle(0,0,4.5)
   g.fillStyle='#402868';g.font='bold 1.65px Arial';g.textAlign='center'
   g.fillText('GRÜNER',0,.56)
   for(const s of [-1,1]){
    g.fillStyle=blue;g.fillRect(s*7.5-.15,-15,.3,30)
    g.fillStyle='#96d2ed';circle(s*26,0,1.85,Math.PI*(s===1 ? .5 : 1.5),Math.PI*(s===1?1.5:2.5),true)
    g.fillStyle=g.strokeStyle=red;g.fillRect(s*26-.05,-15,.1,30)
    for(const t of [-1,1]){
     circle(s*19,t*7,4.5);circle(s*19,t*7,.3,0,7,true);circle(s*6,t*7,.3,0,7,true)
     for(const a of [-1,1])for(const b of [-1,1]){
      g.fillRect(s*19+a*.9,t*7+b*.2,.08,b*.88)
      g.fillRect(s*19+a*.9,t*7+b*.2,a*.86,.08)
     }
    }
   }
   // Reflections from the parallel light strips and faint skate cuts.
   for(let z=-12;z<=12;z+=4){
    const glow=g.createLinearGradient(0,z-.8,0,z+.8)
    glow.addColorStop(0,'#ffffff00');glow.addColorStop(.5,'#ffffffa0');glow.addColorStop(1,'#ffffff00')
    g.fillStyle=glow
    for(let i=-5;i<=5;i++)g.fillRect(i*5.72-2.65,z-.8,5.3,1.6)
   }
   let seed=101
   const random=()=>(seed=seed*16807%2147483647)/2147483647
   g.lineWidth=.025
   for(let i=0;i<2500;i++){
    const a=random()*6.28
    g.strokeStyle=i%3?'#ffffff55':'#547caf23'
    circle(random()*60-30,random()*30-15,2+random()*10,a,a+random()*.7)
   }
  }
 })
}

export function buildSportsPark(scene,cityBox){
 const park=new T.Group()
 park.position.copy(origin);park.rotation.y=yaw;scene.add(park)
 const indoor=new T.Group()
 indoor.name='rink';indoor.visible=false;park.add(indoor)
 const white=0xf8faf8,iron=0x303b48,purple=0x482767,red=0xd42f39
 function box(x,y,z,w,h,d,c,angle=0){
  const p=parkPoint(x,y,z)
  cityBox(p.x,y,p.z,w,h,d,c,yaw+angle)
 }
 function mesh(parent,geo,mat,x,y,z,angle=0){
  const obj=new T.Mesh(geo,mat)
  obj.position.set(x,y,z);obj.rotation.y=angle;parent.add(obj)
  return obj
 }
 function panel(parent,map,w,h,x,y,z,angle=0){
  return mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z,angle)
 }
 function sign(parent,text,w,h,x,y,z,angle=0,bg='#392052',fg='#ffffff'){
  const map=texture(1024,128,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg
   g.font='bold 87px Arial';g.textAlign='center';g.fillText(text,W/2,96,970)
  })
  return panel(parent,map,w,h,x,y,z,angle)
 }
 const grass=mesh(park,new T.PlaneGeometry(W+4,L+4),new T.MeshLambertMaterial({map:playingSurface()}),0,.055,0)
 grass.rotation.x=-Math.PI/2
 grass.receiveShadow=true
 const net=texture(256,256,g=>{
  g.fillStyle='#ffffffbe'
  for(let i=0;i<256;i+=16){g.fillRect(i,0,2,256);g.fillRect(0,i,256,2)}
 })
 net.wrapS=net.wrapT=T.RepeatWrapping;net.repeat.set(3,1)
 const cord=new T.MeshBasicMaterial({map:net,transparent:true,side:T.DoubleSide,depthWrite:false})
 function goal(parent,z,s,ice){
  const group=new T.Group()
  parent.add(group)
  group.position.set(ice?s*26:0,ice ? .1 : .06,z)
  group.rotation.y=ice?s*Math.PI/2:s===1?0:Math.PI
  const [w,h,d,r]=ice?[1.83,1.22,1,.07]:[7.32,2.44,1.8,.12]
  const paint=new T.MeshLambertMaterial({color:ice?red:white})
  for(const t of [-1,1]){
   mesh(group,new T.BoxGeometry(r,h,r),paint,t*w/2,h/2,0)
   mesh(group,new T.BoxGeometry(r,r,d),paint,t*w/2,.06,d/2)
   mesh(group,new T.PlaneGeometry(d,h),cord,t*w/2,h/2,d/2,Math.PI/2)
  }
  mesh(group,new T.BoxGeometry(w+r,r,r),paint,0,h,0)
  mesh(group,new T.PlaneGeometry(w,h),cord,0,h/2,d)
  mesh(group,new T.PlaneGeometry(w,d),cord,0,h,d/2).rotation.x=Math.PI/2
 }
 for(const s of [-1,1]){
  goal(park,s*L/2,s,false)
  for(const t of [-1,1]){
   box(s*W/2,.86,t*L/2,.055,1.62,.055,white)
   box(s*W/2+.26,1.44,t*L/2,.55,.36,.04,0xffc43c)
  }
  // Tall steel masts with two banks of lamps facing the turf.
  for(const z of [-39,0,39]){
   const x=s*38
   box(x,9,z,.27,18,.27,0x7e8b94)
   box(x,17.6,z,.46,1.68,4.8,iron)
   for(let i=-2;i<=2;i++)for(const y of [17.18,18.02])box(x-s*.26,y,z+i*.94,.12,.65,.8,0xfff9dd)
  }
 }
 for(const z of [-45,-27,-12,12,27,45]){
  const p=parkPoint(45.3,5,z)
  box(45.3,2.1,z,.27,4.2,.27,0x675047)
  cityBox(p.x,5,p.z,2.1,3.3,2.1,0x629742,z,true)
  cityBox(p.x+.7,4,p.z+.7,1.9,2.5,1.9,0x7fb343,z,true)
 }
 for(let z=-53;z<=52;z+=3)box(42.2,1.66,z,.09,3.32,.09,iron)
 for(const y of [.28,1.7,3.3])box(42.2,y,-.5,.09,.08,105,iron)
 for(let i=0;i<9;i++){
  box(42.2,.73,i*11.5-46,.16,1.2,11.4,purple)
  sign(park,i%2?'DÆLENENGA':'GRÜNER IL',11,1.12,42.1,.74,i*11.5-46,-Math.PI/2)
 }
 // Timber-screened multi-sport building and stepped sideline seating.
 box(-57,5.6,-20,26,11.2,69,0x944933)
 box(-57,11.28,-20,26.6,.25,69.6,iron)
 for(const y of [2.3,7.6])box(-43.9,y,-20,.3,2.4,68,0x466279)
 for(let j=0;j<136;j++){
  const z=-54+j*.5
  for(const y of [1,4.94,10])box(-43.63,y,z,.62,y===4.94?2.82:2,.15,0xd7975a)
  if(j%4===0)box(-43.72,5.55,z,.13,10.9,.11,0xe6c89f)
 }
 for(let row=0;row<6;row++){
  for(const z of [-29,-10,9]){
   box(-38.8-row*.75,.18+row*.2,z,.77,.36+row*.4,17,0xb1abad)
   for(let i=-10;i<=10;i++)box(-38.8-row*.75,.48+row*.4,z+i*.78,.5,.18,.7,i%7?purple:white)
  }
 }
 sign(park,'DÆLENENGA',18,2,-43.24,9.85,-10,Math.PI/2)

 // The rink building has a straight pitch-side wall and a rounded rear.
 const outline=data.arena.map(([x,z])=>new T.Vector2(x-origin.x,z-origin.z).rotateAround(new T.Vector2(),yaw))
 const wallMat=new T.MeshLambertMaterial({color:0xbcb9af,side:T.DoubleSide})
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length],d=a.distanceTo(b)
  const mid=a.clone().lerp(b,.5),angle=-Math.atan2(b.y-a.y,b.x-a.x)
  const wall=mesh(park,new T.PlaneGeometry(d,10.8),wallMat,mid.x,5.4,mid.y,angle)
  wall.castShadow=wall.receiveShadow=true
  box(mid.x,10.66,mid.y,d+.18,.43,.34,iron,angle)
  box(a.x,5.3,a.y,.17,10.6,.17,0x596169)
 }
 const roof=new T.ShapeGeometry(new T.Shape(outline.map(v=>new T.Vector2(v.x,-v.y))))
 const lid=mesh(park,roof,new T.MeshLambertMaterial({color:0x778189,side:T.DoubleSide}),0,10.65,0)
 lid.rotation.x=-Math.PI/2;lid.castShadow=true
 box(3.2,5.32,-54.05,72.2,10.65,.32,0x485057)
 for(let i=0;i<=12;i++)box(-32.86+i*6,5.35,-53.85,.13,10.65,.15,iron)
 for(let i=1;i<33;i++)box(3.2,i*.32,-53.87,72.1,.026,.04,0x596167)
 sign(park,'GRÜNERHALLEN',13.2,1.65,-25.4,9.2,-53.72,0,'#414951')
 for(const x of [-28,34]){
  box(x,1.6,-53.77,2.2,3.2,.25,0x303d48)
  for(let i=0;i<10;i++)box(x,6+i*.12,-53.77,1.55,.085,.15,0xabaeac)
 }
 for(let x=-29;x<36;x+=5)box(x,3,-53.27,.11,6,.11,0x909899)
 for(const x of [-17,6,24])box(x,11.1,-69,4,1,2.6,0xa8afb3)
 for(let i=0;i<10;i++)box(39.58,3.9+i*.21,-63, .3,.13,11,0x676e78)
 box(39.72,1.68,-59,.4,3.4,3,iron)
 sign(park,'GRÜNERHALLEN',11,1.65,39.84,8.2,-63,Math.PI/2,'#39434c')

 // Mark the walk-in doors both on the pitch and on Københavngata.
 for(const [x,z,a] of [[40,-59,Math.PI/2],[-28,-53.52,0],[34,-53.52,0]]){
  const dx=Math.cos(a),dz=-Math.sin(a)
  for(const s of [-1,1]){
   box(x+s*dx*1.24,1.57,z+s*dz*1.24,.14,3.14,.24,0xbfff38,a)
   box(x+s*dx*.56,1.52,z+s*dz*.56,1.05,2.94,.1,0x123654,a)
  }
  sign(park,'▶  PLAY HOCKEY',4.4,.85,x-dz*.17,3.5,z+dx*.17,a,'#182439','#ceff39')
  const pad=mesh(park,new T.RingGeometry(1.5,1.68,40),new T.MeshBasicMaterial({color:0xbaff34}),x-dz*1.45,.09,z+dx*1.45)
  pad.rotation.x=-Math.PI/2
 }
 // Only render the interior when the camera is inside the hall.
 indoor.position.z=-71
 const ice=panel(indoor,playingSurface(true),60,30,0,.1,0)
 ice.rotation.x=-Math.PI/2
 const blocks=new Map(),ceiling=new Map()
 function bar(x,y,z,w,h,d,c,angle=0){
  const batch=y>9?ceiling:blocks
  if(!batch.has(c))batch.set(c,[])
  const obj=new T.Object3D()
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=angle;obj.updateMatrix()
  batch.get(c).push(obj.matrix)
 }
 const rink=new T.Shape()
 rink.moveTo(-22,-15);rink.lineTo(22,-15)
 rink.absarc(22,-7,8,-Math.PI/2,0,false)
 rink.lineTo(30,7);rink.absarc(22,7,8,0,Math.PI/2,false)
 rink.lineTo(-22,15);rink.absarc(-22,7,8,Math.PI/2,Math.PI,false)
 rink.lineTo(-30,-7);rink.absarc(-22,-7,8,Math.PI,1.5*Math.PI,false)
 const edge=rink.getSpacedPoints(112)
 const glass=new T.MeshBasicMaterial({color:0x89cfff,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide})
 for(let i=1;i<edge.length;i++){
  const a=edge[i-1],b=edge[i],p=a.clone().lerp(b,.5),d=a.distanceTo(b)
  const angle=-Math.atan2(b.y-a.y,b.x-a.x)
  bar(p.x,.62,p.y,d+.015,1.14,.14,0xf5f6fe,angle)
  bar(p.x,.21,p.y,d+.03,.2,.17,0xfdb529,angle)
  bar(p.x,1.22,p.y,d+.03,.095,.18,0x244484,angle)
  bar(a.x,2.14,a.y,.044,1.82,.044,0x818797)
  mesh(indoor,new T.PlaneGeometry(d,1.8),glass,p.x,2.15,p.y,angle)
 }
 for(const s of [-1,1]){
  goal(indoor,0,s,true)
  for(const x of [-18,-6,6,18])sign(indoor,x===-6?'OSLO':'GRÜNER',5.5,.72,x,.75,14.89*s,s===1?Math.PI:0)
 }
 bar(0,10.45,0,65,.1,34,0x99a2ae)
 for(let i=-5;i<=5;i++){
  bar(i*6,9.86,0,.34,.64,34,0x485362)
  bar(i*6,9.48,0,.53,.14,34,0x293346)
 }
 for(let i=-3;i<=3;i++){
  bar(0,9.27,i*4,65,.15,.35,0x636d7d)
  for(let j=-5;j<=5;j++)bar(j*5.72,9.15,i*4,5.35,.11,.28,0xffffff)
 }
 for(let j=0;j<8;j++){
  bar(0,.25+j*.22,-15.6-j*.78,46,.5+j*.44,.8,0x707887)
  for(let i=-34;i<=34;i++)if(i%12){
   bar(i*.64,.68+j*.44,-15.6-j*.78,.59,.21,.55,0x61528a)
   bar(i*.64,.94+j*.44,-15.86-j*.78,.58,.57,.12,0x423760)
  }
 }
 bar(0,5.3,-22.2,46,10.6,.3,0x303643)
 sign(indoor,'GRÜNER ISHOCKEY',17,2.4,0,7,-21.95)
 for(const x of [-14,14]){
  bar(x,7,-21.96,5.5,4,.05,0xc82a43)
  for(const [w,h,c,z] of [[1,1,white,-21.91],[.5,.5,0x1b3569,-21.86]]){
   bar(x-.75,7,z,w,4,.035,c);bar(x,7,z,5.5,h,.035,c)
  }
 }
 bar(32,5,0,.3,10,28,0x484e5d)
 sign(indoor,'00   20:00   00',10,2.8,31.72,6.25,0,-Math.PI/2,'#161b29','#ffc542').name='staticClock'
 for(const batch of [blocks,ceiling])for(const [color,list] of batch){
  const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color}),list.length)
  if(batch===ceiling)inst.name='ceiling'
  list.forEach((m,i)=>inst.setMatrixAt(i,m));indoor.add(inst)
 }
}
