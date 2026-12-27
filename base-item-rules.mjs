import {drink} from './base-item-potions.mjs'
import {echoes} from './base-item-targets.mjs'

// The engine clones the whole battle before invoking these events. Every
// single-use relic marks its activation before resolving any nested effect.
// Only the active edition can supply a passive list. Saved flags never authorize repeats.
const by=(row,key)=>row.find(m=>m.instanceId===key)
const neighbor=(row,m)=>{const i=row.indexOf(m);return i<0?[]:[row[i-1],row[i+1]].filter(Boolean)}
const most=(row,score)=>row.reduce((a,x)=>!a||score(x)>score(a)?x:a,null)
const hp=(m,n)=>{m.health+=n;m.maxHealth+=n}
const temp=(m,n)=>{m.attack+=n;m.temporaryAttack=(m.temporaryAttack??0)+n}
const discount=(c,n)=>{if(c)c.costDiscount=(c.costDiscount??0)+n}
const unit=(minion,player=0)=>({kind:'minion',player,minion})
const boost=(card,n)=>{if(card)card.handHealth=(card.handHealth??0)+n}
const keyword=(m,k)=>{if(!m.keywords.includes(k))m.keywords.push(k)}
const taunt=m=>keyword(m,'taunt')
const shield=m=>keyword(m,'divineShield')
const reserve=(p,n,t)=>(p.reservedCosts??=[]).push({cardKind:'minion',amount:-n,from:t,until:t})
function trigger(s,i,apply,passives){
 const g=s.gear,n=g.values[i]
 if(!n||s.phase!=='playing')return
 if(!passives?.includes(i)){
  if(g.spent[i])return
  g.spent[i]=s.turn
 }
 g.log.push(i)
 apply(n)
}
function context(s,api){
 const [p,q]=s.players,g=s.gear
 const fire=(id,f)=>trigger(s,id,f,api.passives)
 const def=m=>s.catalog[m.cardId]
 const hand=kind=>p.hand.filter(c=>def(c).kind===kind)
 const beast=m=>def(m).tribe==='beast'
 const fx=(e,chosen)=>{if(s.phase==='playing')api.runEffects(s,[e],{owner:0,chosen})}
 const draw=n=>{if(n)fx({kind:'draw',amount:n})}
 const hit=(m,n)=>{if(m&&q.board.includes(m))fx({kind:'damage',target:'chosen',amount:n},unit(m,1))}
 const heal=(n,m)=>fx({kind:'heal',target:m?'chosen':'friendlyHero',amount:n},m&&unit(m))
 const mana=(n,refill=false)=>{p.mana=Math.max(p.mana,Math.min(refill?p.maxMana:10,p.mana+n))}
 const armor=n=>p.armor+=n
 const next=n=>g.nextMana=(g.nextMana??0)+n
 const rush=m=>fx({kind:'giveKeyword',target:'chosen',keyword:'rush'},unit(m))
 const fetch=test=>{
  if(p.hand.length>=10)return
  const i=p.deck.findIndex(c=>test(def(c)))
  if(i<0)return
  const [c]=p.deck.splice(i,1);p.hand.push(c);return c
 }
 const loss=n=>{
  if(n<=0||s.activePlayer)return
  g.hurt=s.turn
  fire(34,v=>g.imps=v)
  if(n>=3)fire(87,v=>p.nextSpellDiscount=(p.nextSpellDiscount??0)+v)
 }
 const echo=(m,extra)=>{
  if(!m)return
  fire(46,n=>boost(hand('minion')[0],n))
  if(extra)fire(101,n=>g.echoDamage=n)
  if((m.wrEcho=(m.wrEcho??0)+1)===2)fire(103,n=>g.echoDraw=n)
 }
 return {s,g,p,q,api,fire,def,hand,beast,fx,draw,hit,heal,mana,armor,next,rush,fetch,loss,echo,hp,temp,shield,neighbor,discount,unit}
}

