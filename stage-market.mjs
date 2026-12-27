import {releasePolicy as limits} from './release-policy.mjs'
// D205. Offer selection and pricing are supplied by the market policy.
// Never accept an amount or an item ID from a button as the purchase price.
import {book} from './item-book.mjs'
import {storeItem,offer} from './stage-item-state.mjs'

export const marketPolicy=limits.market
const relics=Object.keys(book).filter(id=>id.startsWith('R'))
const potions=Object.keys(book).filter(id=>id.startsWith('P'))

// Rebuild the same five offers from the room. The first relic bought here
// marks the end of the pre-visit history, including relics later replaced.
// Potion selection runs independently, even when replaying an older visit.
export function marketOffers(r,room,visit=r.trail.length){
 if(r.marketEdition!==1||!r.items||room?.type!=='shop')return []
 const past=r.items.past,first=r.purchases?.find(x=>x?.visit===visit&&typeof x.id==='string'&&x.id.startsWith('R'))
 const taken=first?past.slice(0,past.indexOf(first.id)):past
 const p=marketPolicy
 return [
  ...offer(relics,taken,[],r.seed^0x51b7a239,room.rank).slice(0,p.relics).map(id=>({id,price:p.relicPrice})),
  ...offer(potions,[],[],r.seed^0x7ad3c812,room.rank).slice(0,p.potions).map(id=>({id,price:p.potionPrice}))
 ]
}

export function itemQuote(r,offers,index){
 const line=offers[index]
 if(r.page!=='shop'||!r.shop||!r.items||!Number.isInteger(index)||!line)throw Error('판매 목록을 다시 확인하세요.')
 const {id,price}=line
 if(!Object.hasOwn(book,id)||!Number.isSafeInteger(price)||price<=0)throw Error('상품 정보를 확인하세요.')
 const relic=id.startsWith('R'),slots=relic?r.items.stage.slots:r.items.vials
 const sold=r.purchases?.some(x=>x.visit===r.trail.length&&x.index===index)??false
 const unavailable=relic&&r.items.past.includes(id)
 const left=r.gold-price
 const reason=sold?'판매 완료':unavailable?'장착 이력 있음':left<0?(-left)+'골드 부족':''
 return {id,price,slots,relic,sold,reason,left,free:slots.indexOf(null)}
}

export function buyItem(r,offers,index,slot){
 const {id,price,slots,left,reason}=itemQuote(r,offers,index)
 if(reason)throw Error(reason)
 const replaced=slots[slot]?.id??slots[slot]
 // The shared inventory validates the destination before charging anything.
 storeItem(r,id,slot)
 r.gold=left
 const receipt={visit:r.trail.length,index,id,slot,replaced,spent:price}
 r.purchases??=[]
 r.purchases.push(receipt)
 return receipt
}

// The caller rebuilds offers from the run rather than trusting a saved price.
export function validReceipts(r,rooms,offersAt){
 if(r.purchases===undefined)return true
 if(!Array.isArray(r.items?.past)||!Array.isArray(r.purchases)||!offersAt)return false
 if(offersAt===marketOffers&&(r.marketEdition!==1||!r.purchases.length||r.purchases.length>2*(marketPolicy.relics+marketPolicy.potions)))return false
 let last=0,offers,previousRelic=-1,previousVisit=0
 const sold=new Set()
 for(const x of r.purchases){
  if(!x||!Number.isInteger(x.visit)||x.visit<1||x.visit<last||x.visit>r.trail.length||
     !Number.isInteger(x.index)||!Number.isInteger(x.slot)||x.slot<0||x.slot>=3)return false
  const room=rooms.get(r.trail[x.visit-1])
  if(room?.type!=='shop')return false
  if(last!==x.visit){
   last=x.visit
   offers=offersAt(r,room,last)
   sold.clear()
  }
  const expected=offers?.[x.index]
  if(!expected||sold.has(x.index)||x.id!==expected.id||x.spent!==expected.price)return false
  sold.add(x.index)
  if(x.replaced!==null&&(!Object.hasOwn(book,x.replaced)||book[x.replaced].type!==book[x.id].type))return false
  if(x.id.startsWith('R')){
   const pos=r.items.past.indexOf(x.id)
   if(pos<=previousRelic||previousVisit===last&&pos!==previousRelic+1)return false
   previousRelic=pos
   previousVisit=last
  }
 }
 return true
}
