import type { InventoryItemDefinition, Vital } from '../items'
import type { ItemStack } from '../storage/loot'

/**
 * Add capacity from equipped gear without changing current vital points.
 * @template T - Vital configuration retaining its presentation and recovery fields.
 * @param {readonly T[]} stats - Capacities after difficulty and attribute rules.
 * @param {readonly ItemStack[]} equipped - Equipped items, excluding carried inventory.
 * @param {Readonly<Record<string, InventoryItemDefinition>>} definitions - Item catalogue.
 * @returns {T[]} Copied configurations with each equipped item's bonuses applied once.
 */
export function equipmentVitals<T extends { id: string; max: number }>(
  stats: readonly T[],
  equipped: readonly ItemStack[],
  definitions: Readonly<Record<string, InventoryItemDefinition>>,
): T[] {
  const ids = [...new Set(equipped.map(item => item.itemId))]

  return stats.map(stat => ({
    ...stat,
    max: stat.max + ids.reduce((sum, id) => {
      const item = definitions[id]
      return sum + (item?.equipmentSlot ? item.vitalBonuses?.[stat.id as Vital] ?? 0 : 0)
    }, 0),
  }))
}
