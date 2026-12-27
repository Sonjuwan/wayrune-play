import {usesGrowth,relicEdition} from './run-edition.mjs'
import {marketPolicy} from './stage-market.mjs'
import {book} from './item-book.mjs'
import {supplyAt,kindOf} from './base-supply.mjs'
import {fusionUsed} from './base-forge.mjs'
import {chartFor,economy,goldLedger,reachable} from './stage-journey.mjs'
import {ids as art} from './base-art.mjs'
import {enemies} from './stage-release-cards.mjs'

const regionNames=['나루 초소','종루 시장','성문 고원']
const enemy=id=>enemies.find(e=>e.id===id)
// Self-contained strokes keep the markers uniform across mobile emoji fonts.
const signs={
 '일반':'M4 4l5 1 11 12-3 3L5 9zM15 22l7-7M19 19l5 5M5 24l4-5m-4-4 7 7m4-13 3-4 5-1-1 5-4 4M8 17l2-2',
 '정예':'M14 2l4 8 8 4-8 4-4 8-4-8-8-4 8-4zM14 11v6m-3-3h6',
 '보스':'M5 19L3 7l6 5 5-9 5 9 6-5-2 12zM6 23h16M14 12v3',
 shop:'M4 13v11h20V13M2 10l4-6h16l4 6q-2 6-8 1-4 5-8 0-5 5-8-1zM11 24v-7h6v7M10 10l1-6m7 6-1-6',
 supply:'M3 11l3-6h16l3 6v12H3zM3 13h8m6 0h8M11 11h6v6h-6zM7 14v9m14-9v9',
 camp:'M4 7l6-4 5 5-3 3 11 11-3 3L9 14l-2 2-5-5zM18 4q6 0 7 6l-4-1-5 5M9 17l-5 5 2 2 5-5'
}
const marker=key=>'<svg class="trail-icon" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+signs[key]+'"/></svg>'
const label=n=>n.type==='battle'?enemy(n.encounter??n.id).type+'전':n.type==='shop'?'상점':n.type==='camp'?'정비소':'보급소'
const pos=(chart,n)=>[chart[0].origin===undefined?16+68*n.lane:8+84*n.lane,(n.rank+.5)*100/(chart.at(-1).rank+1)]
function roads(chart,run,open,possible,horizontal){
 const point=n=>{const [lane,rank]=pos(chart,n);return (horizontal?[rank,lane]:[lane,rank]).join(',')}
 return '<svg class="trail-lines '+(horizontal?'across':'down')+'" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+chart.flatMap(n=>n.next.map(id=>{
  const to=chart.find(m=>m.id===id),via=n.via?.[id]
  const points=(via?[n,via,to]:[n,to]).map(point).join(' ')
  const walked=run.trail.indexOf(n.id)
  const style=walked>=0&&run.trail[walked+1]===id?'walked':n.id===run.trail.at(-1)&&open.includes(id)?'open':possible.has(n.id)?'':'closed'
  return '<polyline data-from="'+n.id+'" data-to="'+id+'" class="'+style+'" points="'+points+'"/>'
 })).join('')+'</svg>'
}
export function routeStatus(r,n,chart=chartFor(r)){
 const open=reachable(r,chart)
 if(open.includes(n.id))return r.retry?'재도전':'이동 가능'
 if(r.trail.at(-1)===n.id)return '현재 위치'
 if(r.trail.includes(n.id))return '방문 완료'
 const possible=new Set(open)
 for(const room of chart)if(possible.has(room.id))for(const id of room.next)possible.add(id)
 return possible.has(n.id)?'경로 미리보기':'지나친 갈림길'
}
// Minimum and maximum fights, including the selected stop and boss. Retries
// are not extra rooms. Reverse rank order visits every destination first.
export function routeRanges(chart){
 const ranges=new Map()
 for(const room of [...chart].reverse()){
  const next=room.next.map(id=>ranges.get(id))
  const battle=Number(room.type==='battle')
  ranges.set(room.id,{
   min:battle+(next.length?Math.min(...next.map(x=>x.min)):0),
   max:battle+(next.length?Math.max(...next.map(x=>x.max)):0),
   shop:room.type==='shop'||next.some(x=>x.shop),
   camp:room.type==='camp'||next.some(x=>x.camp)
  })
 }
 return ranges
}
export function journeyMap(r,{btn,inspect,overview,journal,items=''}){
 const staged=r.stageMap===1,region=staged?1:Math.ceil(r.step/4),chart=chartFor(r),open=reachable(r,chart)
 const possible=new Set(open)
 for(const n of chart)if(possible.has(n.id))for(const id of n.next)possible.add(id)
 const progress=staged?(r.retry?'재도전 · '+(r.attempt+1)+'번째 시도':'1스테이지 · '+r.trail.length+'곳 방문'):'지역 '+region+' / 3 · '+r.step+'/12전'
 const broad=r.roadEdition===2
 const control=broad?btn('전체 지도',()=>overview(),'route-overview-trigger'):'<span class="map-key">금빛 테두리 · 이동 가능</span>'
 return '<div class="stage-head"><div><small>'+progress+'</small><h1>'+regionNames[region-1]+'</h1></div><div class="map-actions">'+
  items+(staged&&journal?btn('여정 기록',journal,'journal-trigger'):'')+control+'</div></div>'+
  '<section class="trail-board'+(staged?' stage-one-map':'')+(broad?' branch-map':'')+'" aria-label="지역 경로 지도" style="--journey-art:var(--art-'+art['landscape-'+(region-1)]+')"><span aria-hidden="true" class="trail-backdrop paint paint'+art['landscape-'+(region-1)]+'"></span><div class="trail-frame">'+roads(chart,r,open,possible,false)+roads(chart,r,open,possible,true)+chart.map(n=>{
   const visited=r.trail.includes(n.id),can=open.includes(n.id),current=r.trail.at(-1)===n.id
   const [lane,rank]=pos(chart,n),name=staged&&n.encounter?enemy(n.encounter).name:label(n),status=routeStatus(r,n,chart)
   const sameRow=chart.filter(other=>other!==n&&other.rank===n.rank)
   const gap=Math.min(1,...sameRow.map(other=>Math.abs(other.lane-n.lane)))
   return btn(marker(n.type==='battle'?enemy(n.encounter??n.id).type:n.type)+(can&&r.retry?'<i aria-hidden="true">↻</i>':visited?'<i aria-hidden="true">✓</i>':''),
    ()=>inspect(n,can,status),'trail-node '+(can?'available':visited?'visited':possible.has(n.id)?'future':'closed'),
    'data-node="'+n.id+'" style="--lane:'+lane+'%;--rank:'+rank+'%;--node-width:'+(84*gap-2)+'%" aria-label="'+name+' · '+status+'"'+(current?' aria-current="location"':''))
  }).join('')+'</div></section>'
}
function shopPrices(r){
 const price=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'골드</dd></div>'
 const extras=r.marketEdition===1&&r.items?
  price('유물 '+marketPolicy.relics+'종',marketPolicy.relicPrice)+(marketPolicy.potions?price('포션 '+marketPolicy.potions+'종',marketPolicy.potionPrice):price('무작위 합성',marketPolicy.fusionPrice)):''
 return '<h2 class="stop-title">'+marker('shop')+'길목 상점 <small>보유 '+r.gold+'골드</small></h2>'+
  '<dl class="price-board" aria-label="상품별 단가">'+economy.prices.map((p,i)=>price('T'+(i+1)+' 카드',p)).join('')+
  extras+price('1장 제거',economy.remove)+'</dl>'
}
export function roomDetails(r,n,can,status,{btn,enter,hintsOnly=false}){
 const tale=n.type==='supply'&&supplyAt(r,chartFor(r),n.id)?.story
 const e=n.type==='battle'?enemy(n.encounter??n.id):null
 const details=e?'<small>'+e.type+'전</small><h2>'+e.name+'</h2>':
  n.type==='shop'?shopPrices(r):
  n.type==='camp'?'<h2 class="stop-title">'+marker('camp')+'정비소</h2><p>2장 제거 · 같은 티어 1장 교체'+(r.stageMap===1&&!fusionUsed(r)?' · 2장 합성':'')+' 중 하나</p>':
  tale?'<small>보급소</small><h2>'+tale.title+'</h2><p>'+tale.opening+'</p>':
  '<h2>보급소</h2><p>이 길로 이동하면 '+economy.supply+'골드를 얻습니다.</p>'
 const action=e?(r.retry?'다시 도전':'전투 시작'):n.type==='shop'?'상점 입장':n.type==='camp'?'덱 정비':'보급 받기'
 const chart=chartFor(r),ahead=n.next.map(id=>{
  const next=chart.find(node=>node.id===id)
  return r.stageMap===1&&next.encounter?enemy(next.encounter).name:label(next)
 })
 const exits=ahead.length?'<p class="room-exits"><b>이어지는 길</b> · '+[...new Set(ahead)].join(' / ')+'</p>':''
 let landmark=''
 if(r.roadEdition===2&&chart[0].next.includes(n.id)){
  const shop=chart.find(room=>room.type==='shop')
  const elite=chart.find(room=>room.encounter&&enemy(room.encounter).type==='정예')
  const hint=n.origin===shop.origin?'초반 상점에 닿을 수 있어요.':
   n.origin===elite.origin?'첫 정예인 '+enemy(elite.encounter).name+'에게 도전할 수 있어요.':'초반 상점과 첫 정예를 지나치게 돼요.'
  landmark='<p><b>첫 갈림길</b> · '+hint+'</p>'
 }
 let guide=''
 if(r.stageMap===1&&(can||status==='경로 미리보기')){
  const path=routeRanges(chart).get(n.id)
  const range=path.min===path.max?path.min:path.min+'~'+path.max
  const stops=[path.shop&&'상점',path.camp&&'정비소'].filter(Boolean)
  const tip=stops.length?stops.join('·')+' 경유 가능':'남은 상점·정비소 없음'
  const isBoss=e?.type==='보스'
  const risk=r.lives===1?'마지막 라이프예요. 패배하면 모험이 끝납니다.':
   isBoss?'패배하면 라이프 1개를 잃고 다시 도전합니다.':''
  const retry=can&&r.retry?'지난 전투 '+(r.log.at(-1)?.winner===null?'무승부':'패배')+' · '+(r.attempt+1)+'번째 도전 · 라이프 '+r.lives:''
  guide=(retry?'<p class="retry-info">'+retry+'</p>':'')+
   (!isBoss?'<p class="route-distance">이곳부터 보스까지 <b>'+range+'전</b> · '+tip+'</p>':'')+
   (e&&can?'<p class="room-stakes">승리 시 +'+economy.victory[e.type]+'골드'+(risk?'<br><strong>'+risk+'</strong>':'')+'</p>':'')
 }
 if(hintsOnly)return guide+landmark+exits
 const hint=n.type==='shop'?'표시 가격은 개당 · 상품별 1회 구입':n.type==='camp'?'덱 최소 12장':''
 const go=can?btn(action,()=>enter(n),'gold enter-room'):''
 const entry=hint?'<div class="choice-actions stop-entry"><small>'+hint+'</small>'+go+'</div>':go
 return details+guide+(r.stageMap===1||!e?landmark+exits:'')+(can?entry:'<p class="muted">'+(r.trail.includes(n.id)?'이미 지나온 장소예요.':status==='지나친 갈림길'?'지금 선택한 길에서는 갈 수 없어요.':'이 장소로 이어진 길을 따라가세요.')+'</p>')
}

