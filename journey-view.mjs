import {chartFor,economy,reachable} from './journey.mjs'
import {ids as art} from './art.mjs'
import {enemies} from './data.mjs'

const regionNames=['나루 초소','종루 시장','성문 고원']
const enemy=id=>enemies.find(e=>e.id===id)
const symbols={일반:'⚔',정예:'✦',보스:'♛',shop:'▤',supply:'◆',camp:'⚒'}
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
export function journeyMap(r,{btn,inspect,overview}){
 const staged=r.stageMap===1,region=staged?1:Math.ceil(r.step/4),chart=chartFor(r),open=reachable(r,chart)
 const possible=new Set(open)
 for(const n of chart)if(possible.has(n.id))for(const id of n.next)possible.add(id)
 const progress=staged?'1스테이지 · '+r.trail.length+'곳 방문':'지역 '+region+' / 3 · '+r.step+'/12전'
 const broad=r.roadEdition===2
 const control=broad?btn('전체 지도',()=>overview(),'route-overview-trigger'):'<span class="map-key">금빛 테두리 · 이동 가능</span>'
 return '<div class="stage-head"><div><small>'+progress+'</small><h1>'+regionNames[region-1]+'</h1></div>'+control+'</div>'+
  '<section class="trail-board'+(staged?' stage-one-map':'')+(broad?' branch-map':'')+'" aria-label="지역 경로 지도"><span aria-hidden="true" class="trail-backdrop paint paint'+art['landscape-'+(region-1)]+'"></span><div class="trail-frame">'+roads(chart,r,open,possible,false)+roads(chart,r,open,possible,true)+chart.map(n=>{
   const visited=r.trail.includes(n.id),can=open.includes(n.id),current=r.trail.at(-1)===n.id
   const [lane,rank]=pos(chart,n),name=staged&&n.encounter?enemy(n.encounter).name:label(n),status=can?(r.retry?'재도전':'이동 가능'):current?'현재 위치':visited?'방문 완료':possible.has(n.id)?'경로 미리보기':'지나친 갈림길'
   const parallel=!staged&&n.encounter&&chart.some(m=>m!==n&&m.encounter===n.encounter)
   const exits=parallel?n.next.map(id=>label(chart.find(m=>m.id===id))):[]
   const sign=exits.includes('상점')?'상점길':exits.includes('보급소')?'보급로':exits.includes('보스전')?'보스길':''
   const sameRow=chart.filter(other=>other!==n&&other.rank===n.rank)
   const gap=Math.min(1,...sameRow.map(other=>Math.abs(other.lane-n.lane)))
   return btn('<span class="trail-icon" aria-hidden="true">'+symbols[n.type==='battle'?enemy(n.encounter??n.id).type:n.type]+(sign?' <small>'+sign+'</small>':'')+'</span><b>'+name+'</b>'+(visited?'<i aria-hidden="true">✓</i>':''),
    ()=>inspect(n,can,status),'trail-node '+(can?'available':visited?'visited':possible.has(n.id)?'future':'closed'),
    'data-node="'+n.id+'" style="--lane:'+lane+'%;--rank:'+rank+'%;--node-width:'+(84*gap-2)+'%" aria-label="'+name+(sign?' · '+sign:'')+' · '+status+'"'+(current?' aria-current="location"':''))
  }).join('')+'</div></section>'
}
export function roomDetails(r,n,can,status,{btn,enter}){
 const e=n.type==='battle'?enemy(n.encounter??n.id):null
 const details=e?'<small>'+e.type+'전 · '+e.hero+'</small><h2>'+e.name+'</h2><p>체력 '+e.hp+' · 덱 '+e.deck.length+'장 · 승리 +'+economy.victory[e.type]+'골드</p><p>'+e.plan+'</p><h3>대응</h3><p>'+e.counter+'</p>':
  n.type==='shop'?'<h2>길목 상점</h2><p>카드 세 장을 낱장으로 판매합니다. 덱에서 카드 한 장을 제거할 수도 있어요.</p>':
  n.type==='camp'?'<h2>정비소</h2><p>덱에서 한 장을 제거하거나 같은 티어의 카드로 교체할 수 있어요.</p>':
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
 return details+landmark+exits+(can?btn(action,()=>enter(n),'gold enter-room'):'<p class="muted">'+(r.trail.includes(n.id)?'이미 지나온 장소예요.':status==='지나친 갈림길'?'지금 선택한 길에서는 갈 수 없어요.':'이 장소로 이어진 길을 따라가세요.')+'</p>')
}

// Color each reachable subgraph from the first three roads. After a join a
// room can belong to more than one road, so it appears in every relevant view.
export function stageOverview(run){
 const chart=chartFor(run),lookup=new Map(chart.map(n=>[n.id,n]))
 const current=run.trail.at(-1)??chart[0].id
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
   return '<g transform="translate('+x+' '+y+')" class="mini-stop '+arms(n.origin||7)+' kind-'+kind+'"><title>'+(n.encounter?enemy(n.encounter).name:label(n))+'</title>'+shape+
    (n.id===current?'<circle class="here" r="8"/>':'')+'</g>'
  })
  return '<svg class="mini-map '+(horizontal?'wide':'tall')+'" viewBox="0 0 '+(horizontal?'600 220':'320 425')+'" role="img" aria-label="1스테이지 전체 경로">'+lines.join('')+stops.join('')+'</svg>'
 }
 return '<h2>전체 지도</h2><fieldset class="road-filter"><legend>첫 갈림길에서 이어지는 경로</legend>'+
  ['전체','왼길','가운뎃길','오른길'].map((name,i)=>'<label><input type="radio" name="first-road" value="'+[0,1,2,4][i]+'"'+(i?'':' checked')+'><span>'+name+'</span></label>').join('')+'</fieldset>'+
  diagram(false)+diagram(true)+'<p class="map-legend">◎ 현재 위치　 ● 전투　 ◆ 정예　 ■ 상점　 ▲ 정비소　 ▪ 보급소</p>'
}
