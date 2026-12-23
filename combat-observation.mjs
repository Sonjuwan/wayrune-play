                                                                     

                                                                  
                                                                           
                        
                                                      
                                                                                    
                                                                                          
                                                                                                                        
                                                                                 
                                                                                         
                                                                                                          

                                                                                     
const observations=new WeakMap                       ();
export function setCombatObserver(s          ,emit                          ){
  observations.set(s,{emit,mortal:new WeakMap()});
}
export function observingCombat(s          ){return observations.has(s);}
export function emitCombat(s          ,event            ){
  try{observations.get(s)?.emit(event);}catch{/* Observers cannot change resolution. */}
}
export function markMortal(s          ,minion       ,cause            ){
  const mortal=observations.get(s)?.mortal;if(mortal&&!mortal.has(minion))mortal.set(minion,cause);
}
export function clearMortal(s          ,minion       ){observations.get(s)?.mortal.delete(minion);}
export function observedDeath(s          ,minion       ,side         ){
  const cause=observations.get(s)?.mortal.get(minion);
  if(cause)emitCombat(s,{kind:'death',side,...cause});
}
export function observeDamage(s          ,cause                      ,side         ,target                ,amount       ){
  if(!cause||amount<=0)return;
  const ownTurn=s.activePlayer===cause.owner?Math.floor((s.turn+(s.firstPlayer===cause.owner?1:0))/2):0;
  emitCombat(s,{kind:'damage',owner:cause.owner,source:cause.source,target,side,amount,ownTurn});
}
export function observedSummon(s          ,owner         ,minion       ){
  const card=s.catalog[minion.cardId];
  if(card?.kind==='minion')emitCombat(s,{kind:'summon',owner,card,shield:minion.keywords?.includes('divineShield')??false});
}
