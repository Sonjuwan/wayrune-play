// D141 stage topology shared by the offline verification and the game.
const early = ['01', '02', '03', '05']
const middle = ['03', '05', '06', '07', '09']
const late = ['07', '09', '10', '11']

export const fight = node => Boolean(node.foe)

function shuffled(values, rng) {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const pick = (values, rng) => values[Math.floor(rng() * values.length)]

function connectRows(left, right, rng) {
  const edges = []
  const width = Math.max(left.length, right.length)
  for (let i = 0; i < width; i++) {
    const lane = i / (width - 1)
    edges.push([Math.round(lane * (left.length - 1)), Math.round(lane * (right.length - 1))])
  }
  const candidates = left.flatMap((_, from) => right.map((_, to) => [from, to]))
  for (const [from, to] of shuffled(candidates, rng)) {
    if (rng() >= 0.6) continue
    const overlaps = edges.some(([a, b]) => (a === from && b === to) || (a - from) * (b - to) < 0)
    if (!overlaps) edges.push([from, to])
  }
  for (const [from, to] of edges) left[from].next.push(right[to].id)
}

function roomKinds(band, hasElite, rng) {
  if (band === 'first' || band === 'boss') return [band]
  if (band === 'service') return ['supply', 'camp']
  if (band === 'combat') return Array(rng() < 0.55 ? 2 : 3).fill('combat')
  return ['combat', pick(['supply', 'camp'], rng), hasElite ? 'elite' : pick(['supply', 'camp', 'combat'], rng)]
}

function enemyPool(node) {
  if (node.kind === 'boss') return ['04']
  if (node.kind === 'first') return ['01', '02']
  if (node.kind === 'elite') return node.depth < 10 ? ['02E', '06E'] : ['06E', '10E']
  if (node.kind !== 'combat') return null
  if (node.depth <= 6) return early
  return node.depth <= 11 ? middle : late
}

export function assignOpponents(rows, rng) {
  const nodes = rows.flat()
  const parents = new Map(nodes.map(node => [node.id, []]))
  for (const node of nodes) {
    for (const nextId of node.next) parents.get(nextId).push(node.id)
  }
  // Keep every possible previous foe across joins and noncombat rooms.
  const previousFoes = new Map()
  const recency = new Map()
  for (const row of rows) {
    const siblings = new Set()
    for (const node of row) {
      const incoming = parents.get(node.id)
      const previous = new Set(incoming.flatMap(parent => [...previousFoes.get(parent)]))
      const scores = new Map()
      for (const parent of incoming) {
        for (const [id, score] of recency.get(parent)) {
          scores.set(id, Math.max(scores.get(id) ?? 0, score))
        }
      }
      const pool = enemyPool(node)
      if (pool) {
        const allowed = pool.filter(id => !previous.has(id))
        if (!allowed.length) return null
        const different = allowed.filter(id => !siblings.has(id))
        const candidates = different.length ? different : allowed
        const lowest = Math.min(...candidates.map(id => scores.get(id) ?? 0))
        node.foe = pick(candidates.filter(id => (scores.get(id) ?? 0) === lowest), rng)
        siblings.add(node.foe)
        previousFoes.set(node.id, new Set([node.foe]))
        for (const [id, score] of scores) scores.set(id, score / 2)
        scores.set(node.foe, 1)
      } else {
        previousFoes.set(node.id, previous)
      }
      recency.set(node.id, scores)
    }
  }
  return nodes
}

function candidate(rng) {
  const bands = ['first']
  for (let i = 0; i < 5; i++) bands.push(...shuffled(['combat', 'mixed', 'service'], rng))
  bands.push('boss')
  const mixed = bands.map((band, i) => band === 'mixed' ? i : -1).filter(i => i >= 0)
  const rows = bands.map((band, i) => {
    const kinds = roomKinds(band, i === mixed[1] || i === mixed[3], rng)
    return shuffled(kinds, rng).map((kind, lane) => ({
      id: (i + 1) + '-' + (lane + 1), depth: i + 1, lane, kind, next: [],
    }))
  })
  const isService = node => node.kind === 'supply' || node.kind === 'camp'
  for (const [lo, hi] of [[3, 7], [10, 15]]) {
    const row = pick(rows.slice(lo, hi + 1).filter(nodes => nodes.some(isService)), rng)
    pick(row.filter(isService), rng).kind = 'shop'
  }
  for (let i = 1; i < rows.length; i++) connectRows(rows[i - 1], rows[i], rng)
  for (const block of [0, 2, 4]) {
    const service = bands.indexOf('service', 1 + 3 * block)
    const side = rng() < 0.5 ? 0 : -1
    rows[service - 1].at(side).next.push(rows[service + 1].at(side).id)
  }
  return assignOpponents(rows, rng)
}

// Track how many paths attain each (fight count, room count), plus one example.
export function paths(nodes) {
  const summaries = new Map()
  const lookup = new Map(nodes.map(node => [node.id, node]))
  for (const node of [...nodes].reverse()) {
    const states = new Map()
    const ownFight = Number(fight(node))
    if (!node.next.length) {
      states.set('end', { fights: ownFight, rooms: 1, count: 1, path: [node.id] })
    }
    for (const child of node.next) {
      for (const suffix of summaries.get(child).values()) {
        const fights = ownFight + suffix.fights
        const rooms = 1 + suffix.rooms
        const key = fights + '/' + rooms
        if (states.has(key)) states.get(key).count += suffix.count
        else states.set(key, { fights, rooms, count: suffix.count, path: [node.id, ...suffix.path] })
      }
    }
    summaries.set(node.id, states)
  }
  const results = [...summaries.get(nodes[0].id).values()]
  const byFights = [...results].sort((a, b) => a.fights - b.fights || a.rooms - b.rooms)
  const byRooms = [...results].sort((a, b) => a.rooms - b.rooms || a.fights - b.fights)
  const example = result => result.path.map(id => lookup.get(id))
  return {
    short: example(byRooms[0]), long: example(byRooms.at(-1)),
    low: example(byFights[0]), high: example(byFights.at(-1)),
    lengths: results.map(result => result.rooms),
    total: results.reduce((sum, result) => sum + result.count, 0),
  }
}

function meetsBrief(nodes, routes) {
  const lookup = new Map(nodes.map(node => [node.id, node]))
  const arrivals = new Map()
  for (const node of nodes) {
    for (const id of node.next) arrivals.set(id, (arrivals.get(id) ?? 0) + 1)
  }
  const shopFree = new Set()
  for (const node of [...nodes].reverse()) {
    if (node.kind !== 'shop' && (!node.next.length || node.next.some(id => shopFree.has(id)))) {
      shopFree.add(node.id)
    }
  }
  const forks = nodes.map(node => node.next.map(id => lookup.get(id)))
  const rejoins = nodes.filter(node => arrivals.get(node.id) > 1 && node.next.length > 1)
  const combatOrService = forks.filter(fork => fork.some(fight) && fork.some(node => !fight(node)))
  const differentFoes = forks.some(fork => new Set(fork.filter(n => n.kind === 'combat').map(n => n.foe)).size >= 2)
  return shopFree.has(nodes[0].id) && rejoins.length >= 3 && differentFoes && combatOrService.length >= 3 &&
    routes.high.filter(fight).length - routes.low.filter(fight).length >= 3 &&
    Math.min(...routes.lengths) <= 15 && Math.max(...routes.lengths) === 17
}

export function generateStage(seed, random) {
  const rng = random((Math.imul(seed ^ (seed >>> 16), 0x85ebca6b) ^ 141) >>> 0)
  for (let attempt = 0; attempt < 256; attempt++) {
    const nodes = candidate(rng)
    if (nodes && meetsBrief(nodes, paths(nodes))) return nodes
  }
  // Seed 1 is a verified stage. Reserve it for exhausted retry streams.
  if (seed !== 1) return generateStage(1, random)
  throw Error('The reference stage could not be generated')
}
