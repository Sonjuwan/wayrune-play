// Each frontier lists the live roads in left-to-right order. Only neighbors can
// merge, and roads with a recent common ancestor must stay separate.
import {assignOpponents} from './stage-map.mjs'

const pick=(values,rng)=>values[Math.floor(rng()*values.length)]

function topology(rng){
 const rows=[],ancestry=new Map()
 function add(row,parents){
  const depth=rows.length+1, lane=row.length
  const node={id:depth+'-'+(lane+1),depth,lane,next:[]}
  const ancestors=new Set([node])
  for(const parent of parents){
   parent.next.push(node.id)
   for(const origin of ancestry.get(parent))ancestors.add(origin)
  }
  ancestry.set(node,ancestors)
  row.push(node)
 }
 const first=[]
 add(first,[])
 rows.push(first)
 const opening=[]
 for(let i=0;i<3;i++)add(opening,first)
 rows.push(opening)
 const firstMerge=pick([8,9,10],rng)
 for(let depth=3;depth<=16;depth++){
  const previous=rows.at(-1),width=previous.length
  const merges=[]
  if(depth>=firstMerge&&width>3){
   for(let i=0;i<width-1;i++){
    const left=ancestry.get(previous[i]),right=ancestry.get(previous[i+1])
    const siblings=[...left].some(n=>depth-n.depth<5&&right.has(n))
    if(!siblings)merges.push(i)
   }
  }
  const shouldJoin=depth>=14||rng()<.72
  const merge=merges.length&&shouldJoin?pick(merges,rng):-1
  const options=previous.map((_,i)=>i).filter(i=>merge<0||(i!==merge&&i!==merge+1))
  const canSplit=depth<=13&&width-Number(merge>=0)<6
  const split=canSplit&&options.length&&(width<=4||rng()<.78)?pick(options,rng):-1
  const row=[]
  for(let i=0;i<width;i++){
   if(i===merge){add(row,[previous[i],previous[++i]]);continue}
   add(row,[previous[i]])
   if(i===split)add(row,[previous[i]])
  }
  rows.push(row)
 }
 const boss=[]
 add(boss,rows.at(-1))
 rows.push(boss)
 // Positions remain at their original width when a road skips a place.
 for(const row of rows)for(const n of row)n.position=row.length===1?.5:n.lane/(row.length-1)
 return rows
}

function shorten(rows,rng){
 const nodes=rows.flat(),parents=new Map(nodes.map(n=>[n.id,[]]))
 for(const n of nodes)for(const id of n.next)parents.get(id).push(n)
 for(const [lo,hi] of [[3,5],[8,10],[12,15]]){
  const depth=lo+Math.floor(rng()*(hi-lo+1))
  const row=rows[depth-1]
  const plain=row.filter(n=>parents.get(n.id).length===1&&n.next.length===1&&parents.get(n.id)[0].next.length===1)
  const selected=plain.filter(()=>rng()<.48)
  if(!selected.length&&plain.length)selected.push(pick(plain,rng))
  for(const n of selected){
   const parent=parents.get(n.id)[0],to=n.next[0]
   parent.next=[to]
   parent.bend={lane:n.position,rank:depth-1}
   row.splice(row.indexOf(n),1)
  }
 }
}

// A room counts as exclusive until there is a room reachable from both exits.
// Distances use actual visits, so a shortcut is one move.
export function forkDistances(nodes){
 const distances=new Map(),forks=[]
 for(const node of [...nodes].reverse()){
  const from=new Map([[node.id,0]])
  const exits=node.next.map(id=>distances.get(id))
  for(const branch of exits)for(const [id,d] of branch){
   from.set(id,Math.min(from.get(id)??Infinity,1+d))
  }
  distances.set(node.id,from)
  if(exits.length<2)continue
  let exclusive=Infinity
  for(let i=0;i<exits.length;i++)for(const other of exits.slice(i+1)){
   for(const [id,d] of exits[i])if(other.has(id)){
    exclusive=Math.min(exclusive,d,other.get(id))
   }
  }
  forks.push({id:node.id,depth:node.depth,exclusive})
 }
 return forks
}

// For edge trials we only need to know if the minimum is breached. Reuse a
// small reachability bitset instead of rebuilding distance maps for every edge.
function spacingCheck(nodes){
 const index=new Map(nodes.map((n,i)=>[n.id,i]))
 const stride=Math.ceil(nodes.length/32)
 const descendants=new Uint32Array(nodes.length*stride)
 function overlaps(near,other,steps){
  if(descendants[other*stride+(near>>>5)]&(1<<(near%32)))return true
  if(steps===1)return false
  return nodes[near].next.some(id=>overlaps(index.get(id),other,steps-1))
 }
 return ()=>{
  descendants.fill(0)
  for(let i=nodes.length-1;i>=0;i--){
   const exits=nodes[i].next.map(id=>index.get(id))
   const offset=i*stride
   descendants[offset+(i>>>5)]|=1<<(i%32)
   for(const child of exits)for(let word=0;word<stride;word++){
    descendants[offset+word]|=descendants[child*stride+word]
   }
   const limit=i===0?4:3
   for(let a=0;a<exits.length;a++)for(let b=a+1;b<exits.length;b++){
    if(overlaps(exits[a],exits[b],limit)||overlaps(exits[b],exits[a],limit))return false
   }
  }
  return true
 }
}

