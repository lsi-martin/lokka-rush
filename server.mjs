import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {attachRooms,withHostAddresses} from './rooms.mjs'
const game=readFileSync(new URL('./LokkaRush.html',import.meta.url),'utf8')
const server=createServer((req,res)=>{
 if(req.url!=='/')return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(withHostAddresses(game,req.socket.localAddress))
})
attachRooms(server,true)
server.listen(Number(process.env.PORT)||8080,'0.0.0.0',()=>console.log('Løkka Rush • http://localhost:'+server.address().port))