export function itemRules(api){
 const ctx=s=>context(s,api),has=api.hasKeyword
 // D267. Only the edition supplying the new passive table can interpret
 // a list of crafted instances. Never infer identity from a card name.
 const repeat=!!api.passives?.length
 const forged=(s,c)=>repeat&&Array.isArray(s.forgedIds)?s.forgedIds.includes(c.instanceId):c.instanceId===s.forgedId
 function summoned(s,m){
  const {p,g,beast,fire,def}=ctx(s)
  if(beast(m))fire(4,n=>m.attack+=n)
  if(has(m,'taunt'))fire(5,n=>hp(m,n))
  if(g.power!=null)fire(39,n=>{hp(m,n);shield(m)})
  if(p.board[0]===m)fire(44,n=>{hp(m,n);taunt(m)})
  // Each deathrattle opens its own window, even within the same action.
  if(g.echoing)fire(104,n=>{m.attack+=n;if(repeat)delete g.echoing})
  if(beast(m)){
   const other=p.board.filter(x=>x!==m&&beast(x))
   const a=other.find(x=>def(x).name!==def(m).name)
   const b=most(other.filter(x=>def(x).name===def(m).name),x=>-x.enteredOrder)
   if(a)fire(21,n=>{hp(a,n);hp(m,n)})
   if(b)fire(66,n=>b.attack+=n)
  }
 }
 function played(s,m,d){
  const {p,g,fire,rush}=ctx(s),near=neighbor(p.board,m)
  if(d.cost>=5)fire(7,n=>hp(m,n))
  if(g.back?.includes(m.instanceId))fire(27,n=>{m.attack+=n;rush(m)})
  if(p.health<=10)fire(36,n=>g.mend=[m.instanceId,n])
  if(near.length===2)fire(43,n=>near.forEach(x=>x.attack+=n))
  if(echoes(s,m))fire(47,n=>{m.attack+=n;taunt(m)})
  if(g.previousKind==='spell')fire(73,n=>m.attack+=n)
  if(g.twins)fire(76,n=>hp(m,n))
  if(d.cost>p.maxMana)fire(77,n=>m.attack+=n)
  if(m.health>m.attack)fire(84,n=>hp(m,n))
  if(p.lockedMana&&d.cost===1)fire(95,n=>{m.attack+=n;rush(m)})
  if(g.dead.some(id=>s.catalog[id].name===d.name))fire(102,n=>hp(m,n))
  if(g.nextUnit){hp(m,g.nextUnit);delete g.nextUnit}
  if(forged(s,m))fire(119,n=>{hp(m,n);shield(m)})
 }
 function card(s,c,d,index,cost){
  const {g,p,fire,fetch}=ctx(s)
  if(g.turn!==s.turn){
   g.turn=s.turn;g.cards=[];g.edges=0;g.spells=0;g.secrets=[];g.units=[]
  }
  const cards=g.cards,last=cards.at(-1)
  g.previousKind=last?.kind
  if(p.hand.length===1)fire(49,n=>g.firstDraw=[s.turn+2,n])
  g.edges|=(index===0?1:0)|(index===p.hand.length-1?2:0)
  if(g.edges===3&&cards.length)fire(51,n=>g.cheap=n)
  if(cards.length===2)fire(25,n=>g.restoreMana=n)
  if(last?.cost===cost)fire(26,n=>g.damage26=n)
  if(cards.at(-2)?.base<last?.base&&last.base<d.cost)fire(75,n=>g.draw75=n)
  cards.push({cost,base:d.cost,kind:d.kind})
  if(d.kind==='minion'){g.twins=g.units.includes(d.name);g.units.push(d.name)}
  if(d.kind==='spell'&&++g.spells===2)fire(10,n=>g.damage10=n)
  if(d.kind==='secret'){
   if(g.secrets.some(id=>id!==d.id))fire(115,n=>g.heal115=n)
   g.secrets.push(d.id)
   if(!cost)fire(116,n=>g.nextUnit=repeat?(g.nextUnit??0)+n:n)
   fire(57,n=>discount(fetch(x=>x.kind==='secret'&&x.id!==d.id),n))
  }
  g.emptyMana=!p.mana&&cost>0
  if(c.instanceId===g.furnace){g.extraDraw=true;delete g.furnace}
  if(g.nextTwo&&!--g.nextTwo)g.extraDraw=true
 }
 function drew(s,c){
  const {g,p,fire,def}=ctx(s)
  if(g.firstDraw?.[0]===s.turn){discount(c,g.firstDraw[1]);delete g.firstDraw}
  if(g.discountDraw){discount(c,g.discountDraw);delete g.discountDraw}
  if(!s.activePlayer&&def(c).cost>=5){
   if(g.bigTurn!==s.turn){g.bigTurn=s.turn;g.big=0}
   if(++g.big===2)fire(80,n=>discount(c,n))
  }
  // The opening draw follows the mulligan. A kept crafted card has
  // already arrived, even though the engine reports this draw first.
  if(forged(s,c))fire(59,n=>discount(repeat?p.hand.find(x=>forged(s,x))??c:c,n))
 }
 function healed(s,c,before,owner){
  const {g,p,fire,hand}=ctx(s)
  if(owner!==0)return
  if(c.kind==='minion'){
   const m=c.minion
   fire(31,n=>m.attack+=n)
   if(m.wrHurt===s.turn-1&&!s.activePlayer&&m.health===m.maxHealth)fire(81,n=>hp(m,n))
   if(g.hurt===s.turn)fire(82,n=>g.heal82=n)
  }else{
   if(p.health===(p.maxHealth??30))fire(33,n=>g.draw33=n)
   if(p.health-before>=4)fire(83,n=>boost(hand('minion')[0],n))
   if(before<=8&&p.board.length)fire(88,n=>p.board.at(-1).attack+=n)
  }
  const list=g.healed??=[]
  const key=c.minion?.instanceId??'hero'
  if(!list.includes(key))list.push(key)
  if(list.length>=2)fire(32,n=>g.hit32=n)
 }
 function died(s,id,m){
  const {g,p,fire,fetch,beast,def,hand}=ctx(s)
  if(id){
   if(m.wrGold===s.turn)g.gilded=true
   if(m.frozenThroughTurn)fire(24,n=>discount(hand('spell')[0],n))
   return
  }
  g.dead.push(m.cardId)
  if(beast(m))fire(19,n=>fetch(d=>d.kind==='minion'&&d.tribe==='beast'&&d.cost<=n))
  if(g.deathTurn!==s.turn){g.deathTurn=s.turn;g.deaths=0}
  if(++g.deaths===2)fire(35,n=>discount(most(hand('spell'),x=>def(x).cost),n))
  if(def(m).cost>=5)fire(48,n=>g.souls=n)
  if(!s.activePlayer&&!g.combat&&!g.ending)fire(85,n=>g.rebate=n)
  if(g.ending)fire(86,n=>reserve(p,n,s.turn+2))
 }
 function end(s,actor){
  if(actor)return
  const {p,q,g,fire,draw,armor,next,heal}=ctx(s)
  g.ending=true
  if(p.board.length>=3)fire(6,n=>p.board[0].attack+=n)
  if(p.hand.length<=2)fire(13,draw)
  if(p.armor>=5&&p.board.length)fire(17,n=>{hp(p.board[0],n);taunt(p.board[0])})
  if(p.mana>=2)fire(28,next)
  const shields=p.board.filter(x=>has(x,'divineShield'))
  if(shields.length>=2)fire(38,n=>{heal(n);for(const m of shields.slice(0,2))heal(n,m)})
  if(p.hand.length>=7)fire(50,armor)
  if(q.board.some(x=>x.frozenThroughTurn))fire(71,next)
  if(p.pendingOverload>=2)fire(93,armor)
 }
 function expire(s,actor){
  const {p,q,g}=ctx(s)
  if(actor)return
  for(const m of p.board){
   if(m.wrTempShield){m.keywords=m.keywords.filter(k=>k!=='divineShield');delete m.wrTempShield}
   delete m.wrLift
  }
  for(const m of q.board){delete m.wrSafe;delete m.wrMute}
  const d=g.discount
  if(d){
   const c=by(p.hand,d.key)??by(p.secrets,d.key)
   if(c){
    c.costDiscount=Math.max(0,(c.costDiscount??0)-d.amount)
    if(d.returnTop&&p.hand.includes(c))p.deck.unshift(...p.hand.splice(p.hand.indexOf(c),1))
   }
  }
  for(const k of ['nextTwo','furnace','discount','nextUnit','ending','heroBonus'])delete g[k]
  api.refreshAuras(s)
 }
 function start(s,previous){
  const {p,q,g,fire,draw,heal,fx,hit,fetch,mana}=ctx(s)
  delete g.water
  for(const m of p.board){
   delete m.wrGuard
   if(m.wrPromise){delete m.wrPromise;fire(120,n=>m.attack+=n);draw(2)}
  }
  if(g.nextMana){mana(g.nextMana);delete g.nextMana}
  if(p.health<=12)fire(2,n=>heal(n))
  if(q.board.length>=3)fire(11,n=>fx({kind:'damage',target:'enemyMinions',amount:n}))
  if(p.maxMana>=6&&previous.maxMana<6)fire(29,n=>{for(let i=0;i<n;i++)fetch(d=>d.kind==='minion'&&d.cost>=5)})
  if(p.lockedMana&&q.board.length)fire(40,n=>hit(q.board[Math.floor(api.random(s)*q.board.length)],n))
  if(previous.lockedMana&&!p.lockedMana)fire(42,draw)
  if(p.weapon?.durability===1)fire(52,n=>p.heroAttack+=n)
  if(p.secrets.length&&p.board.length)fire(56,n=>p.board[0].attack+=n)
  const guards=p.board.filter(m=>has(m,'taunt'))
  if(guards.length>=2)fire(62,n=>guards.forEach(x=>temp(x,n)))
  const hidden=p.board.find(m=>has(m,'stealth')||m.stealthUntilStartOf!==undefined||by(previous.board,m.instanceId)?.stealthUntilStartOf===0)
  if(hidden)fire(74,n=>temp(hidden,n))
 }
 function beforeAttack(s,actor,a){
  const {p,q,g,fire,armor,beast}=ctx(s)
  const m=by(p.board,a.attackerId),target=by(q.board,a.target?.instanceId)
  g.combat=true
  if(actor)return
  if(a.type==='heroAttack'){
   fire(9,armor)
   if(g.heroBonus){p.heroAttack+=g.heroBonus;g.swing=g.heroBonus;delete g.heroBonus}
  }else if(m&&target){
   if(beast(m))fire(20,n=>target.attack=Math.max(0,target.attack-n))
   if(has(m,'divineShield'))fire(89,n=>g.single=n)
   if(target.wrSafe){g.safe=m.instanceId;delete target.wrSafe}
  }
 }
 function combat(old,s,actor,a){
  const {p,q,g,fire,armor,hit,rush,beast,def,fx}=ctx(s),[prev,opp]=old.players
  const id=a.target?.instanceId,key=a.attackerId
  delete g.combat;delete g.safe;delete g.single
  if(g.swing){p.heroAttack-=g.swing;delete g.swing}
  if(actor){
   const first=g.attacked!==old.turn
   g.attacked=old.turn
   if(a.target?.kind==='hero'&&!a.target.player){
    if(!p.armor&&prev.armor>0)fire(16,n=>{
     if(key)hit(by(q.board,key),n)
     else fx({kind:'damage',target:'enemyHero',amount:n})
    })
    if(!prev.armor&&first)fire(61,armor)
   }
   const prior=by(prev.board,id)
   if(prior&&has(prior,'taunt')){
    if(by(p.board,id))fire(18,n=>discount(most(p.hand.filter(x=>def(x).kind==='minion'),x=>def(x).cost),n))
    else if(prev.board[0]===prior&&p.board.length)fire(100,n=>{taunt(p.board[0]);hp(p.board[0],n)})
   }
   return
  }
  const attacker=by(p.board,key),before=by(prev.board,key),victim=by(opp.board,id)
  if(victim){
   if(g.targetTurn!==s.turn){g.targetTurn=s.turn;g.hits=[]}
   if(g.hits.includes(id)&&attacker)fire(68,n=>attacker.attack+=n)
   g.hits.push(id)
   if(!by(q.board,id)){
    if(a.type==='heroAttack'){
     fire(30,n=>p.board.forEach(x=>hp(x,n)))
     if(prev.weapon)fire(54,n=>p.hand.filter(c=>def(c).kind==='weapon').forEach(x=>x.handAttack=(x.handAttack??0)+n))
    }else if(before){
     const adjacent=by(p.board,prev.board.at(-2)?.instanceId)
     if(before===prev.board.at(-1)&&adjacent)fire(45,n=>{adjacent.attack+=n;rush(adjacent)})
     if(attacker&&beast(attacker))fire(65,n=>discount(p.hand.find(beast),n))
    }
   }
  }
  if(attacker?.wrLift)fx({kind:'bounce',target:'chosen'},unit(attacker))
 }
 function weapon(s){
  const {p,fire,g}=ctx(s)
  if(repeat)g.equipping=true
  if(p.weapon)fire(8,n=>p.weapon.attack+=n)
  if(p.heroAttacksMadeThisTurn)fire(112,n=>g.laterBonus=repeat?(g.laterBonus??0)+n:n)
 }
 function shieldDamage(s,amount){
  const {g,fire,next}=ctx(s)
  if(g.water){
   delete g.water
   if(amount<=6)fire(118,next)
   return Math.max(0,amount-6)
  }
  return amount
 }
 function guard(s,m,amount,combat){
  const {g,p,fire}=ctx(s)
  if(combat&&g.safe===m.instanceId)return 0
  if(m.wrGuard&&!has(m,'divineShield')){
   delete m.wrGuard
   const n=Math.min(p.armor,amount)
   p.armor-=n
   if(n&&s.activePlayer)fire(64,v=>hp(m,v))
   return amount-n
  }
  return amount
 }
 function after(old,s,actor,a){
  if(s.phase!=='playing')return
  const {g,p,q,fire,def,fetch,armor,hit,heal,fx,draw,mana}=ctx(s),[prev,opp]=old.players
  const opening=a.type==='mulligan'
  if(opening){
   fire(1,armor);fire(12,draw)
   if(g.elite)fire(60,n=>{
    const cheapest=most(p.deck.filter(c=>def(c).kind==='minion'),c=>-def(c).cost)
    if(cheapest)boost(fetch(d=>d.id===cheapest.cardId),n)
   })
  }
  if(g.combat)combat(old,s,actor,a)
  if(!actor&&a.type==='playCard'){
   const c=by(prev.hand,a.instanceId),d=def(c)
   if(g.restoreMana){mana(g.restoreMana,true);delete g.restoreMana}
   if(g.cheap){fetch(d=>d.cost<=g.cheap);delete g.cheap}
   if(g.extraDraw){draw(1);delete g.extraDraw}
   if(g.mend){
    const [id,n]=g.mend,m=by(p.board,id);delete g.mend
    if(m)heal(n,m)
    heal(n)
   }
   if((p.pendingOverload>prev.pendingOverload||d.overload)&&p.board.length)fire(41,n=>most(p.board,x=>-x.attack).attack+=n)
   if(g.emptyMana&&p.pendingOverload)fire(96,n=>fetch(d=>d.cost<=n))
  }
  if(g.power!=null){fire(14,n=>mana(Math.min(g.power,n),true));delete g.power}
  if(old.pendingChoice?.wrTea&&a.type==='chooseDeckCard'){
   const card=by(p.hand,a.instanceId)
   if(card&&def(card).kind==='minion')fire(108,n=>card.handAttack=(card.handAttack??0)+n)
  }
  for(const c of p.hand){
   if(forged(s,c))fire(59,n=>discount(c,n))
   if(by(prev.board,c.instanceId)){
    ;(g.back??=[]).push(c.instanceId)
    if(def(c).tribe==='beast')fire(67,n=>boost(c,n))
   }
  }
  if(previousWeaponLost(prev,p,a,actor)){
   fire(53,n=>discount(fetch(d=>d.kind==='weapon'),n))
   // R111 requires an effect which destroys our weapon. Replacing it
   // counts as loss for R53 but does not meet that narrower condition.
   if(!actor&&a.type!=='heroAttack'&&(!repeat||!g.equipping)&&q.board.length)fire(111,n=>hit(most(q.board,x=>x.health),n))
  }
  if((!repeat||!g.equipping)&&prev.weapon&&p.weapon?.durability>prev.weapon.durability&&prev.weapon.cardId===p.weapon.cardId)fire(109,n=>p.weapon.attack+=n)
  if(repeat)delete g.equipping
  if(!actor&&opp.weapon&&!q.weapon)fire(110,armor)
  if(!actor&&prev.lockedMana>p.lockedMana)fire(94,n=>p.heroAttack+=n)
  if(s.turn!==old.turn&&!s.activePlayer){
   if(g.laterBonus){g.heroBonus=g.laterBonus;delete g.laterBonus}
   start(s,prev)
  }
  let firstShield=true
  for(const m of [...q.board]){
   const before=by(opp.board,m.instanceId)
   if(m.frozenThroughTurn&&!before?.frozenThroughTurn)fire(22,n=>{
    for(const x of neighbor(q.board,m))hit(x,n)
   })
   if(actor&&a.type==='endTurn'&&before?.frozenThroughTurn&&!m.frozenThroughTurn&&before.frozenThroughTurn<=old.turn)fire(23,armor)
   if(!actor&&before&&has(before,'divineShield')&&!has(m,'divineShield')&&firstShield){
    firstShield=false
    fire(91,n=>hit(m,n))
   }
  }
  const middle=q.board.find((m,i)=>!m.frozenThroughTurn&&q.board[i-1]?.frozenThroughTurn&&q.board[i+1]?.frozenThroughTurn)
  if(middle)fire(69,n=>hit(middle,n))
  const gained=[]
  // A neighbor's health gained from R79 must not itself complete the
  // current +2/+2 condition. Snapshot the deltas before rewards mutate them.
  const changes=repeat?p.board.map(m=>({attack:m.attack,maxHealth:m.maxHealth})):p.board
  for(const [i,m] of p.board.entries()){
   const before=by(prev.board,m.instanceId)
   if(before&&has(before,'divineShield')&&!has(m,'divineShield')&&!before.wrTempShield)fire(37,n=>m.attack+=n)
   if(has(m,'divineShield')&&(!before||!has(before,'divineShield')))gained.push(i)
   if(before&&changes[i].attack-before.attack>=2&&changes[i].maxHealth-before.maxHealth>=2)fire(79,n=>neighbor(p.board,m).forEach(x=>hp(x,n)))
   const l=p.board[i-1],r=p.board[i+1],j=prev.board.indexOf(before)
   if(l&&r&&l.attack===r.attack&&(!before||prev.board[j-1]?.attack!==prev.board[j+1]?.attack||
     prev.board[j-1]?.instanceId!==l.instanceId||prev.board[j+1]?.instanceId!==r.instanceId))fire(99,n=>m.attack+=n)
  }
  if(gained.length===2&&gained[1]-gained[0]===2)fire(90,n=>hp(p.board[gained[0]+1],n))
  const pop=k=>{const v=g[k];delete g[k];return v}
  // Resolve queued effects only after the engine has settled deaths and targeting.
  for(let pass=0;pass<16&&s.phase==='playing';pass++){
   const pending=['damage10','damage26','echoDamage','echoDraw','draw33','draw75','heal82','heal115','hit32','imps','souls','rebate'].filter(k=>g[k])
   if(!pending.length)break
   for(const key of pending){
    const n=pop(key)
    if(key==='imps'||key==='souls')fx({kind:'summon',cardId:key==='imps'?'lesser_imp':'requiem_soul',count:n})
    else if(key==='rebate')mana(n,true)
    else if(key==='hit32')hit(most(q.board,x=>-x.health),n)
    else if(key.startsWith('heal'))heal(n)
    else if(key.startsWith('draw')||key==='echoDraw')draw(n)
    else fx({kind:'damage',target:'enemyHero',amount:n})
   }
  }
  delete g.healed
  const drawn=p.hand.filter(c=>!by(prev.hand,c.instanceId)&&c.drawTurn===s.turn)
  if(!prev.hand.length||a.type==='playCard'&&prev.hand.length===1){
   if(drawn.length>=2)fire(107,n=>discount(drawn[1],n))
  }
  if(s.phase==='playing')api.refreshAuras(s)
 }
 function previousWeaponLost(prev,p,a,actor){
  return prev.weapon&&(!p.weapon||!actor&&a.type==='playCard'&&p.weapon.cardId!==prev.weapon.cardId)
 }
 return {summoned,played,card,drew,healed,died,end,expire,beforeAttack,weapon,guard,shield:shieldDamage,after,
  echo:(s,m,extra)=>ctx(s).echo(m,extra),secret:s=>trigger(s,55,n=>s.players[0].armor+=n,api.passives),
  loss:(s,n)=>ctx(s).loss(n),use:(s,actor,a)=>drink(ctx(s),actor,a)}
}
