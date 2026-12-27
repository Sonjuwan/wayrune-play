import * as growth from './growth.mjs'
// The selected run owns its rules, even while the picker previews a new run.
// Do not use the previous tab's active engine to import an unrelated save.
import {currentEdition,stageEdition,growthEdition,relicEdition,classEdition,editionOf} from './run-edition.mjs'
import * as legacy from './game.mjs'
import * as base from './base-game.mjs'
import * as stage from './stage-game.mjs'
import * as oldFiles from './save-transfer.mjs'
import * as baseFiles from './base-save-transfer.mjs'
import * as stageFiles from './stage-save-transfer.mjs'
import {validJourney as validOld} from './journey.mjs'
import {validJourney as validBase} from './base-journey.mjs'
import {validJourney as validStage} from './stage-journey.mjs'

const editions=new Map([
 [growthEdition,{game:growth.previous.g,files:growth.previous.files,valid:growth.previous.journey.validJourney}],
 [relicEdition,{game:growth.prior.g,files:growth.prior.files,valid:growth.prior.journey.validJourney}],
 [classEdition,{game:growth.g,files:growth.files,valid:growth.journey.validJourney}],
 [undefined,{game:legacy,files:oldFiles,valid:validOld}],
 [currentEdition,{game:base,files:baseFiles,valid:validBase}],
 [stageEdition,{game:stage,files:stageFiles,valid:validStage}]
])
const select=run=>editions.get(editionOf(run))
export const gameFor=run=>select(run).game
export const startAdventure=(hero,seed,previous)=>growth.g.startItems(growth.g.beginAdventure(hero,seed,previous))
export const saveRun=run=>gameFor(run).save(run)
export const exportRun=run=>select(run).files.exportRun(run)
export const transferText=run=>select(run).files.transferText(run)
export function restoreRun(text){
 const edition=select(JSON.parse(text))
 const saved=edition.game.restore(text)
 if(!Array.isArray(saved.log)||!edition.valid(saved)||!Object.hasOwn(edition.game.names,saved.hero)||
    !Array.isArray(saved.deck)||!Number.isInteger(saved.step)||!Number.isInteger(saved.lives)||
    !['map','loot','shop','camp','won','lost','battle'].includes(saved.page)||saved.page==='battle'&&!saved.s)
  throw Error('저장 기록을 확인해 주세요.')
 return saved
}
export function readTransfer(text){
 // Only a known envelope selects a reader. Each reader revalidates both
 // the version and the complete payload before a checkpoint can change.
 let format
 try{format=JSON.parse(text)?.format}catch{}
 for(const {files} of editions.values())if(format===files.format)return files.readTransfer(text)
 throw Error('지원하지 않는 모험 저장 파일입니다.')
}
