import {collection,edition} from './stage-release-cards.mjs'
import {usesGrowth,classEdition,relicEdition,stageEdition} from './run-edition.mjs'
import {validJourney} from './stage-journey.mjs'
import {byId,enemies,names,restore,save} from './stage-game.mjs'
import {getPlayerView} from './stage-engine.mjs'

const growth=usesGrowth(edition)
export const format=edition===classEdition?'wayrune-adventure-save-6':edition===relicEdition?'wayrune-adventure-save-5':growth?'wayrune-adventure-save-4':edition===stageEdition?'wayrune-adventure-save-3':edition?'wayrune-adventure-save-2':'wayrune-adventure-save-1'
export function transferText(run){
 return JSON.stringify({format,run:JSON.parse(save(run))})
}
export function exportRun(run){
 const blob=new Blob([transferText(run)],{type:'application/json'})
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.href=url;link.download='Wayrune-Adventure-Save.json';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}

// A picked file contains only game data. Never load markup or code from it.
export function readTransfer(text){
 const invalid=()=>{throw Error('웨이룬 모험 저장 파일을 확인해 주세요.')}
 let parsed
 try{parsed=JSON.parse(text,(key,v)=>{
  if(['__proto__','constructor','prototype'].includes(key)||typeof v==='string'&&/[<>]/.test(v))invalid()
  return v
 })}catch{invalid()}
 if(parsed?.format!==format||!parsed.run)invalid()
 const r=parsed.run,validCards=list=>Array.isArray(list)&&list.every(id=>byId.has(id))
 if(typeof r.hero!=='string'||!Object.hasOwn(names,r.hero)||!Number.isInteger(r.step)||r.step<1||r.step>12||
    !Number.isInteger(r.lives)||r.lives<0||r.lives>3||!Number.isInteger(r.seed)||
    !Number.isInteger(r.attempt)||r.attempt<0||!Number.isInteger(r.protect)||r.protect<0||(r.protect>3&&r.supplyEdition!==1)||!validCards(r.deck)||!collection.validSize(r.deck.length)||
    !['map','battle','loot','shop','camp','lost','won'].includes(r.page)||!Array.isArray(r.log)||
    r.log.some(x=>!x||!enemies.some(e=>e.id===x.id)||!Number.isInteger(x.turn)||![0,1,null].includes(x.winner)))invalid()
 if(r.tag!=null&&typeof r.tag!=='string'||r.retry&&!enemies.some(x=>x.id===r.id))invalid()
 if(r.rewardHistory!=null && (!Array.isArray(r.rewardHistory) || r.rewardHistory.length>33 ||
    !r.rewardHistory.every(key=>typeof key==='string' && (growth||key.split('|').length===3) && validCards(key.split('|')))))invalid()
 if(r.rewardDetail?.slots!=null && (!Array.isArray(r.rewardDetail.slots) || r.rewardDetail.slots.length!==3 ||
    r.rewardDetail.slots.some(s=>!s || !['strong','medium','none'].includes(s.kind) ||
      s.kind==='none'&&!['plain','concept'].includes(s.type))))invalid()
 if(r.page==='loot'&&(!Array.isArray(r.offer)||r.offer.length!==3||!r.offer.every(ids=>validCards(ids)&&(growth||ids.length===3))))invalid()
 try{
  const result=restore(save(r))
  if(!validJourney(result))invalid()
  if(r.page==='battle'){
   if(!enemies.some(x=>x.id===r.id)||!['mulligan','playing'].includes(r.s?.phase)||r.s.players?.length!==2)invalid()
   for(const seat of [0,1])getPlayerView(result.s,seat)
  }else if(r.s)invalid()
  return result
 }catch{invalid()}
}
