// Only the game's own mobile shell controls fullscreen and navigation.
// An unrelated iframe (including the mobile test harness) stays independent.
export function displayWindow(win=window){
 const frame=win.frameElement
 if(frame?.hasAttribute('data-wr-surface')&&frame.ownerDocument.defaultView===win.parent)return win.parent
 return win
}
export function fullscreenElement(win){
 const doc=win.document
 return doc.fullscreenElement||doc.webkitFullscreenElement
}
export function installedFullscreen(win=window){
 const owner=displayWindow(win)
 return !fullscreenElement(owner)&&owner.matchMedia('(display-mode: fullscreen)').matches
}
export async function orientLandscape(win){
 try{
  await win.screen.orientation.lock('landscape')
  return true
 }catch{return false}
}

// Chrome only allows each install prompt once, in a user gesture.
export function installation(win,changed){
 if(displayWindow(win)!==win&&win.frameElement.wrInstaller){
  win.addEventListener('wr-install-change',changed)
  return win.frameElement.wrInstaller
 }
 const display=win.matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)')
 const launched=()=>display.matches||installedFullscreen(win)||win.navigator.standalone===true
 const hosted=!!win.document.querySelector('link[rel="manifest"]')&&win.isSecureContext
 let prompt=null,installed=false,busy=false
 const visible=()=>!installed&&!launched()
 const ready=()=>visible()&&!busy&&!!prompt
 if(hosted){
  win.addEventListener('beforeinstallprompt',e=>{
   if(launched())return
   e.preventDefault()
   installed=false;prompt=e;changed()
  })
  win.addEventListener('appinstalled',()=>{
   installed=true;prompt=null;changed()
  })
  display.addEventListener?.('change',()=>changed())
  // Restricted contexts can throw even when reading the serviceWorker getter.
  if(win.top===win.self)try{
   win.navigator.serviceWorker?.register('./sw.js',{scope:'./'}).catch(()=>{})
  }catch{}
 }
 async function request(){
  if(busy||!visible())return 'ignore'
  if(!ready())return 'help'
  const event=prompt
  prompt=null;busy=true
  try{
   const result=await event.prompt()
   const choice=result?.outcome?result:await event.userChoice
   return choice?.outcome==='accepted'?'accepted':'dismissed'
  }catch{return 'help'}
  finally{busy=false;changed()}
 }
 return {hosted,visible,ready,request}
}

export const gameURL="https://sonjuwan.github.io/wayrune-play/"
export function guide(hosted,action){
 const open='<a class="game-link" href="'+gameURL+'" target="_blank" rel="noopener noreferrer">게임 사이트 열기</a>'
 return '<h2>웨이룬 앱 설치</h2>'+
 (hosted?'<p>다른 앱에서 열었다면 게임 주소를 복사해 크롬에서 열어 주세요.</p>':'<p>크롬에서 게임 사이트를 열고 설치하세요.</p>'+open)+
 action+
 '<section class="platform"><h3>안드로이드</h3><p>크롬 메뉴 ⋮ → 설치 및 바로가기 만들기 → 설치</p><p>기기에 따라 <b>홈 화면에 추가</b>에서 설치할 수 있어요.</p></section>'+
 '<section class="platform"><h3>컴퓨터</h3><p>주소창의 설치 아이콘을 누르거나 크롬 메뉴 ⋮ → 전송, 저장 및 공유 → 페이지를 앱으로 설치를 선택하세요.</p></section>'+
 '<p class="install-note">설치 후에도 인터넷 연결이 필요해요.</p>'
}
