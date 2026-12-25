import {card,byId} from './game.mjs'
import {economy} from './journey.mjs'
import {exchanges,supplyDelta,unavailable} from './supply.mjs'
import {costOrder,html,cardFacts,deckStats} from './cards-view.mjs'
import {displayCardName} from './display.mjs'
import {changePreview} from './deck-links.mjs'
import {pairRows} from './stop-view.mjs'

// Original line drawings on the water. Each tale has its own silhouette.
const marks={
 boat:'M18 66Q67 75 127 62L115 81H37ZM69 67V14L103 55L69 60M61 22L61 60L33 54Z',
 light:'M46 83L60 38H86L98 83ZM55 38V33H91V38ZM60 33V17H86V33M54 17L73 6L92 17ZM69 83V68Q73 62 78 68V83M57 48L88 58M54 59L74 65M72 18V32',
 net:'M22 48Q56 6 98 46L124 27L117 48L124 69L98 50Q56 90 22 48ZM43 32Q59 48 43 65M53 28L73 15L80 33M62 55L74 48L62 41ZM38 44h1',
 cart:'M30 33H114L105 61H39ZM32 40L15 22H7M51 33L55 60M72 33V59M93 33L89 60M53 55a14 14 0 1 0 .1 0M94 55a14 14 0 1 0 .1 0M44 33V17H69V33M75 33L82 12L106 22L102 33',
 wing:'M21 69V35H89V78H21ZM21 35L55 60L89 35M85 38Q67 10 122 9Q125 49 85 38ZM109 20L68 61M97 31V24M101 27H112',
 wheel:'M73 14a33 33 0 1 0 .1 0M73 40a7 7 0 1 0 .1 0M73 7V40M73 54V87M33 47H66M80 47H113M45 19L68 42M78 52L101 75M45 75L68 52M78 42L101 19',
 reed:'M21 86Q20 52 9 43M21 81L32 58M60 84V63L83 73L76 83M69 63V86M109 34L87 28Q72 14 68 30C68 40 85 42 75 49Q51 35 31 58Q88 76 87 49Q87 43 80 36ZM39 56L68 52M122 86V39M122 66L134 49',
 stall:'M31 46V85H115V46M28 63H118V72H28ZM19 35L38 12H107L127 35Q118 55 100 36Q85 55 73 36Q59 55 46 36Q30 55 19 35ZM46 36L56 12M73 36V12M100 36L90 12M51 63V51H69V63',
 star:'M72 6L82 34L115 43L82 53L72 82L62 53L30 43L62 34ZM72 28L79 43L72 60L65 43ZM116 14V29M109 21H123M39 63V79M31 71H47',
 bridge:'M9 57Q72 5 136 57V71Q72 19 9 71ZM13 54V32M133 54V32M41 38V22M104 38V22M72 31V12M13 35Q72 1 133 35M30 58V84M114 58V84M49 84Q72 24 95 84',
 book:'M72 30Q44 13 17 21V73Q45 65 72 82Q98 65 127 73V21Q98 13 72 30V82M30 34L56 39M30 47L56 52M87 40L114 33M87 53L114 46M98 23V61L105 54L113 59V20',
 bell:'M73 6V16M41 64Q51 54 51 41Q51 16 73 16Q95 16 95 41Q95 54 105 64Q82 73 41 64ZM64 69Q73 90 82 69M40 21Q32 31 34 42M105 21Q113 31 111 42M25 14Q14 28 17 43M120 14Q131 28 128 43'
}
function emblem(sign){
 return '<svg class="tale-art" viewBox="0 0 146 104" aria-hidden="true">'+
  '<circle cx="73" cy="48" r="43" fill="currentColor" opacity=".11"/>'+
  '<g stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
  '<path opacity=".6" d="M12 91h51m5 0h13m11 0h42M27 97h32m22 0h35M61 102h23M10 64h12m-6-6v12m98-8h16m-8-8v16"/>'+
  '<path stroke-width="3" d="'+marks[sign]+'"/></g></svg>'
}
const name=id=>html(displayCardName(card(id)))
const labels={gold:economy.supply+'골드',remove:'카드 1장 제거',swap:'동티어 1장 교환',gift:'T1 카드 1장 획득'}
const glyph={gold:'◉',remove:'−',swap:'⇄',gift:'+'}
export function storySheet(run,event,{btn,open,commit,route}){
 const {story,gift}=event
 const choiceName=kind=>kind==='gift'?'T1 · '+name(gift)+' 획득':labels[kind]
 const heading='<div class="tale-head">'+emblem(story.sign)+'<div><small>나루 초소　 /　보급소</small><h2>'+story.title+'</h2><p>'+story.opening+'</p></div></div>'
 const step=label=>'<div class="tale-step"><small>'+story.title+'</small><h2>'+label+'</h2></div>'
 const back=(fn,label='선택지로')=>btn('‹ '+label,fn,'tale-back')
 function choose(){
  open(()=>heading+'<div class="tale-strip"><b>한 가지를 선택하세요</b><span>덱 '+run.deck.length+'장 · '+run.gold+'골드</span></div>'+
   '<div class="tale-choices">'+Object.entries(story.choices).map(([kind,[label]])=>{
    const why=unavailable(run,kind)
    const select=()=>kind==='gold'?review({kind},choose):kind==='gift'?review({kind,to:gift},choose):slots(kind)
    return btn('<i aria-hidden="true">'+glyph[kind]+'</i><span><b>'+label+'</b><small>'+choiceName(kind)+'</small>'+
     (why?'<em>'+why+'</em>':'')+'</span>',why?null:select,'tale-option','data-tale="'+kind+'"')
   }).join('')+'</div><div class="tale-route">'+route()+'</div>')
 }
 function slots(kind){
  open(()=>step(kind==='remove'?'어떤 카드를 덜어 낼까요?':'어떤 카드를 교환할까요?')+
   '<div class="tale-strip">'+back(choose)+'<span>덱 '+run.deck.length+'장 · 보호 중 '+run.protect+'장</span></div>'+
   '<div class="tale-slots">'+costOrder(run.deck).map(({id,index})=>{
    const locked=index>=run.deck.length-run.protect
    const detail=locked?'새 카드 · 보호 중':index===run.items?.forge?'합성 카드':card(id).cost+'마나'
    return btn('<small>T'+byId.get(id).tier+' · '+detail+'</small><b>'+name(id)+'</b>',locked?null:()=>kind==='swap'?targets(index):
     review({kind,index},()=>slots(kind)),'tale-slot','data-tale-slot="'+index+'"')
   }).join('')+'</div>')
 }
 function targets(index){
  const id=run.deck[index]
  open(()=>step(name(id)+' 교환')+back(()=>slots('swap'),'다른 카드 선택')+
   '<div class="tale-deals">'+exchanges(run,event,id).map(to=>'<article><b>'+name(to)+'</b>'+cardFacts(to)+
    btn('교환 미리보기',()=>review({kind:'swap',index,to},()=>targets(index)),'tale-target','data-tale-to="'+to+'"')+'</article>').join('')+'</div>')
 }
 function review(choice,goBack){
  const {kind,index}=choice,x=supplyDelta(run,event,choice)
  const changes=()=>{
   if(!x)return '<div class="tale-preview"><b>보유 골드　'+run.gold+' → '+(run.gold+economy.supply)+'</b><p>덱은 그대로 유지합니다.</p></div>'
   const diff=changePreview(run.deck,x.removed.length?[index]:[],x.added)
   const face=(id,action)=>'<article><b>'+action+'　'+name(id)+'</b>'+cardFacts(id)+'</article>'
   const pairs=(list,label)=>list.length?'<details><summary>'+label+' '+list.length+'쌍</summary>'+pairRows(list)+'</details>':''
   return '<div class="tale-deals">'+x.removed.map(id=>face(id,'제거')).join('')+x.added.map(id=>face(id,'획득')).join('')+'</div>'+
    '<div class="tale-preview"><b>덱 '+run.deck.length+' → '+diff.next.length+'장 · 평균 '+deckStats(run.deck).average+' → '+deckStats(diff.next).average+'마나</b>'+
    (x.removed.length&&index===run.items?.forge?'<p>합성한 카드가 사라져요. 합성 횟수는 돌아오지 않아요.</p>':'')+
    (pairs(diff.lost,'사라지는 연계')+pairs(diff.gained,'생기는 연계')||'<p>등록된 연계는 그대로예요.</p>')+'</div>'
  }
  open(()=>step(story.choices[kind][0])+changes()+'<div class="tale-actions">'+back(goBack,'다시 선택')+
   btn(choiceName(kind)+' 확정',()=>commit(choice,story.choices[kind][1]),'gold tale-confirm')+'</div>')
 }
 choose()
}
