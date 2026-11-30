import { useState } from 'react'
import type { OptionsController } from '../../../app/contracts/save'
import { DIFFICULTIES } from '../../../content/runtime/rules/difficulty'
import { Button } from '../../components/controls/Button'
import { SurvivalToggle } from '../../difficulty/SurvivalToggle'
import { ReloadSettingsDialog } from './ReloadSettingsDialog'

/**
 * Preview gameplay settings and confirm their session reload before applying them.
 * @param {object} props - Typed readers and action for difficulty and survival settings.
 * @returns {ReactElement} Gameplay controls with a cancellable reload warning.
 */
export function GameplaySettingsControl({ options }: {
  options: Pick<OptionsController,
    'getDifficulty' | 'getSurvivalMode' | 'changeGameplaySettings'>
}) {
  const [selected, setSelected] = useState(options.getDifficulty)
  const [survival, setSurvival] = useState(options.getSurvivalMode)
  const [confirming, setConfirming] = useState(false)
  const changed = selected !== options.getDifficulty() || survival !== options.getSurvivalMode()

  /**
   * Apply both staged settings after the player confirms the reload.
   * @returns {void} Closes the warning and requests one session reload.
   */
  function applySettings(): void {
    setConfirming(false)
    options.changeGameplaySettings(selected, survival)
  }

  return <>
    <label>
      Difficulty{' '}
      <select value={selected} onChange={event => setSelected(event.target.value)}>
        {DIFFICULTIES.presets.map(preset =>
          <option key={preset.id} value={preset.id}>{preset.name}</option>)}
      </select>
    </label>
    <SurvivalToggle checked={survival} onChange={setSurvival} />
    <Button disabled={!changed} onClick={() => setConfirming(true)}>Apply settings</Button>
    {confirming && <ReloadSettingsDialog onCancel={() => setConfirming(false)}
      onConfirm={applySettings} />}
  </>
}
