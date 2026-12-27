// A missing identifier is the historical format. Never infer it from the
// card count, hero, current release version, or a previous run on the device.
export const currentEdition='base-600-v1'
export const stageEdition='base-600-v2'
export const growthEdition="base-600-v3"
export const relicEdition='base-600-v4'
export const classEdition='base-600-v5'
export const usesGrowth=edition=>edition===classEdition||edition===growthEdition||edition===relicEdition
export function editionOf(run){
 if(!run||typeof run!=='object'||Array.isArray(run))throw Error('올바른 모험 기록이 아닙니다.')
 if(!Object.hasOwn(run,'rulesEdition'))return undefined
 if(run.rulesEdition===classEdition)return classEdition
 if(run.rulesEdition===currentEdition)return currentEdition
 if(run.rulesEdition===stageEdition)return stageEdition
 if(run.rulesEdition===growthEdition)return growthEdition
 if(run.rulesEdition===relicEdition)return relicEdition
 throw Error('지원하지 않는 모험 판본입니다. 저장을 보존하고 게임 버전을 확인해 주세요.')
}
export function checkEdition(run,edition){
 if(editionOf(run)!==edition)throw Error('시작할 때 사용한 규칙으로 모험을 열어 주세요.')
}

// Check the original draw pool, not the current hand or board for class
// membership. Theft, discoveries, transformations and summons are legal.
export function checkCards(run,edition,pool,catalog){
 checkEdition(run,edition)
 const independent=edition===stageEdition||usesGrowth(edition),modern=edition===currentEdition||independent
 const invalid=()=>{throw Error('저장한 모험과 카드 판본이 일치하지 않습니다.')}
 // An independent battle uses pilot instead of the previous in-battle marker.
 // A missing rulesEdition never opts an old run into the new encounters.
 if(independent){
  if(run.encounterEdition!==2||run.stageMap!==1||!!run.s!==(run.page==='battle'))invalid()
  if(run.s&&(!run.s.pilot||run.s.pilot.id!==run.id||Object.hasOwn(run.s,'encounterEdition')))invalid()
 }else if(run.encounterEdition===2||run.s?.encounterEdition===2||run.s&&Object.hasOwn(run.s,'pilot'))invalid()
 const accepts=id=>modern?pool.accepts(run.hero,id):!!pool.get(id)
 if(!Array.isArray(run.deck)||!run.deck.every(accepts)||modern&&!pool.validDeck(run.hero,run.deck))invalid()
 if(run.offer&&!run.offer.every(group=>group.every(accepts)))invalid()
 if(run.rewardHistory&&!run.rewardHistory.every(key=>key.split('|').every(accepts)))invalid()
 if(run.deckChanges&&!run.deckChanges.every(change=>change.added.every(accepts)&&change.removed.every(accepts)))invalid()
 if(!run.s)return
 // Draw choices can temporarily hold cards outside every player's deck.
 const known=id=>typeof id==='string'&&Object.hasOwn(catalog,id)
 const validZone=zone=>Array.isArray(zone)&&zone.every(c=>c&&known(c.cardId))
 const pending=run.s.pendingChoice
 if(pending!=null&&(!validZone(pending.cards)||!pending.cards.length||
    pending.resolvedSpellId!=null&&!known(pending.resolvedSpellId)))invalid()
 const players=run.s.players
 if(!Array.isArray(players)||players.length!==2||players[0].heroClass!==run.hero)invalid()
 for(const [seat,player] of players.entries()){
  const keys=player.generationPool
  if(modern){
   const expected=independent&&seat===1?[]:pool.generationPool
   if(!Array.isArray(keys)||keys.length!==expected.length||keys.some((k,i)=>k!==expected[i]))invalid()
  }
  else if(keys!=null&&(!Array.isArray(keys)||keys.some(k=>!pool.fromKey(k))))invalid()
  for(const zone of [player.hand,player.deck,player.board,player.secrets]){
   if(!validZone(zone))invalid()
  }
  if(player.weapon?.cardId!=null&&!known(player.weapon.cardId))invalid()
  for(const list of [player.friendlyDeathCards,player.resolvedSpellIds,player.nextTurnCards]){
   if(list!=null&&(!Array.isArray(list)||!list.every(known)))invalid()
  }
 }
}
