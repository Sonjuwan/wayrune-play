const dawnPlaytestStorageKey=k=>'wayrune.adventure.'+k;
let enabled = false, lastAt = -Infinity;
try {
    enabled = globalThis.localStorage?.getItem(dawnPlaytestStorageKey('card-duel-battle-haptics')) === 'on';
} catch  {}
export const battleHapticsEnabled = ()=>enabled;
export function hapticSupported(device = globalThis.navigator) {
    return !!device && typeof device.vibrate === 'function' && (device.maxTouchPoints ?? 0) > 0;
}
export function stopBattleHaptics(device = globalThis.navigator) {
    try {
        if (hapticSupported(device)) device.vibrate(0);
    } catch  {}
}
export function setBattleHaptics(value) {
    enabled = value;
    lastAt = -Infinity;
    try {
        localStorage.setItem(dawnPlaytestStorageKey('card-duel-battle-haptics'), value ? 'on' : 'off');
    } catch  {}
    if (!value) stopBattleHaptics();
}
export function hapticPattern(a, feedback, seat) {
    if (feedback.kind === 'damage') {
        const primary = feedback.strength >= 1.1 ? 55 : feedback.strength >= .9 ? 38 : 24;
        if (feedback.armor) return [
            18,
            25,
            primary
        ];
        if ((feedback.extraHits ?? 0) > 0) return [
            primary,
            24,
            20,
            ...feedback.extraHits >= 2 ? [
                24,
                16
            ] : []
        ];
        return [
            primary
        ];
    }
    if (feedback.kind === 'armor') return [
        16,
        20,
        16
    ];
    if (feedback.kind === 'shield' || feedback.kind === 'blocked') return [
        12,
        20,
        12
    ];
    if (feedback.kind === 'heal' || feedback.kind === 'protect') return [
        12
    ];
    return a.kind === 'summon' && a.actor === seat ? [
        18
    ] : [];
}
function vibrate(pattern, device) {
    if (!enabled || !hapticSupported(device) || !pattern.length || globalThis.document?.hidden) return false;
    try {
        return device.vibrate(pattern);
    } catch  {
        return false;
    }
}
export function playBattleHaptic(a, feedback, seat, device = globalThis.navigator, now = performance.now()) {
    if (now - lastAt < 240) return false;
    const pattern = hapticPattern(a, feedback, seat), started = vibrate(pattern, device);
    if (started) lastAt = now;
    return started;
}
export function previewBattleHaptics(device = globalThis.navigator) {
    return vibrate([
        24,
        25,
        14
    ], device);
}
