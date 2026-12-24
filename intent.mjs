const strongest=b=>[...b].sort((a,b)=>b.attack-a.attack)[0]
export function preview(s,id,late){
 const turn=Math.ceil(s.turn/2),start=id==='10E'?4:3
 if(turn<start||(turn-start)%3)return
 const [a,b]=s.players.map(p=>p.board), tribe=(m,t)=>s.catalog[m.cardId].tribe===t
 let targets=[],text='',n=0,side=1
 switch(id){
 case '02E':targets=[b.find(m=>tribe(m,'beast'))];text='야수 공격력 +2';break
 case '04':targets=b.slice(0,late?2:1);text=late?'이번 턴 공격력 +2':'영구 +1/+1';break
 case '06E':side=0;targets=[strongest(a)];text='피해 2 · 발동 시 부상 상태면 4';break
 case '08':if(late){side=0;n=Math.min(3,s.players[1].pendingOverload);targets=n?a.slice(0,2):[];text='각각 피해 '+n}
 else{const i=b.findIndex(m=>tribe(m,'totem'));if(i>=0)targets=[b[i],b[i-1],b[i+1]];text='중심 토템 생존 시 생명력 +2'}break
 case '10E':targets=[b.find(m=>m.cardId==='__squire')];text='신병 생존 시 다른 적 전체 공격력 +2';break
 case '12':targets=late?[strongest(b)]:[...a,...b];text=late?'표식 생존 시 공격력 +3, 적 영웅 +2':'발동 시 양쪽 모든 하수인 피해 1';break
 default:return
 }
 const marks=targets.filter(Boolean).map(({instanceId,enteredOrder,cardId})=>({instanceId,enteredOrder,cardId}))
 return marks.length?{id,late,n,text,side,marks}:null
}
export function fire(s,hit){
 const {id,late,n,side,marks,text}=s.intent
 delete s.intent
 const p=s.players[side],list=marks.map(t=>p.board.find(m=>m.instanceId===t.instanceId&&m.enteredOrder===t.enteredOrder&&m.cardId===t.cardId))
 const buff=(m,x)=>{m.attack+=x;m.temporaryAttack=(m.temporaryAttack||0)+x}
 const hp=(m,x)=>{m.health+=x;m.maxHealth+=x}
 const first=list[0],alive=list.filter(Boolean)
 // Report only what resolved. A transformed or resummoned unit is a new target.
 const targets=id==='12'&&!late?s.players.flatMap(q=>q.board):
  id==='10E'?(first?p.board.filter(m=>m!==first):[]):
  id==='08'&&!late&&!first?[]:alive
 const detail=id==='06E'&&first?'피해 '+(first.health<first.maxHealth?4:2):
  id==='02E'?'이번 턴 야수 공격력 +2':
  id==='10E'?'이번 턴 다른 적 하수인 공격력 +2':text
 const message=targets.length?'효과 발동 · '+detail+' ('+targets.length+'명)':'효과 불발 · 대상 없음'
 s.history.push({message,turn:s.turn,player:1})
 if(id==='12'&&!late){s.players.forEach((q,i)=>[...q.board].forEach(m=>hit(i,m,1)));return}
 if(id==='10E'){targets.forEach(m=>buff(m,2));return}
 if(id==='12'){if(first){buff(first,3);p.heroAttack+=2}return}
 for(const m of alive){
  if(id==='06E')hit(0,m,m.health<m.maxHealth?4:2)
  else if(id==='08'){if(late)hit(0,m,n);else if(first)hp(m,2)}
  else if(id==='04'&&!late){m.attack++;hp(m,1)}
  else buff(m,2)
 }
}
