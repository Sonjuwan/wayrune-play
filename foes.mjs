import {pilots} from './adversaries.mjs'
import {foeClass,isFoe,kinds} from './power-hooks.mjs'
function opponent(id){
 const p=pilots.find(x=>x.id===id)
 if(!p)throw Error('전투 상대를 확인하세요.')
 return p
}
function definition(p,c){
 const base={id:c.id,name:c.name,cost:c.cost,class:foeClass(p.id),rarity:'basic',
  collectible:false,kind:c.kind,description:c.text}
 if(c.kind==='spell')return {...base,targetRule:'enemyMinion',effects:[{kind:'damage',target:'chosen',amount:c.damageOne}]}
 Object.assign(base,{attack:c.attack,health:c.health,tribe:c.machine?'mech':c.beast?'beast':'none',keywords:c.keywords??[]})
 if(c.summon)base.battlecry=[{kind:'summon',cardId:c.summon,count:1}]
 if(c.draw)base.battlecry=[{kind:'draw',amount:c.draw}]
 if(c.damageOne||c.freezeOne){
  base.targetRule='enemyMinion'
  base.battlecry=[c.freezeOne?{kind:'freeze',target:'chosen'}:{kind:'damage',target:'chosen',amount:c.damageOne}]
 }
 if(c.damageAllEnemies)base.battlecry=[{kind:'damage',target:'enemyMinions',amount:c.damageAllEnemies}]
 if(c.buffOthersAttack)base.battlecry=[{kind:'buff',target:'otherFriendlyMinions',attack:c.buffOthersAttack,health:0}]
 if(c.deathFace)base.deathrattle=[{kind:'damage',target:'enemyHero',amount:c.deathFace}]
 if(c.deathDraw)base.deathrattle=[{kind:'draw',amount:c.deathDraw}]
 if(c.deathDamageAllEnemies)base.deathrattle=[{kind:'damage',target:'enemyMinions',amount:c.deathDamageAllEnemies}]
 if(c.gainOnHeal)base.triggers=[{event:'selfHealed',effects:[{kind:'buff',target:'self',attack:c.gainOnHeal,health:0}]}]
 if(c.spawn)base.deathrattle=[{kind:'summon',cardId:c.spawn,count:1}]
 if(c.hurtGain)base.triggers=[{event:'selfDamaged',survived:true,effects:[{kind:'buff',target:'self',attack:c.hurtGain,health:0}]}]
 return base
}
export const enemyCards=pilots.flatMap(p=>[...p.cards,...p.tokens].map(c=>definition(p,c)))
const deckFor=foe=>foe.cards.flatMap(c=>Array(c.copies).fill(c.id))
export function createBattle(createGame,catalog,player,foe,pool,options){
 const enemy={heroClass:foeClass(foe.id),cards:deckFor(foe)}
 const seats=[{generationPool:pool},{generationPool:[],startingHealth:foe.hp,
  skipOpeningCoin:true,disableHeroPower:true,exclusiveDeckIds:foe.cards.map(c=>c.id)}]
 const s=createGame(catalog,[player,enemy],{...options,firstPlayer:0,seats})
 const id=foe.id
 s.pilot={id,turn:0,phase:1,pending:null,events:[],...(id==='07'?{embers:0}:{})}
 s.players[1].customPower={name:foe.power.name,description:foe.power.text,cost:0,effects:[]}
 return s
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
// The most recent unresolved warning fixes the value even across a phase change.
// Removal, transformation and bounce can all leave a valid mark off the board.
function validTimeline(s,foe,catalog){
 const p=s.pilot,kind=kinds[p.id]
 if(!Number.isInteger(s.turn)||s.turn<0||p.turn!==Math.floor(s.turn/2)||!Array.isArray(p.events))return false
 let pending=null,phase=1,last=0,embers=0,emberTurn,plateTurn
 for(const e of p.events){
  if(!Number.isInteger(e.at)||e.at<last||e.at>s.turn||e.turn!==Math.floor(e.at/2)||
   !Array.isArray(e.targets)||!e.targets.every(t=>typeof t==='string')||new Set(e.targets).size!==e.targets.length)return false
  last=e.at
  if(e.type==='phase'){
   if(kind!=='wave'||phase!==1||e.kind!=='phase'||e.amount!==3||e.targets.length)return false
   phase=2
   continue
  }
  if(e.kind!==kind||!['warn','fire','miss','bank'].includes(e.type))return false
  if(e.type==='bank'){
   if(kind!=='ember'||emberTurn===e.at||e.amount!==1||e.targets.length!==1||e.due!==undefined)return false
   emberTurn=e.at
   // Any deaths caused by these summons belong to the newly opened turn.
   if(e.at>=2*p.turn)embers++
   continue
  }
  if(kind==='plate'){
   if(e.type!=='fire'||e.at%2||plateTurn===e.at||e.amount!==1||e.targets.length!==1||e.due!==undefined)return false
   plateTurn=e.at
  }
  if(e.type==='warn'){
   const count={seed:1,pair:2,wave:0,harpoon:1,chime:1,charge:0}[kind]
   const amount={seed:1,pair:2,wave:phase,harpoon:3,chime:2,charge:2}[kind]
   if(pending||e.targets.length!==count||e.due!==e.turn+1||e.amount!==amount||
     e.at!==2*e.turn||e.turn<1||(['wave','charge'].includes(kind)&&e.due%3)||
     (kind==='harpoon'&&e.turn%2)||(kind==='chime'&&e.turn%3))return false
   pending=e
  }else if(e.due!==undefined){
   if(!pending||e.turn!==pending.due||e.due!==e.turn||e.at!==e.turn*2||
    (e.amount!==pending.amount&&!(kind==='chime'&&e.amount===4)))return false
   if(kind==='wave'?e.type!=='fire'||e.targets.length>14:kind!=='charge'&&!same(e.targets,pending.targets))return false
   pending=null
  }
 }
 if(p.phase!==phase||p.emberTurn!==emberTurn||p.embers!==(kind==='ember'?embers:undefined))return false
 if(p.plateTurn!==undefined&&(kind!=='plate'||!Number.isInteger(p.plateTurn)||p.plateTurn%2||
  p.plateTurn<2||p.plateTurn>s.turn))return false
 if(plateTurn!==undefined&&!(p.plateTurn>=plateTurn))return false
 const w=p.pending
 if(!pending)return w===null
 return w?.kind===kind&&w.due===pending.due&&w.due===p.turn+1&&w.amount===pending.amount&&
  same(w.targets,pending.targets)&&Array.isArray(w.marks)&&w.marks.length===w.targets.length&&
  w.marks.every((m,i)=>m.instanceId===w.targets[i]&&Number.isInteger(m.enteredOrder)&&
   m.enteredOrder>0&&m.enteredOrder<s.nextEntryOrder&&
   (['harpoon','chime'].includes(kind)?m.player===0&&catalog[m.cardId]?.kind==='minion'&&
    (!isFoe(catalog[m.cardId].class)||foeClass(p.id)===catalog[m.cardId].class):m.player===1&&
    foe.cards.some(c=>c.id===m.cardId&&(kind==='seed'?c.seedling:c.beast))))
}
export function validateBattle(r,catalog,pool){
 const {s}=r,p=s?.pilot
 const invalid=()=>{throw Error('독립 적 전투의 저장 내용을 확인하세요.')}
 if(!p||r.id!==p.id||r.page!=='battle'||s.intent!=null||s.encounterEdition!==undefined||
  !['mulligan','playing','finished'].includes(s.phase)||!Array.isArray(s.players)||s.players.length!==2)invalid()
 const foe=opponent(p.id),[a,b]=s.players,power=b.customPower
 if(a.heroClass!==r.hero||b.heroClass!==foeClass(p.id)||
  b.heroPowerDisabled!==true||power?.name!==foe.power.name||power.description!==foe.power.text||
  power.cost!==0||!same(power.effects,[])||!same(b.generationPool,[])||!same(a.generationPool,pool))invalid()
 // Before the first player acts the enemy still has exactly its printed deck.
 // Later, bounce, transformations and created cards can legitimately change it.
 if(s.phase==='mulligan'&&(s.turn!==0||b.health!==foe.hp||
  !same([...b.hand,...b.deck].map(c=>c.cardId).sort(),deckFor(foe).sort())))invalid()
 // Direct copies of the current enemy's cards are legal on either side.
 function check(key){
  if(!Object.hasOwn(catalog,key)||(isFoe(catalog[key].class)&&catalog[key].class!==b.heroClass))invalid()
 }
 for(const x of s.players){
  for(const c of [...x.hand,...x.deck,...x.board,...x.secrets])check(c.cardId)
  if(x.weapon?.cardId)check(x.weapon.cardId)
  for(const k of [...x.friendlyDeathCards??[],...x.resolvedSpellIds??[],...x.nextTurnCards??[]])check(k)
 }
 for(const c of s.pendingChoice?.cards??[])check(c.cardId)
 if(s.pendingChoice?.resolvedSpellId)check(s.pendingChoice.resolvedSpellId)
 if(!validTimeline(s,foe,catalog))invalid()
}
