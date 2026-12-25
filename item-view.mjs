import {book} from './item-book.mjs'
import {progress,info,upgrade,chooseItem} from './item-state.mjs'
const paths=[
 'M7 10H14V16H20V10H28V16H34V10H41V38H7ZM19 38V30A5 5 0 0 1 29 30V38',
 'M6 30L11 14L19 21L24 15L29 21L37 14L42 30L31 40H17ZM14 27L20 30M34 27L28 30M21 34H27L24 37Z',
 'M24 4V44M7 14L41 34M7 34L41 14M17 10L24 16L31 10M17 38L24 32L31 38M9 21L17 20L15 13M33 35L31 28L39 27',
 'M7 30L19 18L25 24L37 12M27 12H37V22M10 39L22 27M25 36L38 23',
 'M24 42V22Q24 7 40 8Q39 23 24 23M23 32Q8 32 8 17Q23 16 23 32M13 42H35',
 'M19 7H29V19H41V29H29V41H19V29H7V19H19Z',
 'M24 5Q8 25 10 31Q12 42 24 42Q36 42 38 31Q40 25 24 5ZM17 30Q17 35 23 36',
 'M24 5L40 11V22Q39 36 24 42Q8 35 8 22V11ZM24 14L30 23L24 32L18 23Z',
 'M29 4L10 27H21L19 44L39 19H27Z',
 'M6 18H16V38H6ZM19 9H29V38H19ZM32 18H42V38H32ZM3 41H45',
 'M14 39V32C1 17 15 6 24 6S47 17 34 32V39H14ZM17 21H19V24H17ZM29 21H31V24H29ZM21 40V34M27 40V34',
 'M11 16L7 18L13 39L17 38M18 13L16 13L17 39M21 9H38V39H21ZM26 24L30 18L34 24L30 30Z',
 'M7 41L19 29M10 23L25 38M16 27L31 9L41 7L39 17L22 32M22 25L35 13',
 'M4 24Q24 1 44 24Q24 47 4 24ZM24 15A9 9 0 1 0 24 33A9 9 0 1 0 24 15M24 21V27',
 'M24 4L29 19L44 24L29 29L24 44L19 29L4 24L19 19ZM24 19L29 24L24 29L19 24Z'
]
const colors=['#79b7ec','#afd76f','#7ce4f2','#efad7c','#78cf95','#fa9fb1','#ea756c','#f4d27e','#baabff','#86d0be','#cc9cde','#8fc2fa','#ed9c85','#b5a4f2','#edd291']
const themes=['성벽','사냥','서리','연속 사용','성장','치유','희생','보호막','과부하','전열','유언','손패','무기','비밀','여정']
export function badge(id){
 const x=book[id],i=themes.indexOf(x.theme),color=colors[i]
 const potion=x.type==='포션',n=Number(id.slice(1)),j=(n-1)%4
 const outline=potion?['M24 10V22A22 22 0 1 0 40 22V10Z','M23 10V23L9 34V55L17 62H47L55 55V34L41 23V10Z','M23 10V23L5 55L9 62H55L59 55L41 23V10Z','M24 10V21L8 44L24 62H40L56 44L40 21V10Z'][j]:
 ['M32 3L59 18V47L32 63L5 47V18Z','M32 2L62 32L32 63L2 32Z','M32 3A29 29 0 1 0 32 61A29 29 0 1 0 32 3','M12 7H52L58 15V46L32 63L6 46V15Z'][j]
 return '<svg viewBox="0 0 64 68" aria-hidden="true"><path fill="#112535" stroke="'+(potion?'#dbedf3':'#f1c268')+'" stroke-width="3" d="'+outline+'"/>'+
 (potion?'<path d="M22 4H42V15H22Z" fill="#ca8c4f"/><circle cx="32" cy="42" r="17" fill="'+color+'"/>':'<circle cx="32" cy="32" r="19" fill="'+color+'" fill-opacity=".14"/>')+
 '<path transform="translate(14 '+(potion?24:14)+') scale(.75)" stroke="'+(potion?'#0a1925':color)+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.5" d="'+paths[i]+'"/></svg>'
}
const tile=(id,level=1)=>{
 const x=book[id]
 return '<div class="it-title">'+badge(id)+'<div><small>'+x.theme+' · '+(x.when?(level===2?'진화 유물':'기본 유물'):'일회용 포션')+'</small><h3>'+x.name+'</h3></div></div><p>'+(x.when??x.target)+'</p><strong>'+info(id,level)+'</strong>'+
  (level===1&&x.when?'<small class="it-next">진화 · '+info(id,2)+'</small>':'')
}
export const growth=x=>x.level===2?'진화 완료':x.spent?'이번 스테이지 진화 완료':x.ready?'진화 가능':x.wins+' / 3연승 · 정예 승리 '+(x.eliteWin?'달성':'필요')
export function itemPage(r,{btn,show,commit,confirmDo},browse=false){
 const t=r.items,ps=progress(r),o=t.pending
 const list=(kind,replace)=>{
  const rows=kind==='relic'?ps:t.vials.map(id=>id&&{id})
  return '<div class="it-grid">'+rows.map((x,i)=>{
   if(!x)return '<div class="it-card it-empty">빈칸 '+(i+1)+'</div>'
   const text=tile(x.id,x.level)+(kind==='relic'?'<small class="it-next">'+growth(x)+'</small>':'')
   return replace?btn(text+'<em>이 칸 교체</em>',()=>replace(i),'it-card','data-replace="'+i+'"'):'<div class="it-card">'+text+'</div>'
  }).join('')+'</div>'
 }
 if(browse)return '<h2>보유 포션</h2>'+list('potion')+'<h2>보유 유물</h2>'+list('relic')+'<p>장착 후 정예 승리를 포함한 3연승으로 보스전 전에 하나를 진화시킬 수 있어요. 전투 유물은 한 전투에서 한 번씩 발동합니다.</p>'
 const evolve=t.evolve
 const title=evolve?'진화할 유물을 고르세요':o.kind==='relic'?'유물을 하나 고르세요':'포션을 한 병 고르세요'
 const take=id=>{
  const slots=o.kind==='relic'?t.stage.slots:t.vials
  const i=slots.indexOf(null)
  const apply=idx=>{chooseItem(r,id,idx);commit()}
  if(i!==-1)return apply(i)
  show('<h2>'+book[id].name+' · 교체할 칸 선택</h2><p>기존 물품은 사라집니다. 닫으면 처음 선택으로 돌아갑니다.</p>'+list(o.kind,j=>
   confirmDo(book[slots[j]?.id??slots[j]].name+' 대신 '+book[id].name+'을 받을까요?',()=>apply(j),'교체 확정')),'it-replace')
 }
 const content=evolve?ps.map((x,i)=>x?.ready?btn(tile(x.id,2)+'<em>진화하기</em>',()=>confirmDo(book[x.id].name+'을 진화시킬까요? 이번 스테이지에 한 번만 가능합니다.',()=>{upgrade(r,i);commit()},'진화 확정'),'it-card','data-evolve="'+i+'"'):'').join(''):
  o.ids.map(id=>btn(tile(id)+'<em>'+(o.kind==='relic'?'장착':'획득')+'</em>',()=>take(id),'it-card','data-pick="'+id+'"')).join('')
 return '<section class="it-page"><small>'+(evolve?'정예 승리 포함 3연승':o.n?o.n+'전 생존':'모험 출발')+'</small><h1>'+title+'</h1><p>'+
  (evolve?'스테이지당 한 번만 진화할 수 있어요.':o.kind==='relic'?'세 칸까지 장착 · 전투 효과는 한 전투에 한 번 발동합니다.':'같은 종류도 별도 칸에 보관하고 내 턴에 한 병씩 사용합니다.')+
  '</p><div class="it-grid">'+content+'</div><div class="it-actions">'+btn('보유품 보기',()=>show(itemPage(r,{btn,show,commit,confirmDo},true),'it-replace'))+
  btn(evolve?'진화 보류':'이번 보상 포기',()=>{if(evolve){upgrade(r,null);commit()}else confirmDo('이번 보상을 포기할까요?',()=>{chooseItem(r,null);commit()},'포기 확정')},'it-skip')+'</div></section>'
}
