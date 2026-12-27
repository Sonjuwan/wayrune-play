// One edge per pair of distinct card IDs. Copies change availability, not the pair count.
import {byId} from './stage-game.mjs'
import {links} from './base-offers.mjs'

export function copies(deck){
 const counts=new Map()
 for(const id of deck)counts.set(id,(counts.get(id)??0)+1)
 return counts
}
export function deckPairs(deck){
 const ids=[...new Set(deck)].sort(),pairs=new Map()
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const a=ids[i],b=ids[j],left=byId.get(a),right=byId.get(b)
  const forward=links(left,right),back=links(right,left)
  if(forward.length||back.length)pairs.set(a+'|'+b,{a,b,forward,back})
 }
 return pairs
}
export function compareDeck(before,after){
 const old=deckPairs(before),now=deckPairs(after)
 const difference=(a,b)=>[...a].filter(([key])=>!b.has(key)).map(([,pair])=>pair)
 return {lost:difference(old,now),gained:difference(now,old),total:now.size}
}
export function changePreview(deck,slots,add=[]){
 const next=deck.filter((_,i)=>!slots.includes(i)).concat(add)
 const counts=copies(next),original=copies(deck)
 const changed=[...new Set([...slots.map(i=>deck[i]),...add])].map(id=>({
  id,from:original.get(id)??0,to:counts.get(id)??0
 }))
 return {...compareDeck(deck,next),next,changed}
}
