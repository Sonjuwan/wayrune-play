// D270. The encounter crest and colour identify the opponent in every edition.
const profiles={
 '01':['#94dec1','M24 40V23M24 32Q8 33 8 15Q25 17 24 32M24 24Q22 9 39 6Q42 23 24 24'],
 '02':['#dacf81','M14 41L10 19M8 18L6 8L11 7L13 18ZM23 42L26 16M23 15L24 4H29L28 15ZM30 42L37 23M34 22L37 12L42 14L39 24ZM11 34L23 41L33 31'],
 '02E':['#f2b96f','M6 10L20 15L15 38Q8 31 6 10ZM42 10L28 15L33 38Q40 31 42 10ZM19 8L24 3L29 8L24 13Z'],
 '03':['#eeaf84','M6 9H32L42 18H30V23H6ZM18 23H25V42H18ZM34 27L37 33L43 36L37 38L34 44L32 38L26 36L32 33Z'],
 '05':['#e3a1cf','M11 36L33 6Q41 1 38 11L11 36ZM32 14L35 10M34 11C3 1 4 23 17 28S45 31 36 41Q31 45 23 39'],
 '06':['#89dcff','M24 3L30 15L24 21L18 15ZM24 21V44M9 19L38 36M9 36L38 19M11 12L13 21L5 24M37 12L35 21L43 24M14 41L14 33L6 31M34 41L34 33L42 31'],
 '06E':['#aabaff','M9 32L14 24V17Q14 6 24 6T34 17V24L39 32ZM19 37Q24 46 29 37M26 7L20 18L28 20L23 31M5 13L8 17M43 13L40 17'],
 '07':['#ff936a','M25 4Q29 17 35 20L38 13Q46 36 24 40Q4 36 11 17L16 23Q24 16 25 4ZM24 24Q13 37 24 40Q34 37 24 24Z'],
 '09':['#bde4e2','M4 37L18 11L24 21L30 10L44 37ZM13 23L18 25L24 21L31 25L36 22M24 28V38M19 33H29'],
 '10':['#ffc580','M7 34H41M12 29A12 12 0 0 1 36 29ZM24 4V11M7 13L12 18M41 13L36 18M14 40H34'],
 '10E':['#e9abfa','M12 43V5M12 9Q20 3 28 9T43 10L35 18L43 26Q34 31 26 25T12 25ZM25 12L29 17L25 22L21 17Z'],
 '11':['#bbd982','M24 5L12 21H18L7 34H41L30 21H36ZM24 34V43M24 25L18 29M24 25L30 19M16 42L24 37L32 42'],
 '04':['#f7cb76','M7 34V9H14V15H20V6H28V15H34V9H41V34M14 32V22H34V32M24 22V32M5 36Q10 32 16 36T27 36T39 36L43 36M7 42Q12 38 18 42T29 42T41 42']
}
export function encounterFor(run,enemy){
 if(run.stageMap!==1||!Object.hasOwn(profiles,enemy.id))return null
 const [color,path]=profiles[enemy.id]
 const attempt=run.attempt
 const info=run.s?.pilot?{power:enemy.power,counter:enemy.counter,cards:[...enemy.cards,...enemy.tokens]}:{}
 return {id:enemy.id,name:enemy.name,rank:enemy.type,color,path,attempt,...info}
}

