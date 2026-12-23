                                                         

export function deployedTypes(deployments                                ,catalog        ,sourceId       ,filter                                 ={})         {
  const ids=new Set        ();
  for(const entry of deployments??[]){
    if(entry.cardId===sourceId||filter.deceased&&!entry.died)continue;
    const card=catalog[entry.cardId];
    if(card?.kind!=='minion'||card.cost<6||filter.tribe&&card.tribe!==filter.tribe)continue;
    ids.add(card.id);
  }
  return [...ids];
}
