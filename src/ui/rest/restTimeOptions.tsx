import { DAY_PHASES } from '../../app/contracts/world/daytime'
import type { DayTimeSnapshot } from '../../app/contracts/world/daytime'
import type { RestKind } from '../../app/contracts/world/rest'
import { DAYTIME_CONFIG } from '../../content/runtime/rules/daytime'
import { SpriteIcon } from '../components/illustrations/SpriteIcon'

/**
 * Describe each permitted rest duration using its destination icon and rollover day.
 * @param {DayTimeSnapshot} time - Current day and time period before resting.
 * @param {RestKind} kind - Resting action used in each choice's label.
 * @returns {object[]} Four choices whose IDs preserve the service's elapsed-phase input.
 */
export function restTimeOptions(time: DayTimeSnapshot, kind: RestKind) {
  const current = DAY_PHASES.indexOf(time.phase)
  const action = kind === 'sleep' ? 'Sleep' : 'Rest'

  return DAY_PHASES.map((_, index) => {
    const phases = index + 1
    const target = current + phases
    const phase = DAYTIME_CONFIG.phases[DAY_PHASES[target % DAY_PHASES.length]]
    const day = time.day + Math.floor(target / DAY_PHASES.length)
    return {
      id: String(phases),
      label: `${action} till ${phase.label.toLowerCase()}`,
      detail: `Day ${day} · ${phases} ${phases === 1 ? 'period' : 'periods'}`,
      icon: <SpriteIcon sheet={DAYTIME_CONFIG.iconSheet} crop={phase.icon}
        removeNeutralBackground />,
    }
  })
}
