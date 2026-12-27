import {getPlayerView} from './stage-engine.mjs'
import {describeAcceptedAction} from './battle-animation.mjs'
import {presentationForSeat,recordBattlePresentation} from './stage-battle-presentation.mjs'
import {makePresentationPlan} from './battle-presentation-plan.mjs'
import {scaledBattleTiming} from './protocol.mjs'
export const record=(s,code='adventure')=>recordBattlePresentation(s,code)
export function accepted(s,a,trace){
 const {events,presentation}=trace.finish(trace.result)
 return describeAcceptedAction(s,trace.result,a.type==='concede'?0:s.activePlayer,a,events,presentationForSeat(presentation,0))
}
export function plan(s,a,trace,speed='normal'){
 const end=trace.result,animation=accepted(s,a,trace)
 const room=x=>({seat:0,code:'adventure',mode:'bot',animationSpeed:speed,state:getPlayerView(x,0)})
 const before=room(s),after=room(end)
 if(!animation)return {frames:[],duration:0,before,after}
 const sequence=makePresentationPlan(before,after,animation)
 const fallback=()=>{const timing=scaledBattleTiming(animation,speed)
  return {duration:timing.duration,frames:[{at:0,fx:{animation,before,after,...timing}}]}}
 return {...(sequence||fallback()),animation,before,after}
}
