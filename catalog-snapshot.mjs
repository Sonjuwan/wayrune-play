                                        
import {HERO_TOKENS} from './hero-powers.mjs';

// Shared, deeply immutable definitions. A match never reads a later balance
// edit. Only dynamic state is cloned for each authoritative transaction.
const snapshots=new WeakSet         ();
const battleSnapshots=new WeakSet         ();
const battleByFrozen=new WeakMap                 ();
function freezeDeep(value        ,seen=new WeakSet        ())     {
  if(value&&typeof value==='object'&&!seen.has(value)){
    seen.add(value);for(const child of Object.values(value))freezeDeep(child,seen);
    Object.freeze(value);
  }
}
export function snapshotCatalog(catalog        )        {
  if(snapshots.has(catalog))return catalog;
  const snapshot=structuredClone(catalog);
  freezeDeep(snapshot);snapshots.add(snapshot);return snapshot;
}
// Use the same runtime definitions in fresh games, restored games and AI
// simulations. Only managed immutable inputs may reuse the cached version.
export function snapshotBattleCatalog(catalog        )        {
  if(battleSnapshots.has(catalog))return catalog;
  const immutable=snapshots.has(catalog);
  if(immutable){const cached=battleByFrozen.get(catalog);if(cached)return cached;}
  const battle=snapshotCatalog({...Object.fromEntries(HERO_TOKENS.map(card=>[card.id,card])),...catalog});
  battleSnapshots.add(battle);
  if(immutable)battleByFrozen.set(catalog,battle);
  return battle;
}