// D265. Read the same public pilot timeline as the combat engine. Never
// infer a target from the opponent's hand, board position or the next action.
const stageHints={
 '01':'묘목 생존 시 +1/+1','02':'들개 둘부터 공격력 +1','02E':'짐승 둘 생존 시 공격력 +2',
 '03':'첫 기계에 보호막','05':'궤짝 하나가 3/3으로 변신','06':'두 턴마다 맨 왼쪽 조준',
 '06E':'세 턴마다 최고 공격력 조준','07':'첫 사망 시 불씨 저장','09':'가장 다친 하수인 3 회복',
 '10':'세 턴마다 기병 공격력 +2','10E':'군기 생존 시 기병 공격력 +2','11':'큰 나무 사망 시 가지 둘'
}
function pilotEvent(e){
 const {kind,amount:n,targets}=e
 if(e.type==='phase')return '2페이즈 · 방어도 +3'
 if(e.type==='bank')return '불씨 하나 저장'
 if(e.type==='miss')return e.due?'예고 무산':null
 if(e.type!=='fire')return null
 return {
  seed:'묘목 +1/+1',pair:'두 짐승 공격력 +2',plate:'기계에 보호막',
  wave:targets.length?'양쪽 하수인에 피해 '+n:'물결 · 하수인 없음',
  harpoon:'표적에 피해 '+n,chime:'표적에 피해 '+n,crate:'3/3 골목 용병으로 변신',
  ember:'잿불령 '+n+'기 소환',branch:'성벽 가지 '+n+'기 소환',herb:'생명력 '+n+' 회복',
  hound:'들개 '+targets.length+'기 공격력 +1',charge:'기병 '+targets.length+'기 공격력 +2',
  banner:'기병 '+targets.length+'기 공격력 +2'
 }[kind]
}
export function stageField(s){
 const p=s.pilot
 if(!p)return
 const {id,turn,phase,pending:q,events}=p
 const recent=[]
 for(let i=events.length-1;i>=0&&recent.length<6;i--){
  const e=events[i],line=pilotEvent(e)
  if(line)recent.push({index:i,turn:Math.ceil(e.at/2),type:e.type,line})
 }
 const base={phase,recent,marks:[],count:events.length}
 if(!q){
  const line=id==='04'?'물결까지 '+(3-turn%3)+'턴 · 피해 '+phase:
   id==='07'&&p.embers?'불씨 '+p.embers+'개 · 다음 턴 1/1 소환':stageHints[id]
  return {...base,line}
 }
 const targets=q.marks.map(t=>s.players[t.player].board.find(m=>m.instanceId===t.instanceId&&
  m.cardId===t.cardId&&m.enteredOrder===t.enteredOrder))
 const stopped=targets.some(m=>!m)
 const line=stopped?'표적 이탈 · 예고 무산':{
  wave:'모든 하수인 피해 '+q.amount,charge:'남은 기병 공격력 +2',seed:'표시된 묘목 +1/+1',
  pair:'두 짐승 공격력 +2',harpoon:'표적 피해 '+q.amount,chime:'표적 피해 2 · 부상 시 4'
 }[q.kind]
 return {...base,line,warning:q.kind,stopped,marks:stopped?[]:q.targets}
}

export function stageBeat(foe,previous,next,animation,catalog){
 const event=next.recent.find(e=>e.index>=previous.count&&e.type==='phase')??
  next.recent.find(e=>e.index>=previous.count)
 if(event)return {kind:event.type,title:foe.power.name,line:event.line}
 const key=animation?.cardId
 if(animation?.actor===1&&key?.startsWith('foe_')&&catalog[key]){
  return {kind:'card',title:catalog[key].name,line:catalog[key].description}
 }
}

// Match the played card and its observed outcome, never a hand or a future intent.
export function encounterBeat(foe,before,after,animation,enteredLate,catalog){
 if(!foe||!animation||after.phase!=='playing')return
 const {id}=foe
 if(enteredLate&&id==='04')return {kind:'phase',title:'2페이즈',line:after.history.at(-1)?.message==='효과 발동 · 수문 봉쇄 · 방어도 +3'?'수문 봉쇄 · 방어도 +3':'수문 봉쇄'}
 const previous=before.opponent.board,next=after.opponent.board
 const old=m=>previous.find(n=>n.instanceId===m.instanceId&&n.cardId===m.cardId)
 const prefix='wr_foe_'+id.toLowerCase()+'_'
 const events=animation.events??[]
 const triggered=after.history.slice(before.history.length).find(e=>e.player===1&&e.message.startsWith('효과 발동 · '))
 if(triggered&&foe.rank!=='일반')return {kind:'ability',title:foe.name,line:triggered.message.slice('효과 발동 · '.length)}
 const raised=next.filter(m=>old(m)&&m.attack>old(m).attack)
 const grown=next.filter(m=>old(m)&&m.maxHealth>old(m).maxHealth)
 const healed=events.filter(e=>e.kind==='heal'&&e.side===1&&e.amount>0)
 const companion=key=>previous.some(m=>m.cardId===key&&!m.silenced)
 const link=(title,line)=>({kind:'link',title,line})
 if(id==='01'&&grown.some(m=>m.cardId===prefix+'a')&&after.turn!==before.turn)return link('이끼 묘목','묘목 성장')
 if(id==='09'&&companion(prefix+'b')&&raised.some(m=>healed.some(e=>e.target.instanceId===m.instanceId)))return link('설봉 종지기','치유받은 아군의 공격력 증가')
 if(id==='02E'&&animation.actor===1&&animation.kind==='attack'&&companion(prefix+'b')&&next.some(m=>m.cardId==='wr_foe_02_a'&&!old(m)))return link('쌍니 무리어미','갈대숲 들개 합류')
 const key=animation.cardId
 if(animation.actor!==1||!key?.startsWith(prefix)||!catalog[key])return
 const title=catalog[key].name
 if(key===prefix+'b'){
  const struck=events.filter(e=>e.kind==='damage'&&e.side===0&&e.target.kind==='minion'&&e.amount>0)
  if(id==='04'&&raised.filter(m=>grown.includes(m)).length===2)return link(title,'양옆 하수인 강화')
  if(id==='02'&&raised.some(m=>m.cardId===prefix+'a'))return link(title,'갈대숲 들개 공격력 증가')
  if(id==='03'&&healed.some(e=>previous.some(m=>m.cardId===prefix+'a'&&m.instanceId===e.target.instanceId)))return link(title,'철문 경비병 수리')
  if(id==='05'&&struck.length>=2)return link(title,'연계 타격')
  if(id==='06'&&struck.length>=2&&before.self.board.some(m=>m.instanceId===struck[0].target.instanceId&&m.frozenThroughTurn!==undefined))return link(title,'빙결 대상 추가 피해')
  if(id==='06E'&&struck.some(e=>before.self.board.some(m=>m.instanceId===e.target.instanceId&&m.health<m.maxHealth)))return link(title,'부상 대상 추격')
  if(id==='07'&&events.some(e=>e.kind==='deathrattle'&&previous.some(m=>m.instanceId===e.target.instanceId&&m.cardId===prefix+'a')))return link(title,'잔불 심지의 죽음의 메아리')
  if((id==='10'||id==='10E')&&grown.some(m=>m.cardId==='__squire'))return link(title,'신병의 최대 생명력 증가')
 }
 return {kind:'card',title,line:catalog[key].description}
}

