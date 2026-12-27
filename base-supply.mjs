import {collection} from './base-release-cards.mjs'
import {releasePolicy as limits} from './release-policy.mjs'
// D202. Keep the order stable. A save only needs its seed, route and deck changes.
import {byId,random} from './base-offers.mjs'

function tale(sign,title,opening,gold,special){
 return {sign,title,opening,choices:{gold,...special}}
}
export const stories=[
 tale('boat','짐을 덜어 내는 나룻배','사공이 배 옆에 그은 붉은 선까지 물이 찼다. “저편에 닿으려면 손 하나를 더 빌리든지, 짐을 줄이든지 해야겠소.”',
  ['함께 노를 젓는다','사공이 품삯을 건네고 노 끝으로 작별을 고했다.'],{
  remove:['짐 하나를 부두에 맡긴다','뱃전이 붉은 선 위로 가볍게 떠올랐다.'],
  swap:['옆 배와 짐을 바꿔 싣는다','두 배가 나란히 물살을 갈랐다.']}),
 tale('light','꺼져 가는 등대','불씨가 남은 등잔은 하나뿐이다. 어린 등대지기가 물안개 너머에서 들려오는 뱃고동을 세고 있다.',
  ['등대 꼭대기로 기름을 나른다','등대지기가 심지를 돋우고 기름값을 정산했다.'],{
  gift:['불빛으로 구조 신호를 보낸다','돌아온 선장이 갑판에서 감사의 선물을 던졌다.'],
  remove:['낡은 두루마리로 불을 살린다','타들어 가는 글자 너머로 돛 세 개가 나타났다.']}),
 tale('net','달빛을 건진 그물','그물에 걸린 은빛 물고기가 입을 열었다. “내 비늘에는 강을 건넌 사람들의 기억이 새겨져 있어.”',
  ['어부와 함께 그물을 깁는다','그물이 팽팽해지자 어부가 수고비를 셌다.'],{
  swap:['내 기억 하나를 들려준다','비늘에 낯익은 얼굴이 비치고 새로운 목소리가 들렸다.'],
  gift:['물고기를 놓아준다','물결 하나가 빛나는 비늘을 발치에 내려놓았다.']}),
 tale('cart','바퀴가 빠진 수레','진창에 박힌 수레가 한쪽으로 기울었다. 주인은 힘을 쓸 사람과 바퀴 밑에 받칠 물건을 찾는다.',
  ['수레를 뒤에서 민다','마른 길에 올라선 주인이 흙 묻은 동전을 내밀었다.'],{
  remove:['짐 하나를 바퀴 밑에 받친다','물건은 진흙 속에 남고 수레는 고갯길을 올랐다.'],
  swap:['수레에서 쓸 만한 물건을 맞바꾼다','주인이 물건을 두드려 보고는 고개를 끄덕였다.']}),
 tale('wing','주소 없는 편지','전령 까마귀가 낡은 우편낭을 떨어뜨렸다. 봉투마다 받는 이의 이름 대신 작은 발자국이 찍혀 있다.',
  ['발자국을 따라 우편낭을 배달한다','늙은 우체부가 밀린 배달료를 챙겨 줬다.'],{
  gift:['내 신발에 맞는 봉투를 연다','내일 날짜가 적힌 편지 속에 뜻밖의 선물이 있었다.'],
  remove:['떠나보낼 기억을 봉투에 담는다','까마귀가 봉투를 물고 강 상류로 날아갔다.']}),
 tale('wheel','거꾸로 도는 물레방아','강물이 잠깐 거슬러 오르더니 물레방아가 어제 빻은 밀을 통째로 뱉어 낸다. 방앗간 주인이 빈 자루를 내민다.',
  ['쏟아지는 밀을 모은다','가득 찬 자루마다 방앗간 주인이 삯을 쳐 주었다.'],{
  swap:['맷돌 사이에 물건을 넣는다','맷돌이 멈춘 자리에 처음 보는 물건이 놓였다.'],
  gift:['수문을 닫아 물살을 돌린다','물살이 가신 바닥에 작은 상자가 드러났다.']}),
 tale('reed','갈대숲의 길잡이','두 갈래 물길 한가운데 외발로 선 왜가리가 있다. 부리에는 길 잃은 여행자들의 표식이 한가득이다.',
  ['갈대를 베어 뱃길을 낸다','뒤따르던 배들이 뱃삯을 나눠 주었다.'],{
  remove:['길을 잃게 한 표식을 버린다','왜가리가 고개를 돌리자 숨은 물길이 보였다.'],
  swap:['왜가리와 표식을 교환한다','새 표식의 화살표가 바람을 따라 움직였다.']}),
 tale('stall','새벽 한 시간의 장터','동이 트면 사라진다는 장터에 마지막 손님이 왔다. 상인이 빈 저울 한쪽에 아침 햇살을 올린다.',
  ['상인의 천막을 걷어 준다','천막이 사라진 뒤에도 손바닥에 동전의 무게가 남았다.'],{
  gift:['햇살 한 줌을 받아 든다','햇살은 손을 펼치자 한 장의 카드로 굳었다.'],
  remove:['무거운 짐을 저울에 올린다','저울이 수평을 이루자 물건과 장터가 함께 사라졌다.']}),
 tale('star','강에 떨어진 별','별 하나가 두 조각으로 갈라져 모래톱을 밝혔다. 별을 쫓던 학자가 빈 별자리 지도를 편다.',
  ['별이 떨어진 자리를 그려 준다','학자가 지도 구석에 내 이름을 쓰고 보수를 건넸다.'],{
  swap:['별 조각에 내 문양을 새긴다','별이 새 문양으로 답을 돌려줬다.'],
  gift:['별 조각을 맞붙인다','하늘로 돌아간 별이 빛 한 줄기를 남겼다.']}),
 tale('bridge','다리 아래의 메아리','널빤지가 빠진 다리 밑에서 내 목소리가 먼저 울렸다. “하나를 두고 가면 건널 수 있어.”',
  ['목수와 함께 다리를 고친다','마지막 못을 박자 목수가 공임을 나눠 주었다.'],{
  remove:['빈자리에 짐을 내려놓는다','발밑의 빈틈이 메워지고 메아리도 잦아들었다.'],
  swap:['먼저 들려온 말에 답한다','이번에는 내 목소리로 낯선 주문이 돌아왔다.']}),
 tale('book','비에 젖은 기록실','기록관이 물에 번지는 잉크를 손수건으로 눌러 막고 있다. 펴 둔 장부에는 아직 오지 않은 날의 기록도 있다.',
  ['젖은 장부를 말린다','글씨가 또렷해지자 기록관이 사례를 건넸다.'],{
  gift:['다가올 하루를 베껴 쓴다','종이에 적힌 한 수가 책장을 벗어나 손에 남았다.'],
  remove:['지우고 싶은 한 줄을 씻어 낸다','먹물이 빗물에 녹아 강으로 흘러갔다.']}),
 tale('bell','안개 속의 풍경','주인 없는 찻집 처마에서 작은 종들이 제각각 울린다. 탁자에 놓인 찻잔 세 개 중 두 개만 소리에 맞춰 떨린다.',
  ['찻집 문을 열고 손님을 맞는다','안개가 걷히자 빈 잔 옆에 찻값이 남았다.'],{
  swap:['내 물건과 같은 음을 찾는다','울림이 겹치자 물건의 모습이 달라졌다.'],
  gift:['흔들리지 않는 잔을 들어 본다','찻잔 밑에 숨겨 둔 선물이 모습을 드러냈다.']})
]

