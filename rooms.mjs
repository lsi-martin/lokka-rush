import {inMap} from './bounds.mjs'
import {WebSocketServer} from 'ws'
import {randomInt} from 'node:crypto'
import {networkInterfaces} from 'node:os'

const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ'
function joinCode(rooms){
 let code
 do{
  code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
 }while(rooms.has(code))
 return code
}

function hostAddresses(address){
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(address))return [address]
 const interfaces=Object.values(networkInterfaces()).flat()
 return [...new Set(interfaces.filter(n=>!n.internal&&n.family==='IPv4').map(n=>n.address))]
}

// Resolve at request time so a network change only needs a page refresh.
export function withHostAddresses(html,address='127.0.0.1'){
 const ips=hostAddresses(address).join('  •  ')
 return html.replace('<head>','<head><meta name="race-ips" content="'+ips+'">')
}

export function attachRooms(server,lan=false){
 const rooms=new Map()
 const sockets=new WebSocketServer({noServer:true,maxPayload:512})
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!='/race')return
  if(req.headers.origin!=='http://'+req.headers.host)return socket.destroy()
  sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws,req))
 })
 const heartbeat=setInterval(()=>{
  for(const ws of sockets.clients){
   if(ws.stale)ws.terminate()
   else{ws.stale=true;ws.ping()}
  }
 },10000)
 heartbeat.unref()
 server.on('close',()=>clearInterval(heartbeat))
 sockets.on('connection',(ws,req)=>{
  let room,seat
  ws.on('pong',()=>ws.stale=false)
  const send=(peer,data)=>{if(peer?.readyState===1)peer.send(JSON.stringify(data))}
  ws.on('message',buf=>{
   let m
   try{m=JSON.parse(buf)}catch{return ws.close()}
   if(!room){
    if(m?.type==='join'&&typeof m.id==='string')m.id=m.id.trim().toUpperCase()
    if(m?.type==='host'){
     const id=joinCode(rooms)
     room={id,players:[ws],round:0};seat=0;rooms.set(id,room)
     const hosts=new Set(lan?hostAddresses(req.socket.localAddress).map(ip=>ip+':'+server.address().port):[])
     hosts.add(req.headers.host)
     send(ws,{type:'invite',id,links:Array.from(hosts,h=>'http://'+h+'/#join='+id)})
    }else if(m?.type==='join'&&rooms.has(m.id)&&rooms.get(m.id).players.length===1){
     room=rooms.get(m.id);seat=1;room.players.push(ws)
     room.players.forEach((p,i)=>send(p,{type:'paired',seat:i}))
    }else ws.close(4001,'Race unavailable or full')
    return
   }
   if(room.players.length!==2)return
   if(m?.type==='start'&&seat===0&&(!room.round||room.times.every(t=>t!==null))){
    room.round++;room.start=Date.now()+3000;room.times=[null,null]
    room.players.forEach(p=>send(p,{type:'start',round:room.round}))
   }else if(m?.type==='move'&&room.round&&m.round===room.round&&room.times[seat]===null){
    const {x,z,yaw,index}=m
    if(![x,z,yaw].every(Number.isFinite)||!inMap(x,z)||!Number.isInteger(index)||index<0||index>10)return
    const car=m.parked
    if(car&&(![car.x,car.z,car.yaw].every(Number.isFinite)||!inMap(car.x,car.z)||index===10))return
    const parked=car?{x:car.x,z:car.z,yaw:car.yaw}:null
    send(room.players[1-seat],{type:'move',x,z,yaw,index,parked,crawl:!!parked&&m.crawl===true,dabTime:parked&&Number.isFinite(m.dabTime)?Math.max(0,Math.min(1.45,m.dabTime)):0,altitude:Number.isFinite(m.altitude)?Math.max(0,Math.min(48,m.altitude)):0,inside:!!parked&&m.inside===true})
    if(index===10&&Date.now()>=room.start){
     room.times[seat]=(Date.now()-room.start)/1000
     room.players.forEach(p=>send(p,{type:'results',times:room.times}))
    }
   }
  })
  ws.on('close',()=>{
   if(!room)return
   if(rooms.get(room.id)===room)rooms.delete(room.id)
   for(const p of room.players)if(p!==ws)p.close(4002,'Other driver left')
  })
 })
}
