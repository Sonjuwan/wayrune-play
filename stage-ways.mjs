// Three lenses per class, grounded in registered D092 roles and the actual multiset.
import {byId,card,names} from './stage-game.mjs'
import {rules} from './base-offers.mjs'
import {displayCardName} from './display.mjs'
import {deckPairs,copies} from './stage-deck-links.mjs'
import {html,cardFacts,costOrder,synergyNames} from './stage-cards-view.mjs'

export const themes={
 warrior:[['아군피해','피해를 받아도 살아남는 하수인을 찾아보세요.'],['방어도','방어도를 얻는 시점과 소비하는 시점을 비교하세요.'],['영웅공격','무기의 내구도가 남아 있을 때 어떤 카드를 먼저 낼까요?']],
 hunter:[['야수','야수가 공격할 수 있는 턴에 강화하면 바로 활용할 수 있어요.'],['막타','마무리할 상대가 있을 때와 없을 때를 비교하세요.'],['즉시공격','하수인을 내자마자 공격할 수 있나요? 속공과 돌진의 대상 차이를 확인하세요.']],
 mage:[['빙결','얼어 있는 동안 쓸 수 있는 카드의 마나를 남겨 보세요.'],['주문할인','한 턴에 주문을 여러 장 쓰면 어떤 주문부터 줄일까요?'],['피해주문','여러 대상과 한 대상 중 어디에 주문 피해를 집중할까요?']],
 rogue:[['저비용','가벼운 카드를 먼저 쓰면 다음 카드에 남는 마나는 얼마인가요?'],['적부상','첫 공격으로 적을 살려 두면 이어서 쓸 수 있는 효과가 있나요?'],['무기','무기를 교체하기 전에 남은 내구도를 확인하세요.']],
 druid:[['가속','마나를 늘린 뒤 쓸 무거운 카드와 초반에 낼 카드를 함께 세어 보세요.'],['다수전개','여럿을 강화할 때 필요한 전장 자리는 몇 칸인가요?'],['공격강화','지금 공격할 수 있는 하수인에게 주면 언제 피해를 더 줄 수 있나요?']],
 priest:[['하수인회복','살아남은 하수인의 잃은 생명력만큼 회복할 수 있어요.'],['체력강화','교환 전에 생명력을 늘리면 하수인이 살아남을까요?'],['고체력','생명력이 높은 하수인을 먼저 내면 다음 턴 무엇을 이어 갈 수 있나요?']],
 warlock:[['희생재료','희생한 자리에 남는 효과와 잃는 공격력을 비교하세요.'],['악마','지금 낼 악마와 손에 남길 악마가 각각 필요한가요?'],['영웅회복','영웅 생명력을 쓰는 행동과 회복의 순서를 살펴보세요.']],
 paladin:[['신병','신병을 하나 남기면 이어서 쓸 카드가 있나요?'],['다수전개','소환에 필요한 빈칸과 강화할 하수인 수를 함께 확인하세요.'],['보호막','보호막으로 첫 피해를 막을 수 있다면 어떤 상대와 교환하는 편이 좋을까요?']],
 shaman:[['토템','토템을 살릴 때 쓸 수 있는 강화와 남은 전장 칸을 비교하세요.'],['공격강화','질풍 하수인이라면 첫 공격 전에 강화할 수 있나요?'],['과부하','이번 턴에 쓰면 다음 턴에는 마나가 얼마나 남을까요?']]
}
export function directions(hero,deck){
 const counts=copies(deck),ids=costOrder([...counts.keys()]).map(x=>x.id)
 const pairs=[...deckPairs(deck).values()]
 return (themes[hero]??[]).map(([tag,tip])=>{
  const source=ids.filter(id=>byId.get(id).gives.includes(tag))
  const use=ids.filter(id=>byId.get(id).uses.includes(tag))
  const pool=ids.filter(id=>source.includes(id)||use.includes(id))
  const links=pairs.filter(p=>p.forward.includes(tag)||p.back.includes(tag))
  return {tag,tip,source,use,links,pool,count:pool.reduce((n,id)=>n+counts.get(id),0)}
 })
}
const label=id=>html(displayCardName(card(id)))
const title=tag=>html(synergyNames[tag]??tag)
function roleList(list,counts,heading){
 return '<div class="way-role"><strong>'+heading+' '+list.length+'종</strong>'+list.map(id=>
  '<details><summary>'+card(id).cost+'마나 · '+label(id)+' × '+counts.get(id)+'</summary>'+cardFacts(id)+'</details>'
 ).join('')+'</div>'
}
function topic(row,previous,counts,start){
 const {tag,tip,source,use,count,links}=row
 const path=(a,b)=>'<span>'+label(a)+' → '+label(b)+'</span>'
 const lines=links.map(({a,b,forward,back})=>(forward.includes(tag)?path(a,b):'')+(back.includes(tag)?path(b,a):'')).join('')
 const note=!count?'이 방향에 해당하는 카드가 없습니다.':!links.length?'서로 다른 카드 사이에 등록된 짝이 없습니다.':''
 return '<details class="way-topic"><summary><b>'+title(tag)+'</b>　'+(start?'':previous.count+' → ')+count+'장　'+
  (start?'':previous.links.length+' → ')+links.length+'쌍</summary><p>'+tip+'</p>'+
  (note?'<p>'+note+'</p>':'')+(count?'<div class="way-roles">'+roleList(source,counts,'준비')+roleList(use,counts,'활용')+'</div>':'')+
  (lines?'<div class="way-lines">'+lines+'</div>':'')+'</details>'
}
export function wayPanel(hero,deck,original=rules.starters[hero],mode='deck'){
 if(!themes[hero])return ''
 const before=directions(hero,original),after=directions(hero,deck),counts=copies(deck)
 const preview=mode==='reward'
 const label=preview?'현재 → 선택 후':mode==='start'?'시작 덱':'시작 → 현재'
 const change=after.map((r,i)=>r.count!==before[i].count||r.links.length!==before[i].links.length?title(r.tag):'').filter(Boolean)
 return '<details class="ways"><summary>'+names[hero]+'의 덱 방향</summary><p><b>'+
  (preview?(change.join(' · ')||'장수와 연계 수 유지'):after.map(r=>title(r.tag)).join(' · '))+'</b></p>'+
  '<p>'+label+' · 해당 카드 장수와 연계 쌍을 비교합니다. 준비와 활용을 겸하는 카드는 한 번만 세며 서로 다른 방향에 겹칠 수 있어요.</p>'+
  after.map((row,i)=>topic(row,before[i],counts,mode==='start')).join('')+
  '<p>화살표는 준비에서 활용으로 향합니다. 카드 이름을 눌러 실제 조건을 확인하세요.</p></details>'
}
export function rewardDirections(r,index,removed,over){
 if(r.stageMap!==1||over)return ''
 const next=r.deck.filter((_,i)=>!removed?.includes(i)).concat(r.offer[index])
 return wayPanel(r.hero,next,r.deck,'reward')
}
