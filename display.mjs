// Classic 0.414 card-names.ts for D092 cards and tokens. Never mutate engine data.
const labels={
  "clockwork_smith": "태엽 장치 정비사",
  "rocket_raider": "로켓 돌격병",
  "tirion_fordring": "맹세의 기사",
  "draft_neutral_9": "포구 약초꾼",
  "draft_neutral_10": "용광로의 불씨",
  "draft_neutral_15": "봉인실의 계약자",
  "draft_neutral_16": "협곡의 잠든 석상",
  "draft_neutral_29": "폐촌의 성난비늘",
  "draft_neutral_37": "수몰지 인형술사",
  "draft_neutral_41": "밀밭 둑의 잠복자",
  "draft_neutral_58": "서리숲의 거울",
  "draft_neutral_59": "들판의 망자 군주",
  "draft_neutral_67": "뿌리굴 포식자",
  "__squire": "은빛 성기사단 신병",
  "__stone_totem": "돌발톱 토템",
  "__flame_totem": "불타는 토템",
  "__magic_totem": "천벌의 토템"
}
export const displayCardName=card=>labels[card.id]??card.name
export const speeds={normal:'보통',fast:'빠르게',instant:'즉시 진행'}
export function nextSpeed(speed){
 const next={normal:'fast',fast:'instant',instant:'normal'}[speed]||'fast'
 try{localStorage.setItem('wayrune.speed',next)}catch{}
 return next
}
