import * as legacyView from './edition-view.mjs'
import * as growthView from './growth.mjs'
import * as stageView from './stage-edition-view.mjs'
import * as baseView from './base-edition-view.mjs'
import {gameFor,startAdventure,saveRun,restoreRun,exportRun,readTransfer} from './run-store.mjs'
import {releasePolicy as limits} from './release-policy.mjs'
import {book} from './item-book.mjs'
import {outpostEnding} from './encounter-view.mjs'
import {installation,guide,gameURL,installedFullscreen,displayWindow,fullscreenElement} from './install.mjs'
import {mainMenu,classMenu,updates,icon,ended,version} from './menu.mjs'
import {buildParam,checkpoint,SaveConflict,compareVersions,resumeParam} from './update.mjs'
import {bindUpdatePanel,updateControls} from './update-panel.mjs'
import {displayCardName,speeds,nextSpeed} from './display.mjs'
import {chapterSoundtrack,scoreFor} from './chapter-music.mjs'
import {protectGameTouches,guardOfflineOrientation,toggleLandscape,quickLandscape,landscapeControl,watchLandscape,watchFullscreen} from './battle-screen.mjs'
protectGameTouches(document)
guardOfflineOrientation()
function credits(){
 show('<h2>전투 음악</h2>'+chapterSoundtrack.map((t,i)=>'<p><b>'+legacyView.g.enemies[i].name+' · '+t.title+'</b><br>'+t.artist+' · <a href="'+t.source+'" target="_blank" rel="noopener">출처</a><br>'+(t.credit||'')+' '+(t.licenseUrl?'<a href="'+t.licenseUrl+'" target="_blank" rel="noopener">'+t.license+'</a>':t.license)+'</p>').join(''))
}
import * as sound from './battle-sound.mjs'
import {rewardPreviews} from './reward-preview.mjs'
import {battleFxQuality,setBattleFxQuality} from './battle-fx-quality.mjs'
let speed='normal'
try{const v=localStorage.getItem('wayrune.speed');if(Object.hasOwn(speeds,v))speed=v}catch{}
for(const type of ['pointerdown','click','keydown'])document.addEventListener(type,sound.unlockBattleSound,true)
function wakeAudio(){if(!document.hidden)sound.unlockBattleSound()}
document.addEventListener('visibilitychange',wakeAudio)
window.addEventListener('pageshow',wakeAudio)
function settings(page='audio'){
 if(!['audio','effects','other'].includes(page))page='audio'
 actions.length=modalStart
 const tabs=[['audio','오디오'],['effects','전투 연출'],['other','기타']]
 const tabBar='<nav class="wr-settings-tabs" aria-label="설정 분류">'+tabs.map(([id,label])=>btn(label,()=>settings(id),'wr-setting-tab'+(id===page?' is-current':''))).join('')+'</nav>'
 const volume=(label,value,channel)=>'<label>'+label+'<input data-channel="'+channel+'" aria-label="'+label+' 크기" type="range" min="0" max="100" value="'+value+'"><output>'+value+'%</output></label>'
 const option=(name,label,fn)=>btn('<span>'+name+'</span><strong>'+label+'</strong>',()=>{fn();settings(page)})
 const quality=battleFxQuality()
 let content
 if(page==='audio')content='<div class="options">'+option('게임 소리',sound.battleSoundEnabled()?'켜짐':'꺼짐',()=>sound.setBattleSound(!sound.battleSoundEnabled()))+'</div><div class="volumes">'+volume('효과음',sound.battleSoundVolume(),'effects')+volume('배경음',sound.chapterMusicVolume(),'music')+'</div>'
 else if(page==='effects')content='<div class="options">'+option('전투 속도',speeds[speed],()=>{speed=nextSpeed(speed)})+option('시각 효과',({auto:'자동',economy:'절약',rich:'고화질'})[quality],()=>setBattleFxQuality(({auto:'economy',economy:'rich',rich:'auto'})[quality]))+'</div>'
 else content='<div class="wr-setting-grid">'+(installedFullscreen()?'':btn('가로 전체화면 전환',async()=>notify(await toggleLandscape())))+btn('게임 업데이트',openUpdates)+btn('음악 제작자',credits,'music-credit')+'</div>'
 const exit=screen==='run'?btn('게임 나가기',()=>go('home',true),'wr-exit-game'):''
 show('<div class="wr-settings-heading"><h2>설정</h2>'+exit+'</div>'+tabBar+'<section class="wr-main-settings-content">'+content+'</section>','settings wr-tabbed-settings')
 modal.querySelectorAll('.wr-setting-tab').forEach((b,i)=>{b.dataset.settingsTab=tabs[i][0];b.setAttribute('aria-pressed',String(tabs[i][0]===page))})
 modal.querySelectorAll('input[data-channel]').forEach(input=>input.oninput=()=>{
  input.nextElementSibling.textContent=input.value+'%'
  if(input.dataset.channel==='music')sound.setChapterMusicVolume(+input.value)
  else sound.setBattleSoundVolume(+input.value)
 })
}
import {getHeroPower} from './hero-powers.mjs'
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),key='wayrune.adventure.040'
const views=new Map([legacyView,baseView,stageView,growthView.previous,growthView.prior,growthView].map(v=>[v.g,v]))
let view=growthView
const growing=()=>view===growthView||view===growthView.previous||view===growthView.prior
const previews=rewardPreviews(app,(host,id)=>view.mountRewardFace(host,id))
let releaseReader
function clearReader(){releaseReader?.();releaseReader=null}
let r=null,actions=[],selected=[],group=-1,toast,storage=true
let screen='home',unreadable=false,lastStored=null,conflict=false
let clockStart=null,clockOwner=null,suspended=false
function updateClock(active=screen==='run'&&!document.hidden&&!suspended){
 const now=performance.now()
 if(clockStart!==null)clockOwner.playMs+=Math.max(0,now-clockStart)
 clockOwner=r
 clockStart=active&&r?.stageMap===1&&!ended(r)?now:null
}
function loadRun(){
 try{
  const raw=localStorage.getItem(key)
  lastStored=raw
  const saved=raw?restoreRun(raw):null
  r=saved;storage=true;unreadable=false;conflict=false
 }catch{r=null;storage=false;unreadable=true}
}
loadRun()
function notify(msg){const n=document.querySelector('#notice');n.textContent=msg;clearTimeout(toast);toast=setTimeout(()=>n.textContent='',3600)}
function store(){
 updateClock()
 if(!r)return
 try{
  const raw=saveRun(r)
  checkpoint(localStorage,key,lastStored,raw)
  lastStored=raw;storage=true;unreadable=false;conflict=false
 }catch(err){
  storage=false
  conflict=err instanceof SaveConflict
 }
}
function reloadLatest(){
 if(window.confirm('이 탭에서 저장하지 못한 진행을 닫고 최신 기록을 불러올까요?'))location.reload()
}
function btn(label,fn,cls='',attrs=''){return '<button class="'+cls+'" '+attrs+' '+(fn?'data-n="'+(actions.push(fn)-1)+'"':'disabled')+'>'+label+'</button>'}
let modalStart=0
function show(html,kind=''){
 previews.hide();clearReader()
 modal.className='sheet '+kind
 modal.innerHTML='<div class="sheet-scroll">'+html+'</div>'+btn(icon('close')+'<span>닫기</span>',()=>modal.close(),'dismiss')
 // Keep irreversible actions outside the scrolling detail pane.
 const footer=modal.querySelector('.choice-actions')
 if(footer)modal.insertBefore(footer,modal.querySelector('.dismiss'))
 modal.querySelector('.sheet-scroll').scrollTop=0
 modal.setAttribute('aria-label',modal.querySelector('h2')?.textContent||'게임 정보')
 if(!modal.open)modal.showModal()
 modal.querySelector('.dismiss').focus({preventScroll:true})
}
// If a player opens the last visible row, expose its effect in the same pane.
modal.addEventListener('toggle',e=>{
 if(e.target.open&&e.target.matches('.deck-browser .deck-entry'))e.target.scrollIntoView({block:'nearest'})
},true)
modal.addEventListener('close',()=>{if(!modal.open){clearReader();modal.replaceChildren();actions.length=Math.min(modalStart,actions.length)}})
function confirmDo(msg,fn,label='확인'){
 show('<h2>'+msg+'</h2><div class="center">'+btn('취소',()=>modal.close())+btn(label,fn,'gold')+'</div>','question')
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-n]')
 if(!b){if(ev.target===modal)modal.close();return}
 try{actions[b.dataset.n](b)}catch(err){console.error(err);notify(err.message)}
})