// Static artwork for the stage-one record. Use only the completed battle log.
export function outpostEnding(run){
 if(run.stageMap!==1||!['won','lost'].includes(run.page))return ''
 const won=run.page==='won',visits=run.log.filter(x=>x.id==='04').length
 const caption=won?'수문이 열리고, 첫 배가 강을 건넙니다.':
  visits?'나루의 불빛이 수문 너머로 멀어집니다.':'안개가 다시 나루로 가는 길을 덮습니다.'
 return '<figure class="wr-epilogue" data-clear="'+won+'">'+
 `<svg viewBox="0 0 500 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   <linearGradient id="wr-dawn" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset="1" stop-color="var(--sun)"/></linearGradient>
   <linearGradient id="wr-river" x2="0" y2="1"><stop stop-color="var(--river)"/><stop offset="1" stop-color="#0e232a"/></linearGradient>
   <g id="wr-bank">
    <path fill="#263541" d="M0 58L34 24L64 41L104 9L139 43L169 20L217 64H0Z"/>
    <path fill="#19282e" d="M0 34L55 50L93 28L125 56L190 46L232 68H0Z"/>
    <path fill="#0c1e25" d="M0 52L111 64L173 56L201 68L0 94Z"/>
    <path fill="#11232b" stroke="#c09860" d="M155 82V23L180 7L204 23V82ZM146 24L180 3L213 24ZM151 52H208V57H151Z"/>
    <path fill="var(--sun)" d="M173 33H177V44H173ZM185 33H189V44H185Z"/>
    <path fill="#122028" d="M0 74L130 65L179 82L126 86L152 92L0 112Z"/>
    <path fill="none" stroke="#a68159" stroke-width="2" d="M0 92L118 78M48 72V91M91 67V84M18 79V96"/>
   </g>
  </defs>
  <path fill="url(#wr-dawn)" d="M0 0H500V68H0Z"/>
  <circle cx="250" cy="56" r="24" fill="var(--sun)"/>
  <path fill="url(#wr-river)" d="M0 65H500V112H0Z"/>
  <path stroke="var(--sun)" opacity=".7" d="M224 68H276M239 71H261M230 75H270M240 79H266M225 83H259M226 92H270M240 99H266M220 105H290"/>
  <g class="wr-portcullis" fill="#13252b" stroke="#ba8e5c"><path d="M202 2H298V68H202Z"/><path d="M207 7L293 63M207 63L293 7M250 4V67M204 34H296"/></g>
  <use href="#wr-bank"/><use href="#wr-bank" transform="translate(500) scale(-1 1)"/>
  <path fill="#132329" stroke="#d4ad6c" d="M199 16H301V24H199Z"/>
  <path class="wr-boat" fill="#101b23" stroke="#101b23" d="M259 84H294L285 90H265ZM274 82V56L290 81Z"/>
 </svg>`+'<figcaption>'+caption+(visits?'　·　할렌 도전 '+visits+'회':'')+'</figcaption></figure>'
}
