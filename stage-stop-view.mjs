import {releasePolicy as limits} from './release-policy.mjs'
import {purchaseRefund} from './stage-item-state.mjs'
import {card} from './stage-game.mjs'
import {economy} from './stage-journey.mjs'
import {displayCardName} from './display.mjs'
import {cardFacts,cardTile,deckStats,html,synergyNames,costOrder} from './stage-cards-view.mjs'
import {changePreview} from './stage-deck-links.mjs'
import {fit} from './stage-reward-fit.mjs'

const name=id=>html(displayCardName(card(id)))
const facts=id=>'<details class="pair-facts"><summary>'+name(id)+'</summary>'+cardFacts(id)+'</details>'
export function pairRows(pairs){
 return pairs.map(({a,b,forward,back})=>{
  const line=(id,other,tags)=>tags.length?'<span>'+name(id)+' → '+name(other)+'</span><small>'+
   tags.map(t=>html(synergyNames[t]??t)).join(' · ')+'</small>':''
  return '<details class="pair-row"><summary>'+line(a,b,forward)+line(b,a,back)+'</summary>'+
   [a,b].map(id=>'<b>'+name(id)+'</b>'+cardFacts(id)).join('')+'</details>'
 }).join('')
}
function changes(diff,fold=false){
 const section=(list,cls,title)=>list.length?'<section class="pair-section '+cls+'"><b>'+title+' '+list.length+'쌍</b>'+pairRows(list)+'</section>':''
 const rows=section(diff.lost,'pair-minus','사라지는 연계')+section(diff.gained,'pair-plus','새로 생기는 연계')
 if(fold)return rows?'<details class="pair-more"><summary>연계 변화</summary>'+rows+'</details>':''
 return rows||'<p class="pair-neutral">연계 변화 없음</p>'
}
export function removePreview(deck,slots,additional=false,fold=false){
 const diff=changePreview(deck,slots)
 return '<div class="change-summary">'+(additional?'한 장만 뺀 상태 · ':'')+deck.length+' → '+diff.next.length+'장 · 평균 '+
  deckStats(deck).average+' → '+deckStats(diff.next).average+'마나</div>'+
  diff.changed.map(c=>'<div class="copy-change">'+name(c.id)+' <b>'+c.from+'장 → '+c.to+'장</b></div>').join('')+
  changes(diff,fold)
}
export function swapPreview(deck,slot,ids,choose){
 const old=deck[slot],ordered=costOrder(ids)
 const preview=changePreview(deck,[slot])
 return '<h2>'+name(old)+' 교체</h2><div class="swap-line"><span class="change-summary">기존 '+preview.changed[0].from+'장 → '+preview.changed[0].to+
  '장 · 평균 '+deckStats(deck).average+'마나</span><b>카드를 누르면 바로 교체</b></div><div class="grid stop-options">'+
  ordered.map(({id})=>{
   const diff=changePreview(deck,[slot],[id])
   return '<article>'+choose(id,'<small>평균 '+deckStats(diff.next).average+'마나 · 보유 '+diff.changed[1].to+'장</small>')+
    changes(diff,true)+'</article>'
  }).join('')+'</div>'
}
export function stockPreview(r){
 const {stock,sold}=r.shop
 return '<h2>상점 카드 비교</h2><div class="change-summary">'+r.gold+'골드 · 덱 '+r.deck.length+(limits.maxDeck===null?'':'/'+limits.maxDeck)+'장 · 평균 '+deckStats(r.deck).average+
  '마나</div><div class="stop-options stock-grid">'+costOrder(stock).map(({id,index})=>{
   const price=economy.prices[index],left=r.gold-price,report=fit(r.deck,[id]),item=report.items[0]
   const face=cardTile(id,{compact:true})
   if(sold.includes(id))return '<article class="sold">'+face+'<b>판매 완료</b>'+facts(id)+'</article>'
   const reasons=[left<0?-left+'골드 부족':'',report.over?'덱 가득 참':''].filter(Boolean)
   return '<article>'+face+'<small>'+price+'골드</small> '+
    '<b class="'+(reasons.length?'pair-minus':'pair-plus')+'">'+(reasons.length?reasons.join(' · '):'구입 후 '+(left+purchaseRefund(r,price))+'골드')+'</b>'+
    '<p>보유 '+item.owned+'장'+(reasons.length?'':' · 평균 '+report.average+'마나')+'</p>'+
    '<details class="stock-pairs"><summary>효과 · 덱 연계 '+report.connected+'종</summary>'+cardFacts(id)+item.deck.map(p=>facts(p.id)).join('')+'</details></article>'
  }).join('')+'</div>'
}
export function forgePreview(deck,slots,result){
 const diff=changePreview(deck,slots,[result])
 return {summary:'<div class="change-summary">'+deck.length+' → '+diff.next.length+'장 · 평균 '+
  deckStats(deck).average+' → '+deckStats(diff.next).average+'마나</div>',
  links:changes(diff,true)}
}
