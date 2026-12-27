// v0.59.0 save and seeded-run contract. Changes to the next game must not
// silently change the historical deck limits, offers, prices or order.
const freeze=Object.freeze
export const releasePolicy=freeze({
  startDeck:15, minDeck:12, maxDeck:36, startLives:3, startGold:35, supplyGold:16,
  victoryGold:freeze({일반:20,정예:34,보스:40}),
  shop:freeze({prices:freeze({1:30,2:45,3:60}),heroOnlyTiers:freeze([1]),removePrice:30}),
  market:freeze({relics:2,potions:3,relicPrice:55,potionPrice:15})
})
export const economy=freeze({
  start:releasePolicy.startGold,supply:releasePolicy.supplyGold,remove:releasePolicy.shop.removePrice,
  prices:freeze(Object.values(releasePolicy.shop.prices)),victory:releasePolicy.victoryGold
})
