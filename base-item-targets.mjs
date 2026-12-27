import {availableTargets,hasKeyword as has} from './base-effects.mjs'
import {boardSize} from './pirate-trial.mjs'
import {book} from './item-book.mjs'
const friendly=[3,6,9,14,15,16,18,22,26,29,30,31,33,34,35,40,42,43,44,60]
const enemy=[4,7,8,17,20,38,41,55,59]
const held=[23,47,57]
export function echoes(s,m){
 return !!(m&&!m.silenced&&(m.wrRattle||s.catalog[m.cardId].deathrattle?.length||m.deathrattleSummons?.length||m.deathrattleAttackSummons?.length))
}
function canSilence(s,m){
 const d=s.catalog[m.cardId]
 return !!(m.keywords.length||m.frozenThroughTurn||m.boundThroughTurn||m.destroyAtEndOf||m.returnController!==undefined||
  m.attack!==d.attack+(m.auraAttack??0)||m.maxHealth!==d.health+(m.auraHealth??0)||echoes(s,m)||
  !m.silenced&&(d.startTurn?.length||d.endTurn?.length||d.spellDamage||d.aura||d.enrageAttack||d.freezeOnCombatDamage||d.triggers?.length))
}
export function potionOptions(s,slot){
 const g=s?.gear,id=g?.vials?.[slot],n=Number(id?.slice(1)),bad=reason=>({reason,choices:[]})
 if(!g||!book[id]||id[0]!=='P'||!Number.isInteger(slot)||slot<0||slot>2)return bad('빈 포션 칸입니다.')
 if(s.phase!=='playing'||s.activePlayer!==0||s.pendingChoice)return bad('내 턴에 다른 선택을 마친 뒤 사용할 수 있어요.')
 if(g.used===s.turn)return bad('이번 턴에 이미 한 병을 썼어요.')
 const [p,q]=s.players,h=p.hand.length,deck=p.deck.length,b=p.board,f=q.board
 if([9,11,27,45,48,52,54].includes(n)&&h>=10)return bad('손패에 빈자리가 필요해요.')
 if([11,27,47,48].includes(n)&&(!deck||n===48&&deck<3))return bad('덱에 카드가 부족해요.')
 if([29,32].includes(n)&&p.health<4)return bad('내 생명력이 4 이상이어야 해요.')
 if(n===32&&(deck<2||h>8))return bad('덱 두 장과 손패 두 칸이 필요해요.')
 if([12,18].includes(n)&&boardSize(s,0)>=7)return bad('아군 전장이 가득 찼어요.')
 if([5,51].includes(n)&&!f.length)return bad('적 하수인이 필요해요.')
 if([10,39].includes(n)&&p.mana>=10)return bad('사용 가능한 마나가 최대예요.')
 if([25,26].includes(n)&&!p.mana)return bad('남은 마나가 필요해요.')
 const reasons={
  1:p.health>=(p.maxHealth??30)&&'생명력이 가득 찼어요.',13:!p.armor&&'방어도가 필요해요.',
  21:!p.heroFrozenThroughTurn&&!b.some(m=>m.frozenThroughTurn)&&'빙결된 아군이 없어요.',
  28:!b.some(m=>m.health<m.maxHealth)&&'다친 아군 하수인이 없어요.',
  36:!f.some(m=>has(m,'divineShield'))&&'적에게 보호막이 없어요.',
  37:!p.lockedMana&&'잠긴 마나가 없어요.',45:!g.dead.length&&'아직 죽은 아군이 없어요.',
  46:!h&&'손패가 비었어요.',49:!p.weapon&&'내 무기가 없어요.',50:!q.weapon&&'적 무기가 없어요.',
  51:!p.weapon?.attack&&'공격력이 있는 무기가 필요해요.',
  52:!p.deck.some(c=>s.catalog[c.cardId].kind==='secret')&&'덱에 비밀이 없어요.',
  53:!q.secrets.length&&'적 비밀이 없어요.',54:!p.secrets.length&&'내 비밀이 없어요.',
  58:!p.heroPowerUsed&&'영웅 능력을 먼저 사용하세요.'
 }
 if(reasons[n])return bad(reasons[n])
 let choices=[]
 if(held.includes(n)){
  choices=p.hand.flatMap((c,i)=>{
   const d=s.catalog[c.cardId]
   if(n===23&&d.kind!=='minion'||n===57&&c.instanceId!==s.forgedId)return []
   return [{key:c.instanceId,label:'손패 '+(i+1)+' · '+d.name}]
  })
 }else if(friendly.includes(n)||enemy.includes(n)||n===19){
  const sides=n===19?[1,0]:[Number(enemy.includes(n))]
  for(const side of sides){
   const row=s.players[side].board
   for(const {minion:m} of availableTargets(s,0,side?'enemyMinion':'friendlyMinion',true)){
    const d=s.catalog[m.cardId],i=row.indexOf(m),near=[row[i-1],row[i+1]].filter(Boolean)
    if(n===3&&has(m,'divineShield')||n===7&&m.frozenThroughTurn||n===8&&!canSilence(s,m)||
      [16,18].includes(n)&&d.tribe!=='beast'||n===19&&!m.frozenThroughTurn||
      n===20&&!near.some(x=>!x.frozenThroughTurn)||n===29&&m.health===m.maxHealth||
      n===34&&!has(m,'divineShield')||n===35&&!near.some(x=>!has(x,'divineShield'))||
      n===42&&(near.length!==2||near[0].attack===near[1].attack)||n===43&&!echoes(s,m)||
      n===40&&!i&&has(m,'taunt')||n===59&&m.attack===1)continue
    choices.push({key:m.instanceId,label:(side?'적 ':'아군 ')+(i+1)+' · '+d.name+' '+m.attack+'/'+m.health})
   }
  }
 }else choices=[{key:null,label:book[id].target}]
 if(!choices.length)return bad(book[id].target+' 중 조건에 맞는 대상이 없어요.')
 return {id,n,choices}
}
