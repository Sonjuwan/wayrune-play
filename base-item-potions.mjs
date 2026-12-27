import {potionOptions} from './base-item-targets.mjs'

export function drink(ctx,actor,a){
 const {s,g,p,q,api,fire,fx,hp,temp,shield,neighbor,hit,draw,fetch,discount,heal,mana,unit,loss,echo}=ctx
 const {requireRule:check,hasKeyword:has,random,instance,shuffle,runEffects,summon}=api
 const {slot,id,key=null}=a,o=potionOptions(s,slot)
 check(actor===0&&o.id===id&&o.choices.some(c=>c.key===key),o.reason||'사용할 병이나 대상을 다시 확인하세요.')
 const byId=x=>x.instanceId===key
 const m=p.board.find(byId)??q.board.find(byId),c=p.hand.find(byId)
 const enemy=q.board.includes(m),row=enemy?q.board:p.board
 const chosen=m?unit(m,Number(enemy)):undefined
 const near=m?neighbor(row,m):[]
 const effect=(kind,target,more={})=>fx({kind,target,...more},chosen)
 const cost=(item,n,returnTop=false)=>{
  g.discount={key:item.instanceId,amount:n,returnTop}
  discount(item,n)
 }
 const pay=n=>{p.mana-=n;if(n>=3)fire(78,v=>p.armor+=v)}
 const thaw=m=>{delete m.frozenThroughTurn;fire(70,n=>temp(m,n))}
 g.used=s.turn;g.vials[slot]=null;g.lastDose=id
 switch(o.n){
  case 1:heal(6);break
  case 2:effect('armor',undefined,{amount:4});break
  case 3:shield(m);break
  case 4:hit(m,3);break
  case 5:effect('damage','enemyMinions',{amount:1});break
  case 6:temp(m,2);break
  case 7:effect('freeze','chosen');break
  case 8:effect('silence','chosen');break
  case 9:effect('bounce','chosen');break
  case 10:mana(1);break
  case 11:draw(p.hand.length?1:2);break
  case 12:fx({kind:'summon',cardId:'boar_token',count:1});break
  case 13:{
   const n=Math.min(4,p.armor)
   p.armor-=n;p.heroAttack+=n
   fire(63,v=>(p.reservedCosts??=[]).push({cardKind:'minion',amount:-v,from:s.turn,until:s.turn}))
   break
  }
  case 14:if(has(m,'taunt'))hp(m,4);else effect('giveKeyword','chosen',{keyword:'taunt'});break
  case 15:m.wrGuard=true;break
  case 16:effect('temporaryRush','chosen');m.wrLift=true;break
  case 17:m.wrSafe=true;break
  case 18:{
   const i=p.board.indexOf(m)
   for(const position of [i,i+2]){
    const card=instance(s,m.cardId)
    card.copyBaseStats=1
    const copy=summon(s,0,m.cardId,card,position)
    if(copy){copy.silenced=true;copy.keywords=[];copy.attacksRemaining=0}
   }
   break
  }
  case 19:
   if(enemy){delete m.frozenThroughTurn;fire(72,n=>discount(p.hand[0],n))}
   else thaw(m)
   effect('damage','chosen',{amount:5});break
  case 20:for(const x of near)fx({kind:'freeze',target:'chosen'},unit(x,1));break
  case 21:
   if(p.heroFrozenThroughTurn){delete p.heroFrozenThroughTurn;heal(3)}
   for(const x of p.board)if(x.frozenThroughTurn){thaw(x);heal(3,x)}
   break
  case 22:m.stealthUntilStartOf=0;break
  case 23:cost(c,2,true);break
  case 24:g.nextTwo=2;break
  case 25:pay(p.mana);g.nextMana=(g.nextMana??0)+3;break
  case 26:{const v=Math.min(3,p.mana);pay(v);m.attack+=v;hp(m,v);break}
  case 27:{
   const x=p.deck.slice(0,3).reduce((a,b)=>s.catalog[a.cardId].cost>=s.catalog[b.cardId].cost?a:b)
   p.deck.splice(p.deck.indexOf(x),1);p.deck.unshift(x);draw(1);break
  }
  case 28:effect('heal','friendlyMinions',{amount:2});break
  case 29:p.health-=3;loss(3);heal(m.maxHealth-m.health,m);break
  case 30:m.attack=m.health;break
  case 31:{
   const amount=Math.min(6,m.attack)
   effect('destroy','chosen')
   if(s.phase==='playing'&&amount)heal(amount)
   break
  }
  case 32:p.health-=3;loss(3);draw(2);break
  case 33:temp(m,4);(m.destroyAtEndOf??=[]).push(0);break
  case 34:
   m.keywords=m.keywords.filter(k=>k!=='divineShield');m.attack+=3
   fire(92,n=>near.forEach(x=>x.attack+=n));break
  case 35:
   for(const x of near)if(!has(x,'divineShield')){shield(x);x.wrTempShield=true}
   break
  case 36:
   for(const x of q.board)if(has(x,'divineShield')){x.keywords=x.keywords.filter(k=>k!=='divineShield');p.armor++}
   break
  case 37:{
   const v=Math.min(2,p.lockedMana);p.lockedMana-=v;mana(v)
   fire(94,n=>p.heroAttack+=n)
   break
  }
  case 38:runEffects(s,[{kind:'damage',target:'chosen',amount:5},{kind:'overload',amount:1}],{owner:0,chosen});break
  case 39:mana(2);fx({kind:'overload',amount:2});break
  case 40:
   if(p.board[0]!==m){
    p.board.splice(p.board.indexOf(m),1);p.board.unshift(m)
    if(near.length)fire(97,n=>near[0].attack+=n)
   }
   if(!has(m,'taunt')){m.tauntUntilStartOf=0;m.keywords.push('taunt')}
   break
  case 41:{
   const i=q.board.indexOf(m),left=q.board[i-1]
   m.wrMute=true
   if(i!==q.board.length-1){q.board.splice(i,1);q.board.push(m);if(left)fire(98,n=>hit(left,n))}
   break
  }
  case 42:{
   const top=Math.max(...near.map(x=>x.attack))
   for(const x of near)if(x.attack<top)temp(x,top-x.attack)
   break
  }
  case 43:{
   const printed=s.catalog[m.cardId].deathrattle??[]
   const more=[...(m.deathrattleSummons??[]).map(cardId=>({kind:'summon',cardId,count:1})),
    ...(m.deathrattleAttackSummons??[]).map(cardId=>({kind:'summon',cardId,count:1,inheritAttack:true}))]
   if(m.wrRattle)more.push({kind:'damage',target:'enemyHero',amount:2})
   echo(m,!!more.length);g.echoing=true
   runEffects(s,[...printed,...more],{owner:0,source:chosen})
   delete g.echoing;break
  }
  case 44:m.wrRattle=true;break
  case 45:p.hand.push(instance(s,g.dead.at(-1)));break
  case 46:{
   const h=p.hand.length
   if(h>=3)fire(105,n=>g.discountDraw=n)
   p.deck.push(...p.hand.splice(0));shuffle(s,p.deck);draw(h);break
  }
  case 47:
   p.deck.push(...p.hand.splice(p.hand.indexOf(c),1))
   if(p.hand.length)fire(106,n=>discount(p.hand[0],n))
   draw(1);break
  case 48:s.pendingChoice={owner:0,cards:p.deck.splice(0,3),bottomOthers:true,wrTea:true};break
  case 49:p.weapon.durability++;break
  case 50:effect('damageWeapon',undefined,{amount:2,side:'enemy'});break
  case 51:{
   const n=p.weapon.attack
   effect('destroyWeapon',undefined,{side:'friendly'})
   for(let i=0;i<n&&q.board.length&&s.phase==='playing';i++)hit(q.board[Math.floor(random(s)*q.board.length)],1)
   break
  }
  case 52:{
   const card=fetch(d=>d.kind==='secret')
   cost(card,s.catalog[card.cardId].cost);break
  }
  case 53:g.revealed=q.secrets.shift().cardId;fire(114,n=>discount(p.hand.find(x=>s.catalog[x.cardId].kind==='spell'),n));break
  case 54:{
   const card=p.secrets.shift()
   p.hand.push(card);discount(card,1);fire(113,n=>mana(n,true));break
  }
  case 55:m.wrGold=s.turn;break
  case 56:g.water=true;break
  case 57:cost(c,2);g.furnace=key;break
  case 58:p.heroPowerUsed=false;break
  case 59:(m.attackLossUntilStart??=[]).push({owner:0,amount:m.attack-1});m.attack=1;break
  case 60:m.wrPromise=true;break
  default:check(false,'알 수 없는 포션입니다.')
 }
 if(s.phase==='playing')fire(3,n=>heal(n))
}
