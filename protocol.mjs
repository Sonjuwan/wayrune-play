export const REVEAL_EDGE_MS = 200, REVEAL_HOLD_MS = 1600, SECRET_REVEAL_HOLD_MS = 3800;
export const MISSILE_TIMING = {
    prepare: 800,
    flight: 500,
    read: 450,
    finish: 350
};
export const MELEE_TIMING = {
    minionPrepare: 650,
    weaponPrepare: 850,
    travel: 160,
    contact: 30,
    return: 150
};
export const AIM_TIMING = {
    draw: 180,
    hold: 1200,
    fade: 140
};
export const CAST_TIMING = {
    summon: 1300,
    charge: 800,
    flight: 480
};
export const OPPONENT_CARD_TIMING = {
    interval: 2600,
    effectPause: 400
};
export const DRAW_TIMING = {
    readable: 540,
    accelerated: 280
};
export function hasPublicFace(animation) {
    return !!animation.cardId && [
        'summon',
        'spell',
        'weapon',
        'coin'
    ].includes(animation.kind);
}
export function presentationWithReveal(animation, main, scale = 1) {
    return hasPublicFace(animation) ? Math.max(main, Math.round((2 * REVEAL_EDGE_MS + REVEAL_HOLD_MS) * scale)) : main;
}
export function battleAnimationTiming(animation) {
    const events = animation.events ?? [];
    const secrets = events.filter((event)=>event.kind === 'secretTriggered').length;
    const discards = events.filter((event)=>event.kind === 'discard').length;
    let impact, main;
    switch(animation.kind){
        case 'attack':
        case 'heroAttack':
            impact = animation.ranged ? 1150 + 600 : (animation.kind === 'heroAttack' ? MELEE_TIMING.weaponPrepare : MELEE_TIMING.minionPrepare) + MELEE_TIMING.travel;
            main = impact + (animation.ranged ? 1100 : MELEE_TIMING.contact + MELEE_TIMING.return);
            break;
        case 'spell':
            {
                const { prepare, flight, read, finish } = MISSILE_TIMING;
                const projectiles = events.filter((event)=>[
                        'damage',
                        'shield',
                        'prevented'
                    ].includes(event.kind)).length;
                impact = animation.cardId === 'starlight_barrage' ? prepare + flight : animation.area ? 1700 : (animation.heavy ? 1150 : 900) + 600;
                main = animation.cardId === 'starlight_barrage' ? prepare + projectiles * (flight + read) + finish : impact + (animation.area ? 1200 : 240);
                break;
            }
        case 'summon':
            impact = CAST_TIMING.summon;
            main = impact;
            break;
        case 'weapon':
        case 'power':
            impact = 900;
            main = 1900;
            break;
        case 'secret':
        case 'coin':
            impact = 400;
            main = 1000;
            break;
        case 'turn':
            impact = 180;
            main = 1000;
            break;
        case 'choice':
            impact = 240;
            main = 1000;
            break;
    }
    const recovery = secrets * (350 + SECRET_REVEAL_HOLD_MS + 2 * REVEAL_EDGE_MS) + discards * 1350;
    const draws = events.filter((event)=>event.kind === 'draw').length;
    return {
        duration: presentationWithReveal(animation, Math.max(main, impact + draws * DRAW_TIMING.readable)) + recovery,
        impact
    };
}
export const ANIMATION_SPEEDS = [
    'normal',
    'fast',
    'instant'
];
export function scaledBattleTiming(animation, speed = 'normal') {
    const timing = battleAnimationTiming(animation), scale = speed === 'instant' ? 0 : speed === 'fast' ? .55 : 1;
    return {
        duration: Math.round(timing.duration * scale),
        impact: Math.round(timing.impact * scale)
    };
}
