import {purchaseRefund} from './item-state.mjs'
import {card} from './game.mjs'
import {economy} from './journey.mjs'
import {displayCardName} from './display.mjs'
import {cardFacts,deckStats,html,synergyNames,costOrder} from './cards-view.mjs'
import {changePreview} from './deck-links.mjs'
import {fit} from './reward-fit.mjs'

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
function changes(diff){
 const section=(list,cls,title)=>list.length?'<section class="pair-section '+cls+'"><b>'+title+' '+list.length+'쌍</b>'+pairRows(list)+'</section>':''
 return section(diff.lost,'pair-minus','사라지는 연계')+section(diff.gained,'pair-plus','새로 생기는 연계')||
  '<p class="pair-neutral">등록된 연계는 그대로예요.</p>'
}
export function removePreview(deck,slots,additional=false){
 const diff=changePreview(deck,slots)
 return '<div class="change-summary">'+(additional?'한 장만 뺀 상태 · ':'')+deck.length+' → '+diff.next.length+'장 · 평균 '+
  deckStats(deck).average+' → '+deckStats(diff.next).average+'마나</div>'+
  diff.changed.map(c=>'<div class="copy-change">'+name(c.id)+' <b>'+c.from+'장 → '+c.to+'장</b></div>').join('')+
  changes(diff)+'<p class="pair-note">화살표는 조건을 준비하는 카드에서 활용하는 카드로 이어집니다. 같은 카드가 남으면 연계가 유지돼요.</p>'
}
export function swapPreview(deck,slot,ids,choose){
 const old=deck[slot],ordered=costOrder(ids)
 const preview=changePreview(deck,[slot])
 return '<h2>'+name(old)+' 교체</h2><div class="change-summary">기존 '+preview.changed[0].from+'장 → '+preview.changed[0].to+
  '장 · 현재 평균 '+deckStats(deck).average+'마나</div>'+changes(preview)+
  '<p class="pair-note">아래에서 새 연계를 펼쳐 볼 수 있어요. 카드를 누르면 바로 교체합니다.</p><div class="grid stop-options">'+
  ordered.map(({id})=>{
   const {next,gained,changed}=changePreview(deck,[slot],[id])
   return '<article>'+(gained.length?'<details class="swap-pairs"><summary>새 연계 '+gained.length+'쌍</summary>'+pairRows(gained)+'</details>':
    '<span class="pair-neutral">새 연계 0쌍</span>')+
    choose(id,'<small>교체 후 평균 '+deckStats(next).average+'마나 · 보유 '+changed[1].to+'장</small>')+'</article>'
  }).join('')+'</div>'
}
export function stockPreview(r){
 const {stock,sold}=r.shop
 return '<h2>상점 카드 비교</h2><div class="change-summary">'+r.gold+'골드 · 덱 '+r.deck.length+'/36장 · 평균 '+deckStats(r.deck).average+
  '마나</div><div class="stop-options stock-grid">'+costOrder(stock).map(({id,index})=>{
   const price=economy.prices[index],left=r.gold-price,report=fit(r.deck,[id]),item=report.items[0]
   if(sold.includes(id))return '<article class="sold">'+facts(id)+'<b>판매 완료</b></article>'
   const reasons=[left<0?-left+'골드 부족':'',report.over?'덱 가득 참':''].filter(Boolean)
   return '<article><small>'+price+'골드 · '+card(id).cost+'마나</small>'+facts(id)+
    '<b class="'+(reasons.length?'pair-minus':'pair-plus')+'">'+(reasons.length?reasons.join(' · '):'구입 후 '+(left+purchaseRefund(r,price))+'골드')+'</b>'+
    '<p>보유 '+item.owned+'장'+(reasons.length?'':' · 평균 '+report.average+'마나')+'</p>'+
    '<div class="stock-pairs"><b>덱 연계 '+report.connected+'종</b>'+item.deck.map(p=>facts(p.id)).join('')+'</div></article>'
  }).join('')+'</div><p class="pair-note">각 카드를 한 장씩 따로 살 때의 변화예요. 이름을 눌러 효과를 확인하고, 닫은 뒤 상점에서 구입하세요.</p>'
}
export function forgePreview(deck,slots,result){
 const diff=changePreview(deck,slots,[result])
 return {summary:'<div class="change-summary">'+deck.length+' → '+diff.next.length+'장 · 평균 '+
  deckStats(deck).average+' → '+deckStats(diff.next).average+'마나<br>연계 −'+diff.lost.length+'쌍 · +'+diff.gained.length+'쌍</div>',
  links:changes(diff)}
}
