import {attachRooms,withHostAddresses} from './rooms.mjs'
export default {build:{target:'es2022'},plugins:[{
 name:'race-rooms',
 configureServer({httpServer}){attachRooms(httpServer)},
 transformIndexHtml(html,ctx){
  if(!ctx.server)return html
  return withHostAddresses(html)
 }
}]}
