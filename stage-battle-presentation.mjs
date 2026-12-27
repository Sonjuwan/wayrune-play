import { countDeckCards } from './stage-engine.mjs';
import { boardReservations } from './pirate-trial.mjs';
function boardFace(m) {
    const { instanceId, cardId, attack, health, maxHealth, attacksRemaining, attacksMadeThisTurn, summonedTurn, silenced, frozenThroughTurn, immuneThisTurn, temporaryCharge, bonusSpellDamage, auraAttack, auraHealth } = m;
    return {
        instanceId,
        cardId,
        attack,
        health,
        maxHealth,
        attacksRemaining,
        attacksMadeThisTurn,
        summonedTurn,
        silenced,
        frozenThroughTurn,
        immuneThisTurn,
        temporaryCharge,
        bonusSpellDamage,
        auraAttack,
        auraHealth,
        keywords: m.keywords ? [
            ...m.keywords
        ] : undefined
    };
}
function publicBoard(s, side) {
    const { board, health, armor, heroPowerUsed, heroAttack, heroImmuneThisTurn, heroFrozenThroughTurn, heroForm, maxHealth, weapon, secrets, mana, maxMana, lockedMana, pendingOverload } = s.players[side];
    return {
        board: board.map(boardFace),
        hero: {
            health,
            armor,
            heroPowerUsed,
            heroAttack,
            heroImmuneThisTurn,
            heroFrozenThroughTurn,
            heroForm,
            maxHealth,
            mana,
            maxMana,
            lockedMana,
            pendingOverload,
            weapon: weapon ? {
                attack: weapon.attack,
                durability: weapon.durability,
                cardId: weapon.cardId
            } : null
        },
        secretCount: secrets.length,
        boardReservations: boardReservations(s, side)
    };
}
const limit = 192;
const privateSteps = new WeakMap();
export function presentationForSeat(presentation, seat) {
    if (!presentation) return undefined;
    const own = privateSteps.get(presentation)?.[seat];
    return own ? {
        ...presentation,
        ...own
    } : presentation;
}
export function recordBattlePresentation(before, match) {
    let last = [
        publicBoard(before, 0),
        publicBoard(before, 1)
    ];
    const known = new Map(last.flatMap((frame)=>frame.board).map((m)=>[
            m.instanceId,
            new Set([
                m.cardId
            ])
        ]));
    const steps = [], events = [], causes = [];
    const hands = [
        {},
        {}
    ];
    const decks = [
        {},
        {}
    ];
    const remaining = [
        countDeckCards(before.players[0].deck),
        countDeckCards(before.players[1].deck)
    ];
    let complete = true, contact, batch = 0;
    const publicSource = (source)=>source.kind === 'minion' && !known.get(source.instanceId)?.has(source.cardId) ? {
            kind: 'anonymous',
            side: source.side
        } : source;
    const visualFrame = (event, state)=>{
        if (!complete) return;
        if (steps.length >= limit) {
            complete = false;
            return;
        }
        try {
            const next = [
                publicBoard(state, 0),
                publicBoard(state, 1)
            ];
            const change = [
                {},
                {}
            ];
            for (const side of [
                0,
                1
            ]){
                const old = last[side], now = next[side];
                if (JSON.stringify(old.board) !== JSON.stringify(now.board)) change[side].board = now.board;
                if (JSON.stringify(old.hero) !== JSON.stringify(now.hero)) change[side].hero = now.hero;
                if (old.secretCount !== now.secretCount) change[side].secretCount = now.secretCount;
                if (JSON.stringify(old.boardReservations) !== JSON.stringify(now.boardReservations)) change[side].boardReservations = now.boardReservations;
                for (const m of now.board){
                    const faces = known.get(m.instanceId) ?? new Set();
                    faces.add(m.cardId);
                    known.set(m.instanceId, faces);
                }
            }
            if ('target' in event && event.target.kind === 'minion' && !known.has(event.target.instanceId)) {
                complete = false;
                return;
            }
            if (event.kind === 'causeOpened') event = {
                ...event,
                source: publicSource(event.source)
            };
            const changed = change.some((p)=>Object.keys(p).length > 0);
            if (event.kind === 'effectSettled') {
                batch++;
                if (!changed) return;
            }
            if (event.kind === 'causeOpened' || event.kind === 'causeClosed') batch++;
            if (event.kind === 'combat') contact = steps.length;
            const id = steps.length;
            let draw;
            for (const side of [
                0,
                1
            ]){
                const next = countDeckCards(state.players[side].deck);
                if (JSON.stringify(next) !== JSON.stringify(remaining[side])) {
                    decks[side][id] = next;
                    remaining[side] = next;
                }
            }
            if (event.kind === 'draw') {
                const player = state.players[event.side];
                draw = {
                    batch,
                    deckCount: player.deck.length,
                    handCount: player.hand.length
                };
                hands[event.side][id] = structuredClone(player.hand);
            }
            steps.push({
                id,
                draw,
                cause: causes.at(-1),
                simultaneous: causes.length === 0 && [
                    'damage',
                    'shield',
                    'prevented'
                ].includes(event.kind) ? contact : undefined,
                event,
                ...changed ? {
                    change
                } : {}
            });
            if (event.kind === 'combatResolved') contact = undefined;
            if (event.kind === 'causeOpened') causes.push(id);
            else if (event.kind === 'causeClosed' && causes.pop() === undefined) complete = false;
            last = next;
        } catch  {
            complete = false;
        }
    };
    const visualEvent = (event)=>{
        if (events.length < limit) events.push(event);
    };
    return {
        visualFrame,
        visualEvent,
        finish (after) {
            const valid = complete && causes.length === 0 && contact === undefined;
            const presentation = {
                match,
                actionId: match + ':' + after.revision,
                beforeRevision: before.revision,
                afterRevision: after.revision,
                complete: valid,
                steps: valid ? steps : []
            };
            const own = (side)=>({
                    ...Object.keys(hands[side]).length ? {
                        ownDrawHands: hands[side]
                    } : {},
                    ...Object.keys(decks[side]).length ? {
                        ownDeckRemaining: decks[side]
                    } : {}
                });
            if (valid) privateSteps.set(presentation, [
                own(0),
                own(1)
            ]);
            return {
                events: valid ? events : undefined,
                presentation
            };
        }
    };
}
