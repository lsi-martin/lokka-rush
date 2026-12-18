// Rink coordinates in metres. The home team attacks toward +x.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function body(x){
 return {x,z:0,vx:0,vz:0,heading:x>0?Math.PI:0}
}
function contain(p,padding,restitution){
 const dx=p.x-clamp(p.x,-22,22),dz=p.z-clamp(p.z,-7,7)
 const len=Math.hypot(dx,dz),radius=8-padding
 if(len<=radius)return
 const nx=dx/len,nz=dz/len
 p.x-=nx*(len-radius);p.z-=nz*(len-radius)
 const impact=Math.max(0,p.vx*nx+p.vz*nz)*(1+restitution)
 p.vx-=impact*nx;p.vz-=impact*nz
}
function skate(p,x,z,speed,dt){
 const norm=Math.max(1,Math.hypot(x,z))
 const ease=1-Math.exp(-dt*(x||z?6:3))
 p.vx+=(speed*x/norm-p.vx)*ease
 p.vz+=(speed*z/norm-p.vz)*ease
 p.x+=p.vx*dt;p.z+=p.vz*dt
 if(Math.hypot(p.vx,p.vz)>.35)p.heading=Math.atan2(p.vz,p.vx)
 contain(p,1.1,0)
 // Keep skaters and their sticks clear of the backs of the goals.
 if(Math.abs(p.x)>24.5){
  p.x=Math.sign(p.x)*24.5;p.vx=0
 }
}

// Speeds are metres per second. Lead is how far ahead the CPU predicts movement, in seconds.
export const levels={
 Easy:   {chase:4.7,carry:4.3,shot:16,error:1.35,lead:0,reach:1.24},
 Medium: {chase:7.2,carry:6.4,shot:22,error:1.05,lead:0,reach:1.42},
 Hard:   {chase:8.4,carry:7.6,shot:24,error:.95,lead:.07,reach:1.5},
 Extreme:{chase:9.5,carry:8.8,shot:27,error:.86,lead:.13,reach:1.62},
 Death:  {chase:10.6,carry:9.8,shot:30,error:.72,lead:.19,reach:1.76},
 Hacker: {chase:12.5,carry:11,shot:35,error:.55,lead:.26,reach:1.95}
}

export class HockeyMatch{
 constructor(difficulty='Medium'){
  this.cpu=levels[difficulty]
  // Only Hacker has the extra defence. A broken field stays down across faceoffs.
  this.shield=difficulty==='Hacker'?3:null
  this.score=[0,0]
  this.faceoff()
 }
 faceoff(){
  this.home=body(-3);this.away=body(6);this.puck=body(-2)
  this.owner=this.home;this.status='ready';this.delay=0;this.clock=0
  this.lock=0;this.check=0;this.shot=0
  this.goalieZ=0;this.feedback=0;this.lastShooter=0
 }
 take(skater){
  this.owner=skater
  this.lock=.65
  this.puck.vx=this.puck.vz=0
 }
 shoot(side,target){
  const p=this.puck
  const dx=side*26-p.x,dz=target-p.z
  const speed=side>0?30:this.cpu.shot
  const scale=speed/Math.max(.1,Math.hypot(dx,dz))
  p.vx=dx*scale;p.vz=dz*scale
  this.lastShooter=side
  this.owner=null;this.lock=.105;this.shot=.26
 }
 step(dt,x,z,action){
  if(this.status==='over')return
  if(this.status==='goal'){
   this.delay-=dt
   if(this.delay<=0)this.faceoff()
   return
  }
  if(this.status==='ready'){
   if(!x&&!z&&!action)return
   this.status='play'
  }
  this.clock+=dt
  this.feedback=Math.max(0,this.feedback-dt)
  if(this.shield===0){
   // The rookie follows the puck slowly and leaves the corners exposed.
   const aim=clamp(this.puck.z*.45,-.52,.52)
   this.goalieZ+=clamp(aim-this.goalieZ,-.48*dt,.48*dt)
  }
  this.lock-=dt;this.shot-=dt;this.check-=dt
  const {home:h,away:a,puck:p}=this
  skate(h,x,z,10,dt)
  const hadPuck=this.owner===h
  const attack=this.owner===a
  const cpu=this.cpu
  const target=hadPuck?h:p
  const lead=Math.min(cpu.lead,distance(a,target)/Math.max(1,Math.hypot(target.vx,target.vz))*.6)
  const aimX=attack?-25:target.x+target.vx*lead
  const aimZ=attack?Math.sin(this.clock*1.6)*1.8:target.z+target.vz*lead
  skate(a,aimX-a.x,aimZ-a.z,attack?cpu.carry:cpu.chase,dt)
  const gap=distance(a,h)
  if(gap<1.15&&gap>0){
   const push=(1.15-gap)/gap*.5
   const dx=(a.x-h.x)*push,dz=(a.z-h.z)*push
   a.x+=dx;a.z+=dz;h.x-=dx;h.z-=dz
  }
  for(const s of [a,h])s.x=clamp(s.x,-24.5,24.5)
  if(action&&this.owner!==h&&this.check<=0){
   this.check=.45
   if(distance(h,p)<2.7||gap<2.5&&attack){this.take(h);this.lock=1.2}
  }else if(this.owner===h&&gap<cpu.reach&&this.lock<=0){
   this.take(a)
  }else if(!this.owner&&this.lock<=0){
   const dh=distance(p,h),da=distance(p,a)
   if(dh<1.38||da<1.18)this.take(dh<da?h:a)
  }
  if(this.owner){
   const s=this.owner
   p.x=s.x+Math.cos(s.heading)*1.27
   p.z=s.z+Math.sin(s.heading)*1.27
   contain(p,.2,0)
   if(s===h&&action&&hadPuck){
    // Close shots aim at the corners. A long shot needs better timing.
    const spread=clamp((26-p.x-15)*.095,0,2.2)
    this.shoot(1,(z||Math.sign(-p.z))*.53+spread*Math.sin(this.clock*6))
   }else if(s===a&&a.x< -14&&this.lock<=0){
    this.shoot(-1,cpu.error*Math.sin(this.clock*3.7))
   }
   return
  }
  const prev=p.x,prevZ=p.z
  p.x+=p.vx*dt;p.z+=p.vz*dt
  p.vx*=Math.exp(-dt*.28);p.vz*=Math.exp(-dt*.28)
  for(const side of [-1,1]){
   if(prev*side<26&&p.x*side>=26){
    const crossZ=prevZ+(p.z-prevZ)*(side*26-prev)/(p.x-prev)
    if(Math.abs(crossZ)>=.93)continue
    if(side===1&&this.shield!==null){
     const field=this.shield>0
     if(field||Math.abs(crossZ-this.goalieZ)<.29){
      if(field&&this.lastShooter===1)this.shield--
      this.notice=field?(this.shield?'Field hit!':'Field down! Rookie in goal'):'Saved!'
      this.feedback=1.1
      this.lastShooter=0
      p.x=25.86;p.z=crossZ
      p.vx=-Math.max(9,Math.abs(p.vx)*.6)
      p.vz=crossZ>0?4:-4
      this.lock=.14
      return
     }
    }
    this.scorer=side===1?0:1
    this.status=++this.score[this.scorer]===3?'over':'goal'
    this.delay=1.5
    return
   }
  }
  contain(p,.22,.84)
  // Slow misses behind the net must return within reach of a stick.
  if(Math.abs(p.x)>25.5&&Math.abs(p.vx)<4)p.vx=-Math.sign(p.x)*4
 }
}
