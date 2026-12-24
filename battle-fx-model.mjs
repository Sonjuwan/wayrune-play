import { cardArtRecipe } from './local-art-model.mjs';
export const FX_COLORS = {
    steel: [
        '#ffffff',
        '#ffd694',
        '#c26d44'
    ],
    fire: [
        '#fff3af',
        '#ff9d32',
        '#da351c'
    ],
    ice: [
        '#ffffff',
        '#71d8ff',
        '#2078df'
    ],
    lightning: [
        '#fffbdc',
        '#90d9ff',
        '#797dff'
    ],
    arcane: [
        '#ffffff',
        '#c38aff',
        '#7536f2'
    ],
    shadow: [
        '#f1c5ff',
        '#ad6be2',
        '#451550'
    ],
    holy: [
        '#fffbd5',
        '#ffdf61',
        '#e7a731'
    ],
    nature: [
        '#efffc0',
        '#a8e375',
        '#318d48'
    ],
    gold: [
        '#fff9d1',
        '#f6bc55',
        '#aa6134'
    ],
    dust: [
        '#fff4ce',
        '#d5b78b',
        '#8d6346'
    ]
};
export function fxRenderBudget(width, height, deviceDpr, cores, reduced, quality = 'auto') {
    const w = Math.max(1, Number.isFinite(width) ? width : 1), h = Math.max(1, Number.isFinite(height) ? height : 1), compact = w <= 660, limited = typeof cores === 'number' && Number.isFinite(cores) && cores > 0 && cores <= 4;
    const requested = Number.isFinite(deviceDpr) && deviceDpr > 0 ? deviceDpr : 1;
    const economy = quality === 'economy', rich = quality === 'rich' && !reduced && !limited;
    const pixels = economy ? 800_000 : rich && compact ? 1_800_000 : compact || limited || reduced ? 1_200_000 : 3_200_000;
    const maxDpr = economy ? 1.1 : rich && compact ? 1.75 : compact || limited || reduced ? 1.5 : 2;
    const particleDensity = reduced ? 0 : economy ? .35 : rich ? compact ? .9 : 1.25 : compact || limited ? .65 : 1;
    return {
        dpr: Math.min(requested, maxDpr, Math.sqrt(pixels / (w * h))),
        particleDensity,
        frameInterval: economy || reduced || limited ? 1000 / 30 : 0
    };
}
export function fxFramePressure(previous, deltaMs) {
    return Number.isFinite(deltaMs) && deltaMs >= 50 ? Math.min(3, previous + 1) : 0;
}
export function fxNeedsCanvasAnimation(animation, impacts) {
    return animation.kind !== 'turn' && animation.kind !== 'choice' || impacts.length > 0 || !!animation.events?.some((e)=>e.kind === 'secretTriggered' || e.kind === 'deathrattle' || e.kind === 'fatigue');
}
export const FX_AUTO_RECOVERY_MS = 8000;
export function fxAutoAdaptation(previousUntil, now, pressure, quality, reduced) {
    if (quality !== 'auto' || reduced || !Number.isFinite(now)) return {
        active: false,
        until: 0
    };
    const until = pressure >= 3 ? now + FX_AUTO_RECOVERY_MS : Number.isFinite(previousUntil) && previousUntil > now ? previousUntil : 0;
    return {
        active: until > now,
        until
    };
}
export function fxCanvasGeometryChanged(width, height, nextWidth, nextHeight) {
    return ![
        width,
        height,
        nextWidth,
        nextHeight
    ].every((n)=>Number.isFinite(n) && n > 0) || Math.abs(width - nextWidth) > 1 || Math.abs(height - nextHeight) > 1;
}
const powerTheme = {
    pirate: 'steel',
    warrior: 'steel',
    shaman: 'lightning',
    rogue: 'steel',
    paladin: 'holy',
    hunter: 'nature',
    druid: 'nature',
    warlock: 'shadow',
    mage: 'fire',
    priest: 'holy'
};
export function animationTheme(animation, card, heroClass) {
    if (animation.kind === 'attack' || animation.kind === 'heroAttack' || animation.kind === 'weapon') return 'steel';
    if (animation.kind === 'summon' && !card) return 'dust';
    if (animation.kind === 'secret') return 'shadow';
    if (animation.kind === 'coin') return 'gold';
    if (animation.kind === 'power') return heroClass ? powerTheme[heroClass] : 'arcane';
    if (!card) return 'arcane';
    const recipe = cardArtRecipe(card), effects = card.kind === 'spell' ? card.choices?.[animation.choice ?? -1]?.effects ?? card.effects ?? [] : [];
    if (effects.some((e)=>e.kind === 'freeze') || recipe.subject === 'ice' || recipe.theme === 'frost') return 'ice';
    if (/lightning|storm|shock|thunder|overload/.test(card.id) || recipe.subject === 'lightning') return 'lightning';
    if (effects.some((e)=>e.kind === 'heal' || e.kind === 'healFull')) return 'holy';
    if (/pyro|fire|flame|lava|infernal|ember/.test(card.id) || recipe.subject === 'fire' || recipe.subject === 'fireball') return 'fire';
    if (recipe.theme === 'abyss') return 'shadow';
    if (recipe.theme === 'forest' || recipe.subject === 'nature') return 'nature';
    if (recipe.theme === 'gold' || recipe.subject === 'holy') return 'holy';
    return recipe.theme === 'steel' ? 'steel' : 'arcane';
}
export function impactFeedback(animation, impacts) {
    let hits = 0, peak = 0, armor = 0, peakArmor = 0, extraHits = 0;
    let shield = false, heal = false, protect = false, death = false;
    for (const i of impacts){
        const amount = i.amount ?? 0;
        if (i.kind === 'damage' && amount > 0) {
            hits++;
            peak = Math.max(peak, amount);
            extraHits = Math.max(extraHits, (i.hitCount ?? 1) - 1);
        } else if (i.kind === 'armorHit' && amount > 0) {
            armor++;
            peakArmor = Math.max(peakArmor, amount);
            extraHits = Math.max(extraHits, (i.hitCount ?? 1) - 1);
        }
        if (i.kind === 'shield') shield = true;
        if (i.kind === 'heal') heal = true;
        if (i.kind === 'shieldGain' || i.kind === 'armorGain') protect = true;
        if (i.kind === 'leave' && i.death) death = true;
    }
    extraHits = Math.min(3, extraHits);
    if (peak > 0) {
        const strength = Math.min(1.45, .65 + peak * .055 + Math.min(3, hits - 1) * .10);
        return {
            kind: 'damage',
            strength,
            shake: Math.min(10, Math.round(2 + peak * .65 + Math.min(3, hits - 1))),
            ...armor ? {
                armor: true
            } : {},
            ...extraHits ? {
                extraHits
            } : {}
        };
    }
    if (armor) return {
        kind: 'armor',
        strength: Math.min(1.1, .55 + peakArmor * .045),
        shake: Math.min(4, 1 + Math.ceil(peakArmor / 5)),
        ...extraHits ? {
            extraHits
        } : {}
    };
    if (animation.blocked) return {
        kind: 'blocked',
        strength: .65,
        shake: 2
    };
    if (shield) return {
        kind: 'shield',
        strength: .75,
        shake: 0
    };
    if (heal) return {
        kind: 'heal',
        strength: .8,
        shake: 0
    };
    if (protect) return {
        kind: 'protect',
        strength: .75,
        shake: 0
    };
    return {
        kind: 'neutral',
        strength: 1,
        shake: death ? 4 : 0
    };
}
export function defenseImpactLabel(impact) {
    if (impact.kind === 'armorHit') return `방어도 −${impact.amount ?? 0}`;
    if (impact.kind === 'armorGain') return `방어도 +${impact.amount ?? 0}`;
    if (impact.kind === 'shieldGain') return '보호막 획득';
    if (impact.kind === 'shield') return '보호막 소모';
    if (impact.kind === 'freeze') return '빙결';
    if (impact.kind === 'silence') return '침묵';
    return null;
}
export function clipBoardFxAnchor(bounds, clip) {
    if (![
        bounds.left,
        bounds.right,
        bounds.top,
        bounds.bottom,
        clip.left,
        clip.right,
        clip.top,
        clip.bottom
    ].every(Number.isFinite) || bounds.right <= bounds.left || bounds.bottom <= bounds.top || clip.right <= clip.left || clip.bottom <= clip.top) return;
    const top = Math.max(bounds.top, clip.top), bottom = Math.min(bounds.bottom, clip.bottom);
    if (bottom <= top) return;
    const y = (top + bottom) / 2, margin = Math.min(8, (clip.right - clip.left) / 2);
    if (bounds.right <= clip.left) return {
        x: clip.left + margin,
        y,
        fullyVisible: false,
        edge: 'left'
    };
    if (bounds.left >= clip.right) return {
        x: clip.right - margin,
        y,
        fullyVisible: false,
        edge: 'right'
    };
    return {
        x: (Math.max(bounds.left, clip.left) + Math.min(bounds.right, clip.right)) / 2,
        y,
        fullyVisible: bounds.left >= clip.left && bounds.right <= clip.right && bounds.top >= clip.top && bounds.bottom <= clip.bottom
    };
}
export function fxEdgeMarkerLabel(marker, seat) {
    const text = `${marker.side === seat ? '아군' : '상대'} ${marker.count}명`;
    return marker.edge === 'left' ? `◀ ${text}` : `${text} ▶`;
}
export function fxEdgeMarkerBounds(marker, width, height) {
    const w = Math.min(Math.max(1, width), Math.min(112, Math.max(16, width / 2 - 4)));
    const h = Math.min(20, Math.max(1, height));
    return {
        w,
        h,
        x: Math.max(0, Math.min(width - w, marker.edge === 'left' ? marker.x : marker.x - w)),
        y: Math.max(0, Math.min(height - h, marker.y - 34))
    };
}
export function offscreenFxMarkers(impacts, positionFor) {
    const markers = new Map(), seen = new Set();
    for (const impact of impacts){
        const targetKey = key(impact.target), p = positionFor(impact.target);
        if (!p?.edge || seen.has(targetKey)) continue;
        seen.add(targetKey);
        const id = `${impact.side}:${p.edge}`, old = markers.get(id);
        if (old) old.count++;
        else markers.set(id, {
            edge: p.edge,
            side: impact.side,
            count: 1,
            x: p.x,
            y: p.y
        });
    }
    return [
        ...markers.values()
    ];
}
export function layoutImpactLabels(groups, width, height) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 12 || height < 12) return [];
    const result = [], compact = width <= 660;
    for (const group of groups){
        const p = group.position;
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        let left = 0, right = width;
        for (const other of groups){
            if (other === group || !Number.isFinite(other.position.y) || Math.abs(other.position.y - p.y) > (compact ? 38 : 60)) continue;
            const x = other.position.x;
            if (!Number.isFinite(x)) continue;
            if (x < p.x) left = Math.max(left, (x + p.x) / 2);
            else if (x > p.x) right = Math.min(right, (x + p.x) / 2);
        }
        left = Math.max(0, Math.min(width - 4, left));
        right = Math.max(left + 4, Math.min(width, right));
        const margin = Math.min(3, (right - left) / 4), maxWidth = Math.max(1, Math.min(right - left - 2 * margin, compact ? 110 : 155)), x = Math.max(left + maxWidth / 2 + margin, Math.min(right - maxWidth / 2 - margin, p.x));
        const labels = [], repeats = Math.max(0, ...group.impacts.map((i)=>i.hitCount ?? 0));
        const small = Math.max(10, Math.min(compact ? 14 : 18, maxWidth / 3)), large = Math.max(14, Math.min(compact ? 30 : 39, maxWidth * .64));
        if (repeats > 1) labels.push({
            kind: 'repeat',
            text: `${repeats}연타`,
            fontSize: small
        });
        for (const kind of [
            'damage',
            'heal'
        ])for (const impact of group.impacts)if (impact.kind === kind && (impact.amount ?? 0) > 0) labels.push({
            kind,
            text: (kind === 'damage' ? '−' : '+') + impact.amount,
            fontSize: large
        });
        for (const impact of group.impacts){
            for (const text of statusLabels(impact))labels.push({
                kind: 'defense',
                text: maxWidth < 65 && impact.kind === 'shield' ? '보호막−' : maxWidth < 65 && impact.kind === 'shieldGain' ? '보호막+' : text,
                fontSize: small
            });
        }
        let total = labels.reduce((n, label)=>n + label.fontSize + 7, 0);
        const factor = Math.min(1, (height - 8) / Math.max(1, total));
        total *= factor;
        let top = Math.max(4, Math.min(height - total - 4, p.y - total / 2 - 6));
        const floatUp = Math.min(10, top - 4);
        for (const label of labels){
            const row = (label.fontSize + 7) * factor;
            result.push({
                ...label,
                x,
                y: top + row / 2,
                fontSize: label.fontSize * factor,
                maxWidth,
                floatUp
            });
            top += row;
        }
    }
    return result;
}
const key = (target)=>target.kind === 'hero' ? 'h' + target.player : 'm' + target.instanceId;
export function impactChanges(before, after, seat, events) {
    const result = [], enemy = seat === 0 ? 1 : 0;
    const boards = [
        ...before.self.board,
        ...before.opponent.board
    ], nextBoards = [
        ...after.self.board,
        ...after.opponent.board
    ];
    const old = new Map(boards.map((m)=>[
            m.instanceId,
            m
        ])), next = new Map(nextBoards.map((m)=>[
            m.instanceId,
            m
        ]));
    for (const [side, prior, now] of [
        [
            seat,
            before.self,
            after.self
        ],
        [
            enemy,
            before.opponent,
            after.opponent
        ]
    ]){
        const target = {
            kind: 'hero',
            player: side
        }, delta = now.health - prior.health;
        if (delta && !events) result.push({
            side,
            target,
            kind: delta < 0 ? 'damage' : 'heal',
            amount: Math.abs(delta)
        });
        if (prior.heroFrozenThroughTurn === undefined && now.heroFrozenThroughTurn !== undefined) result.push({
            side,
            target,
            kind: 'freeze'
        });
        if (now.armor > prior.armor) result.push({
            side,
            target,
            kind: 'armorGain',
            amount: now.armor - prior.armor
        });
        if (!events && now.armor < prior.armor && now.heroForm === prior.heroForm) result.push({
            side,
            target,
            kind: 'armorHit',
            amount: prior.armor - now.armor
        });
        for (const m of prior.board){
            const target = {
                kind: 'minion',
                instanceId: m.instanceId
            }, n = next.get(m.instanceId);
            if (!n) {
                result.push({
                    side,
                    target,
                    kind: 'leave',
                    ...events ? {
                        death: events.some((e)=>e.kind === 'death' && key(e.target) === key(target))
                    } : {}
                });
                continue;
            }
            if (!m.silenced && n.silenced) result.push({
                side,
                target,
                kind: 'silence'
            });
            if (m.cardId !== n.cardId) {
                result.push({
                    side,
                    target,
                    kind: 'transform'
                });
                continue;
            }
            if (m.health !== n.health && !events) result.push({
                side,
                target,
                kind: n.health < m.health ? 'damage' : 'heal',
                amount: Math.abs(n.health - m.health)
            });
            const hadShield = !!m.keywords?.includes('divineShield'), hasShield = !!n.keywords?.includes('divineShield');
            if (hadShield && !hasShield && !events && !!m.silenced === !!n.silenced) result.push({
                side,
                target,
                kind: 'shield'
            });
            if (!hadShield && hasShield) result.push({
                side,
                target,
                kind: 'shieldGain'
            });
            if (m.attack !== n.attack || m.maxHealth !== n.maxHealth) result.push({
                side,
                target,
                kind: 'buff',
                attackDelta: n.attack - m.attack,
                maxDelta: n.maxHealth - m.maxHealth
            });
            if (m.frozenThroughTurn === undefined && n.frozenThroughTurn !== undefined) result.push({
                side,
                target,
                kind: 'freeze'
            });
        }
        for (const m of now.board)if (!old.has(m.instanceId)) result.push({
            side,
            target: {
                kind: 'minion',
                instanceId: m.instanceId
            },
            kind: 'summon'
        });
    }
    if (events) {
        const totals = new Map(), hitCounts = new Map();
        const legacyArmor = new Map();
        for (const [side, prior, now] of [
            [
                seat,
                before.self,
                after.self
            ],
            [
                enemy,
                before.opponent,
                after.opponent
            ]
        ]){
            const heroHits = events.filter((e)=>e.kind === 'damage' && e.target.kind === 'hero' && e.target.player === side);
            if (prior.heroForm === now.heroForm && heroHits.every((e)=>e.kind === 'damage' && e.armorAbsorbed === undefined)) legacyArmor.set(side, Math.max(0, prior.armor - now.armor));
        }
        const append = (e, kind, amount)=>{
            if (!(amount > 0)) return;
            const id = kind + key(e.target), existing = totals.get(id);
            if (existing) existing.amount = (existing.amount ?? 0) + amount;
            else totals.set(id, {
                kind,
                side: e.side,
                target: e.target,
                amount
            });
        };
        for (const e of events)if (e.kind === 'damage' || e.kind === 'heal') {
            if (e.kind === 'damage' && e.amount > 0) {
                const id = key(e.target);
                hitCounts.set(id, (hitCounts.get(id) ?? 0) + 1);
            }
            if (e.kind === 'damage' && e.target.kind === 'hero') {
                const fallback = legacyArmor.get(e.side) ?? 0, absorbed = Math.min(e.amount, Math.max(0, e.armorAbsorbed ?? fallback));
                if (e.armorAbsorbed === undefined) legacyArmor.set(e.side, Math.max(0, fallback - absorbed));
                if (e.lethalHealth !== undefined) append(e, 'damage', e.amount);
                else {
                    append(e, 'armorHit', absorbed);
                    append(e, 'damage', e.amount - absorbed);
                }
            } else append(e, e.kind, e.amount);
        } else if (e.kind === 'shield' && !result.some((i)=>i.kind === 'shield' && key(i.target) === key(e.target))) result.push({
            kind: 'shield',
            side: e.side,
            target: e.target
        });
        for (const impact of totals.values()){
            const count = hitCounts.get(key(impact.target)) ?? 0;
            if (impact.kind !== 'heal' && count > 1) impact.hitCount = count;
            result.push(impact);
        }
    }
    return result;
}
export function departureVisual(impact) {
    return impact.kind === 'leave' && impact.death === true ? 'death' : 'exit';
}
export function departureSoundKind(impacts) {
    if (impacts.some((i)=>i.kind === 'leave' && i.death === true)) return 'death';
    return impacts.some((i)=>i.kind === 'leave' && i.death === false) ? 'exit' : null;
}
export function summonVisuals(before, after, seat, catalog) {
    const existing = new Set([
        ...before.self.board,
        ...before.opponent.board
    ].map((m)=>m.instanceId));
    const result = new Map();
    for (const [side, board] of [
        [
            seat,
            after.self.board
        ],
        [
            seat === 0 ? 1 : 0,
            after.opponent.board
        ]
    ]){
        board.forEach((m, index)=>{
            if (!existing.has(m.instanceId)) result.set(m.instanceId, {
                side,
                index,
                count: board.length,
                theme: animationTheme({
                    kind: 'summon',
                    actor: side,
                    revision: after.revision,
                    cardId: m.cardId
                }, catalog[m.cardId])
            });
        });
    }
    return result;
}
export function projectedSummonX(center, rowWidth, index, count) {
    return center + (index - (count - 1) / 2) * Math.min(125, rowWidth / Math.max(1, count));
}
export function createImpactLabelCache(impacts, width, height) {
    const groups = new Map();
    for (const impact of impacts){
        if (impact.kind !== 'damage' && impact.kind !== 'heal' && !statusLabels(impact).length) continue;
        const id = key(impact.target), group = groups.get(id);
        if (group) group.impacts.push(impact);
        else groups.set(id, {
            target: impact.target,
            impacts: [
                impact
            ]
        });
    }
    const anchors = new Map();
    let labels = [], dirty = true;
    return (positionFor)=>{
        for (const [id, group] of groups){
            const p = positionFor(group.target), old = anchors.get(id);
            if (p && (!old || p.x !== old.x || p.y !== old.y)) {
                anchors.set(id, {
                    x: p.x,
                    y: p.y
                });
                dirty = true;
            } else if (!p && old) {
                anchors.delete(id);
                dirty = true;
            }
        }
        if (dirty) {
            labels = layoutImpactLabels([
                ...groups
            ].flatMap(([id, group])=>{
                const position = anchors.get(id);
                return position ? [
                    {
                        key: id,
                        position,
                        impacts: group.impacts
                    }
                ] : [];
            }), width, height);
            dirty = false;
        }
        return labels;
    };
}
export function fxRandom(seed) {
    const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
}
export function createParticleCache() {
    const cached = new Map();
    return (seed, scale, count)=>{
        const id = `${seed}:${scale}`;
        let particles = cached.get(id);
        if (!particles) {
            particles = [];
            cached.set(id, particles);
        }
        for(let i = particles.length; i < count; i++){
            const angle = fxRandom(seed + i * 3) * Math.PI * 2;
            particles.push({
                angle,
                cos: Math.cos(angle),
                sin: Math.sin(angle),
                velocity: (.45 + fxRandom(seed + i * 3 + 1)) * scale,
                size: (2 + 5 * fxRandom(seed + i * 3 + 2)) * scale
            });
        }
        return particles;
    };
}
function statusLabels(hit) {
    if (hit.kind === 'transform') return [
        '변이'
    ];
    if (hit.kind !== 'buff') return [
        defenseImpactLabel(hit)
    ].filter(Boolean);
    const signed = (n)=>n > 0 ? '+' + n : '−' + Math.abs(n);
    return [
        hit.attackDelta ? '공격 ' + signed(hit.attackDelta) : '',
        hit.maxDelta ? '최대 생명 ' + signed(hit.maxDelta) : ''
    ].filter(Boolean);
}
