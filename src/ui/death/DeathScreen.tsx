import type { MessageController } from '../../app/contracts/presentation/messages'
import { SurvivalHint } from '../components/hints/SurvivalHint'
import { UI_CONFIG } from '../../content/runtime/interface/ui'
import { isModifiedOrComposing } from '../../platform/ui/keyboard/isModifiedOrComposing.ts'
import { menuKeyboard } from '../components/controls/menuKeyboard'
import { useModalDialog } from '../../platform/ui/hooks/useModalDialog'
import { Button } from '../components/controls/Button'
import '../components/controls/components.css'
import { GameMessages } from '../components/messages/GameMessages'
import './death.css'

/**
 * Show recovery actions and one survival tip after the hero's death animation finishes.
 * @param {object} options - Session recovery actions and observable player feedback.
 * @param {() => void} options.onNewGame - Restarts character selection.
 * @param {() => void} options.onLastSave - Restores the last saved session.
 * @param {MessageController} options.messages - Displays save or loading feedback.
 * @returns {Element} Accessible modal with a viewport-bottom survival tip.
 */
export function DeathScreen({ onNewGame, onLastSave, messages }: {
  onNewGame: () => void
  onLastSave: () => void
  messages: MessageController
}) {
  const ref = useModalDialog()

  return <dialog ref={ref} className="death-screen" aria-labelledby="death-screen-title"
    onCancel={event => event.preventDefault()}
    onKeyDown={event => {
      if (isModifiedOrComposing(event)) return

      event.stopPropagation()
      if (event.key === 'Escape') event.preventDefault()

      menuKeyboard(event, { items: '.death-screen-actions button', horizontalItems: true })
    }}>
    <h1 id="death-screen-title">You are dead</h1>
    <div className="death-screen-actions">
      <Button data-autofocus onClick={onLastSave}>Last save</Button>
      <Button variant="secondary" onClick={onNewGame}>New game</Button>
    </div>
    <GameMessages messages={messages} />
    <SurvivalHint className="death-screen-tip" label={UI_CONFIG.death.tipLabel} />
  </dialog>
}
