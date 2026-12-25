// D186. Store only equipment and the once-per-stage decision. Recompute progress
// from completed battles so reloads, non-combat stops and revisits never add wins.
import {relicSlots} from './inventory.mjs'

export const newRelicStage=()=>({slots:relicSlots(),spent:false})
export function stageBattles(log,enemies){
 const types=new Map(enemies.map(e=>[e.id,e.type]))
 return log.map(({id,winner})=>({type:types.get(id),winner}))
}
export function relicProgress(stage,battles){
 if(!Array.isArray(battles)||!stage||typeof stage.spent!=='boolean')throw new Error('유물 기록 오류')
 let first=0,elite=-1,finished=false
 for(const [index,fight] of battles.entries()){
  if(!fight||!['일반','정예','보스'].includes(fight.type)||![0,1,null].includes(fight.winner))throw new Error('전투 기록 오류')
  if(fight.type==='보스')finished=true
  if(finished)continue
  if(fight.winner!==0)first=index+1
  else if(fight.type==='정예')elite=index
 }
 const slots=relicSlots(stage.slots),seen=new Set()
 if(!Array.isArray(stage.slots)||stage.slots.length!==slots.length)throw new Error('유물 칸 오류')
 let evolved=false
 return slots.map(item=>{
  if(item===null)return null
  const {id,after,level}=item
  if(typeof id!=='string'||!id.trim()||seen.has(id)||!Number.isSafeInteger(after)||after<0||after>battles.length||![1,2].includes(level))throw new Error('장착 기록 오류')
  seen.add(id)
  if(level===2){
   if(!stage.spent||evolved)throw new Error('진화 기록 오류')
   evolved=true
  }
  const start=Math.max(first,after)
  const wins=finished?0:battles.length-start
  const eliteWin=!finished&&elite>=start
  return {id,level,wins,eliteWin,spent:stage.spent,ready:!stage.spent&&!finished&&level===1&&wins>=3&&eliteWin}
 })
}
function checkedSlot(stage,battles,index){
 const rows=relicProgress(stage,battles)
 if(!Number.isInteger(index)||index<0||index>=rows.length)throw new RangeError('유물 칸을 확인하세요.')
 if(battles.some(f=>f.type==='보스'))throw new Error('보스전 전까지만 선택할 수 있습니다.')
 return rows
}
// id identifies an individual item. Offer generation and duplicate-type rules
// belong to the reward system. Declining an offer leaves this state untouched.
export function equipRelic(stage,battles,index,id){
 const rows=checkedSlot(stage,battles,index)
 if(rows[index]&&rows.includes(null))throw new Error('빈 유물 칸을 선택하세요.')
 if(typeof id!=='string'||!id.trim()||rows.some(r=>r?.id===id))throw new Error('새 유물을 확인하세요.')
 const slots=stage.slots.slice()
 slots[index]={id,after:battles.length,level:1}
 return {...stage,slots}
}
export function evolveRelic(stage,battles,index){
 const rows=checkedSlot(stage,battles,index)
 if(!rows[index]?.ready)throw new Error('진화 조건을 충족한 기본 유물을 선택하세요.')
 const slots=stage.slots.slice()
 slots[index]={...slots[index],level:2}
 return {slots,spent:true}
}
