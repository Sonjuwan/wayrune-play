import {collection,stage,enemies} from './stage-release-cards.mjs'
import {economy,releasePolicy as limits} from './release-policy.mjs'
import {marketOffers,validReceipts,itemQuote,buyItem} from './stage-market.mjs'
import {supplyAt,supplyDelta,validSupplyChange} from './base-supply.mjs'
import {purchased,removedSlots,validFirstRefund} from './stage-item-state.mjs'
import {forgeResults} from './base-forge.mjs'
import {byId,random} from './base-offers.mjs'
import {regionChart,topologyKey} from './base-route-map.mjs'
import {generateStage} from './stage-map.mjs'
import {branchingStage,openingRoads} from './branching-stage.mjs'
export {regionChart}

export {economy}
const combat=id=>enemies.find(e=>e.id===id)
const number=n=>String(n).padStart(2,'0')
const regionOf=step=>Math.ceil(step/4)

// Three region charts share the same battle schedule. The fork positions and
// bridges are rolled independently of combat and card-reward random streams.
function classicChart(seed,region){
 const base=(region-1)*4,rand=random((seed^Math.imul(region,0x9e3779b1))>>>0)
 const battle=(i,elite=false)=>({id:number(base+i)+(elite?'E':''),type:'battle'})
 const supply=i=>({id:'supply-'+(base+i),type:'supply'})
 const earlyMarket=region!==1&&(region+(seed>>>0))%2===0
 const shop={id:'shop-'+(base+(earlyMarket?2:3)),type:'shop'}
 const first=battle(1),early=supply(2),reserve=supply(3),third=battle(3),boss=battle(4)
 const [trade,field]=rand()<.5?[battle(2),battle(2,true)]:[battle(2,true),battle(2)]
 const left=rand()<.5?0:1,right=1-left
 // Taking the early supply fork commits to the field road. Only the trade
 // road connects to the merchant. Its other exit rejoins the supply road.
 const rows=earlyMarket?[[first],[early,shop],[field,trade],[reserve],[third],[boss]]:
  [[first],[early],[field,trade],[reserve,shop],[third],[boss]]
 const lane=new Map([[first,.5],[early,left],[field,left],[trade,right],[reserve,left],[shop,right],[third,.5],[boss,.5]])
 const exits=new Map([[first,earlyMarket?[early,shop]:[early,trade]],[early,[field]],
  [field,[reserve]],[trade,earlyMarket?[third]:[reserve,shop]],
  [reserve,[third]],[shop,earlyMarket?[trade,field]:[third]],[third,[boss]],[boss,[]]])
 rows.forEach((row,rank)=>row.forEach(node=>{
  node.rank=rank;node.lane=lane.get(node);node.next=exits.get(node).map(n=>n.id)
 }))
 return rows.flat()
}
const chartIn=(r,region)=>region<r.mapFrom?classicChart(r.seed,region):regionChart(r.seed,region)
const stageCache=new Map()
function stageChart(seed,edition){
 const key=seed+'/'+(edition??1)
 if(stageCache.has(key))return stageCache.get(key)
 const broad=edition===2
 const nodes=broad?branchingStage(seed,random):generateStage(seed,random)
 const origins=broad?openingRoads(nodes):null
 const widths=new Map()
 for(const node of nodes)widths.set(node.depth,node.lane+1)
 const chart=nodes.map(node=>{
  const width=widths.get(node.depth)
  const room={id:node.id,type:node.foe?'battle':node.kind,rank:node.depth-1,
   lane:width===1?.5:node.lane/(width-1),next:node.next}
  if(broad){
   room.lane=node.position
   room.origin=origins.get(node.id)
   if(node.bend)room.via={[node.next[0]]:node.bend}
  }
  if(node.foe)room.encounter=node.foe
  return room
 })
 // Draw shortcuts outside the skipped row, including single-lane endpoints.
 const rooms=new Map(chart.map(n=>[n.id,n]))
 for(const node of chart)for(const id of node.next){
  const dest=rooms.get(id)
  if(!broad&&dest.rank===node.rank+2){
   const side=(node.lane===.5?dest.lane:node.lane)<.5?-.18:1.18
   ;(node.via??={})[id]={rank:node.rank+1,lane:side}
  }
 }
 if(stageCache.size>=8)stageCache.delete(stageCache.keys().next().value)
 stageCache.set(key,chart)
 return chart
}
export const chartFor=r=>r.stageMap===1?stageChart(r.seed,r.roadEdition):chartIn(r,regionOf(r.step))
export function stageSeed(seed,previous){
 if(previous?.roadEdition!==2)return seed
 const signature=chart=>chart.map(n=>n.next.join(',')).join('|')
 const last=signature(stageChart(previous.seed,2))
 while(signature(stageChart(seed,2))===last)seed=(seed+0x9e3779b9)>>>0
 return seed
}
export function newAdventureSeed(seed,previous){
 if(!previous)return seed
 const last=topologyKey(chartIn(previous,1))
 while(topologyKey(regionChart(seed,1))===last)seed=(seed+0x9e3779b9)>>>0
 return seed
}
export function reachable(r,chart=chartFor(r)){
 if(r.page!=='map')return []
 const last=chart.find(n=>n.id===r.trail.at(-1))
 if(r.retry)return [last?.id??r.id]
 if(last)return last.next
 if(r.stageMap===1)return [chart[0].id]
 // A v0.19 save already at its next encounter can start at that encounter.
 return chart.filter(n=>n.type==='battle'&&parseInt(n.id)===r.step).map(n=>n.id)
}
export function restoreJourney(r){
 if(!Object.hasOwn(r,'gold')){
  r.gold=economy.start+r.log.reduce((sum,x)=>sum+(x.winner===0?(economy.victory[combat(x.id)?.type]??0):0),0)
 }
 if(!Object.hasOwn(r,'trail')){
  r.trail=r.id&&(['battle','loot','camp','won','lost'].includes(r.page)||r.retry)?[r.id]:[]
 }
 if(!Object.hasOwn(r,'mapFrom')){
  const region=regionOf(r.step)
  const atEntrance=r.page==='map'&&!r.retry&&(r.step-1)%4===0&&!r.trail.some(id=>classicChart(r.seed,region).some(n=>n.id===id))
  r.mapFrom=region+Number(!atEntrance)
 }
 return r
}
// Legacy callers and automated players keep the gold route. The event
// dialog passes an explicit choice only after the player confirms.
export function visitStop(r,id,choice){
 if(r.items?.pending||r.items?.evolve)throw Error('유물·포션 선택을 먼저 완료하세요.')
 const chart=chartFor(r),node=chart.find(n=>n.id===id)
 if(!node||node.type==='battle'||!reachable(r,chart).includes(id))throw Error('이어진 길을 선택하세요.')
 if(choice!==undefined&&(node.type!=='supply'||r.supplyEdition!==1))throw Error('이곳에는 보급소 사건이 없어요.')
 if(node.type==='shop'){
  const rand=random((r.seed^Math.imul((r.stageMap===1?node.rank+1:parseInt(id.split('-')[1])),0x85ebca6b))>>>0)
  const stock=economy.prices.map((_,i)=>{
   const pool=collection.stock(r.hero,i+1)
   return pool[Math.floor(rand()*pool.length)].id
  })
  r.shop={stock,sold:[],removed:false};r.page='shop'
 }else if(node.type==='camp')r.page='camp'
 else if(r.supplyEdition===1){
  const x=supplyDelta(r,supplyAt(r,chart,id),choice===undefined?{kind:'gold'}:choice)
  r.trail.push(id)
  if(!x)r.gold+=economy.supply
  else{
   recordChoice(r,x.added,x.removed)
   if(x.removed.length){
    removedSlots(r,[choice.index])
    r.deck.splice(choice.index,1)
   }
   r.deck.push(...x.added)
   r.protect+=x.added.length
  }
  return
 }else r.gold+=economy.supply
 r.trail.push(id)
}
function currentOffers(r){
 if(r.page!=='shop'||!r.shop||!r.items||r.marketEdition!==1)return []
 const room=chartFor(r).find(n=>n.id===r.trail.at(-1))
 return marketOffers(r,room)
}
export function marketQuotes(r){
 const offers=currentOffers(r)
 return offers.map((_,i)=>itemQuote(r,offers,i))
}
export function buyGoods(r,index,slot){
 return buyItem(r,currentOffers(r),index,slot)
}
export function buyCard(r,id){
 if(r.page!=='shop')throw Error('상점에서 구입할 수 있어요.')
 const index=r.shop.stock.indexOf(id),price=economy.prices[index]
 if(index<0||r.shop.sold.includes(id))throw Error('구입할 수 없는 카드예요.')
 if(r.gold<price||r.deck.length>=limits.maxDeck)throw Error('골드 또는 덱 빈자리를 확인하세요.')
 const refund=purchased(r,price)??0
 recordChoice(r,[id],[],price-refund)
 r.gold-=price;r.deck.push(id);r.shop.sold.push(id);r.protect=0
}
export function removeAtShop(r,index){
 if(r.page!=='shop'||r.shop.removed||r.gold<economy.remove||r.deck.length<=limits.minDeck||
    !Number.isInteger(index)||index<0||index>=r.deck.length)throw Error('이 카드를 제거할 수 없어요.')
 recordChoice(r,[],[r.deck[index]],economy.remove)
 removedSlots(r,[index])
 if(r.supplyEdition===1&&index>=r.deck.length-r.protect)r.protect--
 r.gold-=economy.remove;r.deck.splice(index,1);r.shop.removed=true
}
export function leaveShop(r){
 if(r.page!=='shop')return
 delete r.shop;r.page='map'
}
export function validJourney(r){
 if(!Number.isSafeInteger(r.gold)||r.gold<0||!Array.isArray(r.trail)||r.trail.length>21)return false
 if(!Number.isInteger(r.step)||r.step<1||r.step>12)return false
 if(!Number.isInteger(r.mapFrom)||r.mapFrom<1||r.mapFrom>4)return false
 if(r.stageMap!=null&&r.stageMap!==1)return false
 if(r.roadEdition!=null&&(r.stageMap!==1||r.roadEdition!==2))return false
 const staged=r.stageMap===1
 const atlas=staged?chartFor(r):[1,2,3].flatMap(i=>chartIn(r,i))
 const rooms=new Map(atlas.map(n=>[n.id,n]))
 if(new Set(r.trail).size!==r.trail.length||r.trail.some(id=>!rooms.has(id)))return false
 if(stage){
  if(!staged||r.roadEdition!==2||r.encounterEdition!==2)return false
 }else if(r.encounterEdition!==undefined&&(!staged||r.encounterEdition!==1))return false
 if(r.supplyEdition!==undefined&&(!staged||r.supplyEdition!==1))return false
 if(r.marketEdition!==undefined&&(!staged||r.marketEdition!==1))return false
 if(!validChanges(r,rooms)||!validReceipts(r,rooms,marketOffers))return false
 if(r.purchases&&goldLedger(r,rooms).balance!==r.gold)return false
 // A card added between fights extends the protected suffix. Only
 // transactions from this run can justify more than a reward pack.
 if(r.protect>3){
  let extra=0
  for(let i=r.trail.length-1;i>=0;i--){
   const room=rooms.get(r.trail[i])
   // Walking into camp does not release the cards. Finishing the service does.
   if(room.type==='battle'||(room.type==='camp'&&(i!==r.trail.length-1||r.page!=='camp')))break
   const gained=r.deckChanges?.some(x=>x.visit===i+1&&x.added.length)
   if(room.type==='shop'&&gained)break
   if(room.type==='supply'&&gained)extra++
  }
  if(r.supplyEdition!==1||r.protect>3+extra||r.protect>=r.deck.length)return false
 }
 for(let i=1;i<r.trail.length;i++){
  const previous=rooms.get(r.trail[i-1]),next=r.trail[i]
  const regionExit=!staged&&previous.type==='battle'&&Number(previous.id)%4===0&&number(Number(previous.id)+1)===next
  if(!previous.next.includes(next)&&!regionExit)return false
 }
 if(staged){
  if(!Number.isFinite(r.playMs)||r.playMs<0||!Number.isInteger(r.seed))return false
  if(r.trail.length&&r.trail[0]!==atlas[0].id)return false
  const last=rooms.get(r.trail.at(-1))
  const fights=r.trail.filter(id=>rooms.get(id).type==='battle')
  const between=['map','camp','shop'].includes(r.page)&&!r.retry
  if(r.step!==fights.length+Number(between))return false
  if(!between&&(last?.type!=='battle'||last.encounter!==r.id))return false
  if(r.page==='camp'&&last?.type!=='camp')return false
  if(r.page==='won'&&last?.id!==atlas.at(-1).id)return false
 }
 if(r.page!=='shop')return r.shop==null
 const s=r.shop,last=chartFor(r).find(n=>n.id===r.trail.at(-1))
 return last?.type==='shop'&&(staged||last.id==='shop-'+r.step)&&s&&Array.isArray(s.stock)&&s.stock.length===3&&
  s.stock.every((id,i)=>byId.get(id)?.tier===i+1&&[r.hero,'neutral'].includes(byId.get(id).hero))&&
  Array.isArray(s.sold)&&new Set(s.sold).size===s.sold.length&&s.sold.every(id=>s.stock.includes(id))&&typeof s.removed==='boolean'
}

