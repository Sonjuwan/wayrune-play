import {installedFullscreen} from './install.mjs'
// The engine counts individual player turns. Adventure records a turn per pair.
export const adventureTurn=turn=>Math.ceil(turn/2)

export function openBattleResult(dialog){
 if(dialog&&!dialog.open)dialog.showModal()
}

export function keepBattleResult(event){
 event.preventDefault()
}

// The arena and the preview share ownership of a single physical press.
let inspection=null, claimedPointer=null
const minionTaps=new WeakSet()
export const wasMinionTap=event=>minionTaps.has(event)
const handButton='.battle-hand .hand-card-slot>button.battle-card'
function liftHandCard(card){
 const win=card.ownerDocument.defaultView,home=card.getBoundingClientRect()
 const ratio=card.offsetHeight/Math.max(1,card.offsetWidth),margin=6
 const width=Math.min(320,win.innerWidth*.61,(win.innerHeight-2*margin)*.78/ratio,
  Math.max(card.offsetWidth*2.25,Math.min(win.innerWidth,win.innerHeight)*.45))
 const height=width*ratio
 const clamp=(n,max)=>Math.max(margin,Math.min(n,max-margin))
 const left=clamp(home.left+(home.width-width)/2,win.innerWidth-width)
 const top=clamp(home.bottom-height,win.innerHeight-height)
 for(const [key,value] of Object.entries({left,top,width,height}))card.style.setProperty('--wr-lift-'+key,value+'px')
 card.style.setProperty('--wr-lift-scale',String(width/Math.max(1,card.offsetWidth)))
 card.dataset.handReading='inline'
 if(typeof card.showPopover==='function'){
  // The top layer escapes the scrollable hand without replacing the pressed button.
  card.setAttribute('popover','manual')
  try{card.showPopover();card.dataset.handReading='top'}catch{card.removeAttribute('popover')}
 }
 return ()=>{
  if(card.hasAttribute('popover')){card.hidePopover();card.removeAttribute('popover')}
  delete card.dataset.handReading
  for(const key of ['left','top','width','height','scale'])card.style.removeProperty('--wr-lift-'+key)
 }
}
export function endHandInspection(source){
 if(source&&inspection?.source===source)stopInspection()
}
function stopInspection(){
 const press=inspection
 if(!press)return
 inspection=null
 clearTimeout(press.timer)
 press.restore?.()
 press.close()
}
export function startInspection(event,show,close,delay=300){
 stopInspection()
 const {pointerId:id,clientX:x,clientY:y,currentTarget:source}=event
 const hand=source.matches(handButton)
 const press={id,x,y,source,hand,close,restore:null,timer:0}
 inspection=press
 press.timer=setTimeout(()=>{
  if(inspection!==press||!source.isConnected){stopInspection();return}
  if(show()){
   claimedPointer=id
   if(hand)press.restore=liftHandCard(source)
  }
 },hand?65:delay)
}
export const inspectionClaimed=id=>claimedPointer===id
export const allowHover=element=>element.ownerDocument.documentElement.dataset.wrInput!=='touch'