// Color each reachable subgraph from the first three roads. After a join a
// room can belong to more than one road, so it appears in every relevant view.
export function stageOverview(run){
 const chart=chartFor(run),lookup=new Map(chart.map(n=>[n.id,n]))
 const current=run.trail.at(-1)
 const arms=mask=>[1,2,4].filter(bit=>mask&bit).map(bit=>'arm-'+bit).join(' ')
 function diagram(horizontal){
  const point=n=>{
   const lane=.08+.84*n.lane,row=(n.rank+.5)/17
   return horizontal?[600*row,220*lane]:[320*lane,425*row]
  }
  const lines=chart.flatMap(n=>n.next.map(id=>{
   const to=lookup.get(id),bend=n.via?.[id]
   return '<polyline class="'+arms(n.origin||to.origin)+'" points="'+[n,bend,to].filter(Boolean).map(p=>point(p).join(',')).join(' ')+'"/>'
  }))
  const stops=chart.map(n=>{
   const [x,y]=point(n)
   const kind=n.encounter?enemy(n.encounter).type:n.type
   const shape=kind==='shop'?'<rect x="-5" y="-5" width="10" height="10" rx="1"/>':
    kind==='정예'?'<path d="M0 -6L6 0 0 6 -6 0Z"/>':kind==='보스'?'<path d="M-7 -4l4 2 3 -5 3 5 4 -2 -2 9h-10z"/>':
    kind==='camp'?'<path d="M0 -6l6 11H-6Z"/>':kind==='supply'?'<rect x="-3" y="-3" width="6" height="6"/>':'<circle r="4"/>'
   const title=(n.encounter?enemy(n.encounter).name:label(n))+' · '+routeStatus(run,n,chart)
   return '<g role="button" tabindex="0" data-overview-node="'+n.id+'" aria-label="'+title+'" transform="translate('+x+' '+y+')" class="mini-stop '+arms(n.origin||7)+' kind-'+kind+'"><title>'+title+'</title><circle class="hit" r="'+(horizontal?16:12)+'"/>'+shape+
    (n.id===current?'<circle class="here" r="8"/>':'')+'</g>'
  })
  return '<svg class="mini-map '+(horizontal?'wide':'tall')+'" viewBox="0 0 '+(horizontal?'600 220':'320 425')+'" role="group" aria-label="1스테이지 전체 경로">'+lines.join('')+stops.join('')+'</svg>'
 }
 return '<h2>전체 지도</h2><fieldset class="road-filter"><legend>첫 갈림길에서 이어지는 경로</legend>'+
  ['전체','왼길','가운뎃길','오른길'].map((name,i)=>'<label><input type="radio" name="first-road" value="'+[0,1,2,4][i]+'"'+(i?'':' checked')+'><span>'+name+'</span></label>').join('')+'</fieldset>'+
  diagram(false)+diagram(true)+'<p class="map-legend">● 일반　◆ 정예　♛ 보스　■ 상점　▲ 정비소　▼ 보급소<br>지점을 눌러 길을 확인하세요. 흰 고리는 현재 위치예요.</p>'
}

