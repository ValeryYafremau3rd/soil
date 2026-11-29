import type Phaser from 'phaser'

/** Read-only Enter-prompt bounds and the top of its shared interaction option stack. */
export interface WorldHintAnchor {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly height: number
  readonly stackTop: number
}

const stackTops = new WeakMap<Phaser.Scene, number>()

/**
 * Capture only a currently visible Enter action, preserving the exact prompt-to-object association.
 * @param {Phaser.GameObjects.Text} hint - Prompt owned by an interaction or door manager.
 * @returns {WorldHintAnchor | undefined} Read-only bounds, or no anchor while not interactable.
 */
export function worldHintAnchor(hint: Phaser.GameObjects.Text): WorldHintAnchor | undefined {
  if (!hint.active || !hint.visible || !hint.text.startsWith('Enter')) return undefined

  const bounds = hint.getBounds()
  return { left: bounds.left, right: bounds.right, top: bounds.top, height: bounds.height,
    stackTop: stackTops.get(hint.scene) ?? bounds.top }
}

/**
 * Publish the shared Enter options' upper edge for nearby quest-label clearance.
 * @param {Phaser.Scene} scene - Owning scene; no prompt objects escape their interaction owner.
 * @param {number | undefined} top - World-space top, or undefined when no options are visible.
 * @returns {void} Updates only the scene's transient layout geometry.
 */
export function setWorldHintStackTop(scene: Phaser.Scene, top: number | undefined): void {
  if (top === undefined) stackTops.delete(scene)
  else stackTops.set(scene, top)
}
