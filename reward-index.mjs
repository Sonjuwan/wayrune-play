// Research candidate. Uses the release's own tag graph and immutable card definitions.
import { cards as oldCards, rules, links, random } from './reward-catalog.mjs'
import { raw } from './data.mjs'
export { rules, links, random }
const definitions = new Map(raw.map(d => [d.id, d]))
export const cards = oldCards.map(c => ({
  ...c, tier: c.tier === 1 && definitions.get(c.key).rarity === 'basic' ? 0 : c.tier,
}))
export const byId = new Map(cards.map(c => [c.id, c]))
export const concepts = { taunt:'도발', rush:'속공', charge:'돌진', stealth:'은신',
  divineShield:'천상의 보호막', windfury:'질풍', poisonous:'독성', spellResponse:'상대 주문 대응', untargetableBySpells:'주문·영웅 능력 직접 지정 불가' }
export function hasConcept(c, name) {
  const d = definitions.get(c.key)
  if (d.kind !== 'minion') return false
  if (name === 'untargetableBySpells') return d.untargetableBySpells === true
  if (name === 'spellResponse') return d.untargetableBySpells === true ||
    d.triggers?.some(t => t.event === 'anySpellPlayed' && t.opponentTurn === true)
  return d.keywords?.includes(name) ?? false
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)]
function add(map, key, value) {
  if (!map.has(key)) map.set(key, [])
  map.get(key).push(value)
}
function byTierOf(pool) {
  const result = new Map()
  for (const card of pool) add(result, card.tier, card)
  return result
}
function byPeakAndTag(index, peak, tag, value) {
  if (!index.has(peak)) index.set(peak, new Map())
  add(index.get(peak), tag, value)
}
function choosePeak(choices, weights, rand) {
  const available = [...choices.keys()].filter(t => weights[t] > 0)
  let remaining = rand() * available.reduce((n,t) => n + weights[t], 0)
  for (const t of available) if ((remaining -= weights[t]) < 0) return t
  throw Error('No supported peak for this encounter')
}
const rowWeights = new Map(Object.entries(rules.weights).map(([row, weights]) => {
  const byPeak = [0,0,0,0,0]
  rules.patterns.forEach((pattern, i) => { byPeak[Math.max(...[...pattern].map(Number))] += weights[i] })
  return [row, byPeak]
}))

