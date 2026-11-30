import type Phaser from 'phaser'
import { GAME_SETTINGS, WORLD_LAYERS } from '../../../content/runtime/rules/world'
import { setWorldHintStackTop } from './worldHintAnchor'

/** Scene event emitted after Enter options have their final positions for the frame. */
export const WORLD_HINT_LAYOUT_EVENT = 'world-hints-laid-out'

/**
 * Create world hint.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @param {number} x - Horizontal coordinate.
 * @param {number} y - Vertical coordinate.
 * @param {string} text - The text supplied to this operation.
 * @returns {Text} The result described by the TypeScript return signature.
 */
export function createWorldHint(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string
) {
  const hint = scene.add.text(x, y, text, GAME_SETTINGS.interaction.style)
    .setOrigin(0.5, 1).setDepth(WORLD_LAYERS.hints).setVisible(false)
  registerHint(scene, hint)

  return hint
}

/**
 * Resolved interaction target and hint text for the current hero context.
 */
interface HintSelection {
  hints: Phaser.GameObjects.Text[]
  direction?: number
  selected?: Phaser.GameObjects.Text
}
const selections = new WeakMap<Phaser.Scene, HintSelection>()

/**
 * Read resolved Enter-option geometry so neighboring quest labels can avoid every action.
 * @param {Phaser.Scene} scene - Scene whose post-update interaction layout has completed.
 * @returns {Phaser.Geom.Rectangle[]} Fresh bounds for all visible interaction options.
 */
export function worldHintBounds(scene: Phaser.Scene): Phaser.Geom.Rectangle[] {
  const texts = scene.children.getAll('type', 'Text') as Phaser.GameObjects.Text[]
  return texts
    .filter(hint => hint.active && hint.visible && hint.text.startsWith('Enter'))
    .map(hint => hint.getBounds())
}

/**
 * Perform register hint.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @param {Text} hint - The hint supplied to this operation.
 * @returns {void} Completes the operation without returning a value.
 */
function registerHint(
  scene: Phaser.Scene,
  hint: Phaser.GameObjects.Text
): void {
  let state = selections.get(scene)
  if (!state) {
    state = { hints: [] }
    selections.set(scene, state)

    /**
     * Perform layout.
     * @returns {void} Completes the operation without returning a value.
     */
    const layout = () => {
      const options = state!.hints.filter(h => h.active && h.visible && h.text.startsWith('Enter'))
      if (!options.includes(state!.selected!)) state!.selected = options[0]
      if (options.length && state!.direction) {
        const index = options.indexOf(state!.selected!)
        state!.selected = options[(index + state!.direction + options.length) % options.length]
      }
      state!.direction = 0

      if (!options.length) {
        setWorldHintStackTop(scene, undefined)
        scene.events.emit(WORLD_HINT_LAYOUT_EVENT)
        return
      }

      const x = options[0].x, y = Math.min(...options.map(h => h.y))
      let offset = -options.reduce((height, option) => height + option.height + 4, -4)

      for (const option of options) {
        option.setPosition(x, y + offset + option.height).setBackgroundColor(option === state!.selected ? '#70551a' : '#151515')
        offset += option.height + 4
      }

      const top = Math.min(...options.map(option => option.getBounds().top))
      setWorldHintStackTop(scene, top)

      for (const hint of state!.hints) {
        if (!hint.active || !hint.visible || options.includes(hint)) continue

        const bounds = hint.getBounds()
        const overlaps = options.some(option => {
          const optionBounds = option.getBounds()

          return bounds.left < optionBounds.right && bounds.right > optionBounds.left
            && bounds.top < optionBounds.bottom && bounds.bottom > optionBounds.top - GAME_SETTINGS.interaction.hintGap
        })
        if (overlaps) hint.setY(top - GAME_SETTINGS.interaction.hintGap)
      }
      scene.events.emit(WORLD_HINT_LAYOUT_EVENT)
    }
    scene.events.on('postupdate', layout)
    scene.events.once('shutdown', () => {
      scene.events.off('postupdate', layout)
      selections.delete(scene)
      setWorldHintStackTop(scene, undefined)
    })
  }

  state.hints.push(hint)
  hint.once('destroy', () => {
    state!.hints = state!.hints.filter(h => h !== hint)
  })
}

/**
 * Check whether selected hint is true.
 * @param {Text} hint - The hint supplied to this operation.
 * @returns {boolean} Whether the requested condition is satisfied.
 */
export function isSelectedHint(hint: Phaser.GameObjects.Text): boolean {
  const state = selections.get(hint.scene)

  return !state?.selected || state.selected === hint
}

/**
 * Select the visible action under a world-space mouse position.
 * @param {Phaser.Scene} scene - Scene owning the nearby interaction options.
 * @param {number} x - Pointer horizontal position in world pixels.
 * @param {number} y - Pointer vertical position in world pixels.
 * @returns {boolean} Whether a visible activation option was selected.
 */
export function selectWorldHintAt(scene: Phaser.Scene, x: number, y: number): boolean {
  const state = selections.get(scene)
  const hint = state?.hints.find(option => option.active && option.visible
    && option.text.startsWith('Enter') && option.getBounds().contains(x, y))
  if (!state || !hint) return false

  state.selected = hint
  state.direction = 0
  return true
}

/**
 * Queue selection until all nearby prompts have reported their current-frame visibility.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @param {number} direction - Negative selects the previous action; positive selects the next.
 * @returns {void} Resolves selection during the shared post-update layout.
 */
export function cycleWorldHint(
  scene: Phaser.Scene,
  direction: number
): void {
  const state = selections.get(scene)
  if (state && direction) state.direction = Math.sign(direction)
}

/**
 * Clear world hints.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @returns {void} Completes the operation without returning a value.
 */
export function clearWorldHints(scene: Phaser.Scene): void {
  const state = selections.get(scene)
  if (!state) return

  state.selected = undefined
  state.direction = 0

  for (const hint of state.hints) hint.setVisible(false)
}
