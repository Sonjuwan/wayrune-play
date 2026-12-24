const versionPattern=/^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/
const assetPattern=/^[a-z][a-z0-9-]*\.(?:mjs|css)$/
export const releaseID='wayrune-adventure'
export const buildParam='wr-update'
export const resumeParam='wr-resume'

export function compareVersions(a,b){
 if(!versionPattern.test(a)||!versionPattern.test(b))throw Error('올바른 배포 버전을 확인할 수 없어요.')
 const old=b.split('.').map(Number),next=a.split('.').map(Number)
 for(let i=0;i<3;i++)if(next[i]!==old[i])return Math.sign(next[i]-old[i])
 return 0
}

export function assetURL(base,file,version){
 const url=new URL(file,base)
 url.searchParams.set('wr',version)
 return url
}

async function request(fetcher,url,signal,type,cache){
 const options={cache,signal,mode:'same-origin',credentials:'same-origin',redirect:'error'}
 const response=await fetcher(url,options)
 const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()
 const valid=type==='script'?/^(?:text|application)\/(?:javascript|ecmascript|x-javascript)$/.test(mime):mime===type
 if(!response.ok||response.redirected||!valid)throw Error('게임 파일을 받지 못했어요. 인터넷 연결을 확인해 주세요.')
 return response
}

export async function latestRelease(base,fetcher,signal){
 const url=new URL('release.json',base)
 url.searchParams.set('check',String(Date.now()))
 const response=await request(fetcher,url,signal,'application/json','no-store')
 const release=await response.json()
 if(release?.game!==releaseID||typeof release.version!=='string'||!versionPattern.test(release.version)||
    !Array.isArray(release.assets)||release.assets.length>150||!release.assets.includes('ui.mjs')||
    !release.assets.includes('style.css')||!release.assets.every(x=>typeof x==='string'&&assetPattern.test(x))||
    new Set(release.assets).size!==release.assets.length)throw Error('배포 정보를 확인할 수 없어요. 잠시 후 다시 확인해 주세요.')
 return release
}

export async function prepareRelease(base,release,fetcher,signal,progress){
 const url=new URL('index.html',base)
 url.searchParams.set(buildParam,release.version)
 const shell=await request(fetcher,url,signal,'text/html','no-store')
 const mark='<meta name="wayrune-build" content="'+release.version+'">'
 if(!(await shell.text()).includes(mark))throw Error('서버의 배포 버전이 바뀌었어요. 다시 확인해 주세요.')
 let next=0,completed=0
 const total=release.assets.length
 progress(0,total)
 async function download(){
  while(next<total){
   const name=release.assets[next++]
   const content=await request(fetcher,assetURL(base,name,release.version),signal,name.endsWith('.css')?'text/css':'script','reload')
   if(!(await content.arrayBuffer()).byteLength)throw Error('빈 게임 파일을 받았어요. 다시 시도해 주세요.')
   progress(++completed,total)
  }
 }
 await Promise.all(Array.from({length:Math.min(4,total)},download))
 return url
}

// Respect another tab's newer save. Only commit an in-memory change on top of
// the exact checkpoint this tab last read or wrote.
export class SaveConflict extends Error {}
export function checkpoint(storage,key,last,current){
 if(current==null)return
 const disk=storage.getItem(key)
 if(disk===current)return
 if(disk!==last)throw new SaveConflict('다른 탭에서 모험 저장이 바뀌었어요. 해당 탭에서 업데이트해 주세요.')
 storage.setItem(key,current)
 if(storage.getItem(key)!==current)throw Error('진행 상황을 저장할 수 없어요.')
}
