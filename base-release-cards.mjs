// 'offers' supplies the release's effective tiers after the D132 correction.
import {cards,rules} from './base-offers.mjs'
import {indexCards} from './card-pool.mjs'
import {releasePolicy} from './release-policy.mjs'
export const collection=indexCards(cards,rules.starters,releasePolicy)
export {currentEdition as edition} from './run-edition.mjs'
export const stage=null
export {enemies} from './base-data.mjs'
export const progression=null
