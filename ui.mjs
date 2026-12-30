// The installed shell resolves these imports with the same version as the updater.
import {version} from './menu.mjs'
import {checkpoint} from './update.mjs'
const active='wayrune.trial.D325-04', old='wayrune.trial.Play1', prior='wayrune.trial.v063-prior'
const handover=active+'.open', current='wayrune.trial.v063'
const modes=['original','chapter1','legacy']
const labels={original:'오리지널 300종',chapter1:'챕터 1 포함 600종',legacy:'이전 모험',prior:'구판 모험'}
const formats={},slots={prior}
for(const id of modes){
 slots[id]=active+'-'+id+'-1'
 formats[id]=id==='legacy'?'wayrune-D319-D300-1':'wayrune-D325-04-'+id+'-1'
}
const roads=['festival','mist','normal'], priorRoutes=[...roads,'legacy','demo','boss','auction','first']
const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
const key040='wayrune.adventure.040'
function source(path){
 if(!priorRoutes.includes(path))return null
 if(path==='first')return key040
 if(path==='legacy'&&!read(old+'-legacy'))return key040
 return old+'-'+path
}
const saved=path=>read(prior+'-'+path)??read(source(path))
const last=read(old+'.slot')
const initial=priorRoutes.includes(last)?last:
 (saved('legacy')?'legacy':priorRoutes.find(saved))
let jump={}
try{jump=JSON.parse(sessionStorage.getItem(handover))||{};sessionStorage.removeItem(handover)}catch{}
const known=id=>Object.hasOwn(slots,id)
const edition=known(jump.id)?jump.id:known(read(current))?read(current):
 modes.includes(read(active))?read(active):initial?'prior':'chapter1'
const prefix=slots[edition]
const paths=edition==='prior'?priorRoutes:edition==='legacy'?
 [...roads,'demo','boss','auction','start319','normal319','elite319','market319','rider319']:roads
const route=[jump.route,location.hash.slice(1),read(prefix+'.slot'),initial].find(x=>paths.includes(x))||'festival'
function remember(path){
 if(!paths.includes(path))return
 try{
  localStorage.setItem(prefix+'.slot',path)
  localStorage.setItem(current,edition)
  if(edition!=='prior')localStorage.setItem(active,edition)
 }catch{}
}
function open(id,route,action){
 if(!known(id))return
 try{
  sessionStorage.setItem(handover,JSON.stringify({id,route,action}))
  location.reload()
 }catch{window.alert('보관함을 열 수 없어요. 브라우저 저장 공간을 확인해 주세요.')}
}
// Never import one edition's engine or serialization functions into another.
const graphs=new Map()
async function decode(promise){
 const base64=(await promise).default
 const bytes=Uint8Array.fromBase64?.(base64)??Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
let shared
async function modules(id){
 const [base,entry]=await Promise.all([shared??=decode(import('./shared.mjs')),decode(import('./mode-'+id+'.mjs'))])
 const code={...base,...entry},urls=new Map()
 function resolve(name){
  if(urls.has(name))return urls.get(name)
  if(!Object.hasOwn(code,name))throw Error('모험 자료를 찾지 못했어요.')
  const js=code[name].replace(/(['"])(wr-[a-z\d.-]+\.mjs)\1/gi,
   (all,q,dep)=>Object.hasOwn(code,dep)?q+resolve(dep)+q:all)
  const url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}))
  urls.set(name,url)
  return url
 }
 for(const name of ['install','menu','update','update-panel','chapter-music','battle-sound']){
  urls.set('wr-'+name+'.mjs',new URL('./'+name+'.mjs?wr='+version,document.baseURI).href)
 }
 return name=>import(resolve(name))
}
function graph(id){
 if(!modes.includes(id))throw Error('알 수 없는 모험 판본이에요.')
 if(!graphs.has(id))graphs.set(id,modules(id))
 return graphs.get(id)
}
const codec=async id=>id==='prior'?import('./prior.mjs'):(await graph(id))('wr-d301-store.mjs')
async function receive(text,alive){
 let data
 try{data=JSON.parse(text)}catch{throw Error('저장 파일을 읽을 수 없어 원본을 보존했어요.')}
 const format=data?.format
 if(format==='wayrune-D325-03-original-1'||format==='wayrune-D325-03-hallen-1')
  throw Error('03 '+(format.includes('original')?'오리지널':'할렌')+' 비교판에서 열어 주세요. 이 보관함은 그대로예요.')
 const id=modes.find(k=>formats[k]===format)??'prior'
 const reader=await codec(id)
 const next=reader.readTransfer(text)
 let path=data.previous?.outpost?.previous?.mode??'festival'
 if(id==='prior')path=format==='wayrune-adventure-D296-1'?data.previous?.previous?.outpost?.previous?.mode??'festival':'legacy'
 if(!roads.includes(path)&&!(id==='prior'&&path==='legacy'))throw Error('출발 경로를 확인할 수 없어요.')
 const slot=slots[id]+'-'+path, raw=reader.saveRun(next)
 reader.restoreRun(raw)
 if(!alive())return
 const before=localStorage.getItem(slot)
 if(before!==null)try{reader.restoreRun(before)}catch{throw Error('기존 저장을 읽을 수 없어 원본을 보존했어요.')}
 const name={festival:'상단 축제',normal:'평상시',mist:'짙은 물안개',legacy:'이전 모험'}[path]
 const message=labels[id]+' · '+name+' · '+(next.bell?'종루 시장':'나루 초소')+'의 모험을 가져올까요?'
 if(before!==raw){
  if(!window.confirm(message+(before?' 이 칸의 모험을 교체해요.':''))||!alive())return
  checkpoint(localStorage,slot,before,raw)
 }
 open(id,path,'run')
}
const desk=globalThis.wayrune04=Object.freeze({edition,prefix,route,action:jump.action,slots,formats,labels,
 open,remember,read,codec,receive,saved,priorRoutes,source,
 current:()=>modes.includes(read(active))?read(active):'chapter1',
 hasFirst:()=>!!(read(prior+'-first')||read(key040)&&read(old+'-legacy'))})
try{
 if(edition==='prior'){
  const game=await codec('prior')
  game.mount(desk)
 }else{
  await (await graph(edition))('wr-ui.mjs')
 }
}catch(e){
 console.error(e)
 const app=document.querySelector('#app')
 app.innerHTML='<p>모험을 불러오지 못했어요. 연결을 확인해 주세요.</p><button>다시 시도</button>'
 app.querySelector('button').onclick=()=>location.reload()
}
