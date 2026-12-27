import {book} from './item-book.mjs'
import {enemies} from './stage-release-cards.mjs'
import {newRelicStage,stageBattles,relicProgress,equipRelic,evolveRelic} from './relic-growth.mjs'
import {potionSlots} from './inventory.mjs'

export const info=(id,level=1)=>{
 const x=book[id]
 return x.effect??x.what.replace('#',level===2?x.evolved:x.base)
}
const battles=r=>stageBattles(r.log,enemies)
export const progress=r=>relicProgress(r.items.stage,battles(r))
const ensure=(ok)=>{if(!ok)throw Error('모험의 유물·포션 기록을 확인하세요.')}
const relics=Object.keys(book).filter(x=>x[0]==='R'),potions=Object.keys(book).filter(x=>x[0]==='P')
const count=r=>battles(r).filter(b=>b.type!=='보스'&&b.winner!==null).length
function rolls(r,n){
 const t=r.items
 if([0,2,5,8].includes(n)){
  const ids=offer(relics,t.past,t.last,r.seed,n)
  return {kind:'relic',ids,n}
 }
 if([1,4,7,10].includes(n)){
  return {kind:'potion',ids:offer(potions,[],[],r.seed^0x17362b,n).slice(0,2),n}
 }
 return null
}
export function startItems(r){
 if(r.items||r.stageMap!==1)return r
 r.items={stage:newRelicStage(),vials:potionSlots(),last:[],past:[],pending:null,forge:-1,firstBuy:!!r.deckChanges?.some(h=>h.spent>0&&h.added.length)}
 if(!r.log.length&&!r.trail.length&&r.page==='map')r.items.pending=rolls(r,0)
 return r
}
export function nextItems(r){
 if(!r.items||r.page!=='map'||r.log.at(-1)?.winner==null)return
 const t=r.items,n=count(r)
 t.pending=rolls(r,n)
 t.evolve=progress(r).some(c=>c?.ready)
}
export function upgrade(r,index){
 ensure(r.page==='map'&&r.items.evolve)
 if(index!==null)r.items.stage=evolveRelic(r.items.stage,battles(r),index)
 r.items.evolve=false
}
// Reward and shop items share slot, duplicate and evolution rules.
export function storeItem(r,id,index){
 const t=r.items
 if(relics.includes(id)){
  ensure(!t.past.includes(id))
  t.stage=equipRelic(t.stage,battles(r),index,id)
  t.past.push(id)
 }else{
  ensure(potions.includes(id)&&Number.isInteger(index)&&index>=0&&index<3&&(!t.vials[index]||!t.vials.includes(null)))
  t.vials[index]=id
 }
}
export function chooseItem(r,id,index){
 const t=r.items,o=t.pending
 ensure(r.page==='map'&&o&&!t.evolve)
 if(id!==null){
  ensure(o.ids.includes(id))
  storeItem(r,id,index)
 }
 if(o.kind==='relic')t.last=o.ids
 t.pending=null
}
export function equipped(r){
 const levels={}
 for(const x of r.items.stage.slots)if(x)levels[Number(x.id.slice(1))]=x.level===2?book[x.id].evolved:book[x.id].base
 return levels
}
export function equipBattle(r,s,e){
 if(r.items)s.gear={values:equipped(r),vials:[...r.items.vials],spent:{},elite:e.type==='정예',log:[],dead:[]}
}
export function bonus(r,winner,type){
 if(!r.items||winner!==0||type==='보스')return 0
 const x=equipped(r)
 return (x[15]??0)+(r.s?.gear?.gilded?8+(x[117]??0):0)
}
export function removedSlots(r,slots){
 const t=r.items
 if(t&&t.forge>=0)t.forge=slots.includes(t.forge)?-1:t.forge-slots.filter(i=>i<t.forge).length
}
export function purchaseRefund(r,price){
 return r.items&&!r.items.firstBuy?Math.min(price,equipped(r)[58]??0):0
}
// A receipt records the net payment. The relic may have been replaced since.
export function validFirstRefund(r,amount){
 const t=r.items,x=book.R58
 return t?.firstBuy&&t.past?.includes('R58')&&(amount===x.base||(t.stage?.spent&&amount===x.evolved))
}
export function purchased(r,price){
 const t=r.items
 if(!t||t.firstBuy)return
 const refund=purchaseRefund(r,price)
 t.firstBuy=true
 if(refund){r.gold+=refund;r.shop.refund=refund}
 return refund
}
export function validateItems(r){
 const t=r.items
 if(!t){ensure(!r.s?.gear);return}
 ensure(r.stageMap===1&&t.stage&&Number.isInteger(t.forge)&&t.forge>=-1&&t.forge<r.deck.length)
 ensure(Array.isArray(t.vials)&&t.vials.length===3&&t.vials.every(x=>x===null||potions.includes(x)))
 ensure([t.last,t.past].every(xs=>Array.isArray(xs)&&new Set(xs).size===xs.length&&xs.every(x=>relics.includes(x))))
 const ps=progress(r)
 ensure(ps.every(x=>!x||t.past.includes(x.id)))
 const bought=r.marketEdition===1&&Array.isArray(r.purchases)?r.purchases.filter(x=>relics.includes(x?.id)).length:0
 ensure(t.past.length<=4+bought&&t.last.length<=3&&typeof t.firstBuy==='boolean')
 if(t.evolve)ensure(r.page==='map'&&ps.some(x=>x?.ready))
 if(t.pending){
  const expected=rolls(r,count(r))
  ensure(r.page==='map'&&expected&&expected.kind===t.pending.kind&&expected.n===t.pending.n&&JSON.stringify(expected.ids)===JSON.stringify(t.pending.ids))
 }
 if(r.s){
  const g=r.s.gear
  ensure(g&&JSON.stringify(g.values)===JSON.stringify(equipped(r))&&JSON.stringify(g.vials)===JSON.stringify(t.vials))
  ensure(g.spent&&Array.isArray(g.log)&&g.log.every(id=>Number.isInteger(id)&&g.values[id])&&Array.isArray(g.dead))
 }
}
export function offer(pool,taken,previous,seed,round){
 const available=pool.filter(id=>!taken.includes(id))
 if(new Set(pool).size!==pool.length||available.length<3)throw Error('후보 부족')
 let v=(seed^Math.imul(round+1,0x9e3779b1))>>>0
 const rand=()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296}
 return available.map(id=>({id,weight:rand()+Number(previous.includes(id))}))
  .sort((a,b)=>a.weight-b.weight).slice(0,3).map(x=>x.id)
}
