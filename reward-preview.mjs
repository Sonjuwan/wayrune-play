// The same card face is mounted in the floating preview and in the tap/keyboard reader.
export function rewardPreviews(app, mount) {
 let source=null, host=null, unmount, press=null, suppressed=null
 const card=event=>event.target.closest?.('.offer-card[data-reward-id]')
 const clearPress=()=>{if(press)clearTimeout(press.timer);press=null}
 function hide(){
  clearPress()
  if(source)source.removeAttribute('aria-describedby')
  source=null
  unmount?.();unmount=null;host?.remove();host=null
 }
 function open(node){
  if(source===node || !app.contains(node) || document.querySelector('dialog[open]'))return
  hide();source=node
  host=document.createElement('aside');host.className='reward-float'
  host.id='reward-card-tip';host.setAttribute('role','tooltip')
  document.body.append(host)
  unmount=mount(host,node.dataset.rewardId)
  node.setAttribute('aria-describedby',host.id)
  const rect=node.getBoundingClientRect(), box=host.getBoundingClientRect()
  const gap=8, margin=6, maxX=innerWidth-box.width-margin, maxY=innerHeight-box.height-margin
  const clamp=(v,max)=>Math.max(margin,Math.min(v,max))
  let x=rect.right+gap, y=rect.top+(rect.height-box.height)/2
  if(x>maxX){
   if(rect.left-box.width-gap>=margin)x=rect.left-box.width-gap
   else{
    x=rect.left+(rect.width-box.width)/2
    y=rect.top>innerHeight-rect.bottom?rect.top-box.height-gap:rect.bottom+gap
   }
  }
  host.style.left=clamp(x,maxX)+'px';host.style.top=clamp(y,maxY)+'px'
 }
 app.addEventListener('pointerover',e=>{
  const node=card(e)
  if(e.pointerType==='mouse' && node && !node.contains(e.relatedTarget))open(node)
 })
 app.addEventListener('pointerout',e=>{
  if(e.pointerType==='mouse' && source && source.contains(e.target) && !source.contains(e.relatedTarget))hide()
 })
 app.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')return
  hide();suppressed=null
  const node=card(e)
  if(!node || !e.isPrimary || e.button!==0)return
  const p={node,id:e.pointerId,x:e.clientX,y:e.clientY}
  press=p
  p.timer=setTimeout(()=>{
   if(press!==p || !node.isConnected)return
   open(node)
   if(source===node)press={...p,opened:true}
  },400)
 })
 document.addEventListener('pointermove',e=>{
  if(press?.id===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){
   suppressed={node:press.node,until:performance.now()+800};hide()
  }
 },true)
 const finish=e=>{
  if(press?.id!==e.pointerId)return
  if(press.opened)suppressed={node:press.node,until:performance.now()+800}
  hide()
 }
 document.addEventListener('pointerup',finish,true)
 document.addEventListener('pointercancel',finish,true)
 app.addEventListener('click',e=>{
  if(e.detail!==0 && suppressed?.node===card(e) && performance.now()<suppressed.until){
   e.preventDefault();e.stopImmediatePropagation();suppressed=null
  }
 },true)
 app.addEventListener('contextmenu',e=>{if(card(e))e.preventDefault()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
 document.addEventListener('scroll',hide,{capture:true,passive:true})
 window.addEventListener('resize',hide)
 window.addEventListener('blur',hide)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
 return {hide}
}
