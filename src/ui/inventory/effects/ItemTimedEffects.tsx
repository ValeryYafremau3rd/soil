import type { InventoryController } from '../../../app/contracts/inventory/inventory'
import type { ItemDefinition } from '../../../content/runtime/types'
import type { ConsumableBuffDefinition } from '../../../domain/character/perks/perkTypes'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import { VITAL_LABELS } from '../../../domain/inventory/items'
import { ATTRIBUTE_LABELS, SKILL_LABELS } from '../../../domain/skills/character'
import { legendarySkill } from '../../../domain/skills/effects'
import { medicalBuffAmount, medicineMultiplier } from '../../../domain/character/medicineEffects'
import '../window/inventory.css'

/**
 * Describe a scaled effect without its timing or reuse instructions.
 * @param {ConsumableBuffDefinition} buff - Authored attribute, skill, resistance or vital effect.
 * @param {number} multiplier - Current Medicine potency for medical effects.
 * @returns {string} Signed amount and effect label ready for a comma-separated list.
 */
function effectText(buff: ConsumableBuffDefinition, multiplier: number): string {
  const amount = medicalBuffAmount(buff, multiplier)
  const label = buff.attribute ? ATTRIBUTE_LABELS[buff.attribute]
    : buff.skill ? SKILL_LABELS[buff.skill]
      : buff.damageResistance ? '% damage resistance'
        : buff.fearResistance ? '% fear resistance' : `maximum ${VITAL_LABELS[buff.vital!]}`

  return `${amount > 0 ? '+' : ''}${amount}${label.startsWith('%') ? '' : ' '}${label}`
}

/**
 * Group visible effects by sign, preserving Medicine rules and authored order.
 * @param {ItemDefinition} definition - Selected item and its medical-penalty eligibility.
 * @param {InventoryController} inventory - Reader for current effective character skills.
 * @returns {string[]} Nonempty positive and negative effect lines, in that order.
 */
function effectGroups(definition: ItemDefinition, inventory: InventoryController): string[] {
  const skills = inventory.getSkills()
  const multiplier = medicineMultiplier(skills)
  const suppressPenalties = legendarySkill(skills, 'medicine')
    && (['Medical', 'Drink', 'Food'].includes(definition.category)
      || definition.id.endsWith('-cigarettes'))
  const buffs = UI_CONFIG.consumableBuffs.filter(buff =>
    buff.itemIds.includes(definition.id) && !(buff.amount < 0 && suppressPenalties),
  )

  return [true, false].map(positive => buffs
    .filter(buff => (buff.amount >= 0) === positive)
    .map(buff => effectText(buff, multiplier))
    .join(', '))
    .filter(Boolean)
}

/**
 * Show weapon damage and compact timed effects, separating benefits from penalties.
 * @param {object} props - Selected item definition and inventory skill reader.
 * @param {ItemDefinition} props.definition - Item whose effects are displayed.
 * @param {InventoryController} props.inventory - Current effective skill capability.
 * @returns {Element} Effect paragraphs without duration or reuse instructions.
 */
export function ItemTimedEffects({ definition, inventory }: {
  definition: ItemDefinition
  inventory: InventoryController
}) {
  return <>
    {definition.damageMultiplier !== undefined && <p className="inventory-details__effect">
      Weapon damage: ×{definition.damageMultiplier.toFixed(1)}
    </p>}
    {effectGroups(definition, inventory).map(text =>
      <p className="inventory-details__effect" key={text}>{text}</p>,
    )}
  </>
}
