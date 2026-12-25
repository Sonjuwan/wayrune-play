// Reconstruct the multiset after each recorded decision, never a shuffle or a drawn hand.
import {chartFor,enemies} from './game.mjs'
import {rules} from './offers.mjs'
import {economy} from './journey.mjs'
import {deckList,deckStats,html} from './cards-view.mjs'
import {deckPairs,compareDeck} from './deck-links.mjs'
import {pairRows} from './stop-view.mjs'

const enemy=id=>enemies.find(e=>e.id===id)
const title=(node,x)=>node.type==='supply'?(x.added.length?(x.removed.length?'보급소 교환':'보급소 획득'):'보급소 제거'):
 node.type==='shop'?(x.added.length?'상점 구입':'상점 제거'):
 node.type==='camp'?(x.added.length?(x.removed.length===2?'정비소 합성':'정비소 교체'):'정비소 제거'):enemy(node.encounter).name+(x.added.length?' 보상':' · 건너뜀')
const same=(a,b)=>[...a].sort().join('|')===[...b].sort().join('|')
export function historyOf(r){
 if(r.stageMap!==1||!rules.starters[r.hero])return null
 const atlas=new Map(chartFor(r).map(n=>[n.id,n]))
 const choices=r.deckChanges??[],visits=new Set(choices.map(x=>x.visit))
 let balance=economy.start
 for(const x of r.log)if(x.winner===0)balance+=x.gold??economy.victory[enemy(x.id).type]
 for(const [i,id] of r.trail.entries()){
  const node=atlas.get(id)
  if(!node)return null
  if(node.type==='supply'&&!visits.has(i+1))balance+=economy.supply
  const terminal=i===r.trail.length-1&&(r.page==='lost'||r.page==='won'||r.retry)
  if(!terminal&&(node.type==='camp'||node.type==='battle')&&!visits.has(i+1))return null
 }
 if(balance-choices.reduce((sum,x)=>sum+x.spent,0)!==r.gold)return null
 const start=[...rules.starters[r.hero]]
 const frames=[{title:'시작 덱',deck:start,total:deckPairs(start).size,added:[],removed:[],gained:[],lost:[]}]
 for(const x of choices){
  const before=frames.at(-1).deck,deck=[...before]
  for(const id of x.removed){
   const at=deck.indexOf(id)
   if(at<0)return null
   deck.splice(at,1)
  }
  deck.push(...x.added)
  if(deck.length<12||deck.length>36)return null
  const node=atlas.get(r.trail[x.visit-1])
  if(!node)return null
  frames.push({title:x.visit+'번째 방문 · '+title(node,x),deck,...compareDeck(before,deck),
   added:x.added,removed:x.removed,spent:x.spent})
 }
 return same(frames.at(-1).deck,r.deck)?frames:null
}

const labelPairs=(rows,heading)=>rows.length?
 '<details class="memory-pairs"><summary>'+heading+' '+rows.length+'쌍</summary>'+pairRows(rows)+'</details>':''
