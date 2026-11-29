import { removeStackUnit } from '../../../../domain/inventory/storage/stacks.ts'
import type { ItemActionAccess } from './dispatch/ItemActionAccess'

type ReadingAccess = Pick<ItemActionAccess, 'snapshot' | 'publish' | 'notify'>

/**
 * Show a document while preserving its quick-slot return path.
 * @param {ReadingAccess} access - Inventory menu owner.
 * @param {string} itemId - Document identifier.
 * @param {string} text - Authored document contents.
 * @returns {void} Opens the existing reading menu without spending the item.
 */
export function openDocument(access: ReadingAccess, itemId: string, text: string): void {
  access.publish({
    ...access.snapshot,
    menu: {
      kind: 'reading', itemId, title: 'Letter', text,
      ...(!access.snapshot.menu ? { quickSlot: true } : {}),
    },
  })
}

/**
 * Inspect keys only from inventory or a quick-slot action.
 * @param {ReadingAccess} access - Inventory menu owner.
 * @param {string} itemId - Key or key ring being inspected.
 * @returns {void} Preserves unrelated container and vendor menus.
 */
export function openKeys(access: ReadingAccess, itemId: string): void {
  const menu = access.snapshot.menu
  if (menu && menu.kind !== 'inventory') return
  access.publish({
    ...access.snapshot,
    menu: { kind: 'keys', itemId, ...(!menu ? { quickSlot: true } : {}) },
  })
}

/**
 * Consume an unread book once and publish its learned bonuses with the item removal.
 * @param {ReadingAccess} access - Inventory state, feedback and atomic publication.
 * @param {number} slot - Carried book stack index.
 * @param {string} itemId - Authored issue, tome or novel identifier.
 * @returns {boolean} Whether a new book was learned and consumed.
 */
export function readBook(access: ReadingAccess, slot: number, itemId: string): boolean {
  const menu = access.snapshot.menu
  if (menu && menu.kind !== 'inventory') return false

  if (access.snapshot.readBooks.includes(itemId)) {
    access.notify('You have already read this issue, tome or book.')
    return false
  }

  access.publish({
    ...access.snapshot,
    items: removeStackUnit(access.snapshot.items, slot),
    readBooks: [...access.snapshot.readBooks, itemId],
  })
  access.notify('Read: permanent skill bonuses gained.')
  return true
}
