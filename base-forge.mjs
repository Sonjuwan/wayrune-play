import {collection} from './base-release-cards.mjs'
import {releasePolicy as limits} from './release-policy.mjs'
import {cards,byId,random} from './base-offers.mjs'
import {raw} from './base-data.mjs'
import {fusionProfile,relatedCards} from './fusion.mjs'

// Lazy indexes keep the rest of the run, including old saves, unchanged.
let profiles
const pools=new Map()
function lookup(hero){
 if(!profiles){
  const defs=new Map(raw.map(c=>[c.id,c]))
  profiles=new Map(cards.map(c=>[c.id,fusionProfile(c,defs.get(c.key))]))
 }
 if(!pools.has(hero)){
  const pool=Array.from({length:5},(_,t)=>collection.pool(hero,t).map(c=>profiles.get(c.id)))
  pools.set(hero,pool)
 }
 return pools.get(hero)
}
export const fusionUsed=r=>!!r.deckChanges?.some(x=>x.added.length===1&&x.removed.length===2)
const allowed=(r,i)=>Number.isInteger(i)&&i>=0&&i<r.deck.length-r.protect
export function forgeResults(hero,seed,visit,ids){
 if(!Array.isArray(ids)||ids.length!==2)return []
 const rows=Array.from(ids,id=>byId.get(id))
 if(rows.some(c=>!c||c.tier>=4||!collection.accepts(hero,c.id))||rows[0].tier!==rows[1].tier)return []
 const pool=lookup(hero)[rows[0].tier+1]
 // Break ties reproducibly without touching the encounter or reward random streams.
 const draw=random((seed^Math.imul(visit,0x9e3779b1))>>>0)
 const rank=new Map(pool.map(c=>[c.id,draw()]))
 return relatedCards(profiles.get(ids[0]),profiles.get(ids[1]),pool,id=>rank.get(id)).slice(0,3)
}
function available(r){
 return r.stageMap===1&&r.page==='camp'&&r.trail.length>0&&r.deck.length>limits.minDeck&&!fusionUsed(r)
}
export function forgeOptions(r,slots){
 if(!available(r)||!Array.isArray(slots)||slots.length!==2||slots[0]===slots[1]||!allowed(r,slots[0])||!allowed(r,slots[1]))return []
 return forgeResults(r.hero,r.seed,r.trail.length,slots.map(i=>r.deck[i]))
}
// Each material must have at least one usable partner in the unprotected deck.
export function forgePartners(r){
 const partners=new Map()
 if(!available(r))return partners
 const pools=lookup(r.hero),possible=new Map(),tiers=[[],[],[],[]]
 for(const [i,id] of r.deck.entries()){
  const c=byId.get(id)
  if(!allowed(r,i)||!c||c.tier===4||!collection.accepts(r.hero,id))continue
  tiers[c.tier].push(i)
  if(!possible.has(id)){
   const a=profiles.get(id)
   possible.set(id,pools[c.tier+1].some(b=>a.effects.some(t=>b.effects.includes(t))||a.traits.some(t=>b.traits.includes(t))))
  }
 }
 for(const slots of tiers)for(const i of slots){
  const group=slots.filter(j=>i!==j&&(possible.get(r.deck[i])||possible.get(r.deck[j])))
  if(group.length)partners.set(i,group)
 }
 return partners
}