// Derive the review from completed encounters. Retries do not advance r.step.
export function journeyRecord(r,includeRows=true){
 const count=winner=>r.log.filter(x=>x.winner===winner).length
 const wins=count(0),losses=count(1),draws=count(null)
 const turns=r.log.reduce((n,x)=>n+Number(x.turn),0)
 const victories=r.log.filter(x=>x.winner===0)
 const earned=victories.reduce((n,x)=>n+(Number.isInteger(x.gold)?x.gold:economy.victory[enemy(x.id).type]),0)
 const elites=victories.filter(x=>enemy(x.id).type==='정예').length
 const ledger=r.stageMap===1&&goldLedger(r)
 const money=ledger&&ledger.balance===r.gold?'<div class="journey-gold">출발 '+economy.start+' · 보급소 +'+ledger.supply+' · 상점 −'+ledger.spent+' · 잔액 '+r.gold+'골드</div>':''
 const rows=r.log.map((x,i)=>{
  const foe=enemy(x.id)
  const outcome=x.winner===0?'승리':x.winner===1?'패배':'무승부'
  return '<li><span>'+ (i+1)+'</span><div><small>'+foe.type+'전 · '+Number(x.turn)+'턴</small><br>'+foe.name+
   '</div><b class="'+(x.winner===0?'win':x.winner===1?'loss':'draw')+'">'+outcome+'</b></li>'
 }).join('')
 return '<div class="journey-record"><b>총 '+r.log.length+'전 · '+wins+'승 '+losses+'패 '+draws+'무</b>'+
  '<div>정예 '+elites+'승 · 총 '+turns+'턴 · 전투 수입 '+earned+'골드</div>'+money+'</div>'+
  (includeRows?'<ol class="fight-record" aria-label="전투 기록">'+rows+'</ol>':'')
}

