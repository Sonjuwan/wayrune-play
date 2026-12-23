import {byId,card,names} from './game.mjs'
import {ids as artwork} from './art.mjs'
import {displayCardName} from './display.mjs'

const types={minion:'하수인',spell:'주문',weapon:'무기',secret:'비밀',coin:'동전'}
const escaped={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
const html=value=>String(value).replace(/[&<>"']/g,ch=>escaped[ch])
const effect=c=>c.detailDescription||c.description||'기본 '+types[c.kind]
const tierByKey=new Map([...byId.values()].map(c=>[c.key,c.tier]))
export const tierForCard=key=>tierByKey.get(key)
const tierMark=tier=>'<span class="wr-tier" data-tier="'+tier+'" aria-label="'+tier+'단계">T'+tier+'</span>'
const cost=c=>'<span class="list-mana" aria-label="'+c.cost+'마나">'+c.cost+'</span>'

export function cardFacts(id){
 const c=card(id),meta=byId.get(id),parts=[c.cost+'마나',types[c.kind],meta.hero==='neutral'?'공용':names[meta.hero]]
 if(c.attack!=null)parts.push('공격력 '+c.attack,(c.health!=null?'생명력 '+c.health:'내구도 '+c.durability))
 return '<div class="card-facts"><span class="paint detail-art paint'+artwork[c.id]+'" aria-hidden="true"></span>'+
  '<div><p class="card-meta">'+tierMark(meta.tier)+' '+parts.join(' · ')+'</p><p class="card-effect">'+html(effect(c))+'</p></div></div>'
}

export function rewardCard(id){
 const c=card(id),meta=byId.get(id)
 return '<span class="paint offer-art paint'+artwork[c.id]+'" aria-hidden="true"></span>'+
  '<span class="offer-copy"><strong>'+html(displayCardName(c))+'</strong>'+
  '<span class="offer-meta">'+cost(c)+tierMark(meta.tier)+'</span></span>'
}

export function deckList(ids){
 const counts=new Map()
 for(const id of ids)counts.set(id,(counts.get(id)??0)+1)
 const sorted=[...counts.keys()].sort((a,b)=>card(a).cost-card(b).cost||
  displayCardName(card(a)).localeCompare(displayCardName(card(b)),'ko'))
 return '<div class="deck-list">'+sorted.map(id=>{
  const c=card(id),n=counts.get(id)
  return '<details class="deck-entry" name="adventure-deck-entry"><summary>'+cost(c)+
   '<span class="deck-title"><strong>'+html(displayCardName(c))+'</strong>'+tierMark(byId.get(id).tier)+'</span><span class="copies" aria-label="'+n+'장">×'+n+'</span></summary>'+
   cardFacts(id)+'</details>'
 }).join('')+'</div>'
}
