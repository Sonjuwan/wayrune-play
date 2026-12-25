import {linkHint,linkPanel} from './item-links.mjs'
import {book} from './item-book.mjs'
import {progress,info,upgrade,chooseItem} from './item-state.mjs'
import {badge} from './item-art.mjs'
export {badge}
export const itemTile=(r,id,level=1)=>{
 const x=book[id]
 return '<div class="it-title">'+badge(id)+'<div><small>'+x.theme+' · '+(x.when?(level===2?'진화 유물':'기본 유물'):'일회용 포션')+'</small><h3>'+x.name+'</h3></div></div><p>'+(x.when??x.target)+'</p><strong>'+info(id,level)+'</strong>'+
  (level===1&&x.when?'<small class="it-next">진화 · '+info(id,2)+'</small>':'')+linkHint(r,id)
}
export const growth=x=>x.level===2?'진화 완료':x.spent?'이번 스테이지 진화 완료':x.ready?'진화 가능':x.wins+' / 3연승 · 정예 승리 '+(x.eliteWin?'달성':'필요')
export function itemPage(r,{btn,show,commit,confirmDo},browse=false){
 const t=r.items,ps=progress(r),o=t.pending
 const list=(kind,replace)=>{
  const rows=kind==='relic'?ps:t.vials.map(id=>id&&{id})
  return '<div class="it-grid">'+rows.map((x,i)=>{
   if(!x)return '<div class="it-card it-empty">빈칸 '+(i+1)+'</div>'
   const text=itemTile(r,x.id,x.level)+(kind==='relic'?'<small class="it-next">'+growth(x)+'</small>':'')
   return replace?btn(text+'<em>이 칸 교체</em>',()=>replace(i),'it-card','data-replace="'+i+'"'):'<div class="it-card">'+text+'</div>'
  }).join('')+'</div>'
 }
 if(browse)return '<h2>보유 포션</h2>'+linkPanel(r)+list('potion')+'<h2>보유 유물</h2>'+list('relic')+'<p>장착 후 정예 승리를 포함한 3연승으로 보스전 전에 하나를 진화시킬 수 있어요. 전투 유물은 한 전투에서 한 번씩 발동합니다.</p>'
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
 const content=evolve?ps.map((x,i)=>x?.ready?btn(itemTile(r,x.id,2)+'<em>진화하기</em>',()=>confirmDo(book[x.id].name+'을 진화시킬까요? 이번 스테이지에 한 번만 가능합니다.',()=>{upgrade(r,i);commit()},'진화 확정'),'it-card','data-evolve="'+i+'"'):'').join(''):
  o.ids.map(id=>btn(itemTile(r,id)+'<em>'+(o.kind==='relic'?'장착':'획득')+'</em>',()=>take(id),'it-card','data-pick="'+id+'"')).join('')
 return '<section class="it-page"><small>'+(evolve?'정예 승리 포함 3연승':o.n?o.n+'전 생존':'모험 출발')+'</small><h1>'+title+'</h1><p>'+
  (evolve?'스테이지당 한 번만 진화할 수 있어요.':o.kind==='relic'?'세 칸까지 장착 · 전투 효과는 한 전투에 한 번 발동합니다.':'같은 종류도 별도 칸에 보관하고 내 턴에 한 병씩 사용합니다.')+
  '</p><div class="it-grid">'+content+'</div><div class="it-actions">'+btn('보유품 보기',()=>show(itemPage(r,{btn,show,commit,confirmDo},true),'it-replace'))+
  btn(evolve?'진화 보류':'이번 보상 포기',()=>{if(evolve){upgrade(r,null);commit()}else confirmDo('이번 보상을 포기할까요?',()=>{chooseItem(r,null);commit()},'포기 확정')},'it-skip')+'</div></section>'
}

// The shop supplies a quoted list. Looking, changing the selected slot and
// cancelling do not write to the run. Only the final action calls purchase.
export function marketShelf(r,quotes,{btn,open,cancel,purchase,browse}){
 if(!quotes.length)return ''
 const t=r.items
 function review(index,slot){
  const {id,slots,relic,free,price,left,reason}=quotes[index]
  const name=book[id].name
  const replace=free<0,chosen=replace?slot:free
  const old=replace&&chosen!==undefined?slots[chosen]:null
  const previous=old?.id??old
  const current=previous?'<article class="it-card">'+itemTile(r,previous,old.level)+
   (relic?'<small class="it-next">'+growth(progress(r)[chosen])+'</small>':'')+'</article>':''
  const compare='<div class="it-grid">'+current+'<article class="it-card">'+itemTile(r,id)+'</article></div>'
  const summary='<div class="market-quote">'+name+' · '+price+'골드　'+(reason||r.gold+' → '+left+'골드')+'</div>'
  const heading=previous?'교체 후 사라지는 물품과 새 상품':replace?'교체할 칸을 선택하세요':'상품 확인'
  let actions=''
  if(!reason){
   if(replace){
    const options=slots.map((x,i)=>{
     const key=x.id??x
     return btn(badge(key)+'<span>'+Number(i+1)+'번 · '+book[key].name+(x.level===2?' (진화)':'')+'</span>',()=>open(()=>review(index,i)),
      'market-slot','data-market-slot="'+i+'" aria-pressed="'+(chosen===i)+'"')
    }).join('')
    actions+='<div class="market-slots">'+options+'</div>'
   }
   if(previous)actions+='<p>확정하면 '+book[previous].name+'이 사라지고 '+name+'이 '+(chosen+1)+'번 칸에 들어갑니다.</p>'
  }
  return '<h2>'+heading+'</h2>'+summary+compare+actions+'<div class="center">'+btn('취소',cancel,'market-cancel')+
   (reason||chosen===undefined?'':btn((replace?'교체 구입':'구입 확정')+' · '+price+'골드',()=>purchase(index,chosen),'gold','data-market-buy="'+index+'"'))+'</div>'
 }
 return '<section class="market-goods" aria-label="유물과 포션 판매"><div class="market-heading"><h2>유물과 포션</h2>'+
  btn('보유품 보기 · 유물 '+t.stage.slots.filter(Boolean).length+'/3 · 포션 '+t.vials.filter(Boolean).length+'/3',browse,'it-bag')+
  '</div><div class="market-stock">'+quotes.map(({id,price,left,reason,sold},index)=>{
   const x=book[id]
   return btn(badge(id)+'<span><small>'+x.type+' · '+price+'골드</small><b>'+x.name+'</b><em>'+(reason||'구입 후 '+left+'골드')+'</em></span>',
    sold?null:()=>open(()=>review(index)),'market-product','data-market="'+id+'" aria-haspopup="dialog"')
  }).join('')+'</div></section>'
}