// One stop can have multiple attempts or purchases. Resolve names only from
// catalog IDs, never from text in a save file. Pre-v0.35 saves have no choices.
export function trailRecord(r,name){
 const rooms=new Map(chartFor(r).map(n=>[n.id,n]))
 const choices=r.deckChanges??[]
 let cursor=0
 const rows=r.trail.map((id,index)=>{
  const room=rooms.get(id),foe=room.encounter&&enemy(room.encounter)
  const lines=[]
  if(foe){
   while(cursor<r.log.length&&r.log[cursor].id===foe.id){
    const entry=r.log[cursor++]
    const result=entry.winner===0?'승리　+'+(entry.gold??economy.victory[foe.type])+'골드':
     entry.winner===1?'패배　−1 라이프':'무승부'
    lines.push('<span>'+Number(entry.turn)+'턴 · '+result+'</span>')
    if(r.rulesEdition===relicEdition&&entry.fired&&Object.keys(entry.fired).length){
     const counts=Object.entries(entry.fired).map(([id,n])=>book[id].name+' '+Number(n)+'회')
     lines.push('<span>유물 · '+counts.join(' · ')+'</span>')
    }
    if(entry.winner===0||entry.winner===1&&foe.type!=='보스'&&!usesGrowth(r.rulesEdition))break
   }
  }else if(room.type==='supply'){
   const tale=supplyAt(r,chartFor(r),id)?.story
   const kind=kindOf(choices.find(x=>x.visit===index+1))
   if(tale){
    const [action,ending]=tale.choices[kind]
    lines.push('<span>'+tale.title+' · '+action+'</span><span>'+ending+'</span>')
   }
   if(kind==='gold')lines.push('<span>+'+economy.supply+'골드</span>')
  }
  for(const x of (r.purchases??[]).filter(x=>x.visit===index+1)){
   const old=x.replaced?' · '+book[x.replaced].name+' 교체':''
   lines.push('<span class="added">구입　'+book[x.id].name+' · −'+x.spent+'골드'+old+'</span>')
  }
  for(const x of choices.filter(x=>x.visit===index+1)){
   const payment=x.spent?' · −'+x.spent+'골드':''
   if(!x.added.length&&!x.removed.length)lines.push('<span>보상 건너뜀</span>')
   const fused=x.added.length===1&&x.removed.length===2
   if(x.removed.length)lines.push('<span class="removed">'+(fused?'합성 재료':foe&&usesGrowth(r.rulesEdition)?'보상 대신 제거':'제거')+'　'+x.removed.map(name).join(' · ')+(fused?'':payment)+'</span>')
   if(x.added.length)lines.push('<span class="added">'+(fused?'합성':x.spent?'구입':'획득')+'　'+x.added.map(name).join(' · ')+payment+'</span>')
  }
  return '<li><span>'+(index+1)+'</span><div><b>'+(foe?foe.name:label(room))+'</b>'+lines.join('')+'</div></li>'
 })
 return rows.length?'<ol reversed class="visit-list">'+rows.reverse().join('')+'</ol>':
  '<p>첫 전투를 마치면 이곳에 전투 결과와 덱 선택이 기록됩니다.</p>'
}
