// Roll a layered, forward-only graph. Empty passages become roads straight
// to another encounter, preserving their geometry without adding empty rooms.
import {random} from './base-offers.mjs'
const number=n=>String(n).padStart(2,'0')
function shuffled(list,rand){
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
function joinRows(left,right,rand){
 const m=left.length,n=right.length,size=Math.max(m,n),edges=[]
 if(size===1){left[0].next.push(right[0].id);return}
 for(let i=0;i<size;i++)edges.push([Math.round(i*(m-1)/(size-1)),Math.round(i*(n-1)/(size-1))])
 const extra=[]
 for(let a=0;a<m;a++)for(let b=0;b<n;b++){
  if(!edges.some(([x,y])=>a===x&&b===y))extra.push([a,b])
 }
 for(const [a,b] of shuffled(extra,rand)){
  if(rand()<.73&&!edges.some(([x,y])=>(a-x)*(b-y)<0))edges.push([a,b])
 }
 for(const [a,b] of edges)left[a].next.push(right[b].id)
}
function candidate(base,rand){
 const battle=(offset,elite=false)=>{
  const encounter=number(base+offset)+(elite?'E':'')
  return {id:encounter,encounter,type:'battle'}
 }
 const tier=(offset)=>{
  const width=rand()<.5?2:3
  const row=Array.from({length:width},(_,i)=>battle(offset,offset===2&&(i===1||i===2&&rand()<.5)))
  const used=new Set()
  for(const n of row){
   if(used.has(n.id))n.id+='~'+used.size
   used.add(n.id)
  }
  return shuffled(row,rand)
 }
 const stops=[[],[],[]]
 const gaps=shuffled([0,1,2],rand)
 stops[gaps[0]].push('supply');stops[gaps[1]].push('supply')
 stops[Math.floor(rand()*3)].push('shop')
 const rows=[[battle(1)]]
 for(let i=0;i<3;i++){
  const step=base+i+2
  const band=stops[i].map(type=>({id:type+'-'+step,type}))
  band.push({id:'pass-'+step,type:'pass'})
  if(i===1&&rand()<.55)band.push({id:'cross-'+step,type:'pass'})
  rows.push(shuffled(band,rand),i===2?[battle(4)]:tier(i+2))
 }
 const all=rows.flat(),byId=new Map(all.map(n=>[n.id,n]))
 rows.forEach((row,rank)=>row.forEach((n,col)=>{
  n.rank=rank;n.lane=row.length===1?.5:col/(row.length-1);n.next=[]
 }))
 for(let i=1;i<rows.length;i++)joinRows(rows[i-1],rows[i],rand)
 const chart=all.filter(n=>n.type!=='pass')
 for(const n of chart){
  const exits=new Set()
  for(const id of n.next){
   const target=byId.get(id)
   if(target.type!=='pass'){exits.add(id);continue}
   for(const dest of target.next){
    if(exits.has(dest))continue
    exits.add(dest);(n.via??={})[dest]={lane:target.lane,rank:target.rank}
   }
  }
  n.next=[...exits]
 }
 return chart
}
// Qualify the graph by the decisions a player actually encounters. Two roads
// through copies of the same enemy only count separately if their room sequences differ.
function playable(chart){
 const byId=new Map(chart.map(n=>[n.id,n])),start=chart[0]
 const kind=n=>n.encounter??n.type
 if(new Set(start.next.map(id=>kind(byId.get(id)))).size<3)return false
 // A fork must not offer two copies of the same fight with identical exits.
 for(const n of chart){
  const choices=n.next.map(id=>byId.get(id)).map(c=>[kind(c),...c.next.slice().sort()].join('/'))
  if(new Set(choices).size!==choices.length)return false
 }
 const arrivals=new Map()
 for(const n of chart)for(const id of n.next)arrivals.set(id,1+(arrivals.get(id)??0))
 const junctions=chart.filter(n=>n.next.length&&arrivals.get(n.id)>1)
 if(junctions.length<2||!junctions.some(n=>n.next.length>1))return false
 if(chart.filter(n=>n.rank>0&&n.next.length>1).length<3)return false
 const profiles=new Set()
 let minChoices=Infinity
 function walk(n,choices,key){
  key+='|'+kind(n)
  if(!n.next.length){minChoices=Math.min(minChoices,choices);profiles.add(key);return}
  for(const id of n.next)walk(byId.get(id),choices+Number(n.next.length>1),key)
 }
 walk(start,0,'')
 return minChoices>=2&&profiles.size>=9&&[...profiles].some(p=>!p.includes('shop'))
}
const cache=new Map()
export function regionChart(seed,region){
 const key=(seed>>>0)+'/'+region
 if(cache.has(key))return cache.get(key)
 const base=(region-1)*4
 const rand=random((Math.imul(seed^seed>>>16,0x85ebca6b)^Math.imul(region,0x9e3779b1))>>>0)
 let chart
 for(let attempt=0;attempt<128;attempt++){
  chart=candidate(base,rand)
  if(playable(chart))break
  chart=null
 }
 // A fixed graph stream provides a tested, deterministic last resort.
 if(!chart)chart=candidate(base,random(2))
 if(cache.size>=12)cache.delete(cache.keys().next().value)
 cache.set(key,chart)
 return chart
}

// Ignore labels and lane positions so a mirrored first region still counts as
// the same route structure when starting two consecutive adventures.
export function topologyKey(chart){
 const incoming=new Map(chart.map(n=>[n.id,[]])),ahead=new Map(),behind=new Map()
 for(const n of chart)for(const id of n.next)incoming.get(id).push(n.id)
 const signature=(ids,parts)=>'('+ids.map(id=>parts.get(id)).sort().join('')+')'
 for(const n of chart.slice().reverse())ahead.set(n.id,signature(n.next,ahead))
 for(const n of chart)behind.set(n.id,signature(incoming.get(n.id),behind))
 return chart.map(n=>behind.get(n.id)+':'+ahead.get(n.id)).sort().join(',')
}
