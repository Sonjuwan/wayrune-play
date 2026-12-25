import {rewardLinks} from './item-links.mjs'
import {rewardDirections} from './ways.mjs'
import {ids as artwork} from './art.mjs'
// Inspect only the visible cards. No generator, RNG, AI score or inferred combat result.
import {byId,card} from './game.mjs'
import {links} from './offers.mjs'
import {displayCardName} from './display.mjs'
import {cardFacts,costOrder,deckStats,html,rewardPackName,synergyNames} from './cards-view.mjs'

const label=id=>html(displayCardName(card(id)))
const types=ids=>costOrder([...new Set(ids)]).map(x=>x.id)
const count=(ids,id)=>ids.filter(x=>x===id).length
const theme=tag=>html((synergyNames[tag]??tag).replace(/ 활용$/,''))

function partners(id,pool){
 const offer=byId.get(id),rows=[]
 for(const other of types(pool)){
  const meta=byId.get(other)
  const gives=links(meta,offer),uses=links(offer,meta)
  if(gives.length||uses.length)rows.push({id:other,copies:count(pool,other),gives,uses})
 }
 return rows
}
export function fit(deck,pack,removed=[]){
 const kept=deck.filter((_,i)=>!removed.includes(i))
 const items=types(pack).map(id=>({
  id,copies:count(pack,id),owned:count(deck,id),
  deck:partners(id,kept),pack:partners(id,pack)
 }))
 const joined=new Set(items.flatMap(c=>c.deck.map(p=>p.id)))
 const lost=types(removed.map(i=>deck[i])).filter(id=>!pack.includes(id)&&!joined.has(id)&&partners(id,pack).length)
 const next=kept.concat(pack)
 return {items,connected:joined.size,lost,fresh:items.filter(x=>!x.owned).length,
  average:deckStats(next).average,over:Math.max(0,next.length-36)}
}

function pairList(rows,source){
 if(!rows.length)return ''
 return '<div class="fit-pairs"><b>'+source+'</b>'+rows.map(({id,copies,gives,uses})=>{
  const tags=(list,role)=>list.length?'<span>'+role+' · '+list.map(theme).join(' · ')+'</span>':''
  return '<details><summary>'+label(id)+(copies>1?' ×'+copies:'')+
   tags(gives,'준비')+tags(uses,'활용')+'</summary>'+cardFacts(id)+'</details>'
 }).join('')+'</div>'
}
function detail(item){
 const {id,copies,owned}=item
 return '<article class="fit-card"><span aria-hidden="true" class="paint offer-art paint'+artwork[card(id).id]+'"></span><small>'+card(id).cost+'마나 · '+(owned?'덱에 '+owned+'장':'새 종류')+'</small>'+
  '<details class="fit-effect"><summary>'+label(id)+(copies>1?' ×'+copies:'')+'</summary>'+cardFacts(id)+'</details>'+
  (pairList(item.deck,'내 덱')||'<p>내 덱에 등록된 짝이 없어요.</p>')+pairList(item.pack,'같은 묶음')+'</article>'
}

export function compareRewards(run,index,removed,button){
 const replacing=removed!==null
 const indexes=replacing?[index]:run.offer.map((_,i)=>i)
 const reports=indexes.map(i=>fit(run.deck,run.offer[i],removed??[]))
 const current=reports[indexes.indexOf(index)]
 const header='<h2>'+(replacing?'남길 카드와 연계':'내 덱과 비교')+'</h2>'
 const summary=(report,i)=>'<b>'+(i+1)+' · '+rewardPackName(run,i)+'</b>'+
  '<span>덱 연계 '+report.connected+'종</span><small>새 종류 '+report.fresh+'종</small>'
 const tabs=replacing?'<div class="fit-current">'+summary(current,index)+'</div>':
  '<div class="fit-tabs">'+reports.map((report,i)=>button(summary(report,i),i)).join('')+'</div>'
 const cost=current.over?'교체할 카드 '+current.over+'장을 고르면 평균 마나가 정해져요.':
  '평균 마나 '+deckStats(run.deck).average+' → '+current.average
 const loss=current.lost.length?'<div class="fit-loss">내 덱에서 마지막 한 장이 빠져요 · '+current.lost.map(label).join(' · ')+'</div>':''
 return header+tabs+'<div class="fit-cost">'+cost+'</div>'+loss+rewardDirections(run,index,removed,current.over)+rewardLinks(run,index,removed??[])+
  '<section class="fit-list" aria-label="선택한 묶음의 연계">'+current.items.map(detail).join('')+'</section>'+
  '<footer>‘준비’는 조건을 만드는 카드, ‘활용’은 그 조건을 쓰는 카드예요. 덱 연계는 보상과 연결된 기존 카드의 종류 수예요. '+
  '같은 카드는 한 종류로 세며, 카드 이름을 누르면 효과를 볼 수 있어요. 표시한 조합은 설계표 기준이며 실제 발동은 카드 조건에 따라 달라요.</footer>'
}
