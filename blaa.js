import * as T from 'three'
import data from './map.json'

function paint(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'))
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return tex
}
function mural(g){
 g.fillStyle='#cf8f71';g.fillRect(0,0,1536,512)
 for(let y=0;y<512;y+=9)for(let x=-12;x<1536;x+=24){
  g.fillStyle=['#903c2c','#b34d35','#a44632','#a44a34'][(x/12+y*3+4)%4]
  g.fillRect(x+(y%2)*12,y,23,8)
 }
 for(let i=0;i<7;i++){
  const x=i*218+40
  g.fillStyle='#361e24';g.fillRect(x,49,157,185)
  g.fillStyle='#406170';g.fillRect(x+6,55,145,173)
  g.fillStyle='#1a2c38'
  for(let j=1;j<4;j++)g.fillRect(x+j*38,50,5,184)
  for(let j=1;j<4;j++)g.fillRect(x,50+j*46,156,6)
  g.fillStyle='#cbab8f';g.fillRect(x-7,232,171,11)
 }
 const palette=['#009baf','#fc4e75','#ffc93a','#793da3','#112549']
 for(let i=0;i<48;i++){
  g.fillStyle=palette[i%5]
  g.beginPath();g.arc(i*33,434+Math.sin(i*4)*20,85+25*Math.cos(i),0,7);g.fill()
 }
 for(let i=0;i<15;i++){
  g.lineWidth=10;g.strokeStyle='#152244';g.fillStyle=palette[(i+2)%4]
  const x=i*110-30
  g.beginPath();g.moveTo(x,480);g.lineTo(x+67,305+(i%3)*32);g.lineTo(x+121,366);g.lineTo(x+68,466);g.closePath();g.fill();g.stroke()
  g.fillStyle='#fff3d1';g.beginPath();g.arc(x+74,384,21,0,7);g.fill()
  g.fillStyle='#0d1633';g.beginPath();g.arc(x+80,385,12,0,7);g.fill()
 }
}
export function buildBlaa(scene,box,polygon,mesh){
 const river=[]
 polygon(data.river,-.009,river)
 mesh(river,0x26869b)
 // Timber walkway across the river and railings along Nordre gate.
 function bridge(x,z,u,v,d,w,wood){
  const a=Math.atan2(u,v)
  const piece=(t,r,y,width,height,l,c)=>box(x+u*t+v*r,y,z+v*t-u*r,width,height,l,c,a)
  if(wood)for(let t=.125;t<d;t+=.25)piece(t,0,.095,w,.14,.24,0xb58255)
  for(const s of [-1,1]){
   piece(d/2,w*s/2,.64,.09,.1,d,0x203444)
   piece(d/2,w*s/2,1.21,.14,.12,d,0x273344)
   for(let i=0;i<=d;i+=.82)piece(i,w*s/2,.64,.074,1.28,.074,0x283a49)
  }
 }
 bridge(-394.1,450.4,.85,.527,16.7,3,true)
 bridge(-352.8,317.1,.9975,.0703,30,10.8,false)
 for(let i=0;i<40;i++){
  const t=i*.025
  box(-380.6-11*t+Math.cos(i*4)*2.8,.003,445.3+18.4*t,.085,.004,.4+i%3*.32,0x7cbfc5,-.55)
 }
 const walls=new T.MeshLambertMaterial({map:paint(1536,512,mural),side:T.DoubleSide})
 const footprint=data.blaa
 const roof=[]
 polygon(footprint,7.25,roof);mesh(roof,0x353643,true)
 for(let i=0;i<footprint.length;i++){
  const [x,z]=footprint[i],[a,b]=footprint[(i+1)%footprint.length]
  const angle=-Math.atan2(b-z,a-x),len=Math.hypot(a-x,b-z)
  const m=new T.Mesh(new T.PlaneGeometry(len,7.3),walls)
  m.position.set((x+a)/2,3.6,(z+b)/2);m.rotation.y=angle
  m.castShadow=m.receiveShadow=true;scene.add(m)
  box(m.position.x,7.23,m.position.z,len+.16,.23,.5,0x393e4c,angle)
 }
 const sign=paint(512,192,g=>{
  g.fillStyle='#0b1740';g.fillRect(0,0,512,192)
  g.strokeStyle='#4bcdff';g.lineWidth=7;g.strokeRect(5,5,502,182)
  g.fillStyle='#fff';g.shadowColor='#00baff';g.shadowBlur=18
  g.font='900 150px Arial';g.textAlign='center';g.fillText('BLÅ',256,161)
 })
 const plaque=new T.MeshBasicMaterial({map:sign,side:T.DoubleSide})
 function label(x,y,z,w,a){
  const m=new T.Mesh(new T.PlaneGeometry(w,w*.375),plaque)
  m.position.set(x,y,z);m.rotation.y=a;scene.add(m)
 }
 const angle=-.66
 box(-410.8,1.7,435.5,3.2,3.4,.3,0x151c30,angle)
 box(-410.96,1.7,435.72,.07,3.4,.15,0x7f96a5,angle)
 label(-411.1,4.38,435.69,5.2,angle)
 label(-418.7,4.65,427.5,3.9,2.57)
 box(-418.7,2.3,427.5,.12,4.6,.12,0x1c2432)
 // Festoon lights along the lane and a suspended green chandelier.
 const bulb=new T.SphereGeometry(.105,8,6),gold=new T.MeshBasicMaterial({color:0xffef98})
 function light(x,y,z){
  const m=new T.Mesh(bulb,gold);m.position.set(x,y,z);scene.add(m)
 }
 for(let i=0;i<3;i++){
  const x=-412.4+i*5,z=434.4+i*3.88
  box(x-1.44,6,z+1.98,.045,.045,5.6,0x192433,angle)
  for(let j=1;j<7;j++)light(x-j*.45,5.89,z+j*.59)
 }
 const green=new T.MeshBasicMaterial({color:0x5bffc7})
 for(const [h,r] of [[5.8,1.14],[5.32,.85],[4.84,.55],[4.36,.26]]){
  const ring=new T.Mesh(new T.TorusGeometry(r,.068,6,24),green)
  ring.rotation.x=Math.PI/2;ring.position.set(-408.85,h,440.45);scene.add(ring)
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8
   box(-408.85+r*Math.cos(a),h-.21,440.45+r*Math.sin(a),.075,.45,.075,0x44dbaa)
  }
 }
}