// Replay actual gold movements, including bonus gold and net card receipts.
// Supply choices that changed the deck replaced that visit's gold award.
export function goldLedger(r,rooms=new Map(chartFor(r).map(n=>[n.id,n]))){
 const changes=r.deckChanges??[],visits=new Set(changes.map(x=>x.visit))
 const battle=r.log.reduce((n,x)=>n+(x.winner===0?(x.gold??economy.victory[combat(x.id).type]):0),0)
 const supply=r.trail.filter((id,i)=>rooms.get(id)?.type==='supply'&&!visits.has(i+1)).length*economy.supply
 const services=changes.reduce((n,x)=>n+x.spent,0)
 const goods=(r.purchases??[]).reduce((n,x)=>n+x.spent,0)
 const spent=services+goods
 return {battle,supply,services,goods,spent,balance:economy.start+battle+supply-spent}
}

// Optional, per-run history. Old saves do not contain earlier deck decisions.
export function recordChoice(r,added,removed,spent=0){
 if(r.stageMap!==1||!r.trail.length)return
 const changes=r.deckChanges??=[]
 changes.push({visit:r.trail.length,added:[...added],removed:[...removed],spent})
}
function validChanges(r,rooms){
 if(r.deckChanges===undefined)return true
 if(r.stageMap!==1||!Array.isArray(r.deckChanges)||r.deckChanges.length>r.trail.length*4)return false
 const cards=list=>Array.isArray(list)&&list.length<=3&&list.every(id=>byId.has(id))
 let last=0,count=0,forged=false,cardBought=false
 for(const x of r.deckChanges){
  if(!x||!Number.isInteger(x.visit)||x.visit<1||x.visit<last||x.visit>r.trail.length||
     !cards(x.added)||!cards(x.removed))return false
  count=x.visit===last?count+1:1
  last=x.visit
  const room=rooms.get(r.trail[last-1]),a=x.added.length,b=x.removed.length
  if(room.type==='shop'){
   if(count>4||a+b!==1||!Number.isInteger(x.spent))return false
   const price=b?economy.remove:economy.prices[byId.get(x.added[0]).tier-1]
   if(x.spent!==price&&(b||cardBought||!validFirstRefund(r,price-x.spent)))return false
   if(a)cardBought=true
  }else if(count>1||x.spent!==0)return false
  else if(room.type==='camp'){
   if(a===1&&b===2){
    if(forged||(r.page==='camp'&&x.visit===r.trail.length)||!forgeResults(r.hero,r.seed,x.visit,x.removed).some(c=>c.id===x.added[0]))return false
    forged=true
   }else if(!(a===1&&b===1||!a&&b===2))return false
  }
  else if(room.type==='supply'){
   if(!validSupplyChange(r,supplyAt(r,chartFor(r),room.id),x))return false
  }
  else if(room.type!=='battle'||!(a===3||!a&&!b))return false
 }
 return true
}
