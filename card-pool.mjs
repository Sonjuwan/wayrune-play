// A collectible card is identified by its adventure ID, never by rarity, name
// or a numeric suffix. Engine dependencies (including enemy cards) stay outside.
export function indexCards(cards, starters, policy) {
  const heroes=Object.keys(starters)
  const ids=new Map(), keys=new Map(), pools=new Map()
  const validHero=h=>Object.hasOwn(starters,h)
  const usable=(hero,card)=>validHero(hero)&&!!card&&(card.hero==='neutral'||card.hero===hero)
  for(const c of cards){
    if(!c.id||!c.key||!Number.isInteger(c.tier)||c.tier<0||c.tier>4||
       ids.has(c.id)||keys.has(c.key)||(c.hero!=='neutral'&&!validHero(c.hero)))
      throw Error('Invalid card row '+c.id)
    ids.set(c.id,c)
    keys.set(c.key,c)
  }
  for(const hero of heroes){
    const deck=starters[hero]
    if(deck.length!==policy.startDeck||!deck.every(id=>usable(hero,ids.get(id))))
      throw Error('Invalid starter '+hero)
    // Keep input order. Reordering or concatenating the two owners changes seeded stock.
    const rows=cards.filter(c=>usable(hero,c))
    pools.set(hero,Array.from({length:5},(_,t)=>Object.freeze(rows.filter(c=>c.tier===t))))
  }
  const empty=Object.freeze([])
  const pool=(hero,t)=>Number.isInteger(t)?pools.get(hero)?.[t]??empty:empty
  const stock=(hero,t)=>!Object.hasOwn(policy.shop.prices,t)?empty:
    policy.shop.heroOnlyTiers.includes(t)?pool(hero,t).filter(c=>c.hero===hero):pool(hero,t)
  const validSize=n=>Number.isSafeInteger(n)&&n>=policy.minDeck&&(policy.maxDeck===null||n<=policy.maxDeck)
  const validDeck=(hero,deck)=>Array.isArray(deck)&&validSize(deck.length)&&
    Array.from(deck).every(id=>usable(hero,ids.get(id)))
  function battleDeck(hero,deck){
    if(!validDeck(hero,deck))throw Error('Invalid adventure deck')
    return {heroClass:hero,cards:deck.map(id=>ids.get(id).key)}
  }
  return Object.freeze({
    heroes:Object.freeze(heroes), generationPool:Object.freeze([...keys.keys()]),
    get:id=>ids.get(id), fromKey:key=>keys.get(key),
    accepts:(hero,id)=>usable(hero,ids.get(id)),
    starter:hero=>validHero(hero)?[...starters[hero]]:undefined,
    pool, stock, validSize, validDeck, battleDeck
  })
}
