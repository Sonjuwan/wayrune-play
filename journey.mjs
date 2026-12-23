import {byId,cards,random} from './offers.mjs'
import {regionChart,topologyKey} from './route-map.mjs'
export {regionChart}
import {enemies} from './data.mjs'

export const economy={start:35,supply:16,remove:30,prices:[30,45,60],victory:{일반:20,정예:34,보스:40}}
const combat=id=>enemies.find(e=>e.id===id)
const number=n=>String(n).padStart(2,'0')
const regionOf=step=>Math.ceil(step/4)

// Three region charts share the same battle schedule. The fork positions and
// bridges are rolled independently of combat and card-reward random streams.
function classicChart(seed,region){
 const base=(region-1)*4,rand=random((seed^Math.imul(region,0x9e3779b1))>>>0)
 const battle=(i,elite=false)=>({id:number(base+i)+(elite?'E':''),type:'battle'})
 const supply=i=>({id:'supply-'+(base+i),type:'supply'})
 const earlyMarket=region!==1&&(region+(seed>>>0))%2===0
 const shop={id:'shop-'+(base+(earlyMarket?2:3)),type:'shop'}
 const first=battle(1),early=supply(2),reserve=supply(3),third=battle(3),boss=battle(4)
 const [trade,field]=rand()<.5?[battle(2),battle(2,true)]:[battle(2,true),battle(2)]
 const left=rand()<.5?0:1,right=1-left
 // Taking the early supply fork commits to the field road. Only the trade
 // road connects to the merchant. Its other exit rejoins the supply road.
 const rows=earlyMarket?[[first],[early,shop],[field,trade],[reserve],[third],[boss]]:
  [[first],[early],[field,trade],[reserve,shop],[third],[boss]]
 const lane=new Map([[first,.5],[early,left],[field,left],[trade,right],[reserve,left],[shop,right],[third,.5],[boss,.5]])
 const exits=new Map([[first,earlyMarket?[early,shop]:[early,trade]],[early,[field]],
  [field,[reserve]],[trade,earlyMarket?[third]:[reserve,shop]],
  [reserve,[third]],[shop,earlyMarket?[trade,field]:[third]],[third,[boss]],[boss,[]]])
 rows.forEach((row,rank)=>row.forEach(node=>{
  node.rank=rank;node.lane=lane.get(node);node.next=exits.get(node).map(n=>n.id)
 }))
 return rows.flat()
}
const chartIn=(r,region)=>region<r.mapFrom?classicChart(r.seed,region):regionChart(r.seed,region)
export const chartFor=r=>chartIn(r,regionOf(r.step))
export function newAdventureSeed(seed,previous){
 if(!previous)return seed
 const last=topologyKey(chartIn(previous,1))
 while(topologyKey(regionChart(seed,1))===last)seed=(seed+0x9e3779b9)>>>0
 return seed
}
export function reachable(r,chart=chartFor(r)){
 if(r.page!=='map')return []
 const last=chart.find(n=>n.id===r.trail.at(-1))
 if(r.retry)return [last?.id??r.id]
 if(last)return last.next
 // A v0.19 save already at its next encounter can start at that encounter.
 return chart.filter(n=>n.type==='battle'&&parseInt(n.id)===r.step).map(n=>n.id)
}
export function restoreJourney(r){
 if(!Object.hasOwn(r,'gold')){
  r.gold=economy.start+r.log.reduce((sum,x)=>sum+(x.winner===0?(economy.victory[combat(x.id)?.type]??0):0),0)
 }
 if(!Object.hasOwn(r,'trail')){
  r.trail=r.id&&(['battle','loot','camp','won','lost'].includes(r.page)||r.retry)?[r.id]:[]
 }
 if(!Object.hasOwn(r,'mapFrom')){
  const region=regionOf(r.step)
  const atEntrance=r.page==='map'&&!r.retry&&(r.step-1)%4===0&&!r.trail.some(id=>classicChart(r.seed,region).some(n=>n.id===id))
  r.mapFrom=region+Number(!atEntrance)
 }
 return r
}
export function visitStop(r,id){
 const chart=chartFor(r),node=chart.find(n=>n.id===id)
 if(!node||node.type==='battle'||!reachable(r,chart).includes(id))throw Error('이어진 길을 선택하세요.')
 if(node.type==='shop'){
  const rand=random((r.seed^Math.imul(parseInt(id.split('-')[1]),0x85ebca6b))>>>0)
  const stock=economy.prices.map((_,i)=>{
   const pool=cards.filter(c=>c.tier===i+1&&(c.hero===r.hero||i!==0&&c.hero==='neutral'))
   return pool[Math.floor(rand()*pool.length)].id
  })
  r.shop={stock,sold:[],removed:false};r.page='shop'
 }else r.gold+=economy.supply
 r.trail.push(id)
}
export function buyCard(r,id){
 if(r.page!=='shop')throw Error('상점에서 구입할 수 있어요.')
 const index=r.shop.stock.indexOf(id),price=economy.prices[index]
 if(index<0||r.shop.sold.includes(id))throw Error('구입할 수 없는 카드예요.')
 if(r.gold<price||r.deck.length>=36)throw Error('골드 또는 덱 빈자리를 확인하세요.')
 r.gold-=price;r.deck.push(id);r.shop.sold.push(id)
}
export function removeAtShop(r,index){
 if(r.page!=='shop'||r.shop.removed||r.gold<economy.remove||r.deck.length<=12||
    !Number.isInteger(index)||index<0||index>=r.deck.length)throw Error('이 카드를 제거할 수 없어요.')
 r.gold-=economy.remove;r.deck.splice(index,1);r.shop.removed=true
}
export function leaveShop(r){
 if(r.page!=='shop')return
 delete r.shop;r.page='map'
}
export function validJourney(r){
 if(!Number.isSafeInteger(r.gold)||r.gold<0||!Array.isArray(r.trail)||r.trail.length>21)return false
 if(!Number.isInteger(r.step)||r.step<1||r.step>12)return false
 if(!Number.isInteger(r.mapFrom)||r.mapFrom<1||r.mapFrom>4)return false
 const atlas=[1,2,3].flatMap(i=>chartIn(r,i)),ids=new Set(r.trail)
 if(ids.size!==r.trail.length||r.trail.some(id=>!atlas.some(n=>n.id===id)))return false
 for(let i=1;i<r.trail.length;i++){
  const previous=atlas.find(n=>n.id===r.trail[i-1]),next=r.trail[i]
  if(!previous.next.includes(next)&&!(previous.type==='battle'&&Number(previous.id)%4===0&&number(Number(previous.id)+1)===next))return false
 }
 if(r.page!=='shop')return r.shop==null
 const s=r.shop,last=chartFor(r).find(n=>n.id===r.trail.at(-1))
 return last?.type==='shop'&&last.id==='shop-'+r.step&&s&&Array.isArray(s.stock)&&s.stock.length===3&&
  s.stock.every((id,i)=>byId.get(id)?.tier===i+1&&[r.hero,'neutral'].includes(byId.get(id).hero))&&
  Array.isArray(s.sold)&&new Set(s.sold).size===s.sold.length&&s.sold.every(id=>s.stock.includes(id))&&typeof s.removed==='boolean'
}