const tips=['방어도 +2','적 영웅에게 피해 2','대상에게 피해 1','1/2 단검 장착','이번 턴 공격력 +1, 방어도 +1','대상의 생명력 2 회복','카드 1장 뽑고 자신에게 피해 2','1/1 보병 소환','무작위 기본 토템 소환']
const sigil=h=>picture('hero-'+h,'icon')
function title(k,t,sub=''){return '<div class="title"><small>'+k+'</small><h1>'+t+'</h1>'+sub+'</div>'}
function deck(ids=r.deck,label='모험 덱',hero=r?.stageMap===1?r.hero:null,mode='deck'){
 const hints=mode==='start'?view.firstPlay(hero,cardLabel):r?.items?view.linkPanel(r):''
 const stats=view.deckStats(ids)
 return '<section class="deck-browser"><div class="deck-tools"><h2>'+label+' · '+ids.length+'장</h2>'+
  '<details class="curve-guide"><summary>평균 '+stats.average+'마나</summary>'+view.manaCurve(ids)+'</details>'+
  (hero?view.wayPanel(hero,ids,undefined,mode):'')+hints+'</div>'+view.deckList(ids,true)+'</section>'
}
function help(){
 if(growing())return show('<h2>모험 안내</h2>'+
  '<p>전투마다 생명력 30으로 시작합니다. 패배하면 라이프 1개를 잃고, 무승부면 그대로입니다. 둘 다 보상 없이 같은 적과 다시 싸웁니다.</p>'+
  '<p>일반·정예 승리 후 T0 3장, T1 2장, T2 1장 중 한 묶음을 받습니다. 보상을 포기하면 스테이지 중 최대 3번 한 장씩 무료로 제거할 수 있습니다. 덱은 최소 12장입니다.</p>'+
  '<p>출발과 2·5·8승 후 유물을 고릅니다. 최대 세 칸입니다. 정예전 승리를 포함해 3연승하거나 누적 7승을 하면 보스 입장 전까지 한 번 진화시킬 수 있습니다.</p>'+
  '<p>같은 티어 두 장을 합치면 한 티어 높은 카드 한 장을 무작위로 얻습니다. 스테이지마다 정비소에서 한 번 무료, 상점에서 회당 30골드로 세 번 가능합니다. 보호 중인 카드는 다음 전투부터 재료로 쓸 수 있습니다.</p>'+
  '<p>손패를 펼쳐 카드를 전장으로 끌어 놓으세요. 하수인을 길게 누르면 자세히 볼 수 있습니다. 손패는 10장, 전장은 7칸입니다. 모험은 이 브라우저에 자동 저장됩니다.</p>')
 show('<h2>모험 안내</h2><p>'+(r&&r.stageMap!==1?'세 지역의 연결된 길을 따라 총 12전을 치릅니다.':'1스테이지의 길을 골라 물문장 할렌에게 도전하세요. 지름길과 전투·정비·보급·상점 선택에 따라 방문 수와 상대가 달라집니다.')+'</p><p>v0.45부터 새로 시작한 모험에서는 출발과 2·5·8전 뒤에 유물, 1·4·7·10전 뒤에 포션을 골라요. 보스와 무승부는 제외해요. 포션과 유물은 세 칸씩이고, 같은 포션도 한 병에 한 칸을 씁니다. 내 턴에 포션을 한 병 쓸 수 있어요. 사용 자체는 마나를 쓰지 않으며 카드나 주문으로 세지 않아요. 쓴 병은 패배해도 돌아오지 않아요. 유물 장착 후 정예 승리를 포함해 3연승하면 보스전 전에 한 개를 진화시킬 수 있어요. 스테이지당 한 번만 가능합니다.</p><p>지도에서 장소를 누르면 다음 길과 정보를 살펴볼 수 있어요. 보스까지의 전투 수에는 선택한 지점의 전투와 보스전이 포함되고 재도전은 제외됩니다. 여정 기록에서 방문한 장소와 카드 선택을 다시 볼 수 있어요. 덱 발자취에서 각 선택 직후의 덱을 확인하세요. 새 모험을 시작하면 직전 모험의 기록은 바뀝니다. ' + (r&&r.stageMap!==1?'':'정비소에서 스테이지당 한 번, T0~T3 중 같은 티어 두 장을 합쳐 한 티어 높은 카드 한 장을 만들 수 있어요. ') + '정비소에서는 제거할 카드를 고른 뒤 상세를 눌러 사라지는 연계를 볼 수 있어요. 상점에서는 내 덱과 비교로 구입 후 골드와 연계를 확인하세요. 상점에서 골드로 카드를 구입하거나 제거할 수 있습니다.'+(r?.marketEdition===1?' 유물은 하나에 55골드, 포션은 한 병에 15골드예요. 물품을 누르면 효과와 구입 후 잔액을 볼 수 있어요.':'')+' 패배하거나 항복하면 라이프를 하나 잃습니다. 일반·정예전은 살아남으면 패배해도 보상을 받고, 보스전은 라이프가 남아 있으면 재도전합니다. 무승부는 라이프를 잃지 않고 같은 전투를 다시 합니다. 라이프 회복은 없습니다.</p><p>오른쪽 아래 손패를 눌러 펼치고 카드를 전장으로 끌어 놓으세요. 펼친 손패는 오른쪽 카드가 위에 놓입니다. 카드나 전장의 하수인을 길게 누르면 크게 볼 수 있고, 손을 떼면 닫힙니다. 카드를 사용해도 손패가 열린 상태를 유지하고, 턴을 끝내거나 손패 버튼을 누르면 접힙니다. 사용할 수 없는 카드는 살펴볼 때 경고하지 않고 실제로 사용하려고 할 때만 안내합니다. 공격자와 영웅 능력도 끌어 대상을 지정할 수 있습니다. 전투 설정에서 게임 나가기를 선택하면 같은 기기에서 이어갈 수 있습니다. 공격력 / 생명력 순으로 표시합니다. 초록 테두리는 지금 행동할 수 있다는 뜻입니다. 손패에서 카드가 나올 때 그 자리가 붉게 빛납니다. 소환 위치는 왼쪽부터 셉니다.</p><p>내 차례와 상대 차례를 합쳐 1턴으로 표시합니다. 매 턴 마나가 최대 10까지 성장합니다. 손패 한도는 10장, 전장은 7칸입니다. 빈 덱에서 뽑으면 피로 피해가 1씩 늘어납니다.</p><p>각 묶음의 3장 펼쳐보기에서 카드 세 장을 함께 비교하고 닫기로 돌아올 수 있어요. ‘내 덱과 비교’로 묶음별 새 종류와 내 덱의 연계 카드를 확인하세요. 비교 화면의 연계도는 묶음 안의 관계이고 덱 연계는 기존 카드 중 연결된 종류 수입니다. 교체 중에는 덱 연계를 눌러 남기는 카드와 비교하세요. 보상 카드의 그림과 이름, 마나, T0~T4 단계를 확인하세요. 묶음마다 연계도 높음·중간·낮음 중 하나가 정해져요. 티어 합은 각각 3·4·5이고 같은 연계도가 여러 번 나올 수 있어요. 카드를 가리키거나 길게 누르면 확대됩니다. 한 번 누르면 확대 카드를 열어 둘 수 있습니다. 이 묶음 받기를 누르면 세 장을 함께 받습니다. 건너뛰기도 가능합니다. 36장을 넘으면 기존 카드만 교체합니다. 진행 상황은 이 브라우저에 자동 저장됩니다. 메인 메뉴에서 이어하기를 누르세요.</p>')}
