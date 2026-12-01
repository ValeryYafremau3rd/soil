import { useState } from 'react'
import { UI_CONFIG } from '../../../content/runtime/interface/ui'
import type { AudioController } from '../../../app/contracts/presentation/audio'
import { OptionsDialog } from '../OptionsDialog'
import { DocumentLinks } from '../documents/DocumentLinks'
import type { MessageController } from '../../../app/contracts/presentation/messages'
import type { OptionsController } from '../../../app/contracts/save'
import { isModifiedOrComposing } from '../../../platform/ui/keyboard/isModifiedOrComposing.ts'
import { menuKeyboard } from '../../components/controls/menuKeyboard'
import { useModalDialog } from '../../../platform/ui/hooks/useModalDialog'
import { Button } from '../../components/controls/Button'
import { GameMessages } from '../../components/messages/GameMessages'
import '../../components/controls/components.css'
import './start.css'

/**
 * Present startup actions, the player guide and the creator's public profile.
 * @param {object} props - Startup dependencies and actions.
 * @param {AudioController} props.audio - Audio settings used by the options dialog.
 * @param {Function} props.onNewGame - Start character creation.
 * @param {OptionsController} props.options - Load and settings actions.
 * @param {MessageController} props.messages - Persistence feedback source.
 * @returns {ReactElement} Keyboard-accessible main menu.
 */
export function StartMenu({ onNewGame, options, messages, audio }: {
  audio: AudioController
  onNewGame: () => void
  options: OptionsController
  messages: MessageController
}) {
  const [showOptions, setShowOptions] = useState(false)
  const ref = useModalDialog()

  return <dialog ref={ref} className="start-menu" aria-labelledby="start-menu-title"
    onCancel={event => event.preventDefault()} onKeyDown={event => {
      if (isModifiedOrComposing(event)) return

      event.stopPropagation()
      if (event.key === 'Escape') {
        event.preventDefault()
        setShowOptions(false)
      }

      menuKeyboard(event, { items: 'button, a[href]' })
    }}>
    <header className="start-menu-heading">
      <h1 id="start-menu-title">S.O.I.L.</h1>
    </header>
    <div className="start-menu-actions">
        <Button data-autofocus onClick={onNewGame}>New game</Button>
        <Button onClick={options.load}>Load</Button>
        <Button onClick={() => setShowOptions(true)}>Options</Button>
        <DocumentLinks />
        <Button onClick={options.exit}>Exit</Button>
    </div>
    <a className="start-menu-creator" href={UI_CONFIG.creator.url}
      target="_blank" rel="noopener noreferrer">{UI_CONFIG.creator.label}</a>
    <GameMessages messages={messages} />
    {showOptions && <OptionsDialog audio={audio} options={options}
      onClose={() => setShowOptions(false)} />}
  </dialog>
}
