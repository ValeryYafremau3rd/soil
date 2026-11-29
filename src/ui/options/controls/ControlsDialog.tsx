import { GAME_SETTINGS } from '../../../content/runtime/rules/world'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import { useModalDialog } from '../../../platform/ui/hooks/useModalDialog'
import { Button } from '../../components/controls/Button'
import { menuKeyboard } from '../../components/controls/menuKeyboard'
import { KeyBinding, KeyBindingDiagram } from './KeyBindingDiagram'
import '../../components/controls/components.css'
import '../../components/modal/dossier.css'
import './controls.css'

/**
 * Present labelled keyboard diagrams above the Escape menu and restore focus on closing.
 * @param {object} props - Callback returning the player to the existing System menu.
 * @returns {ReactElement} Native modal with gameplay keys, navigation and menu shortcuts.
 */
export function ControlsDialog({ onClose }: { onClose: () => void }) {
  const ref = useModalDialog()
  const input = GAME_SETTINGS.input

  /**
   * Close the native dialog before unmounting so focus returns to the Controls button.
   * @returns {void} Restores the parent menu without resuming gameplay.
   */
  function close() {
    ref.current?.close()
    onClose()
  }

  return <dialog ref={ref} className="ui-modal dossier-modal controls-dialog"
    aria-label="Controls" onCancel={event => { event.preventDefault(); close() }}
    onKeyDown={event => {
      event.stopPropagation()
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
      menuKeyboard(event, { items: 'button' })
    }}>
    <section className="ui-panel">
      <header className="ui-modal__header">
        <h2>Controls</h2>
        <button type="button" data-autofocus className="dossier-close" aria-label="Close Controls"
          onClick={close}>×</button>
      </header>
      <div className="controls-guide">
        <div className="controls-guide__diagrams">
          <section aria-label="Movement keys">
            <h3>Movement & stairs</h3><KeyBindingDiagram />
          </section>
          <section aria-label="Menu navigation keys">
            <h3>Dialogues & menus</h3><KeyBindingDiagram navigation />
          </section>
        </div>
        <section aria-label="Action keys">
          <h3>Actions</h3>
          <div className="controls-guide__actions">
            <KeyBinding keyName={input.interact} action="Use / interact / confirm" />
            <KeyBinding keyName={input.jump} action="Jump; confirm in menus" />
            <KeyBinding keyName={input.fight} action="Melee — hold, then release" />
            <KeyBinding keyName={input.shoot} action="Shoot — hold, then release" />
          </div>
          <p>{input.up} / {input.down} also select menu options;
            {' '}{input.left} / {input.right} switch tabs and options.
            Arrow keys also cycle nearby interaction choices.</p>
        </section>
        <section aria-label="Menu shortcuts">
          <h3>Menus & quick slots</h3>
          <div className="controls-guide__shortcuts">
            {UI_CONFIG.menus.map(menu => <KeyBinding key={menu.id}
              keyName={menu.key} action={menu.title} />)}
            <KeyBinding keyName="1–9" action="Use matching quick slot, when available" />
            <KeyBinding keyName="Esc" action="Close the current window / go back" />
          </div>
        </section>
      </div>
      <Button onClick={close}>Back to System</Button>
    </section>
  </dialog>
}
