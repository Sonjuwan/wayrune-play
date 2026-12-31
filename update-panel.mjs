import {compareVersions,latestRelease,prepareRelease,resumeParam} from './update.mjs'
import {gameURL} from './install.mjs'
import {offlineDownload,offlineVersion} from './file-update.mjs'
import {version} from './menu.mjs'

export function updateControls(hosted,hasRun,importable){
 const open=new URL(gameURL)
 if(hasRun)open.searchParams.set('wr-import','1')
 const filePage=new URL(gameURL)
 filePage.searchParams.set('wr-file','1')
 const main=hosted?(hasRun?'<button type="button" class="update-export">모험 저장 파일 받기</button>':'')+'<button type="button" class="update-check">새 버전 확인</button><button type="button" class="gold update-apply" hidden>지금 업데이트</button>':
  '<a class="gold update-online" href="'+filePage.href+'" target="_blank" rel="noopener">최신 HTML 파일 받기</a>'+
  '<a class="update-online" href="'+open.href+'" target="_blank" rel="noopener">온라인판 열기</a>'+
  (hasRun?'<button type="button" class="update-export">모험 저장 파일 받기</button>':'')
 return '<section class="update-controls" aria-label="버전 확인"><p>실행 중 <strong>v'+version+'</strong></p>'+
  '<p role="status" aria-live="polite" class="update-status">'+(hosted?'배포 버전을 확인하고 있어요.':hasRun?'새 파일판이나 온라인판으로 모험을 옮기려면 모험 저장 파일도 받아 주세요.':'최신 파일을 받거나 온라인판에서 바로 플레이할 수 있어요.')+'</p>'+
  '<div class="update-actions">'+main+'</div>'+
  (hosted?'<details class="update-file"><summary>기존 모험 오프라인 HTML 받기 · v'+offlineVersion+'</summary><button type="button" class="prepare-file">파일 준비</button> <a class="update-download" hidden>HTML 저장</a><p role="status" class="file-status"></p></details>':'')+
  (importable?'<details class="update-transfer"><summary>파일판 모험 가져오기</summary><label>웨이룬 모험 저장 파일 <input type="file" accept=".json,application/json"></label></details>':'')+'</section>'
}

export function bindUpdatePanel({modal,hosted,save,resume,exportSave,importSave,navigate}){
 const pane=modal.querySelector('.update-controls'),status=pane.querySelector('.update-status')
 const check=pane.querySelector('.update-check'),apply=pane.querySelector('.update-apply')
 let active=null,release=null,download=null,objectURL=null
 const alive=()=>modal.open&&pane.isConnected
 const message=text=>{if(alive())status.textContent=text}
 const dispose=()=>{if(alive())return;active?.abort();download?.abort();if(objectURL)URL.revokeObjectURL(objectURL);modal.removeEventListener('close',dispose)}
 modal.addEventListener('close',dispose)
 const exportButton=pane.querySelector('.update-export')
 if(exportButton)exportButton.onclick=()=>{
  try{exportSave();message('모험 기록을 내보냈어요. 불러올 때는 메인 메뉴의 게임 업데이트에서 파일판 모험 가져오기를 선택하세요.')}
  catch{message('모험 저장 파일을 만들 수 없어요. 현재 게임은 계속할 수 있어요.')}
 }
 const input=pane.querySelector('input[type=file]')
 if(input)input.onchange=async()=>{
  const file=input.files[0]
  input.value=''
  if(!file)return
  try{await importSave(file,alive)}catch(err){message(err.message)}
 }
 if(!hosted)return
 const base=new URL('./',document.baseURI),fetcher=(url,opts)=>window.fetch(url,opts)
 const prepare=pane.querySelector('.prepare-file'),downloadLink=pane.querySelector('.update-download'),fileStatus=pane.querySelector('.file-status')
 prepare.onclick=async()=>{
  if(download)return
  const task=new AbortController()
  download=task;prepare.disabled=true
  try{
   const blob=await offlineDownload(base,fetcher,task.signal,(n,total)=>{if(alive())fileStatus.textContent='파일 준비 중 · '+n+' / '+total})
   if(!alive())return
   objectURL=URL.createObjectURL(blob)
   downloadLink.href=objectURL;downloadLink.download='Wayrune-Adventure-v'+offlineVersion+'.html'
   downloadLink.hidden=false;prepare.hidden=true
   fileStatus.textContent='v'+offlineVersion+' · '+Math.ceil(blob.size/1000000)+' MB'
   downloadLink.focus()
  }catch(err){if(alive())fileStatus.textContent=err instanceof TypeError?'연결을 확인하고 다시 시도해 주세요.':err.message}
  finally{task.abort();download=null;prepare.disabled=false}
 }
 async function run(applying){
  if(active||!alive())return
  const controller=new AbortController()
  active=controller
  const deadline=setTimeout(()=>controller.abort(),applying?90000:12000)
  check.disabled=true;apply.disabled=true
  try{
   if(!applying){
    release=null;apply.hidden=true;message('배포 버전을 확인하고 있어요.')
    const remote=await latestRelease(base,fetcher,controller.signal)
    if(!alive()||controller.signal.aborted)return
    const newer=compareVersions(remote.version,version)
    if(newer===0&&Number.isSafeInteger(remote.offlineBytes)&&!download&&!objectURL)fileStatus.textContent='예상 크기 '+Math.ceil(remote.offlineBytes/1000000)+' MB'
    if(newer>0){
     release=remote;apply.hidden=false
     apply.textContent='v'+remote.version+' 지금 업데이트'
     message('새 버전 v'+remote.version+'을 받을 수 있어요. 진행 상황을 저장하고 게임을 다시 열어요.')
    }else message(newer===0?'최신 버전이에요.':'현재 실행 중인 버전이 서버 배포 버전보다 새로워요.')
    check.textContent='다시 확인'
   }else if(release){
    const target=await prepareRelease(base,release,fetcher,controller.signal,(n,total)=>message('게임 파일 받는 중 · '+n+' / '+total))
    if(!alive()||controller.signal.aborted)return
    try{save()}catch(err){throw Error(err?.name==='Error'?err.message:'진행 상황을 저장하지 못했어요. 현재 게임에서 다시 시도해 주세요.')}
    if(resume())target.searchParams.set(resumeParam,'1')
    message('새 버전으로 이동하고 있어요.')
    navigate(target.href)
   }
  }catch(err){
   if(alive()){
    message(controller.signal.aborted?'연결 시간이 초과됐어요. 현재 게임에서 다시 시도해 주세요.':
      err instanceof TypeError?'서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.':err.message)
    check.textContent='다시 확인'
   }
  }finally{
   clearTimeout(deadline)
   controller.abort();active=null
   if(alive()){check.disabled=false;apply.disabled=false}
  }
 }
 check.onclick=()=>run(false)
 apply.onclick=()=>run(true)
 run(false)
}
