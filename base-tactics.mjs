// Only the currently displayed player view may be supplied here. No simulation, RNG or intent.
import {canAttackMinion,publicAttackTargets} from './base-playability.mjs'
import {displayCardName} from './display.mjs'
const keywords={taunt:'도발',divineShield:'보호막',stealth:'은신',poisonous:'독성',rush:'속공',windfury:'질풍',charge:'돌진'}
function unit(m,i,catalog){
 const c=catalog[m.cardId]
 const tags=(m.keywords??[]).map(k=>keywords[k]).filter(Boolean)
 if(m.silenced)tags.push('침묵')
 if(m.frozenThroughTurn!==undefined)tags.push('빙결')
 if(m.immuneThisTurn)tags.push('면역')
 if(m.health<m.maxHealth)tags.push('부상')
 return {id:m.instanceId,name:displayCardName(c),slot:i+1,attack:m.attack,health:m.health,
  text:m.silenced?'침묵으로 원래 능력을 잃었습니다.':c.description,tags}
}
export function trades(view,catalog){
 if(view.phase!=='playing'||view.choicePending||view.activePlayer!==0)return []
 const enemies=view.opponent.board.map((m,i)=>unit(m,i,catalog))
 return view.self.board.flatMap((m,i)=>{
  if(!canAttackMinion(m,catalog))return []
  const legal=publicAttackTargets(view,0,m)
  const targets=enemies.filter(n=>legal.some(t=>t.kind==='minion'&&t.instanceId===n.id))
  return [{...unit(m,i,catalog),left:m.attacksRemaining,targets,hero:legal.some(t=>t.kind==='hero')}]
 })
}
// Each prompt requires a specific card already shown by this opponent.
const observations={
 '01_c':'다음 턴에 포자의 공격력이 1 오릅니다. 지금 교환하면 피해가 얼마나 달라질까요?',
 '02_c':'들개는 야수입니다. 피리꾼과 들개 중 누가 강화받을 수 있을까요?',
 '03_c':'대장장이를 처치해도 이미 받은 방어도는 남습니다.',
 '05_c':'재봉사가 이번 턴의 첫 카드였는지 사용 기록을 확인하세요.',
 '06_c':'얼어붙은 내 하수인이 다시 공격할 때까지 전열을 지킬 수 있나요?',
 '07_c':'심부름꾼을 처치하면 상대가 카드를 뽑습니다. 침묵을 쓸 수 있나요?',
 '09_c':'약초꾼은 부상당한 아군의 생명력을 2까지 회복합니다.',
 '10_c':'신병이 둘 늘었나요? 전장에 남은 칸도 살펴보세요.',
 '11_c':'도발을 뚫는 데 필요한 공격력과 남는 공격력을 비교해 보세요.',
 '02e_c':'보초가 살아 있으면 상대 턴마다 들개가 한 마리 더 나올 수 있어요.',
 '06e_c':'세공사가 있으면 상대의 피해 주문이 더 강해집니다.',
 '10e_c':'기수가 살아 있으면 상대 턴마다 신병이 한 명 더 나올 수 있어요.',
 '04_c':'도발을 처치한 뒤에도 할렌의 남은 방어도를 확인하세요.',
 '01_a':'턴 시작에 자라는 묘목의 현재 생명력과 내 하수인의 공격력을 비교해 보세요.',
 '02_b':'몰이 신호는 야수에게만 쓰는 한 턴 강화입니다. 현재 야수와 다른 하수인을 구분해 보세요.',
 '03_b':'피해를 나눠 주면 수선공이 회복시킬 자리가 생깁니다. 한 곳에 모으면 어떻게 될까요?',
 '05_b':'올가미 전에 같은 턴에 쓴 카드가 있나요? 연계 피해 조건을 기록에서 확인하세요.',
 '06_b':'같은 피해 주문도 빙결된 하수인에게는 피해가 더 큽니다. 지금 얼어 있는 하수인을 확인하세요.',
 '07_a':'심지가 죽을 때 내 영웅에게 피해를 줍니다. 남은 생명력과 방어도를 먼저 살펴보세요.',
 '09_b':'종지기는 다른 아군이 실제로 회복해야 공격력을 올립니다. 부상당한 상대가 있나요?',
 '10_b':'임관 대상은 신병입니다. 강화된 신병과 다른 하수인의 공격력을 비교해 보세요.',
 '11_a':'빈 마나 수정은 다음 턴부터 차오릅니다. 양쪽의 최대 마나를 비교해 보세요.',
 '02e_b':'무리어미 옆의 다른 야수가 공격 후 살아남을 수 있는지 살펴보세요.',
 '06e_b':'추격자는 이미 다친 하수인에게 추가 피해를 줍니다. 공격 후 누가 부상 상태로 남을까요?',
 '10e_b':'호위기수의 도발과 신병의 늘어난 생명력을 따로 살펴보세요.',
 '04_b':'수문 기수가 강화한 양옆 하수인은 기수를 치워도 받은 능력치가 남습니다.'
}
export function sightings(view,id,catalog){
 const stage=view.opponent?.heroClass?.startsWith('foe_')
 const prefix=(stage?'foe_':'wr_foe_')+id.toLowerCase()+'_'
 // History stores public messages, not ids. Never infer an ambiguous name
 // from the opponent's class, hand, secret slots or remaining deck.
 const byName=new Map()
 for(const c of Object.values(catalog)){
  if(stage&&c.id.startsWith('wr_foe_'))continue
  const key=(c.kind==='secret'?'reveal:':'play:')+c.name
  byName.set(key,byName.has(key)?null:c)
 }
 const seen=new Map(),effects=[],recent=[]
 for(const {player,message,turn} of view.history){
  if(player!==1)continue
  const play=/^(.+) 사용(?: \((.+)\))?$/.exec(message)
  const reveal=/^비밀 발동: (.+)$/.exec(message)
  const card=reveal?byName.get('reveal:'+reveal[1]):play?byName.get('play:'+play[1]):null
  if(card?.id.startsWith(prefix)){
   const count=(seen.get(card.id)?.count??0)+1
   seen.set(card.id,{id:card.id,name:displayCardName(card),text:card.description,cost:card.cost,attack:card.attack,
    health:card.health,count,turn,observation:card.id.startsWith('wr_foe_')?observations[card.id.slice(7)]:undefined})
  }
  if(/^효과 (발동|불발) · /.test(message))effects.push({turn,message})
  if(play||reveal||message==='비밀 설치'||message.startsWith('영웅 능력')){
   recent.push(card?{turn,message,cardId:card.id,choice:play?.[2],revealed:!!reveal}:{turn,message})
  }
 }
 return {cards:[...seen.values()].sort((a,b)=>b.turn-a.turn),effects:effects.slice(-3).reverse(),recent:recent.slice(-6).reverse()}
}