function go(next,saveBeforeLeaving=false){
 if(saveBeforeLeaving){
  store()
  if(!storage){notify(conflict?'다른 탭에서 모험 저장이 바뀌었어요.':'진행을 저장할 수 없어요. 저장 공간을 확인한 뒤 다시 시도해 주세요.');return}
 }
 modal.close()
 screen=next
 if(r?.stageMap===1&&!saveBeforeLeaving)store()
 render()
 window.scrollTo(0,0)
}
function header(){
 return '<header class="run-head">'+btn(icon('home')+'메인 메뉴',()=>go('home'),'home-btn')+'<div class="tools"><b class="purse">'+r.gold+'골드</b><span class="life">'+'♥'.repeat(r.lives)+'</span>'+
 btn(view.g.names[r.hero]+' · '+r.deck.length+'장',()=>show(deck(),'deck-sheet'))+btn('설정',settings)+btn('도움말',help)+'</div>'+screenToggle()+'</header>'
}
function heroDetails(h,name,ability,tip){
 const start=()=>{
  const begin=()=>{
   r=startAdventure(h,crypto.getRandomValues(new Uint32Array(1))[0],r)
   unreadable=false;screen='run';commit();window.scrollTo(0,0)
  }
  if(r&&!ended(r))confirmDo(view.g.names[r.hero]+' 모험의 진행 기록을 지우고 새 모험을 시작할까요? ('+name+')',begin,'새로 시작')
  else if(unreadable)confirmDo('저장한 기록을 읽지 못했어요. 새 모험을 저장하면 이전 기록이 사라질 수 있어요. 계속할까요?',begin,'새로 시작')
  else begin()
 }
 show('<div class="hero-preview">'+sigil(h)+'<div><h2>'+name+'</h2><b>'+ability.name+' · '+ability.cost+'마나</b><p>'+tip+'</p></div>'+
 btn('이 직업으로 출발',start,'gold')+'</div>'+deck(view.rules.starters[h],'시작 덱',h,'start'),'loadout')
}
function screenIcon(){
 const {exit,label}=landscapeControl()
 return icon(exit?'shrink':'full')+'<span>'+label+'</span>'
}
function screenToggle(){
 return btn(screenIcon(),async()=>notify(await quickLandscape()),'screen-toggle'+(installedFullscreen()?' installed-landscape':''))
}
function syncScreenIcon(){
 const b=app.querySelector('.screen-toggle')
 if(b){
  b.classList.toggle('installed-landscape',installedFullscreen())
  b.innerHTML=screenIcon()
 }
}
watchLandscape(syncScreenIcon)
watchFullscreen(()=>{
 const owner=displayWindow()
 if(!fullscreenElement(owner)&&!installedFullscreen())try{owner.screen.orientation.unlock()}catch{}
})
const installer=installation(window,refreshInstall)
function openUpdates(){
 const hosted=!!document.querySelector('link[rel="manifest"]')&&/^https?:$/.test(location.protocol)
 actions.length=modalStart
 show(updates(updateControls(hosted,!!r,screen==='home')),'patches update-sheet')
 bindUpdatePanel({modal,hosted,resume:()=>screen==='run',navigate:url=>displayWindow().location.replace(url),
  save(){
   if(unreadable)throw Error('진행 기록을 읽을 수 없어요. 현재 게임에서 저장을 다시 시도해 주세요.')
   if(r){const raw=saveRun(r);checkpoint(localStorage,key,lastStored,raw);lastStored=raw}
  },
  exportSave(){if(r)exportRun(r)},
  async importSave(file,alive){
   if(screen!=='home')return
   if(file.size>8*1024*1024)throw Error('선택한 모험 파일이 너무 커요.')
   const next=readTransfer(await file.text()),raw=saveRun(next)
   if(!alive())return
   const before=localStorage.getItem(key)
   if(before!==raw){
    const question=view.g.names[next.hero]+' · '+next.step+'번째 전투의 모험을 가져올까요?'+(before?' 이 브라우저의 기존 모험을 교체해요.':'')
    if(!window.confirm(question))return
    checkpoint(localStorage,key,before,raw)
   }
   r=next;lastStored=raw;storage=true;unreadable=false;conflict=false;group=-1;selected=[];campMode=null;go('run')
  }
 })
}
function refreshInstall(){
 const launch=app.querySelector('.install-trigger')
 if(launch)launch.hidden=!installer.visible()
 if(modal.open&&modal.classList.contains('install-sheet')){
  if(!installer.visible()){modal.close();return}
  modal.querySelector('.install-now').hidden=!installer.ready()
 }
}
async function installGame(){
 const result=await installer.request()
 if(result==='accepted'&&modal.open&&modal.classList.contains('install-sheet'))modal.close()
 if(result!=='help'||!installer.visible()||screen!=='home')return
 if(modal.open)return
 const action=btn('크롬에서 설치',installGame,'gold install-now')+
  btn('게임 주소 복사',async button=>{
   try{
    await navigator.clipboard.writeText(gameURL)
    button.textContent='주소를 복사했어요'
   }catch{
    const address=document.createElement('input')
    address.readOnly=true;address.value=gameURL;address.setAttribute('aria-label','게임 주소')
    button.replaceWith(address);address.focus();address.select()
   }
  },'copy-address')
 show(guide(installer.hosted,action),'install-sheet')
 refreshInstall()
}
function lobby(){
 const common={btn,names:view.g.names}
 const content=screen==='picker'
  ?classMenu({...common,power:getHeroPower,avatar:sigil,tips,open:heroDetails,back:()=>go('home')})
  :mainMenu({...common,run:r,pick:()=>go('picker'),resume:()=>go('run'),settings,news:openUpdates,help})
 return content+screenToggle()+(screen==='home'?btn(icon('install')+'앱 설치',installGame,'install-trigger'):'')
}
function warning(){
 if(storage)return ''
 if(conflict)return '<aside role="alert" class="warning">다른 탭에서 모험이 바뀌어 이 탭의 저장을 멈췄어요.'+
  btn('이 탭 기록 내보내기',()=>exportRun(r))+btn('최신 기록 불러오기',reloadLatest)+'</aside>'
 const msg=unreadable?'저장 기록을 읽을 수 없습니다.':'자동 저장을 사용할 수 없습니다.'
 return '<aside role="alert" class="warning">'+msg+btn('다시 시도',()=>{if(unreadable)loadRun();else store();render()})+'</aside>'
}
const result=()=>['승리','패배'][r.log.at(-1)?.winner]||'무승부'
const cardLabel=id=>displayCardName(view.g.card(id))
function browseDeck(frames,index,fromLog){
 actions.length=modalStart
 const open=i=>browseDeck(frames,i,fromLog)
 show(view.memoryPanel(frames,index,btn,open,cardLabel,fromLog?journal:null),'memory-sheet')
 const select=modal.querySelector('select')
 select.onchange=()=>open(Number(select.value))
 select.focus({preventScroll:true})
}
function deckMilestone(inLog){
 if(r.stageMap!==1)return ''
 const frames=view.historyOf(r)
 if(!frames)return '<p class="pair-note">덱 변경 기록이 충분하지 않아 이전 덱을 표시할 수 없어요.</p>'
 if(frames.length===1)return ''
 const point=view.highlight(frames),event=frames[point],last=frames.at(-1)
 const index=inLog?frames.length-1:point
 const text=event.title
 return '<div class="milestone"><div><b>시작 '+frames[0].deck.length+'장 → '+(inLog?'현재 ':'최종 ')+last.deck.length+'장</b>'+
  '<small>'+(inLog?'기록한 선택 '+(frames.length-1)+'회':text)+'</small></div>'+
  btn('덱 발자취',()=>browseDeck(frames,index,inLog),'check-fit','aria-haspopup="dialog"')+'</div>'
}
function journal(){
 actions.length=modalStart
 show('<h2>여정 기록</h2>'+view.journeyRecord(r,false)+deckMilestone(true)+
  '<p>최근 방문한 곳부터 표시합니다. 카드 선택은 v0.35부터 기록됩니다.</p>'+
  view.trailRecord(r,cardLabel),'travel-log')
}
function map(){
 function enter(n){
  if(n.type==='battle'){view.g.start(r,n.id);freshBattle=true}
  else view.visitStop(r,n.id)
  commit()
  if(n.type==='supply')notify('보급소에서 '+view.economy.supply+'골드를 받았어요.')
 }
 const inspect=(n,can,status,back)=>{
  const returnLink=()=>back?btn('전체 지도로 돌아가기',back,'back-overview'):''
  const event=can&&n.type==='supply'&&view.supplyAt(r,view.g.chartFor(r),n.id)
  if(!event)return show(view.roomDetails(r,n,can,status,{btn,enter})+returnLink(),'route-sheet')
  view.storySheet(r,event,{btn,route:()=>view.roomDetails(r,n,can,status,{hintsOnly:true}),backToMap:returnLink,
   open:content=>{actions.length=modalStart;show(content(),'tale-sheet')},
   commit:(choice,ending)=>{view.visitStop(r,n.id,choice);commit();notify(ending)}})
 }
 function overview(filter='0',focusId){
  // Replace the sheet without keeping callbacks from previous room previews.
  actions.length=modalStart
  show(view.stageOverview(r),'stage-overview')
  const chart=view.g.chartFor(r),open=view.g.reachable(r)
  const radio=modal.querySelector('input[value="'+filter+'"]')
  radio.checked=true
  const selectedArm=()=>modal.querySelector('input[name="first-road"]:checked').value
  const filterMap=()=>{
   const arm=selectedArm()
   for(const node of modal.querySelectorAll('[data-overview-node]')){
    const inactive=arm!=='0'&&!node.classList.contains('arm-'+arm)
    node.setAttribute('tabindex',inactive?'-1':'0')
    node.setAttribute('aria-disabled',String(inactive))
   }
  }
  modal.querySelector('.road-filter').onchange=filterMap
  filterMap()
  for(const node of modal.querySelectorAll('[data-overview-node]')){
   const room=chart.find(n=>n.id===node.dataset.overviewNode)
   const select=()=>{
    if(node.getAttribute('aria-disabled')==='true')return
    const arm=selectedArm()
    inspect(room,open.includes(room.id),view.routeStatus(r,room,chart),()=>overview(arm,room.id))
   }
   if(room.id===focusId&&node.getClientRects().length)node.focus()
   node.onclick=select
   node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}}
  }
 }
 const evolve=growing()&&view.items.canEvolve(r)?btn('진화 보류 중',view.items.progress(r).some(x=>x?.ready)?()=>{
  view.items.reopenEvolution(r);commit()
 }:null,'evolve-now gold'):''
 const items=r.items?evolve+btn('유물 '+r.items.stage.slots.filter(Boolean).length+(growing()?'/3':' · 포션 '+r.items.vials.filter(Boolean).length),()=>show(view.itemPage(r,{btn,show,commit,confirmDo},true),'it-replace'),'it-bag'):''
 return view.journeyMap(r,{btn,overview,inspect,journal,items})
}
function readCard(id){
 const c=view.g.card(id),copy=c.detailDescription||c.description||''
 const notes=copy.length>27?'<div class="reward-effect" aria-label="카드 효과">'+view.effectHtml(copy)+'</div>':''
 show('<div class="reward-reader-face"></div>'+notes,'reward-reader')
 modal.setAttribute('aria-label',displayCardName(view.g.card(id))+' 확대 카드')
 releaseReader=view.mountRewardFace(modal.querySelector('.reward-reader-face'),id)
}
function readRewardPack(index){
 const ids=view.costOrder(r.offer[index]).map(entry=>entry.id)
 show('<h2>'+view.rewardPackName(r,index)+'</h2><div class="pack-faces">'+
  ids.map(()=>'<div class="pack-face"></div>').join('')+'</div>','pack-reader')
 const mounts=[]
 releaseReader=()=>{for(const unmount of mounts)unmount()}
 modal.querySelectorAll('.pack-face').forEach((host,i)=>mounts.push(view.mountRewardFace(host,ids[i])))
}
function shop(){
 if(growing()&&campMode==='forge')return forgeCamp(btn('상점으로',()=>{campMode=null;selected=[];render()}))
 const {stock,sold,removed}=r.shop
 const available=!removed&&r.gold>=view.economy.remove&&r.deck.length>limits.minDeck
 const removal=removed?'이용 완료':r.deck.length<=limits.minDeck?'덱 최소 12장':!available?(view.economy.remove-r.gold)+'골드 부족':view.economy.remove+'골드'
 const left=growing()?3-view.forge.shopFusions(r):0
 const fusion=growing()?btn('합성 · '+(left?'30골드 ('+left+'회)':'완료'),view.forgePartners(r).size?()=>{
  campMode='forge';selected=[];render();window.scrollTo(0,0)
 }:null,'shop-forge'):''
 const serviceButton='<div class="shop-service">'+fusion+btn('카드 제거 · '+removal,available?()=>service():null,'remove-card','aria-haspopup="dialog"')+'</div>'
 const goods=view.marketShelf(r,view.marketQuotes(r),{
  btn,service:serviceButton,
  open:content=>{actions.length=modalStart;show(content(),'it-replace market-sheet')},
  cancel:()=>modal.close(),
  browse:()=>show(view.itemPage(r,{btn,show,commit,confirmDo},true),'it-replace'),
  purchase:(index,slot)=>{
   const {id,spent}=view.buyGoods(r,index,slot)
   commit()
   notify((view.items?.nameOf?.(id)??book[id].name)+' 구입 · −'+spent+'골드 · 잔액 '+r.gold+'골드')
  }
 })
 const review=(id,i)=>{
  actions.length=modalStart
  show('<h2>카드 1장 제거</h2><div class="removal-card">'+view.tile(id)+'</div><div class="removal-delta"><div class="change-summary">'+r.gold+' → '+(r.gold-view.economy.remove)+'골드</div>'+
   view.removePreview(r.deck,[i],false,true)+'</div><div class="center removal-actions choice-actions">'+btn('취소',service)+
   btn(view.economy.remove+'골드로 제거',()=>{view.removeAtShop(r,i);commit()},'gold')+'</div>','stop-sheet')
 }
 const service=()=>{
  actions.length=modalStart
  show('<h2>카드 1장 제거 · '+view.economy.remove+'골드</h2><small>상점당 1회 · 덱 최소 12장</small><div class="grid">'+view.costOrder(r.deck).map(({id,index:i})=>
   btn(view.tile(id)+(growing()&&i>=r.deck.length-r.protect?'<small>보호 중</small>':''),growing()&&i>=r.deck.length-r.protect?null:()=>review(id,i),'card')).join('')+'</div>','shop-removal')
 }
 return '<div class="stage-head"><div><small>모험 상점</small><h1>길목 상점</h1></div>'+'<div class="loot-tools">'+btn('내 덱과 비교',()=>show(view.stockPreview(r),'stop-sheet'),'check-fit','aria-haspopup="dialog"')+
  btn('상점 떠나기',()=>{view.leaveShop(r);commit()},'exit-shop')+'</div></div>'+
  goods+'<section class="shop-shelf" aria-label="판매 카드">'+view.costOrder(stock).map(({id,index:i})=>{
   const price=view.economy.prices[i],gone=sold.includes(id),full=!growing()&&r.deck.length>=limits.maxDeck
   const reason=gone?'판매 완료':full?'덱 가득 참':r.gold<price?(price-r.gold)+'골드 부족':'구입'
   return '<article class="shop-item">'+btn(view.rewardCard(id,r.deck),()=>readCard(id),'offer-card','data-reward-id="'+id+'"')+
    (!gone&&!full&&r.gold>=price?'<small class="stock-hint">구입 후 '+(r.gold-price+view.purchaseRefund(r,price))+'골드</small>':'')+
    btn(reason+(gone?'':' · '+price+'골드'),!gone&&!full&&r.gold>=price?()=>{const refund=view.purchaseRefund(r,price);view.buyCard(r,id);commit();notify(displayCardName(view.g.card(id))+' 한 장을 덱에 넣었어요.'+(refund?' 표찰로 '+refund+'골드를 돌려받았어요.':''))}:null,'gold buy-card')+'</article>'
  }).join('')+'</section>'
}
function openFit(index=0){
 actions.length=modalStart
 const tab=(text,i)=>btn(text,()=>openFit(i),'fit-tab','aria-pressed="'+(i===index)+'"')
 show(view.compareRewards(r,index,group>=0?selected:null,tab),'fit-sheet')
 modal.querySelector('.fit-tab[aria-pressed=true]')?.focus({preventScroll:true})
}
function freeRemoval(){
 const choose=()=>{
  actions.length=modalStart
  show('<h2>보상 대신 1장 제거</h2><small>이번 스테이지 '+(3-r.freeRemovals)+'회 남음 · 덱 최소 12장</small>'+
   '<div class="grid">'+view.costOrder(r.deck).map(({id,index})=>
    btn(view.tile(id),index>=r.deck.length-r.protect?null:()=>review(id,index),'card','data-free-slot="'+index+'"')).join('')+'</div>','shop-removal')
 }
 const review=(id,index)=>{
  actions.length=modalStart
  show('<h2>보상을 포기하고 1장 제거</h2><div class="removal-card">'+view.tile(id)+'</div>'+
   '<div class="removal-delta">'+view.removePreview(r.deck,[index],false,true)+'</div>'+
   '<div class="center choice-actions">'+btn('다시 선택',choose)+btn('무료 제거 확정',()=>{
    view.g.take(r,-1,[index]);commit()
   },'gold','data-free-confirm')+'</div>','stop-sheet')
 }
 choose()
}
function loot(){
 if(group>=0)return edit(true)
 const skip=()=>confirmDo('이번 보상을 건너뛸까요?',()=>{view.g.take(r,-1);commit()})
 return '<div class="stage-head"><div><small>'+r.step+'전 '+result()+(growing()?'':' · 한 묶음 3장')+(!growing()&&r.deck.length>33?' · 기존 '+(r.deck.length-33)+'장 교체':'')+'</small><h1>카드 묶음 선택</h1></div>'+
  '<div class="loot-tools">'+btn('내 덱과 비교',()=>openFit(),'check-fit','aria-haspopup="dialog"')+
  (growing()?btn('대신 제거 · '+(3-r.freeRemovals)+'회',r.freeRemovals<3&&r.deck.length>limits.minDeck?freeRemoval:null,'free-remove'):'')+
  btn('보상 건너뛰기',skip,'skip-loot')+'</div></div><section class="bundle-offers" aria-label="보상 묶음">'+r.offer.map((ids,k)=>{
   const claim=()=>{
    if(r.page!=='loot')return
    if(!growing()&&r.deck.length>33){group=k;selected=[];render();window.scrollTo(0,0)}
    else{view.g.take(r,k);commit()}
   }
   return '<article class="reward-pack"><h2><span>'+view.rewardPackName(r,k)+'</span></h2><div class="offer-cards">'+
    view.costOrder(ids).map(({id})=>btn(view.rewardCard(id,r.deck),()=>readCard(id),'offer-card','data-reward-id="'+id+'"')).join('')+'</div>'+
    '<div class="pack-actions">'+btn(ids.length+'장 펼쳐보기',()=>readRewardPack(k),'inspect-pack','aria-haspopup="dialog"')+
    btn('이 묶음 받기',claim,'gold claim-pack')+'</div></article>'
  }).join('')+'</section>'
}
function toggle(i){
 selected=selected.includes(i)?selected.filter(x=>x!==i):[...selected,i]
 const old=app.querySelector('[data-slot="'+i+'"]')
 const top=old?.getBoundingClientRect().top
 render()
 const current=app.querySelector('[data-slot="'+i+'"]')
 if(current){
  current.focus({preventScroll:true})
  if(top!==undefined)window.scrollBy(0,current.getBoundingClientRect().top-top)
 }
}
function fitUpdate(incoming){
 if(incoming.length)return btn('내 덱과 비교',()=>openFit(group),'check-fit','aria-haspopup="dialog"')
 if(!selected.length)return ''
 return btn('제거 미리보기',()=>show('<h2>제거 미리보기</h2>'+view.removePreview(r.deck,selected,selected.length===1),'stop-sheet'),'check-fit','aria-haspopup="dialog"')
}
function selectionNote(incoming=[]){
 const next=r.deck.filter((_,i)=>!selected.includes(i)).concat(incoming)
 const ready=(growing()||next.length<=limits.maxDeck)&&(incoming.length||selected.length===2)
 const names=selected.length?selected.map(i=>cardLabel(r.deck[i])).join(' · '):'카드를 눌러 선택하세요.'
 return '<div class="selection-note"><div role="status"><span>'+names+'</span>'+
  (ready?'<b>확정 후 '+next.length+'장 · 평균 '+view.deckStats(r.deck).average+' → '+view.deckStats(next).average+'마나</b>':'')+'</div>'+fitUpdate(incoming)+'</div>'
}
function choiceTile(id,index,choose){
 const locked=index>=r.deck.length-r.protect,chosen=selected.includes(index)
 return btn((locked?'<b class="protect-tag">새 카드 · 보호 중</b>':chosen?'<b class="protect-tag">'+(r.page==='loot'?'교체 선택':'제거 선택')+'</b>':'')+view.tile(id),
  locked?null:()=>choose(index),'card '+(chosen?'picked':''),'data-slot="'+index+'" aria-pressed="'+chosen+'"')
}
function forgeCamp(back){
 const partners=view.forgePartners(r)
 const paid=r.page==='shop'
 const materials=()=>selected.map(i=>cardLabel(r.deck[i])).join(' + ')
 function preview(choice){
  actions.length=modalStart
  const label=materials(),heading='<p class="forge-materials">'+label+'</p>'
  if(growing()){
   const tier=view.g.byId.get(r.deck[selected[0]]).tier+1
   show('<h2>T'+tier+' 무작위 합성</h2>'+heading+
    '<p>두 장을 소모해 직업 30% · 공용 70% 중 한 장을 얻습니다.</p><p>'+
    (paid?'30골드 사용 · 잔액 '+(r.gold-30)+'골드':'이번 정비를 마칩니다.')+'</p>'+
    '<div class="center choice-actions">'+btn('취소',()=>modal.close())+btn('합성 확정',()=>{
     const id=view.g.forge(r,selected)
     commit();readCard(id)
    },'gold','data-forge-confirm')+'</div>','stop-sheet forge-sheet')
   return
  }
  if(choice){
   const {id}=choice,previewDeck=view.forgePreview(r.deck,selected,id)
   show('<h2>합성 확인</h2>'+heading+'<div class="forge-result">'+
    '<div class="card">'+view.tile(id)+'</div><div>'+previewDeck.summary+
    '<p>재료 2장 소모 · 이번 정비와 스테이지 합성 종료</p>'+
    '<div class="center choice-actions">'+btn('후보로 돌아가기',()=>preview())+btn('합성 확정',()=>{
     view.g.forge(r,selected,id);commit();notify(cardLabel(id)+' 카드를 만들었어요.')
    },'gold','data-forge-confirm="'+id+'"')+'</div></div></div>'+
    previewDeck.links,'stop-sheet forge-sheet')
   return
  }
  const options=view.forgeOptions(r,selected)
  const link=(source,n)=>[...source.effects,...source.traits].length?
   '<small>'+cardLabel(r.deck[selected[n]])+' · '+[...source.effects,...source.traits].join(' · ')+'</small>':''
  show('<h2>합성 후보 '+options.length+'장 · 미리보기</h2>'+heading+
   '<div class="grid stop-options">'+options.map(row=>'<article>'+
    btn(view.tile(row.id),()=>preview(row),'card','data-forge-result="'+row.id+'"')+
    '<details class="forge-links"><summary>재료 특성</summary>'+link(row.left,0)+link(row.right,1)+'</details></article>').join('')+'</div>','stop-sheet forge-sheet')
 }
 return title(paid?'상점 · 30골드 · '+(3-view.forge.shopFusions(r))+'회 남음':'정비소 · 스테이지당 1회','합성 재료 2장 선택','같은 티어 2장 → 상위 티어 1장')+
  '<div class="center sticky forge-actions">'+back+btn((growing()?'무작위 합성':'합성 후보 보기')+' · '+selected.length+'/2',selected.length===2?()=>preview():null,growing()?'gold random-forge':'gold')+
  (selected.length?'<small>'+materials()+' → T'+(view.g.byId.get(r.deck[selected[0]]).tier+1)+'</small>':'')+'</div>'+
  '<div class="grid">'+view.costOrder(r.deck).map(({id,index})=>{
   const picked=selected.includes(index)
   const ok=picked||(!selected.length?partners.has(index):selected.length===1&&partners.get(selected[0])?.includes(index))
   const note=picked?'재료 선택':index>=r.deck.length-r.protect?'새 카드 · 보호 중':view.g.byId.get(id).tier===4?'최고 티어':!partners.has(index)?'조합 없음':''
   return btn((note?'<b class="protect-tag">'+note+'</b>':'')+view.tile(id),ok?()=>toggle(index):null,
    'card '+(picked?'picked':''),'data-slot="'+index+'" aria-pressed="'+picked+'"')
  }).join('')+'</div>'
}
const tools={
 remove:'M10 8H5v25h18v-5M12 4h22v23H12zM17 16h12',
 swap:'M3 8h12v22H3zM25 8h12v22H25zM10 14h20l-4-4m4 4-4 4M30 24H10l4-4m-4 4 4 4',
 forge:'M5 30l-3-14 9-2 4 15zM25 29l4-15 9 2-4 14zM20 3l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM14 35h12'
}
function campTool(key,label,detail,action){
 const mark='<svg aria-hidden="true" viewBox="0 0 40 40"><path d="'+tools[key]+'"/></svg>'
 return btn(mark+'<strong>'+label+'</strong><small>'+detail+'</small>',action,'camp-tool','aria-label="'+label+'" data-camp-tool="'+key+'"'+(key==='forge'?' data-forge':''))
}
let campMode=null
function serviceCamp(){
 if(r.stageMap!==1)return edit()
 const selectMode=mode=>{campMode=mode;selected=[];render();window.scrollTo(0,0)}
 const back=btn('다시 선택',()=>selectMode(null))
 if(!campMode){
  const canForge=view.forgePartners(r).size>0
  const canRemove=r.deck.length-2>=limits.minDeck&&r.deck.length-r.protect>=2
  const forgeHint=view.fusionUsed(r)?'이번 스테이지 사용 완료':r.deck.length<=limits.minDeck?'덱 최소 12장':
   canForge?'같은 티어 2장 → 상위 1장':'합성 가능한 재료 없음'
  return title('정비소 · 덱 '+r.deck.length+'장','덱 정비')+'<div class="camp-services">'+
   campTool('remove','카드 2장 제거',canRemove?'덱 '+r.deck.length+' → '+(r.deck.length-2)+'장':'덱 최소 12장',canRemove?()=>selectMode('remove'):null)+
   campTool('swap','카드 1장 교체','같은 티어 · 장수 유지',()=>selectMode('swap'))+
   campTool('forge','카드 합성',forgeHint,canForge?()=>selectMode('forge'):null)+'</div>'+
   '<p class="service-note">한 가지 선택 · 합성은 스테이지당 1회'+(r.protect?' · 새 카드 '+r.protect+'장 보호':'')+'</p>'
 }
 if(campMode==='forge')return forgeCamp(back)
 const remove=campMode==='remove'
 const choose=i=>{
  if(remove){if(selected.includes(i)||selected.length<2)toggle(i);return}
  const swaps=view.g.options(r,i)
  show(view.swapPreview(r.deck,i,swaps,(id,note)=>btn(view.tile(id)+note,()=>{
   view.g.camp(r,i,id);commit();notify(cardLabel(id)+' 카드로 교체했어요.')
  },'card','data-swap="'+id+'"')),'stop-sheet')
 }
 return title('정비소',remove?'제거할 카드 2장 선택':'교체할 카드 1장 선택')+'<div class="center sticky">'+back+
  (remove?btn(selected.length+' / 2 제거 확정',selected.length===2?()=>{view.g.camp(r,selected);commit()}:null,'gold'):'')+
  (remove?selectionNote():'')+'</div><div class="grid">'+view.costOrder(r.deck).map(({id,index})=>choiceTile(id,index,choose)).join('')+'</div>'
}
function edit(over=false){
 const n=r.deck.length-33
 function choose(i){
  if(over){if(selected.length<n||selected.includes(i))toggle(i);return}
  const swap=view.g.options(r,i)
  show('<h2>'+view.cardNameplate(view.g.card(r.deck[i]))+'</h2>'+btn('한 장 제거',r.deck.length>limits.minDeck?()=>{view.g.camp(r,i);commit()}:null,'gold')+(swap.length?'<h3>또는 한 장과 교체</h3><div class="grid">'+view.costOrder(swap).map(({id:x})=>btn(view.tile(x),()=>{view.g.camp(r,i,x);commit()},'card')).join('')+'</div>':''))
 }
 return title(r.deck.length+' / '+limits.maxDeck+'장',over?'기존 카드 '+n+'장 교체':(r.stageMap===1||r.step%4===3)?'제거 또는 교체':'덱 정비',over?'받을 카드　'+view.costOrder(r.offer[group]).map(({id})=>displayCardName(view.g.card(id))).join(' · '):'기존 카드 한 장을 고르세요. 방금 받은 카드는 보호됩니다.')+
 '<div class="center sticky">'+(over?btn('선택 취소',()=>{group=-1;selected=[];render();window.scrollTo(0,0)})+btn(selected.length+' / '+n+' 교체 확정',selected.length===n?()=>{view.g.take(r,group,selected);commit()}:null,'gold')+selectionNote(r.offer[group]):btn('그대로 출발',()=>{view.g.camp(r);commit()},'gold'))+'</div><div class="grid">'+view.costOrder(r.deck).map(({id,index})=>choiceTile(id,index,choose)).join('')+'</div>'
}
const paint=id=>'paint'+(view.ids[id]??view.ids['power-mage'])
const picture=(id,cls='')=>`<span aria-hidden="true" class="paint ${paint(id)} ${cls}"></span>`
function over(){
 const seconds=Math.floor((r.playMs??0)/1000)
 const duration=r.stageMap===1?' · 플레이 '+Math.floor(seconds/60)+'분 '+seconds%60+'초':''
 return title('여정 종료　 /　 '+view.g.names[r.hero],r.page==='won'?(r.stageMap===1?'나루 초소를 돌파했습니다':'마지막 성문을 넘었습니다'):'모험이 끝났습니다',r.deck.length+'장 · 남은 라이프 '+r.lives+duration)+
  outpostEnding(r)+'<div class="panel run-record">'+(r.stageMap===1?btn('여정 기록',journal,'journal-trigger'):'')+deckMilestone(false)+view.journeyRecord(r)+
  (r.stageMap===1?'<div class="road-recap"><b>다음 모험의 첫 갈림길</b><p>'+view.nextRoad(r)+'</p></div>':'')+btn('새 모험',()=>go('picker'),'gold wide')+'</div>'
}

