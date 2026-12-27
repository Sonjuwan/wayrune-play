// D200. Look only at the visible run, printed card data and curated examples.
// A matching card contributes a condition. Only potionOptions decides legality.
import {book,pairs} from './item-book.mjs'
import {card,byId} from './stage-game.mjs'
import {displayCardName} from './display.mjs'
import {fusionProfile} from './fusion.mjs'
import {html} from './stage-cards-view.mjs'
import {badge} from './item-art.mjs'

const unit=d=>d.kind==='minion'
const weapon=d=>d.kind==='weapon'
const effect=tag=>(d,tags)=>tags.includes(tag)
const kinds={
 beast:['야수',d=>unit(d)&&d.tribe==='beast'],
 guard:['도발',effect('도발')],shield:['보호막',effect('보호막')],
 attack:['영웅 공격',(d,t)=>weapon(d)||t.includes('영웅공격')],
 arm:['방어도',effect('방어도')],weapon:['무기',weapon],
 secret:['비밀',d=>d.kind==='secret'],spell:['주문',d=>d.kind==='spell'],
 frost:['빙결',effect('빙결')],hurt:['자해',effect('자해')],
 back:['손으로 회수',effect('손으로 돌려보내기')],
 cheap:['2마나 이하',d=>d.cost<=2],big:['5마나 이상',d=>d.cost>=5],
 large:['5마나 이상 하수인',d=>unit(d)&&d.cost>=5],
 early:['1마나 하수인',d=>unit(d)&&d.cost===1],
 crew:['하수인',unit],swarm:['소환',effect('소환')],draw:['카드 뽑기',effect('보충')],
 heal:['치유',effect('회복')],ambush:['은신',effect('은신')],
 echo:['죽음의 메아리',d=>unit(d)&&d.deathrattle?.length>0],
 echoSpawn:['죽음의 메아리 소환',d=>unit(d)&&d.deathrattle?.some(e=>e.kind==='summon')],
 shock:['과부하',(d,t)=>!!d.overload||t.includes('과부하')],
 heavy:['생명력 우위',d=>unit(d)&&d.health>d.attack],
 buff:['공격력 강화',effect('공격강화')],health:['생명력 강화',effect('체력강화')],
 cost:['비용 할인',(d,t)=>t.includes('할인')||t.includes('주문할인')],
 kill:['처치',effect('처치')],quick:['돌진·속공',(d,t)=>t.includes('속공')||t.includes('돌진')]
}
// Relevant cards can be either an enabler or a recipient of the effect.
// '-' marks a condition determined by the encounter, hero or journey instead.
const rows={
 R:[
  '- heal - beast guard swarm large weapon attack spell',
  '- cheap cheap - - arm arm guard beast beast',
  'beast frost frost frost cheap cheap back cheap large attack',
  'heal heal heal hurt crew heal shield shield - shock',
  'shock shock crew crew quick echo echo large cheap draw',
  'cheap weapon weapon weapon secret secret secret - - crew',
  '- guard arm arm beast beast beast quick frost -',
  'frost frost spell ambush cheap crew cost - buff big',
  'heal heal heal heavy kill crew hurt heal shield shield',
  '- shield shock shock early shock crew - crew guard',
  'echo crew echo echoSpawn draw draw draw crew weapon -',
  'weapon weapon secret - secret secret - - - guard'
 ],
 P:[
  '- arm crew - - quick frost - crew large',
  'cheap beast arm guard arm beast quick beast frost frost',
  '- crew crew cheap big crew big crew crew heavy',
  'echo hurt echo shield crew - shock shock shock crew',
  '- crew echo crew crew draw draw crew weapon -',
  'weapon secret - secret quick - - - - guard'
 ]
}
const keyOf=id=>rows[id[0]][Math.floor((Number(id.slice(1))-1)/10)].split(' ')[(Number(id.slice(1))-1)%10]
const labels={
 R01:'전투를 시작하면 바로 적용돼요.',R03:'이번 전투에서 처음 마시는 포션이 조건이에요.',
 R11:'상대가 하수인을 셋 이상 남겨야 해요.',R14:'영웅 능력에 쓸 마나를 남겨 두세요.',
 R15:'보스전에서는 골드를 받지 않아요.',R60:'지도에서 정예전을 찾아보세요.',
 R61:'상대 첫 공격의 대상과 내 방어도를 확인하세요.',R70:'빙결된 아군과 빙결을 풀 수단이 필요해요.',
 R72:'적의 빙결을 직접 풀어야 해요.',R78:'남은 마나를 쓰는 포션이 필요해요.',
 R91:'적 하수인의 보호막이 필요해요.',R98:'이동시킬 적의 왼쪽 자리를 확인하세요.',
 R110:'적 무기의 남은 내구도를 확인하세요.',R117:'골드 표식을 붙인 뒤 같은 턴에 처치하세요.',
 R118:'다음 피해를 전부 막을 기회를 노리세요.',P01:'생명력이 가득 찼다면 아껴 두세요.',
 P04:'생명력 3 이하인 적 하수인을 확인하세요.',P05:'생명력이 1인 적이 여럿일 때 유용해요.',
 P08:'능력을 지울 수 있는 적 하수인이 필요해요.',P21:'내 영웅이나 하수인이 빙결돼야 해요.',
 P36:'보호막이 있는 적 하수인이 필요해요.',P41:'지속 강화가 있는 적의 위치를 확인하세요.',
 P50:'적이 무기를 장착해야 쓸 수 있어요.',P56:'큰 피해를 받기 전에 사용하세요.',
 P58:'영웅 능력을 다시 쓸 마나도 필요해요.',P59:'공격력이 높은 적을 먼저 살펴보세요.'
}
const extra=[
 ['R04','P12','멧돼지가 이번 전투의 첫 아군 야수라면 공격력이 올라요.'],
 ['R44','P12','아군 전장이 비었을 때 부르면 멧돼지가 맨 왼쪽에 서요.'],
 ['R16','P02','얻은 방어도가 적 공격으로 전부 깎일 때 반격해요.'],
 ['R67','P09','아군 야수를 손으로 돌려보내고 다시 내세요.'],
 ['R78','P26','남은 마나가 3 이상일 때 아군 하나를 강화하세요.'],
 ['R87','P29','다친 아군을 치유한 뒤 할인된 주문을 쓰세요.'],
 ['R03','*','첫 포션은 영웅이 다쳤을 때 쓰면 회복도 받을 수 있어요.']
]
const links=[...pairs,...extra]
const profile=new Map()
function relevant(id,k){
 if(!profile.has(id))profile.set(id,fusionProfile(byId.get(id),card(id)).effects)
 return kinds[k][1](card(id),profile.get(id))
}
export function holdings(r){
 const t=r.items
 return t?[...t.stage.slots.map(x=>x?.id),...t.vials].filter(Boolean):[]
}
function partners(r,id){
 const pool=new Set(holdings(r))
 const matches=[]
 for(const [relic,potion,tip] of links){
  const any=potion==='*'
  if(id===relic){
   if(any){
    const held=r.items.vials.find(Boolean)
    if(held)matches.push({other:held,tip,owned:true})
   }else matches.push({other:potion,tip,owned:pool.has(potion)})
  }else if(id===potion||any&&id[0]==='P'&&pool.has(relic)){
   matches.push({other:relic,tip,owned:pool.has(relic)})
  }
 }
 return matches.sort((a,b)=>Number(b.owned)-Number(a.owned))
}
function condition(r,id){
 const t=r.items
 if(['R59','R119','P57'].includes(id)){
  const cardId=r.deck[t.forge]
  if(!cardId)return t.forge===-1&&r.deckChanges?.some(x=>x.added.length===1&&x.removed.length===2)?'합성한 카드가 덱에 없어요.':'정비소에서 먼저 합성해야 해요.'
  if(id==='R119'&&!unit(card(cardId)))return '합성한 카드가 하수인이 아니에요.'
  return '합성 카드 · '+displayCardName(card(cardId))
 }
 if(id==='R58')return t.firstBuy?'이미 첫 카드 구매를 마쳤어요.':'상점에서 첫 카드를 사기 전에 장착하세요.'
 if(id==='R39')return ['paladin','shaman'].includes(r.hero)?'내 영웅 능력으로 소환할 수 있어요.':'현재 기본 영웅 능력은 하수인을 소환하지 않아요.'
 if(id==='P53'||id==='R114'){
  if(r.encounterEdition!==1)return '적 비밀 필요 · 1스테이지 적의 기본 덱에는 없어요.'
  return id==='P53'?'적 비밀 필요 · 상대가 비밀을 설치한 뒤 사용하세요.':'적 비밀 필요 · 손에 주문을 남겨 두고 비밀을 제거하세요.'
 }
 if(id==='R64'&&!t.vials.includes('P15'))return '방어도와 반향 도료가 필요해요.'
 if(['R30','R09'].includes(id)&&['rogue','druid'].includes(r.hero))return '영웅 능력으로 직접 공격을 준비할 수 있어요.'
 if(id==='P15'&&r.hero==='warrior')return '전사 영웅 능력으로 방어도를 준비하세요.'
 return labels[id]??''
}
export function guidance(r,id){
 const k=keyOf(id)
 const cards=k==='-'?[]:r.deck.filter(x=>relevant(x,k))
 const tag=k==='-'?'':kinds[k][0]
 const examples=partners(r,id)
 const line=tag?'내 덱 · '+tag+' '+cards.length+'장'+(cards.length?' · '+displayCardName(card(cards[0]))+(cards.length>1?' 외':''):''):''
 const pair=examples[0],link=pair?(pair.owned?'보유 중':'연계 예시')+' · '+book[pair.other].name:''
 return {tag,cards,line,condition:condition(r,id),examples,link}
}

