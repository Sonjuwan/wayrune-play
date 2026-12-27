import {ids as art} from './base-art.mjs'
import {card} from './stage-game.mjs'
import {economy} from './stage-journey.mjs'
import {exchanges,supplyDelta,unavailable} from './base-supply.mjs'
import {costOrder,html,cardTile,deckStats} from './stage-cards-view.mjs'
import {displayCardName} from './display.mjs'
import {changePreview} from './stage-deck-links.mjs'
import {pairRows} from './stage-stop-view.mjs'

// 4 columns, 3 rows. Key by sign so the artwork survives reordering the events.
const scenes=['boat','light','net','cart','wing','wheel','reed','stall','star','bridge','book','bell']
function illustration(sign){
 const i=scenes.indexOf(sign)
 return '<span class="tale-scene" data-sign="'+sign+'" aria-hidden="true"><i class="paint'+art['river-tales']+
  '" style="background-position:'+(i%4*100/3)+'% '+Math.floor(i/4)*50+'%"></i></span>'
}
const name=id=>html(displayCardName(card(id)))
const labels={gold:economy.supply+'골드',remove:'카드 1장 제거',swap:'동티어 1장 교환',gift:'T1 카드 1장 획득'}
const glyph={gold:'◉',remove:'−',swap:'⇄',gift:'+'}
export function storySheet(run,event,{btn,open,commit,route,backToMap=()=>''}){
 const {story,gift}=event
 const choiceName=kind=>kind==='gift'?'T1 · '+name(gift)+' 획득':labels[kind]
 const heading='<div class="tale-head">'+illustration(story.sign)+
  '<h2>'+story.title+'</h2><p>'+story.opening+'</p></div>'
 const step=label=>'<div class="tale-step"><small>'+story.title+'</small><h2>'+label+'</h2></div>'
 const back=(fn,label='선택지로')=>btn('‹ '+label,fn,'tale-back')
 function choose(){
  open(()=>'<div class="tale-spread">'+heading+'<div class="tale-options">'+
   '<div class="tale-status"><b>보급소</b><span>덱 '+run.deck.length+'장 · '+run.gold+'골드</span></div>'+
   '<div class="tale-choices">'+Object.entries(story.choices).map(([kind,[label]])=>{
    const why=unavailable(run,kind)
    const select=()=>kind==='gold'?review({kind},choose):kind==='gift'?review({kind,to:gift},choose):slots(kind)
    return btn('<i aria-hidden="true">'+glyph[kind]+'</i><span><b>'+label+'</b><small>'+choiceName(kind)+'</small>'+
     (why?'<em>'+why+'</em>':'')+'</span>',why?null:select,'tale-option','data-tale="'+kind+'"')
   }).join('')+'</div><div class="tale-footer"><details class="tale-route"><summary>이후 경로</summary>'+
    route()+'</details>'+backToMap()+'</div></div></div>')
 }
 function slots(kind){
  open(()=>step(kind==='remove'?'어떤 카드를 덜어 낼까요?':'어떤 카드를 교환할까요?')+
   '<div class="tale-strip">'+back(choose)+'<span>덱 '+run.deck.length+'장 · 보호 중 '+run.protect+'장</span></div>'+
   '<div class="tale-slots">'+costOrder(run.deck).map(({id,index})=>{
    const locked=index>=run.deck.length-run.protect
    const detail=locked?'새 카드 · 보호 중':index===run.items?.forge?'합성 카드':''
    return btn(cardTile(id,{compact:true,label:detail}),locked?null:()=>kind==='swap'?targets(index):
     review({kind,index},()=>slots(kind)),'tale-slot','data-tale-slot="'+index+'"')
   }).join('')+'</div>')
 }
 function targets(index){
  const id=run.deck[index]
  open(()=>step(name(id)+' 교환')+back(()=>slots('swap'),'다른 카드 선택')+
   '<div class="tale-deals">'+exchanges(run,event,id).map(to=>'<article>'+cardTile(to)+
    btn('교환 미리보기',()=>review({kind:'swap',index,to},()=>targets(index)),'tale-target','data-tale-to="'+to+'"')+'</article>').join('')+'</div>')
 }
 function review(choice,goBack){
  const {kind,index}=choice,x=supplyDelta(run,event,choice)
  const changes=()=>{
   if(!x)return '<div class="tale-preview"><b>보유 골드　'+run.gold+' → '+(run.gold+economy.supply)+'</b></div>'
   const diff=changePreview(run.deck,x.removed.length?[index]:[],x.added)
   const face=(id,action)=>'<article>'+cardTile(id,{label:action})+'</article>'
   const pairs=(list,label)=>list.length?'<details><summary>'+label+' '+list.length+'쌍</summary>'+pairRows(list)+'</details>':''
   return '<div class="tale-deals">'+x.removed.map(id=>face(id,'제거')).join('')+x.added.map(id=>face(id,'획득')).join('')+'</div>'+
    '<div class="tale-preview"><b>덱 '+run.deck.length+' → '+diff.next.length+'장 · 평균 '+deckStats(run.deck).average+' → '+deckStats(diff.next).average+'마나</b>'+
    (x.removed.length&&index===run.items?.forge?'<p>합성한 카드가 사라져요. 합성 횟수는 돌아오지 않아요.</p>':'')+
    (diff.lost.length||diff.gained.length?'<details class="pair-more"><summary>연계 변화</summary>'+
     pairs(diff.lost,'사라지는 연계')+pairs(diff.gained,'생기는 연계')+'</details>':'')+'</div>'
  }
  open(()=>step(story.choices[kind][0])+changes()+'<div class="tale-actions choice-actions">'+back(goBack,'다시 선택')+
   btn(choiceName(kind)+' 확정',()=>commit(choice,story.choices[kind][1]),'gold tale-confirm')+'</div>')
 }
 choose()
}
