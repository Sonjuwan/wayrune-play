// The installed window owns the system insets. Its same-origin game document
// gets one coordinate space for CSS viewport units, hit tests and overlays.
import {installedFullscreen} from './install.mjs'

function mountInstalledWindow(legacy){
 const surface=document.createElement('iframe')
 surface.title='웨이룬 어드벤처'
 surface.allowFullscreen=true
 surface.setAttribute('allow','autoplay; fullscreen')
 const dest=new URL(location.href)
 dest.searchParams.set('wr-view','game')
 surface.src=dest.href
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
   surface.contentWindow?.addEventListener('click',()=>{
    if(document.fullscreenElement||installedFullscreen())return
    document.documentElement.requestFullscreen({navigationUI:'hide'})
     .then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})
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
  if((installedFullscreen()||document.fullscreenElement)&&matchMedia('(pointer: coarse)').matches&&
    sw>=width&&sh>=height&&sw-width<=80&&sh-height<=80){
   width=sw;height=sh
  }
  const key=width+'x'+height+'@'+(screen.orientation?.angle??0)
  if(last===key)return
  last=key
  const insets=getComputedStyle(bounds)
  const px=side=>parseFloat(insets.getPropertyValue('padding-'+side))||0
  const left=px('left'),top=px('top')
  Object.assign(surface.style,{left:left+'px',top:top+'px',
   width:Math.max(1,width-left-px('right'))+'px',height:Math.max(1,height-top-px('bottom'))+'px'})
 }
 fit()
 new ResizeObserver(fit).observe(bounds)
 window.addEventListener('resize',fit)
 screen.orientation?.addEventListener('change',fit)
 window.addEventListener('pageshow',fit)
 // The embedded game intentionally delegates registration to its top window.
 try{navigator.serviceWorker?.register('./sw.js',{scope:'./'}).catch(()=>{})}catch{}
}

const legacy=matchMedia('(display-mode: standalone) and (pointer: coarse)').matches
if(window===window.top&&(installedFullscreen()||legacy))mountInstalledWindow(legacy)
else await import('./ui.mjs')