export function linkHint(r,id){
 const {line,link,condition,examples}=guidance(r,id)
 return '<span class="it-hint">'+[condition,line,link].filter(Boolean).map(x=>
  '<span'+(x===link&&examples[0]?.owned?' class="it-paired"':'')+'>'+html(x)+'</span>').join('')+'</span>'
}
function examplesFor(h){
 return h.examples.map(({other,tip,owned})=>'<p><b>'+(owned?'보유 중':'연계 예시')+' · '+book[other].name+'</b>　'+html(tip)+'</p>').join('')
}
export function linkPanel(r){
 const ids=holdings(r)
 if(!ids.length)return ''
 return '<details class="it-guide"><summary>유물·포션과 내 덱 <small>보유 '+ids.length+'개</small></summary>'+
 '<p>현재 덱에서 조건을 준비하거나 효과를 받을 수 있는 카드를 찾았어요. 실제 발동에는 전투 상황도 필요해요.</p>'+
 [...new Set(ids)].map(id=>{
  const h=guidance(r,id),names=[...new Set(h.cards)].map(k=>html(displayCardName(card(k)))+
   (h.cards.filter(x=>x===k).length>1?' ×'+h.cards.filter(x=>x===k).length:''))
  const copies=ids.filter(x=>x===id).length
  return '<article data-guide="'+id+'"><h3>'+badge(id)+book[id].name+(copies>1?' ×'+copies:'')+'</h3>'+
   '<p>'+html(book[id].when??book[id].target)+'</p>'+
   (h.condition?'<p>'+html(h.condition)+'</p>':'')+
   (h.tag?'<p><b>'+h.tag+' '+h.cards.length+'장</b>　'+(names.join(' · ')||'해당 카드 없음')+'</p>':'')+
   examplesFor(h)+'</article>'
 }).join('')+'</details>'
}
export function rewardLinks(r,index,removed=[]){
 const ids=[...new Set(holdings(r))]
 if(!ids.length)return ''
 const cards=r.offer[index],kept=r.deck.filter((_,i)=>!removed.includes(i))
 const lines=ids.flatMap(id=>{
  const k=keyOf(id)
  if(k==='-')return []
  const matches=xs=>xs.filter(x=>relevant(x,k))
  const prev=matches(r.deck).length,added=matches(cards),after=matches(kept).length+added.length
  if(!added.length&&prev===after)return []
  const label=[...new Set(added)].map(x=>html(displayCardName(card(x)))).join(' · ')
  return ['<p><b>'+book[id].name+'</b>　'+kinds[k][0]+' '+prev+' → '+after+'장'+(label?'　'+label:'')+'</p>']
 })
 if(!lines.length)return ''
 return '<details class="it-guide"><summary>보유품과 연계 <small>'+lines.length+'종</small></summary>'+
  (kept.length+cards.length>36?'<p>기존 카드를 빼기 전의 장수입니다.</p>':'')+lines.join('')+'</details>'
}
