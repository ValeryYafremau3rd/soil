import type { AudioController } from '../../app/contracts/presentation/audio'
import { useState } from 'react'
import { OptionsDialog } from './OptionsDialog'
import { ControlsDialog } from './controls/ControlsDialog'
import type { OptionsController } from '../../app/contracts/save'
import { menuKeyboard } from '../components/controls/menuKeyboard'
import { Button } from '../components/controls/Button'
import './options.css'
import { DocumentLinks } from './documents/DocumentLinks'

/**
 * Show session actions with nested settings and keyboard-reference dialogs.
 * @param {object} props - Session actions and audio settings used by the submenus.
 * @returns {ReactElement} System actions with optional Options or Controls modals.
 */
export function SystemMenu({ options, audio }: {
  options: OptionsController
  audio: AudioController
}) {
  const [showOptions, setShowOptions] = useState(false)
  const [showControls, setShowControls] = useState(false)

  return <div className="options-menu"
    onKeyDown={event => menuKeyboard(event, { items: 'button, a[href]' })}>
    <p>Sleep to save your progress. One sleep checkpoint is stored in this browser.</p>
    <Button data-autofocus onClick={options.load}>Load</Button>
    <Button onClick={() => setShowOptions(true)}>Options</Button>
    <Button onClick={() => setShowControls(true)}>Controls</Button>
    <DocumentLinks />
    <Button onClick={options.restart}>Restart</Button>
    <p>Restart returns to character setup. Your saved game is kept.</p>
    <Button onClick={options.exit}>Exit</Button>
    {showOptions && <OptionsDialog audio={audio} options={options}
      onClose={() => setShowOptions(false)} />}
    {showControls && <ControlsDialog onClose={() => setShowControls(false)} />}
  </div>
}
