import config from '../../content/skills.json' with { type: 'json' }
import type { Character } from '../skills/character'
import type { ConsumableBuffDefinition } from './perks/perkTypes'

/**
 * Convert effective Medicine points into an additive potency multiplier.
 * @param {Partial<Character['skills']>} skills - Effective skills, including eligible gear.
 * @returns {number} One plus the authored Medicine rate per nonnegative finite point.
 */
export function medicineMultiplier(skills: Partial<Character['skills']>): number {
  const points = skills.medicine ?? 0
  return 1 + (Number.isFinite(points) ? Math.max(0, points) : 0) * config.medicine
}

/**
 * Scale medical effect magnitudes without changing duration or other consumables.
 * @param {ConsumableBuffDefinition} buff - Authored effect; medicine owns medical bundles.
 * @param {number} multiplier - Medicine potency, defaulting to the base amount.
 * @returns {number} Nearest whole magnitude; half points round away from zero.
 */
export function medicalBuffAmount(
  buff: ConsumableBuffDefinition,
  multiplier = 1,
): number {
  if (buff.group !== 'medicine') return buff.amount

  return Math.sign(buff.amount) * Math.round(Math.abs(buff.amount) * multiplier)
}
