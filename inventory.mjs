// D183–184. Neither inventory borrows slots from the other.
export const potionCapacity=3
export const relicCapacity=3
function checkedSlots(items,capacity,label){
 if(!Array.isArray(items)||items.length>capacity)throw new RangeError(`${label} 보유 한도는 ${capacity}개입니다.`)
 return Array.from({length:capacity},(_,i)=>items[i]??null)
}
export const potionSlots=(items=[])=>checkedSlots(items,potionCapacity,'포션')
export const relicSlots=(items=[])=>checkedSlots(items,relicCapacity,'유물')
