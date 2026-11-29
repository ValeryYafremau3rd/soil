import type { AudioController } from '../../contracts/presentation/audio'
import type { GameServices } from '../../contracts/game'
import type { InventorySnapshot } from '../../contracts/inventory/inventory'
import type { EquipmentSlot } from '../../../domain/inventory/items'

/**
 * Select a sound only when inventory state commits an opening, read or equipment change.
 * @param {InventorySnapshot} previous - Last published inventory state.
 * @param {InventorySnapshot} next - Newly committed inventory state.
 * @returns {string | undefined} Specific action cue, or nothing for unrelated/rejected actions.
 */
function inventoryCue(previous: InventorySnapshot, next: InventorySnapshot): string | undefined {
  if (next.menu?.kind === 'container' && (previous.menu?.kind !== 'container'
    || previous.menu.containerId !== next.menu.containerId)) {
    return next.containers[next.menu.containerId]?.vendor ? undefined : 'container'
  }
  if (previous.menu?.kind === 'container' && next.menu?.kind !== 'container'
    && !previous.containers[previous.menu.containerId]?.vendor) return 'containerClose'
  if (next.menu?.kind === 'reading' && (previous.menu?.kind !== 'reading'
    || previous.menu.itemId !== next.menu.itemId)) return 'read'
  if (next.readBooks.some(id => !previous.readBooks.includes(id))) return 'read'
  const slots = new Set([...Object.keys(previous.equipment), ...Object.keys(next.equipment)])
  if ([...slots].some(slot => previous.equipment[slot as EquipmentSlot]
    !== next.equipment[slot as EquipmentSlot])) return 'equip'
}

/**
 * Observe committed actions through their existing state owners, without changing gameplay.
 * @param {GameServices} services - Inventory, lockpicking and investigation state owners.
 * @param {Pick<AudioController, 'cue'>} audio - Shared mute-aware action playback capability.
 * @returns {() => void} Releases every observation when playback detaches.
 */
export function observeActionSounds(
  services: GameServices, audio: Pick<AudioController, 'cue'>,
): () => void {
  let inventory = services.inventory.getSnapshot()
  let puzzleOpen = Boolean(services.lockpicking.getSnapshot().puzzle)
  let conversation = services.dialogue.getSnapshot().conversation
  let notesOpen = services.hud.getSnapshot().menuId === 'notes'
  const releases = [
    services.inventory.subscribeConsumption(() => audio.cue('consume')),
    /** @returns {void} Sounds Notes opening before its React page is rendered. */
    services.hud.subscribe(() => {
      const next = services.hud.getSnapshot().menuId === 'notes'
      if (next && !notesOpen) audio.cue('read')
      notesOpen = next
    }),
    /** @returns {void} Sounds only committed item actions, then advances the comparison state. */
    services.inventory.subscribe(() => {
      const next = services.inventory.getSnapshot()
      const event = inventoryCue(inventory, next)
      inventory = next
      if (event) audio.cue(event)
    }),
    /** @returns {void} Sounds puzzle openings while ignoring digit and timer updates. */
    services.lockpicking.subscribe(() => {
      const next = Boolean(services.lockpicking.getSnapshot().puzzle)
      if (next && !puzzleOpen) audio.cue('lockpick')
      puzzleOpen = next
    }),
    /** @returns {void} Sounds a newly opened investigation page, including world notes. */
    services.dialogue.subscribe(() => {
      const next = services.dialogue.getSnapshot().conversation
      if (next?.kind === 'investigation' && (conversation?.kind !== 'investigation'
        || conversation.text !== next.text)) audio.cue('read')
      conversation = next
    }),
  ]
  return () => releases.forEach(release => release())
}
