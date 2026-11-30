import type { KeyboardEvent } from 'react'
import { useModalDialog } from '../../../platform/ui/hooks/useModalDialog'
import { Button } from '../../components/controls/Button'

/**
 * Confirm gameplay changes before the current session is reloaded.
 * @param {object} props - Confirm and cancel actions owned by the settings form.
 * @returns {ReactElement} Focus-trapped warning above the options dialog.
 */
export function ReloadSettingsDialog({ onConfirm, onCancel }: {
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useModalDialog()

  /**
   * Cancel only this warning and keep parent menu keyboard handlers inactive.
   * @param {KeyboardEvent<HTMLDialogElement>} event - Key pressed in the warning.
   * @returns {void} Returns focus to Options when Escape is pressed.
   */
  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>): void {
    event.stopPropagation()
    if (event.key !== 'Escape') return

    event.preventDefault()
    onCancel()
  }

  return <dialog ref={ref} className="ui-modal dossier-modal options-dialog reload-settings-dialog"
    aria-label="Reload required" onCancel={event => {
      event.preventDefault()
      event.stopPropagation()
      onCancel()
    }} onKeyDown={handleKeyDown}>
    <section className="ui-panel">
      <header className="ui-modal__header"><h2>Reload required</h2></header>
      <p>Changing difficulty or Survival mode requires reloading the game.
        Your current progress will be preserved. The saved checkpoint will stay unchanged
        until your next save.</p>
      <div className="options-menu">
        <Button variant="secondary" onClick={onCancel} data-autofocus>Cancel</Button>
        <Button onClick={onConfirm}>Apply and reload</Button>
      </div>
    </section>
  </dialog>
}
