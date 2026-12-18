import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Metres, facing -Z. Batch the sculpted pieces by joint so the cost of
// animating the driver depends on the skeleton, not the number of details.
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
const graphite=0x18202a,trim=0x39434c,pants=0x334054,boot=0x332c29
const skin=0xbd8060,cheek=0xb77352,hair=0x38231d,white=0xd5dad6,amber=0xff9932
function sculpt(){
 const parts=new Map()
 function add(parent,g,color,x=0,y=0,z=0){
  let list=parts.get(parent)
  if(!list){list=[];parts.set(parent,list)}
  const c=new T.Color(color)
  const rgb=new Float32Array(g.attributes.position.count*3)
  // Subtle mottling on the cloth, fixed in the model's local space.
  const positions=g.attributes.position.array
  for(let i=0;i<rgb.length;i+=3){
   const grain=1+.055*Math.sin(positions[i]*811+positions[i+1]*1541+positions[i+2]*947)
   rgb[i]=c.r*grain;rgb[i+1]=c.g*grain;rgb[i+2]=c.b*grain
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.deleteAttribute('uv')
  g.translate(x,y,z)
  list.push(g.index?g.toNonIndexed():g)
 }
 function oval(p,c,x,y,z,w,h,d,angle=0){
  add(p,new T.SphereGeometry(1,16,12).scale(w,h,d).rotateZ(angle),c,x,y,z)
 }
 function pad(p,c,x,y,z,w,h,d,r=.005){
  add(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
 }
 function seam(p,c,r,...points){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  add(p,new T.TubeGeometry(path,points.length*3,r,6),c)
 }
 // Join elliptical sections [height, half width, depth, centre Z].
 // Offset the folds along the circumference to break up straight seams.
 function shape(p,c,rows,fold=0,n=32){
  const verts=[],idx=[]
  rows.forEach(([y,w,d,z=0],j)=>{
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,b=Math.sin(a*3+y*14)+.42*Math.sin(a*7-y*21)
    verts.push(w*Math.sin(a),y+fold*b,z+d*Math.cos(a))
    if(j){
     const u=j*n+i,v=j*n+(i+1)%n
     idx.push(u-n,v-n,u,u,v-n,v)
    }
    if(i>0&&i<n-1&&(j===0||j===rows.length-1)){
     const k=j*n
     if(j)idx.push(k,k+i,k+i+1)
     else idx.push(k,k+i+1,k+i)
    }
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx)
  g.computeVertexNormals();add(p,g,c)
 }
 function finish(){
  for(const [joint,list] of parts){
   const m=new T.Mesh(mergeGeometries(list),cloth)
   m.castShadow=true
   joint.add(m)
  }
  parts.clear()
 }
 return {oval,pad,seam,shape,finish}
}

function face(head,{oval,pad,seam,shape}){
 // Jaw, cheeks, brow and cranium, with a close cropped beard.
 shape(head,skin,[[-.112,.032,.044,-.044],[-.093,.057,.073,-.026],[-.063,.071,.088,-.012],[-.028,.078,.096,-.005],[.006,.08,.094],[.037,.081,.1],[.081,.073,.084],[.115,.05,.059],[.13,.012,.012]])
 shape(head,0x51342a,[[-.114,.025,.041,-.054],[-.106,.042,.065,-.039],[-.087,.062,.082,-.022],[-.08,.066,.083,-.016]])
 for(const s of [-1,1]){
  oval(head,cheek,s*.08,-.019,.004,.013,.031,.017,-s*.13)
  oval(head,0x854535,s*.086,-.018,-.006,.006,.018,.006)
  oval(head,skin,s*.038,-.03,-.071,.029,.026,.015)
  oval(head,0x653832,s*.033,-.006,-.088,.019,.008,.006)
  oval(head,0xeadbd0,s*.033,-.006,-.09,.016,.0055,.005)
  oval(head,0x392c22,s*.032,-.006,-.095,.005,.005,.002)
  oval(head,white,s*.03,-.004,-.097,.0014,.0014,.001)
  seam(head,hair,.0038,[s*.012,.009,-.096],[s*.036,.014,-.091],[s*.056,.01,-.078])
  oval(head,hair,s*.074,.008,-.032,.009,.044,.025)
  oval(head,cheek,s*.009,-.039,-.106,.009,.007,.009)
  oval(head,0x5c3122,s*.008,-.043,-.112,.004,.002,.003)
  oval(head,0x573426,s*.013,-.059,-.101,.015,.004,.004,-s*.19)
  seam(head,0x59382a,.006,[s*.073,-.027,-.035],[s*.066,-.058,-.052],[s*.05,-.081,-.074],[s*.023,-.09,-.099])
 }
 shape(head,skin,[[-.044,.006,.005,-.105],[-.035,.012,.012,-.11],[-.022,.009,.014,-.099],[.012,.007,.005,-.092]])
 oval(head,0x985945,0,-.071,-.102,.022,.004,.005)
 seam(head,0x40241f,.0017,[-.022,-.067,-.103],[0,-.069,-.107],[.022,-.067,-.103])
 oval(head,hair,0,.02,.045,.083,.11,.074)
 // Ribbed wool watch cap with a folded cuff and woven badge.
 shape(head,graphite,[[.035,.093,.113],[.089,.093,.113],[.129,.074,.088],[.148,.044,.056],[.154,.012,.018]],.002)
 shape(head,trim,[[.022,.09,.11],[.026,.098,.118],[.072,.098,.118],[.078,.094,.114]])
 for(let i=0;i<68;i++){
  const a=i*2*Math.PI/68
  oval(head,0x222b35,.098*Math.sin(a),.05,.118*Math.cos(a),.003,.024,.003)
 }
 pad(head,0xbb7540,0,.05,-.122,.042,.031,.005)
 pad(head,boot,0,.05,-.125,.023,.006,.002)
}

function joint(parent,x,y,z){
 const o=new T.Group()
 o.position.set(x,y,z);parent.add(o);return o
}

export function makePedestrian(blue){
 const person=new T.Group(),pelvis=joint(person,0,.94,0)
 const spine=joint(pelvis,0,.055,0),head=joint(spine,0,.677,-.034)
 const coat=blue?0x1675c7:0xc73520,deep=blue?0x103768:0x71251d
 const build=sculpt(),{shape,oval,pad,seam}=build
 face(head,build)
 oval(pelvis,pants,0,.016,.005,.183,.138,.128)
 oval(spine,skin,0,.549,0,.071,.098,.082)
 shape(spine,deep,[[-.09,.182,.135],[.24,.178,.137],[.42,.21,.14],[.48,.183,.11]])
 // Baffled insulated shell.
 for(let i=0;i<5;i++){
  const y=-.075+i*.092,w=.19+.014*Math.cos(i*1.48),d=.146+.008*Math.cos(i*1.35)
  shape(spine,coat,[[y,w-.014,d-.014],[y+.012,w,d],[y+.053,w+.006,d+.005],[y+.088,w,d],[y+.098,w-.012,d-.011]],.008)
 }
 shape(spine,graphite,[[.36,.2,.14],[.404,.222,.153],[.454,.231,.142],[.49,.205,.126],[.53,.107,.099]],.004)
 shape(spine,deep,[[.46,.143,.126],[.55,.134,.122],[.575,.116,.11]],.004)
 seam(spine,graphite,.011,[0,-.08,-.161],[0,.14,-.15],[0,.33,-.158],[0,.426,-.155],[0,.56,-.12])
 pad(spine,white,.074,.421,-.148,.054,.009,.009)
 pad(spine,amber,0,.478,-.153,.014,.054,.01)
 // Folded hood and day pack.
 oval(spine,deep,0,.467,.114,.185,.098,.107)
 oval(spine,coat,0,.498,.123,.18,.077,.105)
 oval(spine,graphite,0,.545,.122,.137,.034,.082)
 const bag=joint(spine,0,.181,.182)
 pad(bag,graphite,0,0,0,.312,.434,.16,.065)
 pad(bag,0x3c4956,0,.003,.043,.287,.407,.128,.058)
 pad(bag,graphite,0,-.11,.075,.29,.18,.11,.045)
 pad(bag,0x29323e,0,-.092,.09,.257,.143,.09,.036)
 pad(bag,white,0,.088,.111,.083,.01,.006)
 pad(bag,amber,0,.122,.112,.032,.032,.009)
 for(const s of [-1,1]){
  seam(spine,deep,.006,[s*.147,-.025,-.108],[s*.121,.059,-.119],[s*.092,.132,-.13])
  pad(spine,graphite,s*.093,.128,-.132,.012,.036,.012)
  seam(spine,graphite,.026,[s*.108,.32,.185],[s*.135,.49,.085],[s*.145,.492,-.071],[s*.118,.376,-.131],[s*.146,.205,-.108],[s*.18,.03,.01],[s*.12,-.01,.172])
  pad(spine,trim,s*.135,.273,-.131,.057,.049,.025)
  seam(bag,graphite,.009,[s*.111,-.177,.118],[s*.129,-.018,.09],[s*.122,.14,.08],[s*.08,.189,.067],[0,.196,.067])
  pad(bag,amber,s*.12,.074,.1,.01,.045,.013)
  pad(bag,graphite,s*.079,-.093,.136,.019,.112,.004)
  for(let j=0;j<3;j++)pad(bag,trim,s*.079,-.134+j*.037,.14,.033,.012,.005)
 }
 const limbs=[]
 for(const s of [-1,1]){
  const arm=joint(spine,s*.221,.415,0),elbow=joint(arm,0,-.303,0)
  oval(arm,graphite,0,-.016,0,.091,.104,.101)
  shape(arm,coat,[[-.355,.054,.061],[-.301,.076,.084],[-.276,.079,.082],[-.253,.073,.078],[-.233,.082,.087],[-.16,.088,.095],[-.135,.081,.089],[-.112,.092,.096],[-.049,.094,.101],[-.025,.088,.094]],.007)
  oval(elbow,coat,0,0,0,.076,.071,.082)
  shape(elbow,coat,[[-.267,.05,.053],[-.238,.06,.064],[-.222,.055,.061],[-.195,.067,.068],[-.081,.075,.08],[-.058,.071,.076],[-.034,.078,.082],[.018,.067,.072]],.006)
  shape(elbow,graphite,[[-.293,.047,.052],[-.252,.055,.06]])
  oval(elbow,graphite,0,-.335,0,.041,.072,.055)
  oval(elbow,trim,-s*.028,-.345,-.041,.022,.042,.019)
  for(let i=0;i<4;i++)oval(elbow,graphite,-s*.008,-.389,.033-i*.021,.023,.039,.012)
  const hip=joint(pelvis,s*.095,0,0),knee=joint(hip,0,-.427,0),ankle=joint(knee,0,-.42,0)
  shape(hip,pants,[[-.49,.06,.062],[-.449,.075,.082],[-.408,.082,.091],[-.36,.077,.085],[-.316,.087,.094],[-.267,.087,.105],[-.124,.099,.119],[-.012,.099,.122],[.044,.081,.11]],.005)
  pad(hip,0x273345,s*.082,-.212,.014,.038,.158,.145,.018)
  pad(hip,trim,s*.098,-.165,.014,.021,.058,.149)
  shape(knee,pants,[[-.399,.064,.06],[-.36,.074,.078],[-.326,.06,.065],[-.30,.07,.071],[-.25,.061,.073],[-.144,.078,.091,.012],[-.087,.077,.088,.009],[-.062,.069,.08],[.008,.079,.088],[.048,.067,.073]],.007)
  shape(ankle,boot,[[-.077,.065,.15,-.057],[-.043,.068,.15,-.057],[-.012,.064,.135,-.043],[.018,.061,.099,-.015],[.082,.063,.079]])
  shape(ankle,graphite,[[-.096,.063,.145,-.058],[-.079,.07,.156,-.058],[-.06,.069,.154,-.058]])
  shape(ankle,0x98836b,[[-.075,.069,.156,-.058],[-.064,.07,.157,-.058]])
  for(let i=0;i<4;i++)seam(ankle,0xac9376,.004,[-.038,.019-i*.012,-.089-i*.019],[0,.031-i*.013,-.098-i*.02],[.038,.019-i*.012,-.089-i*.019])
  limbs.push({s,arm,elbow,hip,knee,ankle})
 }
 build.finish()
 const shade=new T.Mesh(new T.CircleGeometry(.35,24),new T.MeshBasicMaterial({color:0x101628,transparent:true,opacity:.22,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;shade.position.y=.012;person.add(shade)
 let phase=0
 person.pose=(distance,run,flying=false,aim=false,crawl=false,dab=0)=>{
  crawl=crawl&&!flying&&!dab
  const t=performance.now()/1000,move=flying?0:Math.min(1,Math.abs(distance)*150)
  if(!flying)phase+=distance*(crawl?6:run?2.55:4.25)
  const swing=move*Math.sin(phase)
  shade.visible=!flying
  pelvis.position.y=.94+move*((run?.045:.025)*Math.cos(phase*2)-.027)
  pelvis.rotation.y=.09*swing+.046*(1-move)
  spine.rotation.set(flying?-.66:-(run?.26:.085)*move-.015,-.23*swing,.04*swing)
  spine.position.y=.055+.003*Math.sin(3*t)
  head.rotation.set(flying?.58:(run?.21:.064)*move,.14*swing+.047*Math.sin(t*1.6),0)
  bag.rotation.x=.025*Math.cos(phase*2)*move
  if(crawl){
   pelvis.position.y=.483+.009*move*Math.cos(phase*2)
   spine.rotation.set(-1.48,.085*swing,0)
   head.rotation.set(1.03,0,0)
  }else if(dab){
   spine.rotation.z=-.28*dab
   head.rotation.set(-.63*dab,.52*dab,.32*dab)
  }
  for(const {s,arm,elbow,hip,knee,ankle} of limbs){
   elbow.rotation.z=0
   const stride=s*swing,bend=Math.max(0,s*Math.cos(phase))*move
   hip.rotation.z=s*.029*(1-move)
   ankle.rotation.y=-s*.16*(1-move)
   hip.rotation.x=flying?-.34+s*.12:(run?.81:.51)*stride+.28*bend+.055
   knee.rotation.x=flying?-.4:-.1-(run?1.44:.86)*bend
   ankle.rotation.x=flying?-.45:.045-.22*stride-.14*bend
   arm.rotation.set(-stride*(run?.78:.46)-.31+.045*s,-s*.14,s*(flying?1.25:.145))
   elbow.rotation.x=flying?.1:.57+(run?1.06:.34)*move
   if(crawl){
    // Kneel with shins trailing, alternating opposite palms and knees.
    hip.rotation.set(.4*stride,0,.065*s)
    knee.rotation.x=-1.41-hip.rotation.x
    ankle.rotation.x=.83
    arm.rotation.set(1.32-.39*stride,0,s*.12)
    elbow.rotation.x=.34+.38*Math.max(0,-s*Math.cos(phase))*move
   }else if(dab){
    arm.rotation.set(s<0?1.82*dab:0,0,s<0?-.21*dab:2.23*dab)
    elbow.rotation.set(s<0?.2*dab:0,0,s<0?1.74*dab:0)
   }else if(aim&&s===1){arm.rotation.set(1.02,0,.09);elbow.rotation.x=.9}
  }
 }
 person.visible=false
 return person
}
