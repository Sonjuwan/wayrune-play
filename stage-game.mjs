import {collection,edition,stage,enemies,progression} from './stage-release-cards.mjs'
import {checkEdition,checkCards} from './run-edition.mjs'
import {releasePolicy as limits} from './release-policy.mjs'
import {equipBattle,bonus,nextItems,removedSlots,validateItems} from './stage-item-state.mjs'
export {startItems,chooseItem,upgrade} from './stage-item-state.mjs'
import {forgeOptions} from './base-forge.mjs'
import {foeCards,encounterDeck} from './encounter-decks.mjs'
import {chartFor,economy,reachable,recordChoice,restoreJourney,stageSeed} from './stage-journey.mjs'
import {createCatalog,createGame,applyAction,RuleError} from './stage-engine.mjs'
import {snapshotBattleCatalog} from './catalog-snapshot.mjs'
import {log} from './rules.mjs'
import {candidates} from './stage-simulate.mjs'
import {preview} from './intent.mjs'
import {raw} from './base-data.mjs'
import {byId,cards,model,random,prepareReward,recoverOffer} from './base-offers.mjs'
export {chartFor,reachable,visitStop,leaveShop} from './stage-journey.mjs'
export {byId,cards,enemies,candidates}
export const names={warrior:'전사',hunter:'사냥꾼',mage:'마법사',rogue:'도적',druid:'드루이드',priest:'사제',warlock:'흑마법사',paladin:'성기사',shaman:'주술사'}
const catalog=createCatalog([...raw,...(stage?.enemyCards??foeCards)]),pool=collection.generationPool,models={}
export const defs=snapshotBattleCatalog(catalog),card=id=>defs[byId.get(id).key]
const newRun=(hero,seed)=>({...(edition?{rulesEdition:edition}:{}),...(progression?{freeRemovals:0,rewardHistory:[]}:{}),hero,seed,deck:collection.starter(hero),step:1,lives:limits.startLives,page:'map',attempt:0,log:[],protect:0,gold:economy.start,trail:[],mapFrom:1})
// Only earlier editions can create the historical three-region fixture.
export const fresh=(hero,seed)=>stage?beginAdventure(hero,seed):newRun(hero,seed)
export function beginAdventure(hero,seed,previous){
 return {...newRun(hero,stageSeed(seed,previous)),stageMap:1,roadEdition:2,supplyEdition:1,encounterEdition:stage?2:1,marketEdition:1,playMs:0}
}
export const enemy=r=>enemies.find(e=>e.id===r.id)
export function save(r){
 // The menu snapshots an empty slot too. It is not a resumable run.
 if(r!==null)checkEdition(r,edition)
 return JSON.stringify(r,(k,v)=>k==='catalog'?undefined:v)
}
export function restore(json){
 const input=JSON.parse(json)
 checkCards(input,edition,collection,defs)
 const r=restoreJourney(input)
 if(stage&&r.s){
  if(chartFor(r).find(n=>n.id===r.trail.at(-1))?.encounter!==r.id)throw Error('전투 위치를 확인하세요.')
  stage.validateBattle(r,defs,pool)
  if(r.late!==(r.s.pilot.phase===2))throw Error('적의 전투 단계를 확인하세요.')
 }
 if(r.s)r.s.catalog=defs
 validateItems(r)
 if(r.page==='battle'&&r.s?.phase==='finished')finish(r,r.s.winner)
 if(progression){progression.validate(r);return r}
 return recoverOffer(r)
}
const seed=(r,salt=0)=>(r.seed+Math.imul(r.step,7919)+Math.imul(r.attempt,104729)+salt)>>>0
export function start(r,nodeId){
 checkEdition(r,edition)
 if(r.items?.pending||r.items?.evolve)throw Error(progression?'유물 선택을 먼저 완료하세요.':'유물·포션 선택을 먼저 완료하세요.')
 const chart=chartFor(r),node=chart.find(n=>n.id===nodeId),id=node?.encounter??nodeId
 if(node?.type!=='battle'||(r.stageMap!==1&&parseInt(id)!==r.step)||!reachable(r,chart).includes(nodeId))throw Error('경로 오류')
 r.id=id;r.attempt++
 const e=enemy(r),player=collection.battleDeck(r.hero,r.deck)
 const options={...(r.items?.forges?{forgedSlots:r.items.forges}:{forgedSlot:r.items?.forge}),seed:seed(r),firstPlayer:0}
 let s
 if(stage)s=stage.createBattle(createGame,catalog,player,e,pool,options)
 else{
  const other=Object.keys(names).find(x=>names[x]===e.hero)
  const foe=r.stageMap===1?encounterDeck(e,byId,r.encounterEdition??0):{ids:e.deck.map(id=>byId.get(id).key),exclusive:[]}
  s=createGame(catalog,[player,{heroClass:other,cards:foe.ids}],{...options,seats:[{generationPool:pool},{generationPool:pool,exclusiveDeckIds:foe.exclusive,startingHealth:e.hp,skipOpeningCoin:true}]})
 }
 if(!r.retry)r.trail.push(nodeId)
 if(r.stageMap===1)r.protect=0
 if(r.encounterEdition===1)s.encounterEdition=1
 equipBattle(r,s,e)
 r.s=applyAction(s,1,{type:'mulligan',replace:[]});r.page='battle';r.late=false
}
export function act(r,a,runtime){
 checkEdition(r,edition)
 const s=r.s,next=applyAction(s,s.activePlayer,a,runtime)
 if(runtime)runtime.result=next
 r.s=next
 if(!progression&&next.gear)r.items.vials=[...next.gear.vials]
 if(next.phase==='finished')return finish(r,next.winner)
 if(stage){r.late=next.pilot.phase===2;return}
 const foe=next.players[1]
 if(!r.late&&enemy(r).type==='보스'&&foe.health<=enemy(r).hp/2){
  r.late=true
  if(r.encounterEdition===1&&r.id==='04'&&foe.health>0){
   foe.armor+=3
   log(next,1,'효과 발동 · 수문 봉쇄 · 방어도 +3')
  }
 }
 if(next.turn!==s.turn&&next.activePlayer===0)next.intent=preview(next,r.id,r.late)
}
export function finish(r,winner){
 checkEdition(r,edition)
 if(r.page!=='battle')return
 const e=enemy(r)
 if(progression)return progression.finish(r,winner,e)
 const staged=r.stageMap===1
 const final=staged?e.type==='보스':r.step===12
 const rank=staged?chartFor(r).find(node=>node.id===r.trail.at(-1)).rank:0
 const zone=staged?(rank<6?1:rank<11?2:3):Math.ceil(r.step/4)
 const earnsReward=!final && winner!==null && (winner===0 || (e.type!=='보스' && r.lives>1))
 const nextReward=earnsReward ? prepareReward(r,models[r.hero]??=model(r.hero),zone+e.type,random(seed(r,17))) : null
 const gold=(winner===0?economy.victory[e.type]:0)+bonus(r,winner,e.type)
 r.gold+=gold
 r.log.push({id:r.id,winner,gold,turn:Math.ceil(r.s.turn/2)})
 delete r.s
 if(winner===1)r.lives--
 r.retry=winner===null||winner===1&&e.type==='보스'
 if(!r.lives)r.page='lost'
 else if(r.retry)r.page='map'
 else if(final)r.page='won'
 else Object.assign(r,nextReward)
}
export function take(r,k,removed=[]){
 checkEdition(r,edition)
 if(r.page!=='loot')return
 if(!Number.isInteger(k)||k< -1||k>=r.offer.length||!Array.isArray(removed))throw Error('보상 선택 오류')
 const group=k===-1?[]:r.offer[k]
 if(progression)progression.checkChoice(r,k,removed)
 else if(removed.length!==Math.max(0,r.deck.length+group.length-limits.maxDeck)||new Set(removed).size!==removed.length||removed.some(i=>!Number.isInteger(i)||!r.deck[i]))throw Error('교체 수 오류')
 recordChoice(r,group,removed.map(i=>r.deck[i]),0,removed)
 removedSlots(r,removed)
 r.deck=r.deck.filter((_,i)=>!removed.includes(i)).concat(group)
 r.protect=group.length;delete r.offer;delete r.rewardDetail;delete r.tag
 if(r.stageMap!==1&&[2,3].includes(r.step%4))r.page='camp'
 else advance(r)
 nextItems(r)
}
function advance(r){r.page='map';r.step++;r.attempt=0;r.retry=false;if(r.stageMap!==1)r.protect=0}
export function options(r,i){
 checkEdition(r,edition)
 if((r.stageMap!==1&&r.step%4!==3)||i>=r.deck.length-r.protect)return []
 const rand=random(seed(r,43+i)),c=card(r.deck[i])
 return collection.pool(r.hero,byId.get(r.deck[i]).tier).filter(x=>x.id!==r.deck[i])
 .map(x=>[Math.abs(c.cost-card(x.id).cost)+rand(),x.id]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1])
}
export function forge(r,slots,to){
 checkEdition(r,edition)
 if(progression){
  if(to!==undefined)throw Error("합성 결과를 지정할 수 없습니다.")
  return progression.forge(r,slots)
 }
 if(!forgeOptions(r,slots).some(c=>c.id===to))throw Error('합성 재료와 결과를 다시 확인하세요.')
 const removed=slots.map(i=>r.deck[i])
 const next=r.deck.filter((_,i)=>!slots.includes(i)).concat(to)
 recordChoice(r,[to],removed)
 if(r.items)r.items.forge=next.length-1
 r.deck=next;r.page='map';r.protect=0
}
export function camp(r,i=-1,to){
 checkEdition(r,edition)
 if(r.page!=='camp')return
 if(r.stageMap===1){
  const eligible=n=>Number.isInteger(n)&&n>=0&&n<r.deck.length-r.protect
  if(Array.isArray(i)){
   if(to!==undefined||i.length!==2||new Set(i).size!==2||!i.every(eligible)||r.deck.length-2<limits.minDeck)throw Error('제거할 카드 두 장을 고르세요.')
   recordChoice(r,[],i.map(j=>r.deck[j]),0,i)
   removedSlots(r,i)
   r.deck=r.deck.filter((_,index)=>!i.includes(index))
  }else{
   if(!eligible(i)||!to||!options(r,i).includes(to))throw Error('교체할 카드 한 장을 고르세요.')
   if(progression)progression.replacedSlot(r,i)
   else if(r.items?.forge===i)r.items.forge=-1
   recordChoice(r,[to],[r.deck[i]],0,[i])
   r.deck[i]=to
  }
  r.page='map';if(!progression)r.protect=0;return
 }
 if(i!==-1){
  if(!r.deck[i]||i>=r.deck.length-r.protect)throw Error('보호된 카드')
  if(to&&options(r,i).includes(to))r.deck[i]=to
  else if(!to&&r.deck.length>limits.minDeck)r.deck.splice(i,1)
  else throw Error('정비 오류')
 }
 advance(r)
}
export function legal(s,actor=0){
 return candidates(s,actor).filter(a=>{try{applyAction(s,actor,a);return true}catch(e){if(e instanceof RuleError)return false;throw e}})
}
const end={type:'endTurn'}
const sum=(list,f)=>list.reduce((n,x)=>n+f(x),0)
function value(p){
 return .4*(p.health+p.armor)+sum(p.board,m=>1.3*m.attack+.7*m.health)+1.5*p.hand.length+
 (p.weapon?.attack||0)*(p.weapon?.durability||0)*.5-.8*p.pendingOverload
}
function score(s,id){
 if(s.phase==='finished')return s.winner===1?1e6:s.winner===0?-1e6:0
 const [a,b]=s.players
 const danger=sum(a.board,m=>m.frozenThroughTurn?0:m.attack)+(a.weapon?.attack||0)>=b.health+b.armor&&!b.board.some(m=>m.keywords.includes('taunt')&&!m.silenced)
 const boardScore=value(b)-value(a)
 if(stage)return boardScore-(danger?1000:0)
 const t=b.board.map(m=>s.catalog[m.cardId].tribe),wounded=m=>m.health<m.maxHealth
 const strategy={'01':b.board.some(m=>m.keywords.includes('taunt')),'02':t.includes('beast'),'02E':t.includes('beast'),'03':a.board.some(wounded),'04':b.board.some(m=>m.cardId==='__squire'),'05':b.cardsPlayedThisTurn>=2,'06':a.board.some(m=>m.frozenThroughTurn),'06E':a.board.some(m=>m.frozenThroughTurn),'07':b.hand.length>=4,'08':t.includes('totem'),'09':b.heroHealThisTurn,'10':b.board.length>=3,'10E':b.board.length>=3,'11':b.maxMana>a.maxMana,'12':b.board.some(wounded)}
 return boardScore+(strategy[id]?2:0)+(preview(s,id,false)?1:0)-(danger?1000:0)
}
// The strongest existing search applies to every encounter. The browser may
// pause between candidates; action ordering and evaluation stay deterministic.
const depth=4,width=8,budget=400
export function* searchBot(s,e,stats={}){
 const blind=(_,i)=>({instanceId:'blind'+i,cardId:'recruit',blind:true})
 const base={...s,rng:(s.turn*31337+s.revision)>>>0,history:[],players:s.players.map((p,i)=>({...p,deck:p.deck.map(blind),hand:i?p.hand:p.hand.map(blind),secrets:i?p.secrets:[]}))}
 let beam=[{state:base}],best,used=0
 for(let d=0;d<depth&&used<budget;d++){
  const next=[],limit=Math.floor(budget*(d+1)/depth)
  for(const [i,b] of beam.entries()){
   const node=b.state
   if(node.phase==='finished'||node.activePlayer!==1)continue
   const stop=used+Math.ceil((limit-used)/(beam.length-i))
   const actions=candidates(node,1).filter(a=>!String(a.instanceId).startsWith('blind')||node.pendingChoice)
   if(!node.pendingChoice)actions.unshift(end)
   actions.sort((x,y)=>Number(y.target?.kind==='hero'&&y.target.player===0)-Number(x.target?.kind==='hero'&&x.target.player===0))
   for(const a of actions){
    if(used>=stop)break
    try{
     const state=applyAction(node,1,a);used++
     if(state.phase==='finished'&&state.winner===1){
      stats.used=used
      return b.first||a
     }
     const x={state,first:b.first||a,score:score(state,e.id)-d*.001}
     if(!best||best.score<x.score)best=x
     if(state.phase!=='finished'&&state.activePlayer===1)next.push(x)
    }catch(err){if(!(err instanceof RuleError))throw err}
    yield
   }
  }
  beam=next.sort((a,b)=>b.score-a.score).slice(0,width)
 }
 stats.used=used
 const choice=best?.first||legal(s,1)[0]||end
 // Secrets give no immediate board score. Spend leftover mana only on a
 // legal play in the same masked view the search used.
 if(choice.type==='endTurn'&&s.encounterEdition===1&&!base.pendingChoice){
  const secrets=base.players[1].hand.filter(c=>base.catalog[c.cardId].kind==='secret')
  if(secrets.length)for(const a of candidates(base,1)){
   if(a.type!=='playCard'||!secrets.some(c=>c.instanceId===a.instanceId))continue
   try{applyAction(base,1,a);return a}catch(err){if(!(err instanceof RuleError))throw err}
  }
 }
 return choice
}

export function bot(s,e,stats={}){
 const search=searchBot(s,e,stats)
 let result
 do{result=search.next()}while(!result.done)
 return result.value
}