function shuffled(list,rand){
 const result=[...list]
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1)),old=result[i]
  result[i]=result[j];result[j]=old
 }
 return result
}
// Give every supply on a connected path a distinct ordinal, even across
// shortcuts. With 17 stops and at least 7 battles there are at most 10.
// Alternate the three pairs of rewards. No combat or pack RNG is consumed.
export function supplyAt(r,chart,id){
 if(r.supplyEdition!==1)return null
 const depth=new Map()
 const rand=random((r.seed^0x6dab2347)>>>0)
 const groups=shuffled([0,1,2].map(k=>shuffled(stories.filter((_,i)=>i%3===k),rand)),rand)
 for(const [i,n] of chart.entries()){
  const level=depth.get(n.id)??0,supply=n.type==='supply'
  if(n.id===id){
   if(!supply)return null
   const story=groups[level%3][Math.floor(level/3)]
   const seed=(r.seed^Math.imul(i+1,0x37e1b5cd))>>>0
   const gift=story.choices.gift?shuffled(pool(r,1),random(seed))[0].id:null
   return {story,seed,gift}
  }
  for(const to of n.next)depth.set(to,Math.max(depth.get(to)??0,level+Number(supply)))
 }
 return null
}
const pool=(r,tier)=>collection.pool(r.hero,tier)
export function exchanges(r,event,id){
 if(!event?.story.choices.swap||!byId.has(id))return []
 const options=pool(r,byId.get(id).tier).filter(c=>c.id!==id)
 return shuffled(options,random(event.seed^0xf92673b1)).slice(0,3).map(c=>c.id)
}
export function unavailable(r,kind){
 if(kind==='gift'&&r.deck.length>=limits.maxDeck)return '덱이 가득 찼어요 (36장)'
 if(kind==='remove'&&r.deck.length<=limits.minDeck)return '최소 12장이 필요해요'
 if((kind==='swap'||kind==='remove')&&r.deck.length<=r.protect)return '모든 카드가 보호 중이에요'
 return ''
}
export const kindOf=change=>!change?'gold':!change.added.length?'remove':change.removed.length?'swap':'gift'
export function validSupplyChange(r,event,x){
 if(!event||x.added.length>1||x.removed.length>1||!x.added.length&&!x.removed.length)return false
 const kind=kindOf(x)
 if(!event.story.choices[kind])return false
 if(kind==='gift')return x.added[0]===event.gift
 if(kind==='swap')return exchanges(r,event,x.removed[0]).includes(x.added[0])
 return kind==='remove'
}
// Build the complete delta first. Preview, cancellation and invalid requests
// never mutate the run. The visit and delta are persisted in one save.
export function supplyDelta(r,event,choice){
 const fail=()=>{throw Error('보급소의 보상과 카드를 다시 확인하세요.')}
 if(!event||typeof choice?.kind!=='string'||!Object.hasOwn(event.story.choices,choice.kind)||unavailable(r,choice.kind))fail()
 const {kind,index,to}=choice
 if(kind==='gold'){
  if(index!==undefined||to!==undefined)fail()
  return null
 }
 const consumes=kind==='remove'||kind==='swap'
 if(consumes?(!Number.isInteger(index)||index<0||index>=r.deck.length-r.protect):index!==undefined)fail()
 if(kind==='remove'&&to!==undefined)fail()
 const x={removed:consumes?[r.deck[index]]:[],added:kind==='remove'?[]:[to]}
 if(!validSupplyChange(r,event,x))fail()
 return x
}
