// All powers are independent of the player's collection and the acting policy.
import {pilots} from './adversaries.mjs'
const tags=new Map(pilots.flatMap(p=>[...p.cards,...p.tokens].map(c=>[c.id,c])))
const powers=Object.fromEntries(pilots.map(p=>[p.id,p.power]))
export const foeClass=id=>'foe_'+id.toLowerCase()
export const isFoe=key=>pilots.some(p=>foeClass(p.id)===key)
export const kinds={'01':'seed','02':'hound','02E':'pair','03':'plate','04':'wave','05':'crate',
 '06':'harpoon','06E':'chime','07':'ember','09':'herb','10':'charge','10E':'banner','11':'branch'}
const tag=m=>tags.get(m.cardId)
const unit=(minion,player=1)=>({kind:'minion',player,minion})
const oldest=(a,b)=>a.enteredOrder-b.enteredOrder
const living=(s,i=1)=>s.players[i].board.filter(m=>m.health>0)
const injured=(s,id)=>living(s,id).filter(m=>m.health<m.maxHealth)
 .sort((a,b)=>(b.maxHealth-b.health)-(a.maxHealth-a.health)||oldest(a,b))[0]
const ids=units=>units.map(m=>m.instanceId)
export function targets(s){
 const id=s.pilot?.id
 if(id==='06')return living(s,0).slice(0,1)
 if(id==='06E')return living(s,0).sort((a,b)=>b.attack-a.attack).slice(0,1)
 if(id!=='01'&&id!=='02E')return []
 const eligible=living(s).filter(m=>id==='01'?tag(m)?.seedling&&!m.sprouted:tag(m)?.beast).sort(oldest)
 const n=id==='01'?1:2
 return eligible.length<n?[]:eligible.slice(0,n)
}
function record(s,type,{targets=[],amount,due,kind=kinds[s.pilot.id]}){
 const p=s.pilot
 p.events.push({type,kind,targets,amount,turn:p.turn,at:s.turn,...(due?{due}:{})})
}
export function phaseChange(s){
 const p=s.pilot,foe=s.players[1]
 if(p.id==='04'&&p.phase===1&&s.phase==='playing'&&foe.health>0&&foe.health<=14){
  p.phase=2
  foe.armor+=3
  record(s,'phase',{kind:'phase',amount:3})
 }
}
export function announce(s){
 const p=s.pilot,due=p.turn+1,kind=kinds[p.id]
 phaseChange(s)
 const amount={seed:1,pair:2,wave:p.phase,harpoon:3,chime:2,charge:2}[kind]
 if(!amount||(['wave','charge'].includes(kind)&&due%3)||(kind==='harpoon'&&p.turn%2)||(kind==='chime'&&p.turn%3))return
 const units=targets(s),player=['harpoon','chime'].includes(kind)?0:1
 if(!units.length&&!['wave','charge'].includes(kind)){
  if(!player)record(s,'miss',{amount})
  return
 }
 const marks=units.map(({instanceId,cardId,enteredOrder})=>({instanceId,cardId,enteredOrder,player}))
 p.pending={kind,targets:ids(units),marks,amount,due}
 record(s,'warn',p.pending)
}
function boost(s,list,amount,due){
 for(const m of list){
  m.attack+=amount
  m.temporaryAttack=(m.temporaryAttack??0)+amount
 }
 record(s,list.length?'fire':'miss',{amount,targets:ids(list),due})
}
function spawn(s,ops,n){
 const units=[]
 for(let i=0;i<n;i++){
  const m=ops.summon(1,powers[s.pilot.id].summon)
  if(m)units.push(m)
 }
 record(s,units.length?'fire':'miss',{amount:units.length,targets:ids(units)})
}
export function onDeath(s,m,ops){
 const p=s.pilot
 if(p.id==='07'&&p.emberTurn!==s.turn){
  p.emberTurn=s.turn
  p.embers++
  record(s,'bank',{targets:[m.instanceId],amount:1})
 }
 if(p.id==='11'&&tag(m)?.largeTree)spawn(s,ops,2)
}
export function onPlay(s,id,m){
 const p=s.pilot
 if(id!==1||p.id!=='03'||!tag(m)?.machine||p.plateTurn===s.turn)return
 p.plateTurn=s.turn
 if(m.keywords.includes('divineShield'))return
 m.keywords.push('divineShield')
 record(s,'fire',{targets:[m.instanceId],amount:1})
}
function heal(s,id,amount,resolve,power){
 const m=injured(s,id)
 if(!m)return
 const ops=resolve(s)
 if(power)record(s,'fire',{targets:[m.instanceId],amount:Math.min(amount,m.maxHealth-m.health)})
 ops.heal(unit(m,id),amount,id)
 ops.settle()
}
export function repair(s,id,m,resolve){
 const n=tag(m)?.healMost
 if(n)heal(s,id,n,resolve,false)
}
export function openTurn(s,resolve,effects){
 const p=s.pilot
 p.turn++
 const board=living(s)
 switch(p.id){
  case '02':{
   const dogs=board.filter(m=>tag(m)?.hound)
   if(dogs.length>=2)boost(s,dogs,1)
   return
  }
  case '05':{
   const m=board.filter(m=>tag(m)?.crate).sort(oldest)[0]
   if(m){
    effects(s,[{kind:'transform',target:'chosen',cardId:powers[p.id].transform}],{owner:1,chosen:unit(m)})
    record(s,'fire',{amount:1,targets:[m.instanceId]})
   }
   return
  }
  case '07':{
   const n=p.embers
   p.embers=0
   if(n){
    const ops=resolve(s)
    spawn(s,ops,n)
    ops.settle()
   }
   return
  }
  case '09':return heal(s,1,3,resolve,true)
  case '10E':{
   const list=board.filter(m=>tag(m)?.cavalry)
   if(list.length&&board.some(m=>tag(m)?.banner))boost(s,list,2)
   return
  }
 }
 const promise=p.pending
 if(!promise)return
 p.pending=null
 const {kind,amount,marks,due}=promise
 if(kind==='charge')return boost(s,board.filter(m=>tag(m)?.cavalry),amount,due)
 if(kind==='wave'){
  const ops=resolve(s)
  const victims=s.players.flatMap((owner,player)=>living(s,player).map(m=>unit(m,player)))
  record(s,'fire',{...promise,targets:victims.map(c=>c.minion.instanceId)})
  for(const target of victims)ops.damage(target,amount)
  ops.settle()
  return
 }
 const list=marks.map(t=>s.players[t.player].board.find(m=>m.health>0&&m.instanceId===t.instanceId&&
  m.enteredOrder===t.enteredOrder&&m.cardId===t.cardId))
 if(!list.every(Boolean)){record(s,'miss',promise);return}
 if(kind==='pair')return boost(s,list,amount,due)
 const m=list[0]
 if(kind==='seed'){
  m.attack+=amount
  m.health+=amount
  m.maxHealth+=amount
  m.sprouted=true
  record(s,'fire',promise)
  return
 }
 const ops=resolve(s),n=kind==='chime'&&m.health<m.maxHealth?4:amount
 record(s,'fire',{...promise,amount:n})
 ops.damage(unit(m,0),n)
 ops.settle()
}