function connectRoads(rows,rng,spaced){
 // Offer a transfer to an adjacent road while its original route continues.
 // Never cross another edge or join two roads which immediately lead back together.
 const trials=[]
 for(let i=3;i<=11;i++){
  const row=rows[i-1],next=rows[i]
  const edges=row.flatMap(n=>n.next.map(id=>[n,next.find(c=>c.id===id)]))
  // A shortcut passes through an empty slot in this or the next row.
  // Keep transfers away from the bends so their drawn lines cannot cross.
  if(edges.some(([,dest])=>!dest)||row.some(n=>n.bend)||rows[i-2].some(n=>n.bend))continue
  for(const n of row){
   if(n.next.length!==1)continue
   const at=next.findIndex(c=>c.id===n.next[0])
   for(const j of [at-1,at+1]){
    const dest=next[j]
    if(dest)trials.push({n,dest,row,next})
   }
  }
 }
 for(let i=trials.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1))
  ;[trials[i],trials[j]]=[trials[j],trials[i]]
 }
 for(const {n,dest,row,next} of trials){
  if(n.next.length!==1||n.next.includes(dest.id))continue
  const crossed=row.some(p=>p.next.some(id=>{
   const target=next.find(c=>c.id===id)
   return target&&(p.position-n.position)*(target.position-dest.position)<0
  }))
  if(crossed)continue
  n.next.push(dest.id)
  if(!spaced())n.next.pop()
 }
}

// Cover all routes with one reverse pass, including joins. Re-rolling the
// room contents does not alter the topology, boss or route lengths.
function ranges(rows){
 const totals=new Map()
 for(const n of rows.flat().reverse()){
  const next=n.next.map(id=>totals.get(id))
  const fight=Number(['first','combat','elite','boss'].includes(n.kind))
  totals.set(n.id,{
   low:fight+(next.length?Math.min(...next.map(s=>s.low)):0),
   high:fight+(next.length?Math.max(...next.map(s=>s.high)):0),
   short:1+(next.length?Math.min(...next.map(s=>s.short)):0),
   long:1+(next.length?Math.max(...next.map(s=>s.long)):0),
   choices:Number(next.length>1)+(next.length?Math.min(...next.map(s=>s.choices)):0),
   avoidsShop:n.kind!=='shop'&&(!next.length||next.some(s=>s.avoidsShop)),
  })
 }
 return totals.get(rows[0][0].id)
}
export function openingRoads(nodes){
 const origins=new Map(nodes.map(n=>[n.id,0]))
 nodes[0].next.forEach((id,i)=>origins.set(id,1<<i))
 for(const n of nodes.slice(1)){
  for(const id of n.next)origins.set(id,origins.get(id)|origins.get(n.id))
 }
 return origins
}
function placeRooms(rows,origins,rng){
 const early=rows.slice(3,7).flat().filter(n=>[1,2,4].includes(origins.get(n.id)))
 const firstShop=pick(early,rng)
 const earlyElites=early.filter(n=>n.depth>=5&&origins.get(n.id)!==origins.get(firstShop.id))
 if(!earlyElites.length)return null
 const firstElite=pick(earlyElites,rng)
 const lateShop=pick(rows.slice(9,14).flat(),rng)
 const lateElite=pick(rows.slice(10,15).flat().filter(n=>n!==lateShop),rng)
 for(const row of rows)for(const n of row){
  delete n.foe
  if(n.depth===1)n.kind='first'
  else if(n.depth===17)n.kind='boss'
  else if(n===firstShop||n===lateShop)n.kind='shop'
  else if(n===firstElite||n===lateElite)n.kind='elite'
  else if(rng()<.57)n.kind='combat'
  else n.kind=rng()<.5?'camp':'supply'
 }
 const s=ranges(rows)
 if(s.low<7||s.high>12||s.high-s.low<3||!s.avoidsShop)return null
 return assignOpponents(rows,rng)
}
export function branchingStage(seed,random){
 const rng=random((Math.imul(seed^(seed>>>16),0x85ebca6b)^143)>>>0)
 for(let layout=0;layout<160;layout++){
  const rows=topology(rng)
  shorten(rows,rng)
  const lengths=ranges(rows)
  if(lengths.short>15||lengths.long!==17)continue
  const spaced=spacingCheck(rows.flat())
  if(!spaced())continue
  connectRoads(rows,rng,spaced)
  if(ranges(rows).choices<3)continue
  const origins=openingRoads(rows.flat())
  for(let i=0;i<40;i++){
   const nodes=placeRooms(rows,origins,rng)
   if(nodes)return nodes
  }
 }
 // A proven layout and content stream keeps a rare exhausted search playable.
 if(seed!==1)return branchingStage(1,random)
 throw Error('Reference stage failed')
}