export function model(hero, { preferConcept = true, allowStrongPair = false, connectedMedium = false } = {}) {
  if (!Object.hasOwn(rules.starters, hero)) throw Error('Unknown class')
  const pool = cards.filter(c => c.hero === 'neutral' || c.hero === hero)
  const tiers = byTierOf(pool)
  const connected = new Map(pool.map(c => [c, new Set()]))
  const providers = new Map(), strong = new Map(), medium = new Map()
  for (const c of pool) for (const tag of c.gives) add(providers, tag, c)
  // Preserve pool order in each adjacency set for seeded rewards.
  const consumers=new Map(), order=new Map(pool.map((card,i)=>[card,i]))
  for (const card of pool) for (const tag of card.uses) add(consumers,tag,card)
  for (const a of pool) {
    const targets=new Set(a.gives.flatMap(tag=>consumers.get(tag)??[]))
    targets.delete(a)
    for (const b of [...targets].sort((x,y)=>order.get(x)-order.get(y))) {
      connected.get(a).add(b); connected.get(b).add(a)
    }
  }
  // Strong: two independent suppliers for one payoff. A single expendable
  // body claimed by two consumers cannot qualify as the sole strong link.
  for (const payoff of pool) for (const tag of payoff.uses) {
    const sources = (providers.get(tag) ?? []).filter(c => c !== payoff)
    for (let i=0; i<sources.length; i++) for (let j=allowStrongPair ? i : i+1; j<sources.length; j++) {
      const b = sources[j]
      const a = sources[i]
      if (a.tier + b.tier + payoff.tier === 3)
        byPeakAndTag(strong, Math.max(a.tier,b.tier,payoff.tier), tag, [payoff,a,b])
    }
  }
  // A high-strength pattern has two suppliers for the same payoff and tag.
  function suppliesSamePayoff(payoff, first, second) {
    return payoff.uses.some(tag => first.gives.includes(tag) && second.gives.includes(tag))
  }
  // Archived fixed-screen trials keep their original pair-and-filler rule.
  for (const a of pool) for (const b of connected.get(a)) {
    if (a.id >= b.id) continue
    const restTier = 4 - a.tier - b.tier
    const candidates = tiers.get(restTier)
    if (!candidates) continue
    for (const tag of new Set([...links(a,b), ...links(b,a)])) {
      const eligible=c=>{
        if(c===a || c===b) return false
        if(!connectedMedium) return !connected.get(a).has(c) && !connected.get(b).has(c)
        // The third card must participate in the very theme displayed to the player.
        if(!c.uses.includes(tag) && !c.gives.includes(tag)) return false
        return !suppliesSamePayoff(a,b,c) && !suppliesSamePayoff(b,a,c) && !suppliesSamePayoff(c,a,b)
      }
      if (!candidates.some(eligible)) continue
      let cached
      const thirds=()=>cached ??= candidates.filter(eligible)
      byPeakAndTag(medium, Math.max(a.tier,b.tier,restTier), tag, {a,b,thirds})
    }
  }

  function weakIndex(allowed) {
    const byTier = byTierOf(allowed), patterns = new Map(), themed = new Map()
    for (let lo=0; lo<=4; lo++) for (let mid=lo; mid<=4; mid++) {
      const hi = 5 - lo - mid
      if (hi >= mid && hi <= 4 && [lo,mid,hi].every(t => byTier.has(t)))
        add(patterns,hi,[lo,mid,hi])
    }
    for (const name of Object.keys(concepts)) {
      const group = allowed.filter(c => hasConcept(c,name))
      for (let i=0; i<group.length; i++) for (let j=i+1; j<group.length; j++) {
        const a=group[i], b=group[j]
        if (connected.get(a).has(b)) continue
        for (let k=j+1; k<group.length; k++) {
          const c=group[k]
          if (a.tier+b.tier+c.tier !== 5 || connected.get(a).has(c) || connected.get(b).has(c)) continue
          byPeakAndTag(themed,Math.max(a.tier,b.tier,c.tier),name,[a,b,c])
        }
      }
    }
    return {byTier,patterns,themed,classTiers:byTierOf(allowed.filter(c=>c.hero===hero))}
  }
  const weak = weakIndex(pool), neutralWeak = weakIndex(pool.filter(c => c.hero === 'neutral'))
  function weakGroup(index, peak, used, rand, wantConcept = preferConcept, fixedConcept, needClass = false) {
    const themes = index.themed.get(peak)
    if (wantConcept && themes) {
      const labels = fixedConcept ? [fixedConcept] : [...themes.keys()]
      while (labels.length) {
        const [label] = labels.splice(Math.floor(rand()*labels.length),1)
        const groups = themes.get(label).filter(g => (!needClass||g.some(c=>c.hero===hero)) && g.every(c => !used.has(c)))
        if (groups.length) return {C:pick(groups,rand), concept:label}
      }
    }
    const patterns = index.patterns.get(peak).filter(p=>!needClass||p.some(t=>index.classTiers.has(t)))
    if(!patterns.length)return
    for (let n=0; n<100; n++) {
      const pattern=pick(patterns,rand)
      const forced=needClass?pick([0,1,2].filter(i=>index.classTiers.has(pattern[i])),rand):-1
      const group=pattern.map((t,i)=>pick((i===forced?index.classTiers:index.byTier).get(t),rand))
      if (new Set(group).size !== 3 || group.some(c => used.has(c))) continue
      if (group.some((c,i) => group.slice(i+1).some(d => connected.get(c).has(d)))) continue
      const common = Object.keys(concepts).find(name => group.every(c => hasConcept(c,name)))
      return {C:group,concept:common ?? null}
    }
  }

  function offer(row, deck, rand) {
    const weights = rowWeights.get(row)
    if (!weights || !deck.length || deck.some(c => !connected.has(c))) throw Error('Invalid row or deck')
    const boss = row.endsWith('보스'), relevant = boss || row.endsWith('정예')
    const usedTags = new Set(deck.flatMap(d => d.uses))
    const active = new Set([...usedTags,...deck.flatMap(d => d.gives)])
    const index = boss ? neutralWeak : weak
    const supported = relevant ? new Map([...strong].filter(([,tags]) => [...tags.keys()].some(t => active.has(t)))) : strong
    const peakA = choosePeak(supported,weights,rand), peakB = choosePeak(medium,weights,rand)
    const peakC = choosePeak(index.patterns,weights,rand)
    const as = strong.get(peakA), bs = medium.get(peakB)
    const tags = [...as.keys()].filter(t => !relevant || active.has(t))
    for (let attempt=0; attempt<200; attempt++) {
      const tag=pick(tags,rand), A=pick(as.get(tag),rand)
      if (relevant && !deck.some(d => A.some(c => d !== c &&
        ((d.gives.includes(tag) && c.uses.includes(tag)) || (c.gives.includes(tag) && d.uses.includes(tag)))))) continue
      const alternatives = [...bs.keys()].filter(t => t !== tag)
      if (!alternatives.length) continue
      const pivot = boss ? alternatives.filter(t => !usedTags.has(t)) : []
      const alt=pick(pivot.length ? pivot : alternatives,rand)
      const {a,b,thirds} = pick(bs.get(alt),rand)
      if (A.includes(a) || A.includes(b)) continue
      const free = thirds().filter(c => !A.includes(c))
      if (!free.length) continue
      const B=[a,b,pick(free,rand)]
      const result=weakGroup(index,peakC,new Set([...A,...B]),rand)
      if (result) return {A,B,...result,tag,alt,attempt}
    }
    throw Error('No legal reward for ' + [hero,row,peakA,peakB,peakC])
  }
  // The independent-slot trial uses the same legal group indexes as the fixed screen.
  const classPools=new WeakMap()
  function classCandidates(list,accept){
    if(!classPools.has(list))classPools.set(list,list.filter(accept))
    return classPools.get(list)
  }
  function slotSampler(row, deck) {
    const weights = rowWeights.get(row)
    if (!weights || !deck.length || deck.some(c => !connected.has(c))) throw Error('Invalid row or deck')
    const boss = row.endsWith('보스')
    const relevant = boss || row.endsWith('정예')
    const usedTags = new Set(deck.flatMap(c => c.uses))
    const active = new Set([...usedTags,...deck.flatMap(c => c.gives)])
    const supported = relevant ? new Map([...strong].filter(([,tags]) =>
      [...tags.keys()].some(t => active.has(t)))) : strong
    const index = boss ? neutralWeak : weak

    function draw(slot, used, strongTags, rand, fixedPeak, fixedTheme, needClass=false) {
      if (slot.kind === 'strong') {
        const tags = supported.get(fixedPeak ?? choosePeak(supported,weights,rand))
        const tag = fixedTheme ?? pick([...tags.keys()].filter(t => !relevant || active.has(t)),rand)
        const all=tags.get(tag)
        const candidates=needClass?classCandidates(all,g=>g.some(c=>c.hero===hero)):all
        if(!candidates.length)return
        const group=pick(candidates,rand)
        if (group.some(c => used.has(c))) return
        if (relevant && !deck.some(d => group.some(c =>
          links(d,c).includes(tag) || links(c,d).includes(tag)))) return
        return {group,tag}
      }
      if (slot.kind === 'medium') {
        const tags = medium.get(fixedPeak ?? choosePeak(medium,weights,rand))
        const available = connectedMedium ? [...tags.keys()] : [...tags.keys()].filter(t => !strongTags.has(t))
        if (!available.length) return
        const pivot = boss && !connectedMedium ? available.filter(t => !usedTags.has(t)) : []
        const tag = fixedTheme ?? pick(pivot.length ? pivot : available,rand)
        const all=tags.get(tag)
        const candidates=needClass?classCandidates(all,p=>p.a.hero===hero||p.b.hero===hero||p.thirds().some(c=>c.hero===hero)):all
        if(!candidates.length)return
        const {a,b,thirds} = pick(candidates,rand)
        if (used.has(a) || used.has(b)) return
        const free = thirds().filter(c => !used.has(c)&&(!needClass||a.hero===hero||b.hero===hero||c.hero===hero))
        if (free.length) return {group:[a,b,pick(free,rand)],tag}
        return
      }
      const themed = slot.type === 'concept'
      const peak = fixedPeak ?? choosePeak(themed ? index.themed : index.patterns,weights,rand)
      const found = weakGroup(index,peak,used,rand,themed,fixedTheme,needClass)
      if (found && Boolean(found.concept) === themed) return {group:found.C,concept:found.concept}
    }
    // The random fast path can miss a rare partner. Before falling back to
    // neutral, look for a legal class pack within this exact peak and theme.
    draw.findClass=(slot,used,peak,theme,seen)=>{
      const legal=group=>group.every(c=>!used.has(c)) && group.some(c=>c.hero===hero) &&
        !seen.has(group.map(c=>c.id).sort().join('|'))
      if(slot.kind==='strong'){
        const group=strong.get(peak)?.get(theme)?.find(g=>legal(g)&&(!relevant||
          deck.some(d=>g.some(c=>links(d,c).includes(theme)||links(c,d).includes(theme)))))
        return group && {group,tag:theme}
      }
      if(slot.kind==='medium'){
        for(const {a,b,thirds} of medium.get(peak)?.get(theme)??[]){
          if(used.has(a)||used.has(b))continue
          const c=thirds().find(c=>legal([a,b,c]))
          if(c)return {group:[a,b,c],tag:theme}
        }
        return
      }
      if(!index.classTiers.size)return
      if(slot.type==='concept'){
        const group=index.themed.get(peak)?.get(theme)?.find(legal)
        return group && {group,concept:theme}
      }
      for(const pattern of index.patterns.get(peak)??[])for(let i=0;i<3;i++){
        const [bTier,cTier]=pattern.filter((_,j)=>i!==j)
        for(const a of index.classTiers.get(pattern[i])??[])for(const b of index.byTier.get(bTier)){
          if(a===b||used.has(a)||used.has(b)||connected.get(a).has(b))continue
          for(const c of index.byTier.get(cTier)){
            if(c===a||c===b||connected.get(a).has(c)||connected.get(b).has(c)||!legal([a,b,c]))continue
            if(!Object.keys(concepts).some(k=>[a,b,c].every(d=>hasConcept(d,k))))return {group:[a,b,c],concept:null}
          }
        }
      }
    }
    return draw
  }
  return { offer, slotSampler, pool, starter: rules.starters[hero].map(id => byId.get(id)) }
}
