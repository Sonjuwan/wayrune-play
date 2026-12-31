import {assetURL,releaseID} from './update.mjs'
export const offlineVersion='0.63.0'
const version=offlineVersion

const media=/^(?:art\/\d+\.webp|d(?:277|281|285|288|293|330)-art\/(?:[a-z-]+\/)?[\w-]+\.webp|dusk\.webp|practice\.html)$/
async function encode(buffer){
 const bytes=new Uint8Array(buffer)
 if(typeof bytes.toBase64==='function')return bytes.toBase64()
 const reader=new FileReader()
 return new Promise((resolve,reject)=>{
  reader.onload=()=>resolve(reader.result.split(',')[1])
  reader.onerror=()=>reject(Error('파일을 준비하지 못했어요. 다시 시도해 주세요.'))
  reader.readAsDataURL(new Blob([bytes]))
 })
}

// Assemble the same standalone edition as the command-line exporter. Reuse
// published artwork and audio without storing a second full copy on the Site.
export async function offlineDownload(base,fetcher,signal,progress){
 const opts={signal,credentials:'same-origin',mode:'same-origin',redirect:'error'}
 const request=await fetcher(assetURL(base,'offline.json',version),{...opts,cache:'no-store'})
 if(!request.ok)throw Error('파일판을 받지 못했어요. 다시 확인해 주세요.')
 const plan=await request.json()
 if(plan.game!==releaseID||plan.version!==version||!Array.isArray(plan.parts)||!Number.isSafeInteger(plan.bytes)||plan.bytes<1)
  throw Error('최신 게임으로 업데이트한 뒤 파일판을 받아 주세요.')
 const parts=plan.parts.slice(),jobs=[]
 parts.forEach((p,i)=>{
  if(typeof p==='string')return
  if(!p||typeof p.file!=='string'||!media.test(p.file)||!Number.isSafeInteger(p.size)||p.size<1)throw Error('파일판 배포 정보를 확인할 수 없어요.')
  jobs.push(i)
 })
 let index=0,done=0
 progress(0,jobs.length)
 async function worker(){
  while(index<jobs.length){
   const i=jobs[index++],p=parts[i],response=await fetcher(assetURL(base,p.file,version),opts)
   if(!response.ok)throw Error('그림이나 음악을 받지 못했어요. 다시 시도해 주세요.')
   const buffer=await response.arrayBuffer()
   if(buffer.byteLength!==p.size)throw Error('파일을 모두 받지 못했어요. 다시 시도해 주세요.')
   parts[i]=new Blob([await encode(buffer)])
   progress(++done,jobs.length)
  }
 }
 await Promise.all(Array.from({length:Math.min(8,jobs.length)},worker))
 const html=new Blob(parts,{type:'text/html;charset=utf-8'})
 if(html.size!==plan.bytes)throw Error('파일 크기를 확인하지 못했어요. 다시 시도해 주세요.')
 return html
}
