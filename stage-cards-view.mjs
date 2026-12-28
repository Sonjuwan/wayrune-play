import {usesGrowth} from './run-edition.mjs'
import {byId,card,names} from './stage-game.mjs'
import {ids as artwork} from './base-art.mjs'
import {concepts,links} from './base-offers.mjs'
import {displayCardName,singleEffects,packEffects,payoffEffects} from './display.mjs'

const types={minion:'하수인',spell:'주문',weapon:'무기',secret:'비밀',coin:'동전'}
const escaped={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
export const html=value=>String(value).replace(/[&<>"']/g,ch=>escaped[ch])
const effect=c=>c.detailDescription||c.description||'기본 '+types[c.kind]
const tierByKey=new Map([...byId.values()].map(c=>[c.key,c.tier]))
export const tierForCard=key=>tierByKey.get(key)
export const tierMark=tier=>'<span class="wr-tier" data-tier="'+tier+'" aria-label="'+tier+'단계">T'+tier+'</span>'
export function cardNameplate(c){
 const tier=tierForCard(c.id),name=html(displayCardName(c))
 return tier===undefined?'<strong>'+name+'</strong>':'<strong class="wr-nameplate" data-tier="'+tier+'" data-wr-faction="'+html(c.class??'neutral')+'">'+name+'</strong>'
}
const cost=c=>'<span class="list-mana" aria-label="'+c.cost+'마나">'+c.cost+'</span>'

export function cardFacts(id){
 const c=card(id),meta=byId.get(id),parts=[c.cost+'마나',types[c.kind],meta.hero==='neutral'?'공용':names[meta.hero]]
 if(c.attack!=null)parts.push('공격력 '+c.attack,(c.health!=null?'생명력 '+c.health:'내구도 '+c.durability))
 return '<div class="card-facts"><span class="paint detail-art paint'+artwork[c.id]+'" aria-hidden="true"></span>'+
  '<div><p class="card-meta">'+tierMark(meta.tier)+' '+parts.join(' · ')+'</p><p class="card-effect">'+effectHtml(effect(c))+'</p></div></div>'
}

// Keys are the generator's actual supplier/payoff relations. Only display catalog text.
export const synergyNames={
 방어도:'방어도 활용', 신병:'신병 지원', 할인:'카드 비용 감소', 가속:'마나 가속', 저비용:'저비용 카드 활용',
 공격강화:'공격력 강화', 체력강화:'생명력 강화', 다수전개:'하수인 다수 전개', 아군피해:'아군 피해 활용',
 보호막:'천상의 보호막', 즉시공격:'즉시 공격', 주문할인:'주문 비용 감소', 피해주문:'피해 주문',
 과부하할인:'과부하 카드 할인', 죽음효과:'죽음의 메아리 활용', 대형하수인:'대형 하수인',
 하수인회복:'하수인 치유', 희생재료:'하수인 희생', 영웅회복:'영웅 치유', 고체력:'높은 생명력 활용',
 영웅공격:'영웅 공격', 보충:'손패 보충', 고공격:'높은 공격력 활용', 위치조정:'하수인 배치',
 적부상:'피해 입은 적 공략', 자해:'자해 활용', 고비용:'고비용 카드 활용', 소형하수인:'소형 하수인',
 추가수정:'추가 마나 수정', 돌진대상:'돌진 부여', 광역피해:'광역 피해', 해적하수인:'해적 하수인',
 대형용:'대형 용족', 연계:'연계 카드 활용', 강화주문:'강화 주문', 소형야수:'소형 야수',
 중형주문:'중간 비용 주문', 큰주문:'고비용 주문', 막타:'마무리 피해',
}
function conceptName(type,concept){
 if(type!=='concept'||!Object.hasOwn(concepts,concept))return '혼합 묶음'
 if(concept==='untargetableBySpells')return '주문·능력 지정 불가'
 if(concept==='spellResponse')return concepts[concept]
 return concepts[concept]+' 하수인'
}

function growthPackName(ids){
 if(ids.length===1)return singleEffects[ids[0]]??html(displayCardName(card(ids[0])))
 // The save stores only IDs. Find a topic shared by the whole pack, in
 // either direction, including two separate copies of the same supplier.
 const group=ids.map(id=>byId.get(id))
 for(const [i,one] of group.entries()){
  const others=group.filter((_,j)=>j!==i)
  // A double is always the supplier. A reverse link may still exist.
  const doubled=others.length===2&&others[0]===others[1]
  for(const give of doubled?[false]:[true,false]){
   const pairs=others.map(other=>give?links(one,other):links(other,one))
   const tag=pairs[0].find(t=>pairs.every(tags=>tags.includes(t)))
   if(!tag)continue
   const effects=(give?others:[one]).map(c=>payoffEffects[tag]?.[c.id])
   if(effects[0]&&effects.every(effect=>effect===effects[0]))return effects[0]
   return packEffects[tag]??synergyNames[tag]??html(tag)+(tag.includes(' ')?'':' 연계')
  }
 }
 return '카드 묶음'
}

export function rewardPackName(run,index){
 if(usesGrowth(run.rulesEdition))return growthPackName(run.offer[index])
 const detail=run.rewardDetail,slot=detail?.slots?.[index]
 if(slot?.kind==='none')return conceptName(slot.type,slot.concept)
 // Before independent slots, C was the mixed pack and B started with its linked pair.
 if(!slot&&index===2)return conceptName(detail?.type,detail?.concept)
 const group=run.offer[index].map(id=>byId.get(id))
 const [a,b]=group
 const tag=slot ? slot.tag : index===0 ? run.tag : detail?.alt??links(a,b)[0]
 if(Object.hasOwn(synergyNames,tag))return synergyNames[tag]
 // Short tags such as 야수 or 무기 already read naturally. Check them against the cards.
 return tag&&group.some(c=>c.gives.includes(tag))&&group.some(c=>c.uses.includes(tag)) ? html(tag)+' 연계' : '카드 묶음'
}

// Keep the same reading order when the art shrinks to a square thumbnail.
function brief(c,tier){
 return tierMark(tier)+cost(c)+'<span>'+types[c.kind]+'</span>'
}
export function cardTile(id,{label='',compact=false}={}){
 const c=card(id),meta=byId.get(id)
 const stats=c.attack==null?'':'<span class="tile-stats" aria-label="공격력 '+c.attack+' '+(c.health!=null?'생명력 ':'내구도 ')+(c.health??c.durability)+'">'+c.attack+' / '+(c.health??c.durability)+'</span>'
 return '<span class="card-tile" data-card="'+html(id)+'" data-wr-faction="'+html(meta.hero)+'">'+
  '<span class="tile-art paint paint'+artwork[c.id]+'" aria-hidden="true"></span>'+
  '<span class="tile-title">'+(label?'<b>'+html(label)+'</b>':'')+cardNameplate(c)+'</span>'+
  '<span class="tile-meta">'+brief(c,meta.tier)+stats+'</span>'+
  (compact?'':'<span class="tile-effect">'+effectHtml(effect(c))+'</span>')+'</span>'
}

export function rewardCard(id,deck=[]){
 const owned=deck.filter(copy=>copy===id).length
 const c=card(id),meta=byId.get(id)
 return '<span class="paint offer-art paint'+artwork[c.id]+'" aria-hidden="true"></span>'+
  '<span class="offer-copy" data-wr-faction="'+html(meta.hero)+'">'+cardNameplate(c)+
  '<span class="offer-meta">'+brief(c,meta.tier)+(owned?'<span class="in-deck">덱 '+owned+'장</span>':'')+'</span></span>'
}

// Carry original indexes so selection, prices and newly gained protection follow the copy.
export function costOrder(ids){
 return ids.map((id,index)=>({id,index})).sort((a,b)=>card(a.id).cost-card(b.id).cost)
}

export function deckStats(ids){
 const mana=Array(9).fill(0),kinds={minion:0,spell:0,weapon:0,secret:0}
 let sum=0
 for(const id of ids){
  const c=card(id)
  mana[Math.min(8,c.cost)]++
  sum+=c.cost
  kinds[c.kind]++
 }
 return {mana,kinds,average:ids.length?(sum/ids.length).toFixed(1):'0.0'}
}
export function manaCurve(ids){
 const {mana,kinds,average}=deckStats(ids),peak=Math.max(1,...mana)
 return '<section class="deck-profile" aria-label="덱 구성"><div><b>평균 '+average+'마나</b>'+
  Object.entries(kinds).filter(([,n])=>n).map(([k,n])=>'<span>'+types[k]+' '+n+'</span>').join('')+
  '</div><ol aria-label="마나별 카드 수">'+mana.map((n,i)=>{
   const cost=i===8?'8+':i
   return '<li aria-label="'+i+'마나'+(i===8?' 이상':'')+' '+n+'장"><b>'+n+'</b><i style="height:'+
    Math.round(28*n/peak)+'px"></i><span>'+cost+'</span></li>'
  }).join('')+'</ol></section>'
}

export function deckList(ids,compact=false){
 const counts=new Map()
 for(const id of ids)counts.set(id,(counts.get(id)??0)+1)
 const sorted=[...counts.keys()].sort((a,b)=>card(a).cost-card(b).cost||
  displayCardName(card(a)).localeCompare(displayCardName(card(b)),'ko'))
 return (compact?'':manaCurve(ids))+'<div class="deck-list">'+sorted.map(id=>{
  const c=card(id),n=counts.get(id)
  const thumb=compact?'<span aria-hidden="true" class="deck-thumb paint paint'+artwork[c.id]+'"></span>':''
  return '<details class="deck-entry" name="adventure-deck-entry"><summary>'+thumb+tierMark(byId.get(id).tier)+cost(c)+
   '<span class="deck-title">'+cardNameplate(c)+'</span><span class="copies" aria-label="'+n+'장">×'+n+'</span></summary>'+
   cardFacts(id)+'</details>'
 }).join('')+'</div>'
}

// Match text only. A number inside a condition is never evaluated as a forecast.
const effectPattern=/([+−-]?\d+(?:\/[+−-]?\d+)?%?|전투의 함성|죽음의 메아리|내 턴이 끝날 때|내 턴이 시작될 때|이번 턴|다음 턴|처음으로|때마다|전함|죽메|연계|격노|과부하|도발|천상의 보호막|은신|돌진|질풍|빙결|침묵|주문 공격력)/gu
export function effectParts(text){
 return text.split(effectPattern).map((part,i)=>({
  text:part,mark:i%2===0?'':/\d/.test(part)?'amount':'keyword'
 })).filter(part=>part.text)
}
export function effectHtml(text){
 return effectParts(text).map(({text,mark})=>mark?'<b class="wr-'+mark+'">'+html(text)+'</b>':html(text)).join('')
}
