// This screen is deliberately independent of the saved encounter state.
export const version='0.27.0'
const icons={
 install:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 gear:'<path d="M10 2h4l.6 2.8 2 .9 2.4-1.4 2.7 3-1.6 2.3.7 1.8 2.2.6v3.5l-2.9.5-.9 1.9 1.3 2.1-3 2.4-2.1-1.6-2 .5-.5 2.7H9.6l-.8-2.7-2-.8-2.2 1.1-2.4-2.9 1.6-2.2-.6-1.9L.9 13V9.7l2.7-.6 1-1.9-1.3-2 3-2.5L8.6 4z" transform="translate(1 0) scale(.92)"/><circle cx="12" cy="12" r="3.6"/>',
 scroll:'<path d="M6 17V5a3 3 0 0 1 3-3h10a3 3 0 0 0-3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-2h10v2a2.6 2.6 0 0 0 2 2.8M19 2a3 3 0 0 1 3 3v2h-6M9 8h4M9 12h4"/>',
 book:'<path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M6 8l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 shrink:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 home:'<path d="M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9"/>'
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
const crest=`<svg aria-hidden="true" class="crest" viewBox="0 0 204 86" fill="none" stroke="currentColor" stroke-linejoin="round">
 <defs><linearGradient id="leaf" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff2c3"/><stop offset=".54" stop-color="#f4bc62"/><stop offset="1" stop-color="#a95c20"/></linearGradient>
 <g id="quill" fill="url(#leaf)" stroke="none"><path d="M79 59Q43 55 16 21q12 7 31 9l10 10-17-5q16 15 39 24M69 42 60 26 32 15l20 3L21 4l34 7 17 16zM69 57Q48 59 29 45l13 3L24 36q14 7 23 9zm6 7-22 2-14-10 16 5z"/><path d="M80 66Q56 57 53 47q11 9 27 19" /></g></defs>
 <use href="#quill"/><use href="#quill" transform="translate(204) scale(-1 1)"/>
 <circle cx="102" cy="42" r="32"/><circle cx="102" cy="42" r="28" stroke-dasharray="1 3"/>
 <path d="M102 1 80 42l22 40 22-40z" fill="#14252b" stroke-width="2"/><path d="M102 10 85 43l10 3 7 22 7-22 10-3z" fill="url(#leaf)" stroke="none"/>
 <path d="m102 25-9 16 9-5 9 5zM98 44l4-3 4 3-4 12z" fill="#473321" stroke="none"/>
 <path d="M74 43h-9m74 0h-9m-67 0-4-3-4 3 4 3zm78 0 4-3 4 3-4 3z" fill="currentColor"/>
</svg>`
const changes=[
 [version,'큰 손패와 보상 세 장 비교',['손패를 크게 펼쳐 카드의 그림·이름·비용을 확인하세요. 보상에서는 3장 펼쳐보기로 한 묶음의 카드 전체를 함께 볼 수 있어요.']],
 ['0.26.3','손패 확대와 드래그',['손패를 누르면 그 카드가 커져요. 손을 그대로 전장으로 끌어 놓으면 카드를 사용해요. 그림은 프레임의 초상창에 맞춰 표시해요.']],
 ['0.26.1','직업 프레임과 티어 보석',['넓은 테두리의 색은 직업, 효과 상자 위의 보석은 T0~T4 단계를 표시해요.']],
 ['0.25.0','T0 시작 덱과 티어 이름표',['모든 직업은 T0 카드 15장으로 출발해요. 카드 이름표는 T0 무광 철부터 T4 흑금 왕관까지 티어에 따라 달라져요.']],
 ['0.24.0','상대의 전투 판단',['일반전부터 보스전까지 모든 상대가 보스 수준으로 수를 읽어요. 카드의 출신 지역 표시는 제거했어요.']],
 ['0.23.0','나루 초소의 세 갈래 길',['첫 전투 뒤 세 길이 열려요. 첫 상점과 첫 정예는 서로 다른 길에 있어요. 전체 지도에서 먼 갈림길과 합류점을 확인하세요.']],
 ['0.22.0','나루 초소 · 하나의 긴 1스테이지',['갈림길에서 상대와 정비소·보급소·상점을 선택하세요. 모든 길 끝에는 물문장 할렌이 기다려요. 완주하거나 라이프를 모두 쓰면 플레이 시간을 볼 수 있어요.']],
 ['0.21.0','모험마다 달라지는 지역 지도',['보스까지 이어지는 길이 여러 번 갈라지고 합쳐져요. 새 모험마다 장소와 길의 연결이 바뀌고, 이어하기에서는 선택한 길이 유지돼요.']],
 ['0.20.0','갈림길 지도와 길목 상점',['지역 지도에서 보급로와 상점으로 이어지는 길을 미리 확인하세요. 전투 승리와 보급소에서 얻은 골드로 상점 카드를 사거나 덱을 정리할 수 있어요.']],
 ['0.19.2','방어도와 보상 묶음 이름',['내 영웅과 상대 영웅의 방어도가 생명력 바로 위에 표시돼요.','카드 보상에서 방어도 활용, 신병 지원처럼 묶음의 연계를 이름으로 확인할 수 있어요.']],
 ['0.19.1','보상 카드 확대',['보상 카드에 마우스를 올리거나 손가락으로 길게 누르면 손패와 같은 모양으로 카드 효과를 읽을 수 있어요. 손을 떼면 닫히고, 한 번 누르면 열어 둘 수 있어요.']],
 ['0.19.0','세 묶음의 연계 보상',['보상 세 묶음은 각각 강한 연계·약한 연계·무연계 중 하나로 정해져요. 세 카드의 티어 합은 각각 3·4·5예요.','강한 연계에서는 같은 카드가 두 장 들어갈 수 있어요. 한 모험에서 이미 본 세 장 조합은 다시 나오지 않아요. 기본 카드 121종이 T0로 표시돼요.']],
 ['0.18.2','직업 카드 개성 강화',['아홉 직업의 대표 T1 하수인 효과를 강화했어요. 영웅 공격, 사냥, 주문 할인, 처치 보충, 대형 하수인 할인, 치유, 희생, 신병, 토템의 전략적 차이를 강화했어요.','기존 카드 ID, 비용, 티어, 시작 덱 구성과 보상 확률은 그대로예요. 적도 동일한 변경 카드 정의를 사용해요.']],
 ['0.18.1','공용 카드 밸런스 1차',['청동 수호기, 서리 망령, 허수아비골렘, 서리유리 수호병은 T2로 분류돼요. 새 시작 덱의 청동 수호기 자리를 다른 T1 2마나 카드로 교체했어요.','나룻쇠 수리공과 성벽의 거인은 아군 보호와 회복으로 차별화했고 두 대형 용족 카드의 역할도 나눴어요. 진행 중인 모험의 카드 ID와 기록은 유지해요.']],
 ['0.18.0','시작 덱 초반 전개',['모든 직업의 시작 덱에서 4코스트 공용 하수인 한 장을 1코스트 하수인 한 장으로 교체했어요. 시작 덱 15장, 전용 6장, 공용 9장, 7코스트 마무리 카드는 유지해요.','새 모험부터 적용돼요. 진행 중인 모험의 덱과 기록, 기존 카드 효과와 보상 확률은 그대로예요.']],
 ['0.17.2','설정과 음악 반복',['전체화면을 사용하지 않아도 전투 설정 버튼을 누를 수 있도록 독립 배치했어요.','설정을 오디오, 전투 연출, 화면·속도, 게임 관리로 나누고 긴 정보는 상세 화면으로 옮겼어요. 배경음악 반복과 종료 후 복구를 확인하는 검사를 추가했어요.']],
 ['0.17.1','보상 카드와 그림 표시',['보상에서 카드 그림·이름·마나·티어를 바로 보고, 한 번 누르면 전체 효과를 확인할 수 있어요.','카드와 영웅 그림의 위쪽 중심 구도를 조정하고, 상세 보기에서는 원본 비율을 유지해요. 보상 확률과 게임 규칙은 그대로예요.']],
 ['0.17.0','전투 조작과 상대 비교',['펼친 손패의 카드 능력치가 화면 밖으로 잘리지 않도록 배치했어요. 카드를 사용해도 손패는 열려 있고, 턴 종료 시 접혀요.','카드를 살펴볼 때 사용 불가 경고를 띄우지 않아요. 지도에서 정예의 특수 기믹을 바로 확인할 수 있고 턴 종료 버튼에서 현재 턴 수를 읽을 수 있어요.']],
 ['0.16.1','손패 터치와 겹침',['손패는 오른쪽 카드가 위에 놓입니다. 카드를 길게 누르면 확대되고 손을 떼면 닫힙니다.','지도와 게임 설명을 터치할 때 글자가 선택되는 현상을 수정했어요.']],
 ['0.16.0','게임 안에서 업데이트',['메인 메뉴나 전투 설정에서 배포 버전을 확인하고 업데이트할 수 있어요. 새 버전을 받으면 저장한 모험을 이어갈 수 있어요.']],
 ['0.15.0','모바일 전투 결과와 카드 선택',['전투 결과와 보상 버튼을 가로·세로 화면에 맞췄어요. 전투와 모험 기록은 같은 턴 수를 표시해요.','보상 카드를 눌러 효과를 읽고, 이 묶음 받기로 세 장을 획득하세요. 상대의 체력과 보상 확률을 비교하고 모험 덱을 마나순으로 볼 수 있어요.']],
 ['0.14.0','크롬 앱 설치',['메인 메뉴의 앱 설치를 눌러 웨이룬을 설치할 수 있어요. 앱 아이콘으로 실행하면 독립된 창에서 모험을 이어갈 수 있어요.']],
 ['0.13.0','메인 메뉴와 직업 선택',['모험 시작을 누르면 아홉 직업과 영웅 능력을 한눈에 볼 수 있어요.','저장한 모험은 메인 메뉴에서 이어갈 수 있어요. 설정, 게임 업데이트와 도움말도 이곳에 모았어요.']],
 ['0.12.0','전투 상세 보기',['확대 카드와 도움말이 생명력과 마나, 안내 말풍선을 피해 표시돼요. 하수인의 원래 능력치와 현재 상태를 비교할 수 있어요.']],
 ['0.11.0','카드 조작과 전투 기록',['손패를 펼쳐 카드를 살펴보면 사용할 마나가 강조돼요. 전투 기록에서 이전 행동을 확인할 수 있어요.']]
]
export const updates=(controls='')=>'<h2>게임 업데이트</h2>'+controls+changes.slice(0,3).map(([v,title,lines])=>'<section class="release"><h3><span>v'+v+'</span>'+title+'</h3>'+lines.map(t=>'<p>'+t+'</p>').join('')+'</section>').join('')
export const ended=r=>r?.page==='won'||r?.page==='lost'
export function mainMenu({btn,run,names,pick,resume,settings,news,help}){
 const status=run?names[run.hero]+' · '+run.step+'번째 전투 · '+(ended(run)?(run.page==='won'?'완주':'종료'):'라이프 '+run.lives):''
 return '<section class="landing" aria-label="메인 메뉴"><div class="mast">'+crest+
 '<h1>웨이룬 <span>어드벤처</span></h1></div>'+
 '<div class="launch">'+(run?btn('<strong>'+(ended(run)?'모험 결과':'이어하기')+'</strong><small>'+status+'</small>',resume,'emboss primary saved'):'')+
 btn('<strong>모험 시작</strong>',pick,'emboss '+(run?'secondary':'primary'))+'</div>'+
 '<nav class="utilities" aria-label="게임 메뉴">'+btn(icon('gear')+'설정',settings)+btn(icon('scroll')+'게임 업데이트',news)+btn(icon('book')+'도움말',help)+'</nav></section>'+
 '<span class="edition">v'+version+'</span>'
}
export function classMenu({btn,names,power,avatar,tips,open,back}){
 return '<section class="pick"><div class="pick-head">'+btn(icon('home')+'<span>메인 메뉴</span>',back,'home-btn')+'<h1>직업 선택</h1></div>'+
 '<div class="roster">'+Object.entries(names).map(([h,name],i)=>{
  const ability=power({heroClass:h})
  return btn(avatar(h)+'<span class="class-text"><strong>'+name+'</strong><span>'+ability.name+'</span><small>'+tips[i]+'</small></span>',()=>open(h,name,ability,tips[i]),'hero-choice')
 }).join('')+'</div></section>'
}
