import type { InventoryController } from '../../../app/contracts/inventory/inventory'
import { ITEM_BY_ID } from "../../../content/runtime/inventory/items"
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import type { Vital } from "../../../domain/inventory/items"
import { VITAL_LABELS } from "../../../domain/inventory/items"
import { itemBuffMultiplier } from '../../../domain/skills/effects'
import { ItemIcon } from "../../inventory/icons/ItemIcon"
import { ItemPassiveEffects } from '../../inventory/effects/ItemPassiveEffects'
import { ItemPrice } from '../../inventory/details/ItemPrice'
import { ItemRequirements } from '../../inventory/details/ItemRequirements'
import { ItemReadingStatus } from '../../inventory/details/ItemReadingStatus'
import { ItemTimedEffects } from '../../inventory/effects/ItemTimedEffects'
import "../notes.css"

/**
 * Display catalogue item requirements, effects and inventory information.
 * @param {object} options - Item identifier and inventory service for effect previews.
 * @param {string} options.id - Authored item identifier to inspect.
 * @param {InventoryController} options.inventory - Supplies skills, requirements and prices.
 * @returns {React.JSX.Element} Item details with current skill-scaled temporary effects.
 */
export function ItemNote({ id, inventory }: {
  id: string
  inventory: InventoryController
}) {
  const item = ITEM_BY_ID[id]
  const multiplier = item.readable ? 1 : itemBuffMultiplier(inventory.getSkills())

  return (
    <>
      <ItemIcon itemId={id} size={UI_CONFIG.noteIconSize} />
      <h3>{item.name}</h3>
      {item.readable && <ItemReadingStatus itemId={id} inventory={inventory} />}
      <ItemRequirements requirements={inventory.getItemRequirementStates(id)} />
      <ItemPassiveEffects item={item} multiplier={multiplier} />
      <ItemTimedEffects definition={item} inventory={inventory} />
      {item.inventorySlots && (
        <p>
          Provides {item.inventorySlots} additional inventory slots while
          equipped.
        </p>
      )}
      {item.recovery && Object.keys(item.recovery).length > 0 && (
        <p>
          On use:{" "}
          {Object.entries(item.recovery)
            .map(
              ([vital, amount]) => `${VITAL_LABELS[vital as Vital]} +${amount}`,
            )
            .join(", ")}
        </p>
      )}
      {item.firearm && (
        <p>Ammunition: {ITEM_BY_ID[item.firearm.ammunitionId].name}</p>
      )}
      {item.scrap && (
        <p>
          Scrap: consume it for a chance to recover ammunition, tools, or a rare
          weapon. Scavenging improves the chance.
        </p>
      )}
      <p>Maximum stack: {item.maxStack ?? 1}</p>
      <p><ItemPrice itemId={id} inventory={inventory} /></p>
    </>
  )
}
