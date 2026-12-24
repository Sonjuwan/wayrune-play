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

// History contains every displayed group, including skipped rewards.
function shownCounts(history) {
  const counts = new Map()
  for (const key of history) {
    for (const id of new Set(key.split('|'))) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

// Each distinct card has one entry in the draw, even if it fits several
// packs. A new card can still be chosen when its partner is a familiar one.
function chooseDiversePack(first, more, seen, counts, rand) {
  const keys = new Set(), byCard = new Map()
  let leastShown = Infinity
  function add(candidate) {
    if (!candidate) return
    const ids = candidate.group.map(card => card.id)
    const key = groupKey(ids)
    if (keys.has(key) || seen.has(key)) return
    keys.add(key)
    const unique = [...new Set(ids)]
    const average = unique.reduce((sum, id) => sum + (counts.get(id) ?? 0), 0) / unique.length
    for (const id of unique) {
      const shown = counts.get(id) ?? 0
      if (shown > leastShown) continue
      if (shown < leastShown) {
        byCard.clear()
        leastShown = shown
      }
      let best = byCard.get(id)
      if (!best || average < best.average) {
        best = {average, packs:[]}
        byCard.set(id, best)
      }
      if (average === best.average) best.packs.push(candidate)
    }
  }
  add(first)
  // Bounded work on mobile. The first legal pack remains available even
  // when every additional draw conflicts with a slot or the run history.
  const samples=first.group.some(c=>c.tier===4)?24:7
  for (let i = 0; i < samples; i++) add(more())
  const entries = [...byCard.values()]
  const {packs} = entries[Math.floor(rand() * entries.length)]
  return packs[Math.floor(rand() * packs.length)]
}

export function model(hero, {connectedMedium = true, spreadExposure = connectedMedium} = {}) {
  const source = indexedModel(hero,{allowStrongPair:true,connectedMedium})
  function offer(row,deck,rand,plan,seen) {
    const draw = source.slotSampler(row,deck)
    const counts = spreadExposure ? shownCounts(seen) : null
    const preferClass=plan.map(()=>connectedMedium && rand()<0.75)
    // Roll each theme against an empty screen, before applying card/combination constraints.
    const order = connectedMedium ? [...plan.keys()] : [...plan.keys()].sort((a,b)=>
      kinds.indexOf(plan[a].kind)-kinds.indexOf(plan[b].kind))
    const empty = new Set()
    function roll(slot) {
      for(let n=0;n<96;n++){
        const pick=draw(slot,empty,empty,rand)
        if(pick)return {peak:Math.max(...pick.group.map(c=>c.tier)),theme:pick.tag ?? pick.concept}
      }
    }
    let themes = []
    for (let screenTry=0; screenTry<64; screenTry++) {
      // Retry the same themes with different cards first. Reroll only when the
      // finite pool cannot fill three disjoint, previously unseen packs.
      if(connectedMedium && screenTry%3===0)themes=plan.map(roll)
      const slots=Array(3).fill(null), used=new Set(), strongTags=new Set()
      for (const i of order) {
        for (let attempt=0; attempt<96; attempt++) {
          const needClass=preferClass[i] && attempt<20
          let candidate=draw(plan[i],used,strongTags,rand,themes[i]?.peak,themes[i]?.theme,needClass)
          if(preferClass[i]&&attempt===19&&themes[i]&&(!candidate||seen.has(groupKey(candidate.group.map(c=>c.id)))))
            candidate=draw.findClass(plan[i],used,themes[i].peak,themes[i].theme,seen)
          if (!candidate) continue
          if (seen.has(groupKey(candidate.group.map(c=>c.id)))) continue
          if (counts) {
            const peak = Math.max(...candidate.group.map(c => c.tier))
            candidate = chooseDiversePack(candidate, () => draw(plan[i],used,strongTags,rand,peak,candidate.tag ?? candidate.concept,needClass), seen, counts, rand)
          }
          const ids=candidate.group.map(c=>c.id), key=groupKey(ids)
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
