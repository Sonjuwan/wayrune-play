// 'offers' supplies the release's effective tiers after the D132 correction.
import {cards,rules} from './offers.mjs'
import {indexCards} from './card-pool.mjs'
import {releasePolicy} from './release-policy.mjs'
export const collection=indexCards(cards,rules.starters,releasePolicy)
export const edition=undefined
export const stage=null
export {enemies} from './data.mjs'
export const progression=null