export function memoryPanel(frames,index,btn,select,name,back){
 const f=frames[index],prev=frames[index-1]
 const delta=list=>list.map(id=>html(name(id))).join(' · ')
 const average=deckStats(f.deck).average
 const metrics=prev?prev.deck.length+' → '+f.deck.length+'장　평균 '+deckStats(prev.deck).average+' → '+average+'마나':
  f.deck.length+'장 · 평균 '+average+'마나'
 return '<div class="memory-top"><h2>덱 발자취</h2>'+(back?btn('여정 기록으로',back,'memory-back'):'')+
  '</div><div class="memory-steps">'+
  btn('이전',prev?()=>select(index-1):null,'mem-prev')+
  '<select aria-label="덱 시점">'+frames.map((frame,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>'+i+' · '+html(frame.title)+'</option>').join('')+'</select>'+
  btn('다음',index+1<frames.length?()=>select(index+1):null,'mem-next')+'</div>'+
  '<div class="memory-choice" aria-live="polite"><b>'+html(f.title)+'</b>'+(f.spent?' · −'+f.spent+'골드':'')+
  '<div>'+metrics+'</div>'+
  (f.removed.length?'<div class="pair-minus">제거　'+delta(f.removed)+'</div>':'')+
  (f.added.length?'<div class="pair-plus">획득　'+delta(f.added)+'</div>':'')+'</div>'+
  labelPairs(f.gained,'생긴 연계')+labelPairs(f.lost,'사라진 연계')+
  labelPairs([...deckPairs(f.deck).values()],'이때 덱의 전체 연계')+
  '<p class="pair-note">화살표는 준비에서 활용으로 향합니다. 연계 수는 카드 종류 간 조합을 세며 실제 발동 횟수는 기록하지 않아요.</p>'+
  deckList(f.deck)
}
export function highlight(frames){
 return frames.reduce((best,f,i)=>f.gained.length>frames[best].gained.length?i:best,0)||frames.length-1
}

// Tactical prompts reference cards in the existing starter lists. They never grant bonuses.
const prompts={
 warrior:['C070','부족의 전사에게 격돌을 써도 살아남을까요? 살아남으면 카드를 뽑고 격노를 활용할 수 있어요.'],
 hunter:['C765','회색 늑대가 공격할 수 있는 턴까지 사냥의 신호를 아껴 보세요. 공격력 보너스는 그 턴에만 남습니다.'],
 mage:['C794','비전 수호병을 먼저 내고 신비한 폭발을 첫 주문으로 써 보세요. 주문 공격력과 비용 감소를 함께 활용할 수 있어요.'],
 rogue:['C749','생명력 4인 적 하수인에게 독칼을 쓰면 3이 남아요. 숙련된 암살자로 마무리해 두 번째 카드를 뽑아 보세요.'],
 druid:['C775','야생의 징표가 손에 있다면 숲길 수호자의 공격력과 도발 중 무엇을 고를까요? 징표로도 도발을 줄 수 있어요.'],
 priest:['C802','아군 하수인이 맞교환을 피하고 살아남을 수 있는지 살펴보세요. 성소의 수행자가 실제로 치유하면 공격력도 올라요.'],
 warlock:['C126','생명력 1인 하수인을 필멸의 고리로 처치해 보세요. 영웅의 생명력을 쓰지 않고도 카드를 뽑습니다.'],
 paladin:['C756','신병 하나를 살려 둔 뒤 기사단 소집을 써 보세요. 빈자리가 충분하면 신병 둘이 더 나옵니다.'],
 shaman:['C740','폭풍의 전령이 두 번 공격할 수 있는 턴을 노려 보세요. 첫 공격 전에 대지의 무기를 쓰면 두 공격 모두 강해집니다.'],
}
export function firstPlay(hero,name){
 const [id,text]=prompts[hero]??[]
 return id&&rules.starters[hero]?.includes(id)?
  '<details class="first-play"><summary>시작 덱의 한 수 · '+html(name(id))+'</summary><p>'+text+'</p></details>':''
}
export function nextRoad(r){
 if(r.roadEdition!==2||r.trail.length<2)return '다음 모험은 첫 갈림길에서 상점 방면과 정예 방면을 비교해 보세요.'
 const atlas=chartFor(r),arm=atlas.find(n=>n.id===r.trail[1])?.origin
 const shop=atlas.find(n=>n.type==='shop'),elite=atlas.find(n=>n.encounter&&enemy(n.encounter).type==='정예')
 if(arm===shop?.origin)return '이번 첫 선택은 상점 방면이었어요. 다음 판에는 첫 갈림길에서 정예가 기다리는 길에 도전해 보세요.'
 if(arm===elite?.origin)return '이번에는 첫 정예 방면으로 향했어요. 다음 판에는 초반 상점과 첫 정예를 모두 지나치는 길로 출발해 보세요.'
 return '첫 갈림길에서 상점과 정예를 지나쳤어요. 다음 판에는 초반 상점이 있는 길에서 덱을 다듬어 보세요.'
}
