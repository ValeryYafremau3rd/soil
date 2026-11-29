import { transferItem } from '../../../../domain/inventory/storage/loot.ts'
import { scrapReward } from '../../../../domain/inventory/actions/scrap.ts'
import { removeStackUnit } from '../../../../domain/inventory/storage/stacks.ts'
import type { ItemActionAccess } from './dispatch/ItemActionAccess'

type ScrapAccess = Pick<ItemActionAccess,
  'snapshot' | 'definitions' | 'publish' | 'notify' | 'scraper' | 'random'
  | 'getCapacity' | 'stackLimit' | 'slotCost' | 'onStatistic' | 'onScrapped'>

/**
 * Replace one scrap unit with its rolled reward only if the complete result fits.
 * @param {ScrapAccess} access - Inventory, random and progression capabilities.
 * @param {number} slot - Carried scrap stack index.
 * @returns {void} Preserves scrap and progression when the reward cannot fit.
 */
export function scrapItem(access: ScrapAccess, slot: number): void {
  const menu = access.snapshot.menu
  if (menu && menu.kind !== 'inventory') return

  const reward = scrapReward(access.scraper(), access.definitions, access.random)
  const remaining = removeStackUnit(access.snapshot.items, slot)
  const result = reward ? transferItem(
    remaining, [reward], reward.itemId, access.getCapacity(), access.stackLimit,
    undefined, Infinity, access.slotCost,
  ) : undefined
  if (result?.remaining.length) {
    access.notify('No free room in inventory. Make room for the scrapping result.')
    return
  }

  access.publish({ ...access.snapshot, items: result?.inventory ?? remaining })
  access.onStatistic('itemsScrapped')
  if (reward) access.onScrapped()

  const message = reward
    ? `Scrapping succeeded: found ${reward.quantity} ${reward.itemId.replaceAll('-', ' ')}.`
    : 'Scrapped one item. Nothing usable was recovered.'
  access.notify(message)
}