export function protectGameTouches(doc){
 const win=doc.defaultView,root=doc.documentElement
 const surface='#app,#root,#modal,#notice,.wr-inspect'
 const editable='input,textarea,select,a[href],[contenteditable]:not([contenteditable="false"])'
 const control=editable+',button,summary,label,[role="button"],[role="link"],[tabindex]:not([tabindex="-1"])'
 const element=target=>target?.closest?target:target?.parentElement
 const touchInput=e=>e.pointerType==='touch'||e.pointerType==='pen'
 let tap=null,handPan=null
 win.addEventListener('pointerdown',e=>{
  handPan=null
  if(!e.isPrimary&&inspection)claimedPointer=inspection.id
  stopInspection()
  root.dataset.wrInput=touchInput(e)?'touch':'mouse'
  if(e.isPrimary)claimedPointer=null
 },true)
 win.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&!inspection)root.dataset.wrInput='mouse'
  if(handPan?.id===e.pointerId){
   handPan.row.scrollLeft=handPan.left+handPan.x-e.clientX
   return
  }
  const press=inspection
  if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>=8){
   const dx=e.clientX-press.x,dy=e.clientY-press.y
   // A quick sideways swipe scrolls the portrait fan. Once lifted, the
   // same diagonal is a card drag and must not become a browser pan.
   if(press.hand&&!press.restore&&win.matchMedia('(orientation:portrait)').matches&&Math.abs(dx)>Math.abs(dy)*1.6){
    const row=press.source.closest('.battle-hand')
    if(row.scrollWidth>row.clientWidth+1){
     handPan={id:press.id,row,left:row.scrollLeft,x:press.x}
     claimedPointer=press.id
     stopInspection()
     row.scrollLeft=handPan.left-dx
     return
    }
   }
   // Capture phase runs before the arena advances this same physical gesture.
   if(press.hand)claimedPointer=null
   stopInspection()
  }
 },{capture:true,passive:true})
 for(const type of ['pointerup','pointercancel','lostpointercapture'])
  win.addEventListener(type,e=>{
   if(inspection?.id===e.pointerId){
    if(type==='pointerup'&&!inspectionClaimed(e.pointerId)&&inspection.source.matches('.battle-minion')
     &&Math.hypot(e.clientX-inspection.x,e.clientY-inspection.y)<8)minionTaps.add(e)
    stopInspection()
   }
   if(handPan?.id===e.pointerId)handPan=null
  },true)
 win.addEventListener('keydown',()=>{root.dataset.wrInput='keyboard';stopInspection()},true)
 for(const type of ['blur','pagehide','resize'])win.addEventListener(type,stopInspection)
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stopInspection()})
 doc.addEventListener('scroll',()=>{tap=null;stopInspection()},{capture:true,passive:true})
 function protectText(e){
  const el=element(e.target)
  if((touchInput(e)||root.dataset.wrInput==='touch')&&el?.closest(surface)&&!el.closest(editable))e.preventDefault()
 }
 for(const type of ['selectstart','contextmenu'])doc.addEventListener(type,protectText,true)
 win.addEventListener('dragstart',e=>{
  if(root.dataset.wrInput==='touch'&&element(e.target)?.closest('#root .classic-table [draggable]')){
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 // Chrome can search an ordinary tapped word without firing selectstart.
 // Cancel that default only on stationary, non-actionable game copy.
 doc.addEventListener('touchstart',e=>{
  root.dataset.wrInput='touch'
  const el=element(e.target),t=e.touches[0]
  tap=null
  if(e.touches.length!==1){stopInspection();return}
  if(el?.closest(surface)&&!el.closest(control)&&[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))
   tap={id:t.identifier,x:t.clientX,y:t.clientY}
 },{capture:true,passive:true})
 function moved(t){return !t||t.identifier!==tap.id||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>=8}
 doc.addEventListener('touchmove',e=>{if(tap&&(e.touches.length!==1||moved(e.touches[0])))tap=null},{capture:true,passive:true})
 doc.addEventListener('touchcancel',()=>{tap=null;stopInspection()},{capture:true,passive:true})
 doc.addEventListener('touchend',e=>{
  if(tap&&!e.touches.length&&!moved(e.changedTouches[0])&&e.cancelable)e.preventDefault()
  tap=null
 },{capture:true,passive:false})
}

// A browser can rotate back to portrait without leaving fullscreen.
// Retrying landscape there must not accidentally exit the game surface.
export function landscapeControl(win=window){
 const portrait=win.matchMedia('(orientation: portrait)').matches
 const exit=!!win.document.fullscreenElement&&!portrait
 return {exit,label:exit?'전체 화면 종료':'가로 전체화면'}
}
export async function quickLandscape(win=window){
 if(installedFullscreen(win)||win.document.fullscreenElement&&!landscapeControl(win).exit){
  try{await win.screen.orientation.lock('landscape');return '가로 전체화면으로 전환했어요.'}
  catch{return '자동 회전이 제한돼요. 기기를 가로로 돌려 주세요.'}
 }
 return toggleLandscape(win)
}

// Keep the orientation lock across game screens. Native fullscreen exit releases it.
export async function toggleLandscape(win=window){
 if(installedFullscreen(win))return '가로 전체화면으로 실행 중이에요.'
 const doc=win.document,orientation=win.screen.orientation
 if(doc.fullscreenElement){
  try{await doc.exitFullscreen();return '전체화면을 종료했어요.'}
  catch{return '기기에서 전체화면을 종료해 주세요.'}
 }
 const installed=win.matchMedia('(display-mode: standalone)').matches||win.navigator.standalone
 try{
  if(doc.fullscreenEnabled)await doc.documentElement.requestFullscreen()
  else if(!installed)return '전체화면을 지원하지 않아요. 기기를 가로로 돌려 주세요.'
 }catch{if(!installed)return '전체화면을 열 수 없어요. 기기를 가로로 돌려 주세요.'}
 try{
  await orientation.lock('landscape')
  if(!doc.fullscreenElement&&!installed){orientation.unlock();return '전체화면을 종료했어요.'}
  return '가로 전체화면으로 전환했어요.'
 }catch{return '자동 회전이 제한돼요. 기기를 가로로 돌려 주세요.'}
}
