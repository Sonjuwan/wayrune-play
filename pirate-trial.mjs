                                                                                          

export const pirateTrialId = (name        ) => `pirate_trial_${name}`;
const delayedMinions = new Set(['boarding_crew', 'armored_boarders', 'advance_boarder', 'ironclad_captain'].map(pirateTrialId));
export const isDelayedPirateMinion = (card      ) => card.kind==='minion'&&(card.pirateDelay===undefined?delayedMinions.has(card.id):card.pirateDelay>0);

                                    
                  
               
                          
                     
                        
                    
                       
                                                  
 

export function pirateTrialSchedule(id        , card      )                                                         {
  if((card?.kind==='minion'||card?.kind==='spell')&&card.pirateDelay!==undefined)return card.pirateDelay?{turns:card.pirateDelay,timing:'start'}:undefined;
  if (id === pirateTrialId('broadside')) return { turns: 2, timing: 'end' };
  if (id === pirateTrialId('sea_supplies') || id === pirateTrialId('heavy_transport')) return { turns: 2, timing: 'start' };
  if (delayedMinions.has(id) || ['muster', 'deck_cannon', 'musket_volley', 'towing_harpoon', 'eat_tangerine'].some(name => id === pirateTrialId(name))) {
    return { turns: 1, timing: 'start' };
  }
}

export function pirateLootEffect(id        )                       {
  switch (id) {
    case 'pirate_trial_twin_pistols': return [{ kind: 'draw', amount: 1 }];
    case 'pirate_trial_deck_pistol': return [{ kind: 'damage', target: 'enemyHero', amount: 2 }];
    case 'pirate_trial_loot_striker': return [{ kind: 'damage', target: 'enemyHero', amount: 3 }];
    case 'pirate_trial_ironclad_captain': return [{kind:'buff',target:'otherFriendlyMinions',tribe:'pirate',attack:1,health:0}];
    case 'pirate_trial_ironclad_assault': return [];
  }
}

const lethalOwner = new WeakMap                 ();
export function markPirateTrialDeath(state           , minion        , owner          )       {
  if (state.catalog.pirate_trial_hidden_reinforcements) lethalOwner.set(minion,owner);
}
export const pirateTrialDeathOwner = (minion        ) => lethalOwner.get(minion);

                                                                                    
export function boardReservations(state          ,owner         )                   {
  return (state.pirateReservations??[]).filter(r=>r.owner===owner).flatMap(r=>
    (r.slots??[]).map(({id,slot,cardId})=>({id,slot,cardId,turns:Math.max(0,Math.ceil((r.turn-state.turn)/2))})))
    .sort((a,b)=>a.slot-b.slot);
}
export function boardSize(state          ,owner         )       {
  return state.players[owner].board.length+boardReservations(state,owner).length;
}
export function boardIndexForSlot(state          ,owner         ,slot       )       {
  return slot-boardReservations(state,owner).filter(r=>r.slot<slot).length;
}
export function boardSlotForIndex(state          ,owner         ,index       )       {
  let slot=index;
  for(const reservation of boardReservations(state,owner))if(reservation.slot<=slot)slot++;
  return slot;
}
function shiftReservations(state          ,owner         ,slot       ,amount       )     {
  for(const r of state.pirateReservations??[])if(r.owner===owner)
    for(const marker of r.slots??[])if(marker.slot>=slot)marker.slot+=amount;
}
export function insertBoardMinion(state          ,owner         ,slot       ,minion       )     {
  const index=boardIndexForSlot(state,owner,slot);
  shiftReservations(state,owner,slot,1);
  state.players[owner].board.splice(index,0,minion);
}
export function removeBoardMinions(state          ,owner         ,keep                         )     {
  const board=state.players[owner].board;
  const removed=board.flatMap((minion,index)=>keep(minion)?[]:[index]);
  for(const index of removed.reverse()){
    const slot=boardSlotForIndex(state,owner,index);
    board.splice(index,1);
    shiftReservations(state,owner,slot+1,-1);
  }
}
export function addBoardReservation(state          ,reservation                  ,slot       ,id       ,cardId       )     {
  shiftReservations(state,reservation.owner,slot,1);
  (reservation.slots??=[]).push({slot,id,cardId});
}
export function freeBoardReservation(state          ,reservation                  )                 {
  const marker=reservation.slots?.shift();
  if(marker)shiftReservations(state,reservation.owner,marker.slot+1,-1);
  return marker?.slot;
}
export const isPirateMuster=(cardId       )=>cardId===pirateTrialId('muster');

export const isPirateRangedWeapon=(id        )=>id===pirateTrialId('twin_pistols')||id===pirateTrialId('deck_pistol');

export function publicBoardSize(player                                                                         )       {
  return player.board.length+(player.boardReservations?.length??0);
}
export function publicBoardIndex(player                                                 ,slot       )       {
  return slot-(player.boardReservations?.filter(marker=>marker.slot<slot).length??0);
}
export function publicBoardSlots({board,boardReservations}                                                                          )                            {
  const entries                            =[...board];
  for(const marker of boardReservations??[])entries.splice(marker.slot,0,marker);
  return entries;
}
