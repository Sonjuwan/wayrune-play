// D173. Presentation only. The stage map never imports or displays these lines.
const profiles={
 '01':['#94dec1','M24 40V23M24 32Q8 33 8 15Q25 17 24 32M24 24Q22 9 39 6Q42 23 24 24','쉿. 이끼가 네 발소리를 들었어.','발밑을 조심해.','이 길은 네 발자국을 기억할 거야.'],
 '02':['#dacf81','M14 41L10 19M8 18L6 8L11 7L13 18ZM23 42L26 16M23 15L24 4H29L28 15ZM30 42L37 23M34 22L37 12L42 14L39 24ZM11 34L23 41L33 31','바람이 네 냄새를 실어 왔다.','이리 온!','냄새가 강 너머로 이어지는군.'],
 '02E':['#f2b96f','M6 10L20 15L15 38Q8 31 6 10ZM42 10L28 15L33 38Q40 31 42 10ZM19 8L24 3L29 8L24 13Z','하나가 보이면 다른 하나는 등 뒤에 있지.','한 무리다!','오늘은 무리를 거두지.'],
 '03':['#eeaf84','M6 9H32L42 18H30V23H6ZM18 23H25V42H18ZM34 27L37 33L43 36L37 38L34 44L32 38L26 36L32 33Z','지나가려면 이 문부터 열어 봐.','못을 한 번 더!','경첩부터 다시 갈아야겠어.'],
 '05':['#e3a1cf','M11 36L33 6Q41 1 38 11L11 36ZM32 14L35 10M34 11C3 1 4 23 17 28S45 31 36 41Q31 45 23 39','잠깐, 소매 끝이 풀렸어.','매듭을 죄어!','그렇게 틈을 빠져나갈 줄이야.'],
 '06':['#89dcff','M24 3L30 15L24 21L18 15ZM24 21V44M9 19L38 36M9 36L38 19M11 12L13 21L5 24M37 12L35 21L43 24M14 41L14 33L6 31M34 41L34 33L42 31','내가 지키는 동안 강은 흐르지 않는다.','서리여, 맺혀라.','얼음 밑에서 물소리가 들려.'],
 '06E':['#aabaff','M9 32L14 24V17Q14 6 24 6T34 17V24L39 32ZM19 37Q24 46 29 37M26 7L20 18L28 20L23 31M5 13L8 17M43 13L40 17','종이 울리면 숨을 곳이 없지.','금이 가는 소리다.','종소리가 멀어지는군.'],
 '07':['#ff936a','M25 4Q29 17 35 20L38 13Q46 36 24 40Q4 36 11 17L16 23Q24 16 25 4ZM24 24Q13 37 24 40Q34 37 24 24Z','불씨 하나면 밤을 다 태울 수 있지.','재가 되어라.','불씨는 남겨 두고 가라.'],
 '09':['#bde4e2','M4 37L18 11L24 21L30 10L44 37ZM13 23L18 25L24 21L31 25L36 22M24 28V38M19 33H29','여기서부터는 숨을 고르는 게 좋아.','다시 일어나요.','먼 길이 남았군요. 부디 무사히.'],
 '10':['#ffc580','M7 34H41M12 29A12 12 0 0 1 36 29ZM24 4V11M7 13L12 18M41 13L36 18M14 40H34','해가 지기 전엔 길을 내줄 수 없다.','대열을 맞춰라!','해가 먼저 저물었군.'],
 '10E':['#e9abfa','M12 43V5M12 9Q20 3 28 9T43 10L35 18L43 26Q34 31 26 25T12 25ZM25 12L29 17L25 22L21 17Z','내 깃발 뒤로는 한 발짝도 못 간다.','깃발을 높이!','다음 황혼에 다시 만나자.'],
 '11':['#bbd982','M24 5L12 21H18L7 34H41L30 21H36ZM24 34V43M24 25L18 29M24 25L30 19M16 42L24 37L32 42','돌 위에 뿌리내린 지 백 년이다.','더 깊이, 더 높이.','내 그늘보다 멀리 가거라.'],
 '04':['#f7cb76','M7 34V9H14V15H20V6H28V15H34V9H41V34M14 32V22H34V32M24 22V32M5 36Q10 32 16 36T27 36T39 36L43 36M7 42Q12 38 18 42T29 42T41 42','이 수문을 지나려면 나부터 넘어라.','수문을 지켜라!','문을 열어라. 이 자는 지나갈 자격이 있다.']
}
export function encounterFor(run,enemy){
 if(run.stageMap!==1||!Object.hasOwn(profiles,enemy.id))return null
 const [color,path,greeting,call,farewell]=profiles[enemy.id]
 const attempt=run.attempt
 const opening=enemy.id==='04'&&attempt>1?'다시 왔군. 이번에는 문을 열 수 있겠나?':greeting
 return {id:enemy.id,name:enemy.name,rank:enemy.type,color,path,opening,call,farewell,attempt}
}

