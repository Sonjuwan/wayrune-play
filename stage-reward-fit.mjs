import {releasePolicy as limits} from './release-policy.mjs'
import {rewardLinks} from './stage-item-links.mjs'
import {rewardDirections} from './stage-ways.mjs'
// Inspect only the visible cards. No generator, RNG, AI score or inferred combat result.
import {byId,card} from './stage-game.mjs'
import {links} from './base-offers.mjs'
import {displayCardName} from './display.mjs'
import {cardFacts,cardTile,costOrder,deckStats,html,rewardPackName,synergyNames} from './stage-cards-view.mjs'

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
  average:deckStats(next).average,over:limits.maxDeck===null?0:Math.max(0,next.length-limits.maxDeck)}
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
 return '<article class="fit-card"><details class="fit-effect"><summary>'+cardTile(id,{compact:true})+
  '<small>'+(copies>1?'묶음 '+copies+'장 · ':'')+(owned?'보유 '+owned+'장':'새 종류')+'</small></summary>'+cardFacts(id)+'</details>'+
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
 const strength={strong:'높음',medium:'중간',none:'낮음'}[run.rewardDetail?.slots?.[index]?.kind]
 const total=run.offer[index].reduce((n,id)=>n+byId.get(id).tier,0)
 const rank=limits.maxDeck===null?run.offer[index].length+'장':(strength?'연계도 '+strength+' · ':'')+'티어 합 '+total
 const cost=current.over?'교체할 카드 '+current.over+'장을 고르면 평균 마나가 정해져요.':
  '평균 마나 '+deckStats(run.deck).average+' → '+current.average
 const loss=current.lost.length?'<div class="fit-loss">내 덱에서 마지막 한 장이 빠져요 · '+current.lost.map(label).join(' · ')+'</div>':''
 return header+tabs+'<div class="fit-cost">'+rank+'　·　'+cost+'</div>'+loss+
  '<div class="fit-guides">'+rewardDirections(run,index,removed,current.over)+rewardLinks(run,index,removed??[])+'</div>'+
  '<section class="fit-list" aria-label="선택한 묶음의 연계">'+current.items.map(detail).join('')+'</section>'+
  '<footer>덱 연계는 연결된 기존 카드의 종류 수예요. 카드 이름을 눌러 효과를 확인하세요.</footer>'
}
