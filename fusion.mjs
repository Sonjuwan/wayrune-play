// D183. The caller supplies the legal reward pool. No deck mutation or random roll.
const direct = new Set([
 '도발','방어도','보충','보호막','영웅회복','하수인회복','영웅공격','무기','다수전개',
 '빙결','즉시공격','광역피해','공격강화','체력강화','비밀','침묵','질풍','은신','할인','자해','과부하',
 '위치조정','주문할인','덱조정','주문공격력'
])
const tribes = new Set(['야수','악마','정령','용족','기계','언데드','멀록','해적','토템','신병'])
const types = {
 armor:'방어도',draw:'보충',drawDiscounted:'보충',freeze:'빙결',heroAttack:'영웅공격',
 temporaryAttack:'공격강화',silence:'침묵',summon:'소환',summonRandom:'소환',destroy:'처치',
 deferredDestroy:'처치',damage:'피해',missiles:'피해',damageDistinct:'피해',damageSplash:'피해',
 damageFromHeroAttack:'피해',heal:'회복',healFull:'회복',bounce:'손으로 돌려보내기'
}
const keywords={taunt:'도발',rush:'속공',charge:'돌진',divineShield:'보호막',stealth:'은신',windfury:'질풍'}
export function fusionProfile(row,def){
 const effects=new Set(row.gives.filter(t=>direct.has(t)))
 const traits=new Set(row.gives.filter(t=>tribes.has(t)))
 if(row.gives.includes('피해주문'))effects.add('피해')
 if(def.enrageAttack)effects.add('격노')
 if(def.spellDamage)effects.add('주문공격력')
 if(def.freezeOnCombatDamage)effects.add('빙결')
 for(const k of def.keywords??[])if(keywords[k])effects.add(keywords[k])
 for(const group of [def,...(def.choices??[])]){
  for(const list of [group.effects,group.battlecry,group.deathrattle,group.startTurn,group.endTurn]){
   for(const effect of list??[]){
    const {kind,target,keyword}=effect
    if(kind==='damage'&&target==='friendlyHero'){effects.add('자해');continue}
    if(effect.side==='enemy'&&['draw','summon'].includes(kind))continue
    if(types[kind])effects.add(types[kind])
    if(kind==='giveKeyword'&&keywords[keyword])effects.add(keywords[keyword])
    if(kind==='buff'&&effect.attack>0)effects.add('공격강화')
    if(kind==='buff'&&effect.health>0)effects.add('체력강화')
   }
  }
 }
 return {id:row.id,tier:row.tier,effects:[...effects],traits:[...traits]}
}
const shared=(a,b)=>a.filter(t=>b.includes(t)).sort()
function overlap(a,b){
 return {effects:shared(a.effects,b.effects),traits:shared(a.traits,b.traits)}
}
// Count shared effects before tribes. Keep the two sources separate for the preview.
export function t0Matches(a,b,pool){
 if(a.tier!==0||b.tier!==0)throw new RangeError('T0 카드 두 장이 필요합니다.')
 return relatedCards(a,b,pool)
}
export function relatedCards(a,b,pool,rank=()=>0){
 if(a.tier!==b.tier||a.tier<0||a.tier>=4)return []
 const matches=[]
 for(const c of pool){
  if(c.tier!==a.tier+1)continue
  const left=overlap(a,c),right=overlap(b,c)
  const effects=left.effects.length+right.effects.length
  const traits=left.traits.length+right.traits.length
  if(!effects&&!traits)continue
  const common=shared(left.effects,right.effects).length
  const both=Boolean((left.effects.length+left.traits.length)&&(right.effects.length+right.traits.length))
  matches.push({id:c.id,left,right,common,both,effects,traits})
 }
 return matches.sort((x,y)=>y.common-x.common||y.both-x.both||y.effects-x.effects||y.traits-x.traits||rank(x.id)-rank(y.id)||x.id.localeCompare(y.id))
}