// Match the played card and its observed outcome, never a hand or a future intent.
export function encounterBeat(foe,before,after,animation,enteredLate,catalog){
 if(!foe||!animation||after.phase!=='playing')return
 const {id}=foe
 if(enteredLate&&id==='04')return {kind:'phase',title:'2페이즈',line:after.history.at(-1)?.message==='효과 발동 · 수문 봉쇄 · 방어도 +3'?'수문 봉쇄 · 방어도 +3':'빗장을 걸어라. 내가 직접 막겠다!'}
 const previous=before.opponent.board,next=after.opponent.board
 const old=m=>previous.find(n=>n.instanceId===m.instanceId&&n.cardId===m.cardId)
 const prefix='wr_foe_'+id.toLowerCase()+'_'
 const events=animation.events??[]
 const triggered=after.history.slice(before.history.length).find(e=>e.player===1&&e.message.startsWith('효과 발동 · '))
 if(triggered&&foe.rank!=='일반')return {kind:'ability',title:foe.call,line:triggered.message.slice('효과 발동 · '.length)}
 const raised=next.filter(m=>old(m)&&m.attack>old(m).attack)
 const grown=next.filter(m=>old(m)&&m.maxHealth>old(m).maxHealth)
 const healed=events.filter(e=>e.kind==='heal'&&e.side===1&&e.amount>0)
 const companion=key=>previous.some(m=>m.cardId===key&&!m.silenced)
 const link=(title,line)=>({kind:'link',title,line})
 if(id==='01'&&grown.some(m=>m.cardId===prefix+'a')&&after.turn!==before.turn)return link('이끼 묘목','묘목이 자랐다.')
 if(id==='09'&&companion(prefix+'b')&&raised.some(m=>healed.some(e=>e.target.instanceId===m.instanceId)))return link('설봉 종지기','치유받은 아군의 공격력 증가')
 if(id==='02E'&&animation.actor===1&&animation.kind==='attack'&&companion(prefix+'b')&&next.some(m=>m.cardId==='wr_foe_02_a'&&!old(m)))return link('쌍니 무리어미','갈대숲 들개 합류')
 const key=animation.cardId
 if(animation.actor!==1||!key?.startsWith(prefix)||!catalog[key])return
 const title=catalog[key].name
 if(key===prefix+'b'){
  const struck=events.filter(e=>e.kind==='damage'&&e.side===0&&e.target.kind==='minion'&&e.amount>0)
  if(id==='04'&&raised.filter(m=>grown.includes(m)).length===2)return link(title,'양옆의 전열이 강해졌다!')
  if(id==='02'&&raised.some(m=>m.cardId===prefix+'a'))return link(title,'갈대숲 들개 공격력 증가')
  if(id==='03'&&healed.some(e=>previous.some(m=>m.cardId===prefix+'a'&&m.instanceId===e.target.instanceId)))return link(title,'철문 경비병 수리')
  if(id==='05'&&struck.length>=2)return link(title,'연계 타격')
  if(id==='06'&&struck.length>=2&&before.self.board.some(m=>m.instanceId===struck[0].target.instanceId&&m.frozenThroughTurn!==undefined))return link(title,'빙결 대상 추가 피해')
  if(id==='06E'&&struck.some(e=>before.self.board.some(m=>m.instanceId===e.target.instanceId&&m.health<m.maxHealth)))return link(title,'부상 대상 추격')
  if(id==='07'&&events.some(e=>e.kind==='deathrattle'&&previous.some(m=>m.instanceId===e.target.instanceId&&m.cardId===prefix+'a')))return link(title,'잔불 심지의 죽음의 메아리')
  if((id==='10'||id==='10E')&&grown.some(m=>m.cardId==='__squire'))return link(title,'신병의 최대 생명력 증가')
 }
 return {kind:'card',title,line:foe.call}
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
