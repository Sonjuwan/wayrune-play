// Each pair replaces four common cards in this encounter only. Enemy cards
// belong to the encounter deck and never enter player rewards or discovery.
const buff=(target,attack,health)=>({kind:'buff',target,attack,health})
const draw={kind:'draw',amount:1}
const summon=cardId=>({kind:'summon',cardId,count:1})
const heal=(target,amount)=>({kind:'heal',target,amount})
const hit=(target,amount)=>({kind:'damage',target,amount})
const unit=(name,cost,attack,health,description,extra={})=>({name,kind:'minion',cost,attack,health,tribe:'none',description,...extra})
const spell=(name,cost,description,effects,targetRule)=>({name,kind:'spell',cost,description,effects,...(targetRule?{targetRule}:{})})
const hound='wr_foe_02_a'
const encounters={
 '01':[unit('이끼 묘목',1,1,1,'내 턴이 시작될 때 생명력을 +1 얻습니다.',{startTurn:[buff('self',0,1)]}),
       unit('묘목 울타리꾼',2,1,3,'도발.',{keywords:['taunt']})],
 '02':[unit('갈대숲 들개',1,1,2,'',{tribe:'beast'}),
       spell('몰이 신호',1,'이번 턴에 아군 야수 하나에게 공격력을 +2 부여합니다.',[{kind:'temporaryAttack',target:'chosen',amount:2}],'friendlyBeastMinion')],
 '03':[unit('철문 경비병',2,2,3,'도발.',{keywords:['taunt']}),
       unit('판금 수선공',2,2,2,'전투의 함성: 아군 하수인 하나의 생명력을 3 회복합니다.',{targetRule:'friendlyMinion',battlecry:[heal('chosen',3)]})],
 '05':[unit('바늘골 연락책',2,2,2,'전투의 함성: 카드를 한 장 뽑습니다.',{battlecry:[draw]}),
       spell('은실 올가미',1,'적 하수인 하나에게 피해를 1 줍니다. 연계: 피해를 2 더 줍니다.',[hit('chosen',1),{...hit('chosen',2),condition:{kind:'combo'}}],'enemyMinion')],
 '06':[unit('서리창 척후병',2,2,1,'전투의 함성: 적 하수인 하나를 빙결시킵니다.',{targetRule:'enemyMinion',battlecry:[{kind:'freeze',target:'chosen'}]}),
       spell('얼음 쐐기',1,'적 하수인 하나에게 피해를 1 줍니다. 빙결 상태면 피해를 2 더 줍니다.',[hit('chosen',1),{...hit('chosen',2),condition:{kind:'chosenFrozen'}}],'enemyMinion')],
 '07':[unit('잔불 심지',1,1,1,'죽음의 메아리: 적 영웅에게 피해를 1 줍니다.',{deathrattle:[hit('enemyHero',1)]}),
       spell('재의 봉헌',1,'아군 하수인 하나를 처치하고 카드를 두 장 뽑습니다.',[{kind:'destroy',target:'chosen'},{kind:'draw',amount:2}],'friendlyMinion')],
 '09':[unit('설봉 순례자',2,2,4,''),
       unit('설봉 종지기',3,2,3,'다른 아군 하수인이 치유될 때마다 그 하수인에게 공격력을 +1 부여합니다.',{triggers:[{event:'friendlyMinionHealed',effects:[buff('eventTarget',1,0)]}]})],
 '10':[unit('석양의 기수 후보',2,1,2,'전투의 함성: 1/1 신병을 소환합니다.',{battlecry:[summon('__squire')]}),
       spell('야전 임관',2,'아군 신병 하나에게 +2/+2를 부여합니다.',[buff('chosen',2,2)],'friendlyRecruitMinion')],
 '11':[spell('깊은 뿌리',2,'빈 마나 수정을 하나 얻습니다.',[{kind:'gainCrystal',amount:1}]),
       unit('성벽 뿌리수호자',6,4,8,'도발.',{keywords:['taunt']})],
 '02E':[unit('쌍니의 추적견',2,2,3,'',{tribe:'beast'}),
        unit('쌍니 무리어미',4,3,4,'다른 아군 야수가 공격하고 살아남으면 턴마다 한 번 1/2 갈대숲 들개를 소환합니다.',{tribe:'beast',triggers:[{event:'friendlySurvivingMinionAttacked',tribe:'beast',oncePerTurn:true,effects:[summon(hound)]}]})],
 '06E':[spell('유리종 파편',1,'적 하수인 하나에게 피해를 1 줍니다. 카드를 한 장 뽑습니다.',[hit('chosen',1),draw],'enemyMinion'),
        unit('금 간 종의 추격자',3,3,2,'전투의 함성: 부상당한 적 하수인 하나에게 피해를 2 줍니다.',{targetRule:'enemyDamagedMinion',battlecry:[hit('chosen',2)]})],
 '10E':[unit('황혼의 나팔수',2,2,1,'전투의 함성: 1/1 신병을 소환합니다.',{battlecry:[summon('__squire')]}),
        unit('황혼의 호위기수',4,3,4,'도발. 전투의 함성: 아군 신병 하나에게 생명력을 +2 부여합니다.',{keywords:['taunt'],targetRule:'friendlyRecruitMinion',battlecry:[buff('chosen',0,2)]})],
 '04':[unit('물문장 선봉',2,1,4,'도발.',{keywords:['taunt']}),
       unit('수문 기수',4,3,3,'전투의 함성: 양옆 하수인에게 +1/+1을 부여합니다.',{battlecry:[buff('adjacent',1,1)]})]
}
export const foeCards=Object.entries(encounters).flatMap(([id,pair])=>pair.map((card,i)=>({
 ...card,id:'wr_foe_'+id.toLowerCase()+'_'+(i?'b':'a'),class:'neutral',rarity:'basic',collectible:false
})))
export function encounterDeck(enemy,byId){
 const source=enemy.deck.map(id=>byId.get(id))
 if(!encounters[enemy.id])return {ids:source.map(c=>c.key),exclusive:[]}
 const exclusive=['a','b'].map(suffix=>'wr_foe_'+enemy.id.toLowerCase()+'_'+suffix)
 let replaced=0
 return {exclusive,ids:source.map(c=>c.hero==='neutral'&&replaced<4?exclusive[replaced++%2]:c.key)}
}
