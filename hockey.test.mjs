import test from 'node:test'
import assert from 'node:assert/strict'
import {HockeyMatch,levels} from './hockey-sim.mjs'

const dt=1/60
test('skating around the defender and shooting wins three faceoffs',()=>{
 const game=new HockeyMatch()
 for(let i=0;i<1800&&game.status!=='over';i++){
  const dodge=game.clock<.6
  game.step(dt,dodge?0:1,dodge?1:0,game.owner===game.home&&game.home.x>=9)
 }
 assert.equal(game.status,'over')
 assert.deepEqual(game.score,[3,0])
 game.step(dt,1,0,true)
 assert.deepEqual(game.score,[3,0])
 assert.deepEqual(new HockeyMatch().score,[0,0])
})

test('faceoffs wait for input and CPU punishes undefended shots',()=>{
 const game=new HockeyMatch()
 for(let i=0;i<180;i++)game.step(dt,0,0,false)
 assert.equal(game.status,'ready')
 for(let i=0;i<7200&&game.status!=='over';i++)game.step(dt,0,0,game.status==='ready')
 assert.deepEqual(game.score,[0,3])
})

test('a steal gives possession and the next press shoots',()=>{
 const g=new HockeyMatch()
 g.away.x=g.home.x+2
 g.take(g.away)
 g.step(dt,0,0,true)
 assert.equal(g.owner,g.home)
 g.step(dt,0,0,true)
 assert.equal(g.owner,null)
 assert.ok(g.puck.vx>0)
})

test('a slow miss behind the net comes back into play',()=>{
 const g=new HockeyMatch()
 g.owner=null
 Object.assign(g.puck,{x:27,z:3,vx:.1})
 for(let i=0;i<60;i++)g.step(dt,1,0,false)
 assert.ok(g.puck.x<25)
 assert.deepEqual(g.score,[0,0])
})

test('each higher difficulty wins an undefended match faster',()=>{
 assert.deepEqual(Object.keys(levels),['Easy','Medium','Hard','Extreme','Death','Hacker'])
 assert.equal(new HockeyMatch().cpu,levels.Medium)
 let previous=Infinity
 for(const name of Object.keys(levels)){
  const game=new HockeyMatch(name)
  for(let i=0;i<120;i++)game.step(dt,0,0,false)
  assert.equal(game.status,'ready')
  let frames=0
  while(frames<7200&&game.status!=='over'){
   game.step(dt,0,0,game.status==='ready')
   frames++
  }
  assert.deepEqual(game.score,[0,3],name)
  assert.ok(frames<previous,name)
  previous=frames
 }
})

function shootAtNet(game,z=0,side=1){
 game.status='play'
 game.puck.x=25.8*side;game.puck.z=z
 game.shoot(side,z)
 game.step(dt,0,0,false)
}
test('Hacker field takes three on-target shots across faceoffs, then a weak goalie takes over',()=>{
 const game=new HockeyMatch('Hacker')
 shootAtNet(game,1.2)
 assert.equal(game.shield,3)
 for(let remaining=2;remaining>=0;remaining--){
  shootAtNet(game)
  assert.equal(game.shield,remaining)
  assert.ok(game.puck.vx<0)
  assert.deepEqual(game.score,[0,0])
  game.faceoff()
 }
 shootAtNet(game)
 assert.equal(game.notice,'Saved!')
 assert.deepEqual(game.score,[0,0])
 shootAtNet(game,.7)
 assert.deepEqual(game.score,[1,0])
 game.faceoff()
 assert.equal(game.shield,0)
 assert.equal(new HockeyMatch('Hacker').shield,3)
})
test('Hacker defence only applies to the CPU net on Hacker',()=>{
 const hacker=new HockeyMatch('Hacker')
 shootAtNet(hacker,0,-1)
 assert.deepEqual(hacker.score,[0,1])
 assert.equal(hacker.shield,3)
 for(const name of Object.keys(levels).filter(n=>n!=='Hacker')){
  const game=new HockeyMatch(name)
  shootAtNet(game)
  assert.deepEqual(game.score,[1,0])
 }
})
