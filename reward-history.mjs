// Research adapter for the two verified D132 generation modes.
import { byId, model as d132Model, random } from './reward-index.mjs'
export { byId, cards, concepts, hasConcept, links, random, rules } from './reward-index.mjs'

export const groupKey = ids => [...ids].sort().join('|')
const slots = ['A','B','C']

// A separate deterministic stream draws the C type once per reward. Retries,
// the player's choice, and reopening a save cannot switch it.
export function weakType(seed, step) {
  const draw = random((seed ^ 0x133) >>> 0)
  for (let i = 1; i < step; i++) draw()
  return draw() < 0.5 ? 'plain' : 'concept'
}

export function model(hero, { allowStrongPair = false } = {}) {
  const models = new Map()
  function offer(row, deck, rand, type, seen) {
    if (type !== 'plain' && type !== 'concept') throw Error('Unknown C reward type')
    if (!models.has(type)) models.set(type, d132Model(hero,{preferConcept:type==='concept',allowStrongPair}))
    const generator = models.get(type)
    let rejectedType = 0, rejectedHistory = 0
    for (let attempt=0; attempt<256; attempt++) {
      const screen = generator.offer(row, deck, rand)
      // Exclude incidental shared concepts from plain draws. When no concept
      // fits the sampled peak, resample candidates without changing the type.
      if (Boolean(screen.concept) !== (type === 'concept')) { rejectedType++; continue }
      const groups = slots.map(slot => screen[slot].map(c => c.id))
      const keys = groups.map(groupKey)
      if (keys.some(k => seen.has(k))) { rejectedHistory++; continue }
      return {groups,keys,type,concept:screen.concept,tag:screen.tag,alt:screen.alt,
        rejectedType,rejectedHistory}
    }
    throw Error('No unseen legal ' + type + ' screen for ' + hero + ' ' + row)
  }
  return { offer }
}

// Preview the transition before changing log, lives, page or history.
export function prepareReward(run, generator, row, rand) {
  const seen = new Set(run.rewardHistory ?? [])
  const screen = generator.offer(row,run.deck.map(id=>byId.get(id)),rand,weakType(run.seed,run.step),seen)
  return {offer:screen.groups, rewardHistory:[...seen,...screen.keys], tag:screen.tag,
    rewardDetail:{type:screen.type, concept:screen.concept, alt:screen.alt},
    page:'loot'}
}

// Legacy saves may have a visible offer but no presentation history. Preserve
// it as shown; screens already discarded from a legacy save are unknowable.
export function recoverOffer(run) {
  if (run.page !== 'loot' || !Array.isArray(run.offer)) return run
  const history = new Set(run.rewardHistory ?? [])
  for (const group of run.offer) history.add(groupKey(group))
  run.rewardHistory = [...history]
  return run
}
