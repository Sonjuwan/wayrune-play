// The installed window owns the system insets. Its same-origin game document
// gets one coordinate space for CSS viewport units, hit tests and overlays.
import {installedFullscreen,fullscreenElement,orientLandscape} from './install.mjs'

function mountInstalledWindow(legacy){
 const surface=document.createElement('iframe')
 surface.title='웨이룬 어드벤처'
 surface.dataset.wrSurface=''
 surface.allowFullscreen=true
 surface.setAttribute('allow','autoplay; fullscreen')
 const dest=new URL(location.href)
 dest.searchParams.set('wr-view','game')
 surface.src=dest.href
 // One-shot instructions belong to this launch. A later reload must not
 // repeatedly resume an adventure or reopen the update panel.
 const clean=new URL(location.href)
 for(const key of ['wr-update','wr-resume','wr-import','wr-file','wr-view'])clean.searchParams.delete(key)
 if(clean.href!==location.href)try{history.replaceState(history.state,'',clean)}catch{}
 const bounds=document.createElement('div')
 bounds.setAttribute('aria-hidden','true')
 bounds.style.cssText='position:fixed;inset:0 auto auto 0;visibility:hidden;pointer-events:none;box-sizing:border-box;width:100vw;height:100vh;width:100lvw;height:100lvh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
 document.documentElement.style.cssText='margin:0;overflow:hidden;background:#071c22'
 document.body.style.cssText='margin:0;padding:0;overflow:hidden;background:#071c22'
 surface.style.cssText='position:fixed;margin:0;padding:0;border:0;max-width:none;max-height:none;display:block'
 // Older installed WebAPKs may still open standalone while Chrome updates
 // their manifest. Request fullscreen at the first in-game tap in that case.
 if(legacy&&document.fullscreenEnabled){
  surface.addEventListener('load',()=>{
   surface.contentWindow?.addEventListener('click',event=>{
    // The manual controls already consume this user activation.
    if(event.target.closest?.('.screen-toggle,.wr-quick-screen')||fullscreenElement(window)||installedFullscreen())return
    document.documentElement.requestFullscreen({navigationUI:'hide'})
     .then(()=>{if(fullscreenElement(window))return orientLandscape(window)}).catch(()=>{})
   },{capture:true,once:true})
  },{once:true})
 }
 document.body.replaceChildren(bounds,surface)
 let last=''
 function fit(){
  const rect=bounds.getBoundingClientRect()
  let width=Math.round(rect.width),height=Math.round(rect.height)
  if(!width||!height)return
  // Android can briefly deduct status and navigation insets from the layout
  // viewport. Only use display bounds in a touch fullscreen window close to
  // the complete display. Split windows continue to use their own dimensions.
  const sw=screen.width,sh=screen.height
  if((installedFullscreen()||fullscreenElement(window))&&matchMedia('(pointer: coarse)').matches&&
    sw>=width&&sh>=height&&sw-width<=80&&sh-height<=80){
   width=sw;height=sh
  }
  const insets=getComputedStyle(bounds)
  const px=side=>parseFloat(insets.getPropertyValue('padding-'+side))||0
  const left=px('left'),top=px('top')
  width=Math.max(1,width-left-px('right'))
  height=Math.max(1,height-top-px('bottom'))
  // A cutout or system gesture area can change without a window resize.
  const key=[width,height,left,top].join('/')
  if(last===key)return
  last=key
  Object.assign(surface.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
 }
 let pending=0
 function refresh(){
  fit()
  if(!pending)pending=requestAnimationFrame(()=>{pending=0;fit()})
 }
 function resume(){
  if(document.hidden)return
  refresh()
  // Reacquire orientation only for an already fullscreen installation.
  // Never force the player back into fullscreen after an explicit exit.
  if((installedFullscreen()||fullscreenElement(window))&&matchMedia('(orientation: portrait)').matches)
   orientLandscape(window)
 }
 fit()
 // Turning a notched device over can swap equal insets without changing
 // the content box. Observe the left and top offsets independently too.
 const corner=document.createElement('div')
 corner.style.cssText='box-sizing:content-box;width:0;height:0;padding-left:inherit;padding-top:inherit'
 bounds.append(corner)
 const observer=new ResizeObserver(fit)
 observer.observe(bounds)
 observer.observe(corner,{box:'border-box'})
 window.addEventListener('resize',refresh)
 window.visualViewport?.addEventListener('resize',refresh)
 screen.orientation?.addEventListener?.('change',refresh)
 for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,refresh)
 window.addEventListener('pageshow',resume)
 document.addEventListener('visibilitychange',resume)
 // The embedded game intentionally delegates registration to its top window.
 try{navigator.serviceWorker?.register('./sw.js',{scope:'./'}).catch(()=>{})}catch{}
}

const legacy=matchMedia('(display-mode: standalone) and (pointer: coarse)').matches
if(window===window.top&&(installedFullscreen()||legacy))mountInstalledWindow(legacy)
else if(window.frameElement?.title==='웨이룬 어드벤처'&&
        !window.frameElement.hasAttribute('data-wr-surface')&&
        new URL(location.href).searchParams.has('wr-update')&&
        !new URL(location.href).searchParams.has('wr-view')&&
        window.parent.document.querySelector('meta[name=wayrune-build]')){
 // Upgrades from v0.56 and earlier navigated just the inner frame. Replace
 // the old shell as well. Its new child carries wr-view and cannot redirect.
 window.parent.location.replace(location.href)
}else await import('./ui.mjs')
