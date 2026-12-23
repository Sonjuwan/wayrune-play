const dawnPlaytestStorageKey=k=>'wayrune.adventure.'+k;
export function normalizeFxQuality(value) {
    return value === 'economy' || value === 'rich' ? value : 'auto';
}
let quality = 'auto';
try {
    quality = normalizeFxQuality(globalThis.localStorage?.getItem(dawnPlaytestStorageKey('card-duel-fx-quality')));
} catch  {}
export const battleFxQuality = ()=>quality;
export function setBattleFxQuality(value) {
    quality = normalizeFxQuality(value);
    try {
        localStorage.setItem(dawnPlaytestStorageKey('card-duel-fx-quality'), quality);
    } catch  {}
}