let freshBattle=false
function commit(){campMode=null;modal.close();selected=[];group=-1;store();render();window.scrollTo(0,0)}
let mapResize
function focusStageMap(){
 mapResize?.disconnect()
 const board=app.querySelector('.stage-one-map')
 const next=board?.querySelector('.trail-node.available')
 if(!next)return
 const place=()=>{
  // Frame the last stop and next choice together on the vertical branching map.
  const current=board.querySelector('.trail-node[aria-current]')
  const y=board.classList.contains('branch-map')&&current?
   Math.max((current.offsetTop+next.offsetTop)/2,next.offsetTop-board.clientHeight/2+30):next.offsetTop
  board.scrollTop=y-board.clientHeight/2
  board.scrollLeft=next.offsetLeft-board.clientWidth/2
 }
 place()
 mapResize=new ResizeObserver(place)
 mapResize.observe(board)
}
function render(){
 // Previewing the next hero must never migrate a suspended adventure.
 view=screen==='picker'||!r?growthView:views.get(gameFor(r))
 updateClock()
 mapResize?.disconnect()
 previews.hide();actions=[]
 const playing=screen==='run'&&r?.page==='battle'
 scoreFor(playing?legacyView.g.enemies.findIndex(e=>e.id===r.id)+1:0)
 if(playing){
  modalStart=0
  view.mountDuel({run:r,conflict:()=>conflict,reloadLatest,restored:!freshBattle,speed,openUpdates,save(){storage=true;store();return storage},
   setSpeed(v){speed=v},
   leave(toMenu){go(toMenu||r.s?'home':'run')}})
  freshBattle=false;return
 }
 app.className=screen==='run'?'run':'lobby '+screen
 app.dataset.page=screen==='run'&&r.page==='shop'&&campMode==='forge'?'camp':screen==='run'?(r.page==='loot'&&group>=0?'replace':r.page):screen
 const picking=screen==='run'&&r.page==='map'&&(r.items?.evolve||r.items?.pending)
 if(picking)app.dataset.page='items'
 app.innerHTML=warning()+(picking?header()+view.itemPage(r,{btn,show,commit,confirmDo}):screen==='run'?header()+({map,shop,loot,camp:serviceCamp,lost:over,won:over})[r.page]():lobby())
 modalStart=actions.length
 focusStageMap()
 refreshInstall()
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&screen==='picker'&&!modal.open&&!fullscreenElement(displayWindow()))go('home')
})
function suspend(){
 if(suspended)return
 suspended=true
 if(r?.stageMap===1&&screen==='run')store()
}
function refreshHome(){
 // Another window may have played while this menu was in the background.
 // Never replace an active adventure, an open dialog or an unsaved run.
 if(screen!=='home'||modal.open||!storage||document.hidden)return
 try{if(localStorage.getItem(key)===lastStored)return}catch{return}
 loadRun()
 render()
}
function resume(){
 if(document.hidden)return
 suspended=false
 updateClock()
 refreshHome()
}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume())
document.addEventListener('freeze',suspend)
document.addEventListener('resume',resume)
window.addEventListener('pagehide',suspend)
window.addEventListener('pageshow',resume)
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refreshHome()})
const entry=new URL(location.href),requested=entry.searchParams.get(buildParam)
const importRequested=entry.searchParams.get('wr-import')==='1'
const fileRequested=entry.searchParams.get('wr-file')==='1'
let updateNotice=''
if(requested){
 try{
  if(compareVersions(version,requested)>=0){
   updateNotice='v'+version+' 업데이트를 적용했어요.'
   if(r&&entry.searchParams.get(resumeParam)==='1')screen='run'
  }else updateNotice='아직 이전 버전이에요. 게임 업데이트에서 다시 확인해 주세요.'
 }catch{}
}
if(requested||importRequested||fileRequested){
 for(const k of [buildParam,resumeParam,'wr-import','wr-file'])entry.searchParams.delete(k)
 try{history.replaceState(history.state,'',entry.href)}catch{}
}
render()
if(updateNotice)notify(updateNotice)
if((importRequested||fileRequested)&&screen==='home'){
 openUpdates()
 const section=modal.querySelector(fileRequested?'.update-file':'.update-transfer')
 if(section){section.open=true;section.querySelector('button,input')?.focus()}
}
