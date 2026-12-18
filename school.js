import * as T from 'three'

// Local metres, east and south of the centre of OSM relation 13803838.
// The inner and outer rings define four wings around an open courtyard.
export const schoolX=112.55,schoolZ=-266.9
export function schoolAnnex(p){
 const [x,z]=p[0]
 return [[159.8,-276.2],[70.2,-247.3],[159.6,-248.4],[69.5,-291.8]].some(([a,b])=>x===a&&z===b)
}

function paint(draw,w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'))
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

// Paint brick courses and recessed segmental arches in local metres.
function elevation(width,height,count,kind){
 return paint(g=>{
  g.scale(g.canvas.width/width,g.canvas.height/height)
  function rect(c,...r){g.fillStyle=c;g.fillRect(...r)}
  const stone='#e4d4b7',shadow='#663930'
  rect('#d28f75',0,0,width,height)
  const bricks=['#ae5039','#ad4d36','#994533','#b35740','#aa4935','#a94d39','#914030']
  for(let j=0;j<height/.106;j++)for(let i=0;i<width/.32+1;i++){
   rect(bricks[(i*13+j*17+i*j)%7],i*.32-(j%2)*.16,j*.106,.308,.097)
  }
  function opening(x,base,w,h,floor){
   const y=height-base-h
   g.save();g.translate(x,y)
   const r=w/2
   if(floor!==4){
    const arch=(d,c,l)=>{
     g.strokeStyle=c;g.lineWidth=l;g.beginPath()
     g.moveTo(-r-.14,d+.19);g.quadraticCurveTo(0,d-.30,r+.14,d+.19);g.stroke()
    }
    arch(-.22,shadow,.4)
    arch(-.20,floor===1?stone:'#ce7351',.27)
    if(floor!==1){
     g.setLineDash([.025,.11]);arch(-.20,shadow,.29);g.setLineDash([])
    }
    for(const s of [-1,1])rect(stone,s*r-.16,-.15,.32,.39)
   }
   rect('#522c2b',-r-.08,0,w+.16,h)
   if(kind!=='shed'){
    rect('#e6e1d1',-r,0,w,h)
    rect('#263547',-r+.07,.07,w-.14,h-.14)
    const glass=g.createLinearGradient(0,0,0,h)
    glass.addColorStop(0,'#334559');glass.addColorStop(1,'#7594a5')
    rect(glass,-r+.09,.16,w-.18,h-.25)
    if(floor!==4)rect('#f9efe1',-.04,0,.08,h)
    rect('#f9efe1',-r,h*.43,w,.08)
    rect('#26213155',-r,-.01,w,.22)
   }else rect('#874235',-r,.08,w,h-.08)
   rect('#6b3930',-r-.18,h,w+.36,.21)
   rect(stone,-r-.17,h-.03,w+.34,.13)
   for(const s of [-1,1])rect(stone,s*r-.1,h-.26,.2,.24)
   g.restore()
  }
  if(kind==='shed'){
   rect('#877e78',0,height-.48,width,.48)
   for(let i=0;i<count;i++)opening((i+.5)*width/count,.47,width/count*.72,height-1.38,0)
   return
  }
  rect('#938a82',0,height-1.5,width,1.5)
  for(let i=0;i<count;i++){
   const x=width/2+(i-(count-1)/2)*(width/(count+(kind==='tower'?1.35:.95)))+(count===6?(i<3?-.22:.22):0)
   rect('#474751',x-.56,height-1.1,1.12,.65)
   for(let f=0;f<3;f++)opening(x,2.05+f*4.15,1.56,2.58,f+1)
  }
  if(kind==='tower')for(let i=0;i<4;i++)opening(width/2+(i-1.5)*1.33,14.28,.86,2.08,4)
  rect('#49262877',0,0,width,.73)
 },Math.round(width*60),Math.round(height*60))
}

export function buildSchool(scene,cityBox,registerRoof){
 const group=new T.Group(),theta=.014,cs=Math.cos(theta),sn=Math.sin(theta)
 group.position.set(schoolX,0,schoolZ);group.rotation.y=theta;scene.add(group)
 const stone=0xe0c9a6,slate=0x414959,iron=0x24323c
 function box(x,y,z,w,h,d,c,a=0,leaf=false){
  cityBox(schoolX+cs*x+sn*z,y,schoolZ+cs*z-sn*x,w,h,d,c,a+theta,leaf)
 }
 function add(geometry,material,x,y,z,a=0){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z);m.rotation.y=a;m.castShadow=m.receiveShadow=true
  group.add(m);return m
 }
 const cache=new Map()
 function face(x,z,w,h,a,n,kind){
  const key=[w,h,n,kind].join('/')
  if(!cache.has(key))cache.set(key,new T.MeshLambertMaterial({map:elevation(w,h,n,kind)}))
  add(new T.PlaneGeometry(w,h),cache.get(key),x,h/2,z,a)
 }
 function roof(x,z,w,d,h,rise,tower){
  const a=w/2+.22,b=d/2+.22
  const corners=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b]]
  const pos=[]
  for(let i=0;i<4;i++){
   const end=p=>[tower?0:Math.sign(p[0])*Math.max(0,a-b),rise,tower?0:Math.sign(p[2])*Math.max(0,b-a)]
   const p=corners[i],q=corners[(i+1)%4]
   pos.push(...p,...end(q),...q,...p,...end(p),...end(q))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
  add(geo,new T.MeshLambertMaterial({color:0x626f80,side:T.DoubleSide}),x,h,z)
 }
 function block(x,z,w,d,kind){
  const tower=kind==='tower',shed=kind==='shed',h=tower?17.45:shed?4.1:14.48
  for(const s of [-1,1]){
   const count=l=>shed?Math.round(l/2.8):tower?3:l>16?6:4
   face(x,z+s*d/2,w,h,s===1?0:Math.PI,count(w),kind)
   face(x+s*w/2,z,d,h,s*Math.PI/2,count(d),kind)
  }
  const band=(y,t,b,c)=>box(x,y,z,w+b,t,d+b,c)
  band(h,.21,.58,slate);band(h-.25,.29,.43,stone)
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
   const u=x+i*w/2,v=z+j*d/2
   return [schoolX+cs*u+sn*v,schoolZ+cs*v-sn*u]
  })
  registerRoof(corners,(X,Z)=>{
   const u=Math.abs((X-schoolX)*cs-(Z-schoolZ)*sn-x)
   const v=Math.abs((X-schoolX)*sn+(Z-schoolZ)*cs-z)
   const a=w/2+.22,b=d/2+.22
   const rise=tower?2.05*(1-Math.max(u/a,v/b)):2.45*Math.min(a-u,b-v)/Math.min(a,b)
   return h+(shed?.105:Math.max(.105,rise))
  })
  if(shed)return
  for(const y of [1.53,5.79,13.81]){
   band(y-.14,.11,.19,0x774531);band(y,.23,.35,stone)
  }
  for(const s of [-1,1]){
   for(let i=-w/2+.4;i<w/2;i+=.57)box(x+i,h-.52,z+s*d/2,.25,.28,.26,stone)
   for(let i=-d/2+.4;i<d/2;i+=.57)box(x+s*w/2,h-.52,z+i,.26,.28,.25,stone)
  }
  roof(x,z,w,d,h,tower?2.05:2.45,tower)
  if(tower){
   for(const [y,rt,rb,t,c] of [[2.06,1,1,.65,iron],[2.62,.9,.9,.65,0x9e9d97],[3.02,1.13,1.13,.18,iron],[3.21,.25,1.14,.26,slate]]){
    add(new T.CylinderGeometry(rt,rb,t,16),new T.MeshLambertMaterial({color:c}),x,h+y,z)
   }
  }
 }
 for(const s of [-1,1]){
  for(const t of [-1,1])block(s*17.5,t*14.9,9.85,11.6,'tower')
  block(s*15.53,0,12,18.23,'wing')
  block(0,s*13.62,25.2,14,'wing')
  block(-35,s*22.3,14.6,5.5,'shed')
  box(s*7,16.9,-15,1.2,2.6,.9,0x934a36)
  box(s*7,18.2,-15,1.38,.24,1.1,stone)
 }
 block(38,21.9,18.4,6.2,'shed')
 block(40.8,-17,12.5,16,'wing')
 // West playground, iron perimeter fence and paired basketball hoops.
 box(2,-.01,0,89,.034,50,0xa69e99)
 for(const s of [-1,1]){
  for(let i=0;i<16;i++){
   const z=s*(2.15+i*1.07)
   box(-42.32,1.02,z,.11,2.04,.11,iron)
   for(let j=1;j<=4;j++)box(-42.32,.93,z+s*j*.214,.043,1.75,.043,iron)
  }
  for(const y of [.24,1.62])box(-42.32,y,s*10.82,.08,.09,17.36,iron)
  for(const x of [-32.5,33]){
   const z=s*12.7
   box(x,1.65,z,.13,3.3,.13,iron);box(x,3.32,z-s*.48,.16,.14,1.1,iron)
   box(x,3.33,z-s,1.82,1.1,.1,0xf1eee6)
   box(x,3.23,z-s*1.06,.66,.49,.03,0xc34d28)
   box(x,3.23,z-s*1.08,.57,.4,.03,0xf1eee6)
   add(new T.TorusGeometry(.24,.034,6,20),new T.MeshLambertMaterial({color:0xd64b1b}),x,3,z-s*1.33).rotation.x=Math.PI/2
  }
  for(const z of [8,12])box(-32.5,.02,s*z,5,.018,.085,0xf3ebd4)
  for(const x of [-35,-30])box(x,.02,s*10,.085,.018,4,0xf3ebd4)
  const z=s*15.9
  box(-39,3,z,.37,6,.37,0x62483b)
  for(const [offset,h,c] of [[0,7,0x459448],[1.35,6,0x78af39],[-1.3,5.7,0x508e39]]){
   box(-39,h,z+offset,2.2,2.8,2.2,c,offset,true)
  }
 }
 // The front elevation has a continuous row of windows above the plinth.
 for(const s of [-1,1]){
  const arc=add(new T.RingGeometry(1.6,1.69,32,1,0,Math.PI),new T.MeshLambertMaterial({color:0xfff7da,side:T.DoubleSide}),-32.5,.024,s*8)
  arc.rotation.x=-s*Math.PI/2
  for(let i=0;i<5;i++)box(-40.8+i*.25,.48,s*5.8,.18,.1,2.45,0x986442)
  for(const t of [-1,1])box(-40.25,.23,s*5.8+t*.94,1,.52,.13,iron)
 }
 const plaque=paint(g=>{
  g.fillStyle='#f5e6ca';g.fillRect(0,0,1024,96)
  g.font='bold 66px Georgia,serif';g.fillStyle='#352c2a';g.textAlign='center'
  g.fillText('GRÜNERLØKKA SKOLE',512,72)
 },1024,96)
 add(new T.PlaneGeometry(5.45,.48),new T.MeshLambertMaterial({map:plaque}),-21.74,5.37,0,-Math.PI/2)
}
