import type { InventoryItemDefinition } from '../../../../../domain/inventory/items'
import type { StatusController } from '../../../../contracts/character/status'
import type { StatisticsController } from '../../../../contracts/character/statistics'
import type { InventoryAccess } from '../../access/InventoryAccess'
import type { InventoryWeapons } from '../../InventoryWeapons'

/** Internal item-use capabilities; inventory publication stays owned by InventoryService. */
export interface ItemActionAccess extends InventoryAccess {
  /**
   * Check whether the hero meets this item's use requirements.
   * @param {InventoryItemDefinition} definition - Selected item's authored requirements.
   * @param {boolean} [notify] - Whether a failure should display feedback.
   * @returns {boolean} Whether the action may proceed.
   */
  meetsRequirement(definition: InventoryItemDefinition, notify?: boolean): boolean
  /**
   * Display action feedback through the session message owner.
   * @param {string} text - Player-facing result or failure description.
   * @returns {void} Publishes feedback without changing inventory.
   */
  notify(text: string): void
  status: Pick<StatusController, 'recover'> & Partial<Pick<StatusController,
    'restoreResources' | 'startRecovery' | 'getItemRecovery' | 'itemConsumed'
    | 'canConsumeAtMaximum'>>
  weapons: Pick<InventoryWeapons, 'use'>
  /**
   * Read current effective Scavenging skill.
   * @returns {number} Skill points including eligible carried bonuses.
   */
  scraper(): number
  /**
   * Draw one value for the existing scrapping probability rules.
   * @returns {number} Random value in the generator's unit interval.
   */
  random(): number
  /**
   * Read current carried storage capacity.
   * @returns {number} Slot count including the equipped bag.
   */
  getCapacity(): number
  onStatistic: StatisticsController['record']
  /**
   * Credit a successful scrap recovery after its inventory change is published.
   * @returns {void} Notifies the progression owner.
   */
  onScrapped(): void
  /**
   * Notify accepted recovery-item use before spending the carried item.
   * @param {string} itemId - Identifier of the food, drink or medicine consumed.
   * @returns {void} Leaves playback decisions to subscribers.
   */
  onConsumed(itemId: string): void
}
