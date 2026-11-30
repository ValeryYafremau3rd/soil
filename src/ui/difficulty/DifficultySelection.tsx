import { useRef, useState } from 'react'
import { DIFFICULTIES, difficultyRules } from '../../content/runtime/rules/difficulty'
import { CLASSES } from '../../content/runtime/rules/classes'
import { VITAL_LABELS } from '../../domain/inventory/items'
import { useModalDialog } from '../../platform/ui/hooks/useModalDialog'
import { Button } from '../components/controls/Button'
import { createCharacter } from '../../domain/skills/character'
import { activeBonusItems, applyCarriedBonuses } from '../../domain/inventory/items'
import { ITEM_BY_ID } from '../../content/runtime/inventory/items'
import { SKILL_EFFECT_CONFIG } from '../../content/runtime/rules/skills'
import { resolveSkillEffects } from '../../domain/skills/effects'
import { scaleRecovery } from '../../domain/character/difficulty'
import { attributeVitals } from '../../domain/skills/vitals'
import { conditionedCharacter } from '../../domain/skills/condition'
import { SurvivalToggle } from './SurvivalToggle'
import '../components/controls/components.css'
import '../components/modal/dossier.css'
import './difficulty.css'

/**
 * Preview the new character's difficulty and survival rules before starting play.
 * @param {object} options - Class, initial settings, selection callback and back action.
 * @returns {Element} Creation form that submits difficulty and survival mode together.
 */
export function DifficultySelection({ classId, onSelect, onBack, initialId,
  initialSurvivalMode = false }: {
  initialSurvivalMode?: boolean
  initialId?: string
  classId: string
  onSelect: (difficultyId: string, survivalMode: boolean) => void
  onBack: () => void
}) {
  const [difficultyId, setDifficultyId] = useState(initialId ?? DIFFICULTIES.defaultId)
  const [survivalMode, setSurvivalMode] = useState(initialSurvivalMode)
  const ref = useModalDialog()
  const submitted = useRef(false)
  const rules = difficultyRules(difficultyId)
  const definition = CLASSES.find(entry => entry.id === classId)!
  const className = definition.name
  const bonuses = activeBonusItems(
    definition.startingItems.map(itemId => ({ itemId, quantity: definition.startingItemQuantities?.[itemId] ?? 1 })),
    {},
    ITEM_BY_ID
  )
  const character = applyCarriedBonuses(createCharacter(definition), bonuses, ITEM_BY_ID)
  const stats = attributeVitals(rules.stats, character.attributes)

  /**
   * Perform initial.
   * @param {"energy" | "sanity"} id - The id supplied to this operation.
   * @returns {number} The calculated numeric result.
   */
  const initial = (id: 'energy' | 'sanity') => Math.min(
    stats.find(stat => stat.id === id)!.value,
    stats.find(stat => stat.id === id)!.max
  )
  const effective = conditionedCharacter(
    createCharacter(definition),
    bonuses,
    ITEM_BY_ID,
    { energy: initial('energy'), sanity: initial('sanity') },
    {
      energy: stats.find(stat => stat.id === 'energy')!.max,
      sanity: stats.find(stat => stat.id === 'sanity')!.max
    }
  )
  const effects = resolveSkillEffects(effective.skills, SKILL_EFFECT_CONFIG)

  return <dialog ref={ref} className="ui-modal dossier-modal difficulty-selection"
    aria-labelledby="difficulty-title"
    onCancel={event => event.preventDefault()}
    onKeyDown={event => {
      if (event.key === 'Escape') event.preventDefault()
    }}
    onKeyDownCapture={event => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return

      if (event.target instanceof HTMLElement && event.target.closest('button[type="button"]')) return

      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) ref.current?.querySelector('form')?.requestSubmit()
    }}>
    <form className="ui-panel" onSubmit={event => {
      event.preventDefault()
      if (submitted.current) return

      submitted.current = true
      onSelect(difficultyId, survivalMode)
    }}>
      <header><h1 id="difficulty-title">Choose difficulty</h1><p>{className} · Select the challenge for your new character.</p></header>
      <fieldset>
        <legend>Difficulty</legend>
        <div className="difficulty-options">
          {DIFFICULTIES.presets.map(preset => <label key={preset.id} className={difficultyId === preset.id ? 'is-selected' : ''}>
            <span><input type="radio" name="difficulty" value={preset.id} checked={difficultyId === preset.id}
              data-autofocus={difficultyId === preset.id ? true : undefined} onChange={() => setDifficultyId(preset.id)} /> <strong>{preset.name}</strong></span>
            <small>{preset.description}</small>
          </label>)}
        </div>
      </fieldset>
      <SurvivalToggle checked={survivalMode} onChange={setSurvivalMode} />
      <div className="difficulty-preview" aria-live="polite">
        <p>Starting: {stats.map(stat => `${stat.value} ${VITAL_LABELS[stat.id]}`).join(' · ')}</p>
        <p>Maximum: {stats.map(stat => `${stat.max} ${VITAL_LABELS[stat.id]}`).join(' · ')}</p>
        <p>Melee {Math.round(rules.hero.meleeDamage * effects.meleeDamage)} · Shooting {Math.round(rules.hero.shotDamage * effects.rangedDamage)}</p>
        {survivalMode ? <p>Rest and sleep restore no resources.</p> : <p>
          Rest +{scaleRecovery(rules.recovery.rest, effects.recovery).energy} Energy ·
          Sleep +{scaleRecovery(rules.recovery.sleep, effects.recovery).health}% Health
          per period
        </p>}
      </div>
      <footer><Button variant="secondary" onClick={onBack}>Back to classes</Button><Button type="submit">Start game</Button></footer>
    </form>
  </dialog>
}
