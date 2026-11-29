import { useSyncExternalStore } from 'react'
import type { RestController } from '../../app/contracts/world/rest'
import type { DayTimeController } from '../../app/contracts/world/daytime'
import { DAYTIME_CONFIG } from '../../content/runtime/rules/daytime'
import { Modal } from '../components/modal/Modal'
import { SelectionList } from '../components/controls/SelectionList'
import { SpriteIcon } from '../components/illustrations/SpriteIcon'
import { UI_CONFIG } from '../../content/runtime/interface/ui'
import { restTimeOptions } from './restTimeOptions'
import './rest.css'

/**
 * Present time-of-day choices with the resting place and current world time.
 * @param {{ rest: RestController, daytime: DayTimeController }} options - Rest actions and clock.
 * @returns {Element | null} Rest or sleep dialog, hidden when no rest action is open.
 */
export function RestMenu({ rest, daytime }: {
  rest: RestController
  daytime: DayTimeController
}) {
  const { menu } = useSyncExternalStore(rest.subscribe, rest.getSnapshot)
  const time = useSyncExternalStore(daytime.subscribe, daytime.getSnapshot)
  if (!menu) return null

  const title = menu.kind === 'sleep' ? 'Sleep' : 'Rest'
  const phase = DAYTIME_CONFIG.phases[time.phase]

  return <Modal title={title} onClose={rest.close} className="rest-menu">
    <div className="rest-context">
      <SpriteIcon sheet={DAYTIME_CONFIG.iconSheet} crop={phase.icon} removeNeutralBackground />
      <div><strong>{menu.name}</strong><p>Day {time.day} · {phase.label}</p></div>
    </div>
    <SelectionList label={title} items={restTimeOptions(time, menu.kind)}
      onChoose={id => rest.confirm(Number(id))} />
    <footer className="rest-footer">
      <span>↑ / ↓ Select · Enter Confirm</span>
      <button type="button" className="ui-button ui-button--secondary" onClick={rest.close}>
        {UI_CONFIG.rest.cancel}
      </button>
    </footer>
  </Modal>
}
