import {setCombatObserver} from './combat-observation.mjs';
                                                         
                                                                                                                                        

export const RULES = Object.freeze({ heroHealth: 30, deckSize: 30, maxCopies: 2, maxMana: 10, maxBoard: 7, maxHand: 10, maxSecrets: 5,maxTurns:89 });
export function maxCardCopies(card                                                            )       {return !card||card.kind==='coin'||card.collectible===false?0:card.rarity==='legendary'?1:RULES.maxCopies;}
/** The strictest living, unsilenced time-limit aura applies to both players. */
export function turnTimeLimitSeconds(s          )                  {
  if(s.phase!=='playing')return;
  let seconds                 ;
  for(const p of s.players)for(const m of p.board){const c=s.catalog[m.cardId];if(m.health>0&&!m.silenced&&c?.kind==='minion'&&c.turnTimeLimitSeconds!==undefined)seconds=Math.min(seconds??Infinity,c.turnTimeLimitSeconds);}
  return seconds;
}
export const HERO_CLASSES = ['warrior','shaman','rogue','paladin','hunter','druid','warlock','mage','priest']         ;
export const TRIBES                   = ['beast','demon','dragon','murloc','pirate','totem','mech','undead','elemental','none'];
export class RuleError extends Error { constructor(message        ) { super(message); this.name = 'RuleError'; } }
export function requireRule(condition         , message        )                    { if (!condition) throw new RuleError(message); }
export function record(value         )                                   { return typeof value === 'object' && value !== null && !Array.isArray(value); }
export function integer(value         , min        , max = Number.MAX_SAFE_INTEGER)                  { return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max; }
// The original order still indexes campaign tickets, research data and legacy saves.
export const PLAYABLE_HERO_CLASSES                     =HERO_CLASSES.map(hero=>hero==='rogue'?'pirate':hero);
export function isClass(value         )                     { return value==='pirate'||HERO_CLASSES.some(c => c === value); }
export function other(id          )           { return id === 0 ? 1 : 0; }
export function validPlayer(id         )                 { return id === 0 || id === 1; }
                                                                                                                                                                                                                                        
const runtimes=new WeakMap                          ();
export function setRuntime(s          ,runtime                )      {if(runtime)runtimes.set(s,runtime);if(runtime?.combatEvent)setCombatObserver(s,runtime.combatEvent);}
export function opaqueId(s          )                 {return runtimes.get(s)?.instanceId?.();}
export function emitVisual(s          ,event                  )      {
  try{runtimes.get(s)?.visualEvent?.(event);}catch{/* Presentation observers cannot affect combat. */}
  emitVisualBoundary(s,event);
}
export function emitVisualBoundary(s          ,event                        )      {
  try{runtimes.get(s)?.visualFrame?.(event,s);}catch{/* A failed presentation observer leaves rules and RNG alone. */}
}
export function withVisualCause(s          ,source                   ,resolve         )     {
  emitVisualBoundary(s,{kind:'causeOpened',source});
  try{resolve();}
  finally{emitVisualBoundary(s,{kind:'causeClosed'});}
}
export function random(s           )         {
  const source=runtimes.get(s)?.random;if(source)return source();
  // Reproducible simulation PRNG, to be replaced before online deployment.
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}

export function log(s          ,player         ,message       )     {
  s.history.push({turn:s.turn,player,message});if(s.history.length>60)s.history.shift();
}
