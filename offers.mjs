import { byId, model as indexedModel, random } from './reward-index.mjs'
import { groupKey } from './reward-history.mjs'
export { byId, cards, concepts, hasConcept, links, random, rules } from './reward-index.mjs'
export { groupKey, recoverOffer } from './reward-history.mjs'

export const kinds = ['strong','medium','none']
const third = Math.floor(0x100000000 / 3)

// Draw all strengths before resolving a subtype, peak, history or card conflict.
// Reject the one spare uint32 value so each bucket has exactly the same size.
export function drawPlan(rand) {
  const slots = kinds.map(() => {
    let sample
    do { sample = Math.floor(rand()*0x100000000) } while (sample >= 3*third)
    return {kind:kinds[Math.floor(sample/third)]}
  })
  for (const slot of slots) {
    const type = rand()<0.5 ? 'plain' : 'concept'
    if (slot.kind==='none') slot.type=type
  }
  return slots
}

export function planFor(seed, step) {
  const rand = random((seed ^ 0x135) >>> 0)
  let plan
  for (let n=0; n<step; n++) plan=drawPlan(rand)
  return plan
}

export function model(hero, {connectedMedium = true} = {}) {
  const source = indexedModel(hero,{allowStrongPair:true,connectedMedium})
  function offer(row,deck,rand,plan,seen) {
    const draw = source.slotSampler(row,deck)
    // Resolve strong themes before medium themes while preserving rolled display positions.
    const order = [...plan.keys()].sort((a,b)=>
      kinds.indexOf(plan[a].kind)-kinds.indexOf(plan[b].kind))
    for (let screenTry=0; screenTry<64; screenTry++) {
      const slots=Array(3).fill(null), used=new Set(), strongTags=new Set()
      for (const i of order) {
        for (let attempt=0; attempt<96; attempt++) {
          const candidate=draw(plan[i],used,strongTags,rand)
          if (!candidate) continue
          const ids=candidate.group.map(c=>c.id), key=groupKey(ids)
          if (seen.has(key)) continue
          candidate.group.forEach(c=>used.add(c))
          const detail={...plan[i]}
          if (candidate.tag) detail.tag=candidate.tag
          if (plan[i].kind==='strong') strongTags.add(candidate.tag)
          if (plan[i].kind==='none') detail.concept=candidate.concept
          slots[i]={ids,key,detail}
          break
        }
        if (!slots[i]) break
      }
      if (slots.every(Boolean)) return slots
    }
    throw Error('No legal reward for '+hero+' '+row+' '+JSON.stringify(plan))
  }
  return {offer}
}

export function prepareReward(run,generator,row,rand) {
  const seen=new Set(run.rewardHistory ?? [])
  const plan=planFor(run.seed,run.step)
  const slots=generator.offer(row,run.deck.map(id=>byId.get(id)),rand,plan,seen)
  return {page:'loot',offer:slots.map(s=>s.ids),rewardDetail:{slots:slots.map(s=>s.detail)},
    rewardHistory:[...seen,...slots.map(s=>s.key)]}
}
