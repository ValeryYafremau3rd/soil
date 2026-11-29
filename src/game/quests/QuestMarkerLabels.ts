import type Phaser from 'phaser'
import { GAME_SETTINGS } from '../../content/runtime/rules/world'
import { createWorldHint, worldHintBounds } from '../rendering/hints/createWorldHint'
import type { NamedQuestAnchor, QuestMarkerAnchor } from './markerTypes'

/** Owns scene text labels; quest state and interaction selection remain with their owners. */
export class QuestMarkerLabels {
  private readonly labels = new Map<string, Phaser.GameObjects.Text>()
  private readonly scene: Phaser.Scene

  /**
   * Bind text resources to their scene's shutdown lifecycle.
   * @param {Phaser.Scene} scene - Scene owning every generated quest-name label.
   */
  constructor(scene: Phaser.Scene) {
    this.scene = scene
    scene.events.once('shutdown', this.destroy)
  }

  /**
   * Reconcile visible labels, hiding stale destinations after progress or context changes.
   * @param {readonly NamedQuestAnchor[]} markers - Quest names at current scene object anchors.
   * @returns {void} Updates presentation without changing gameplay or registering Enter actions.
   */
  update(markers: readonly NamedQuestAnchor[]): void {
    for (const label of this.labels.values()) label.setVisible(false)
    const placed: Phaser.GameObjects.Text[] = []
    for (const { anchor, names } of markers) {
      if (!anchor.visible || !names.length) continue

      const labels = names.map(name => this.labelFor(anchor.id, name))
      this.stackAboveObject(labels, anchor, placed)
    }
  }

  /**
   * Reuse one independent text box per quest title and interaction point.
   * @param {string} anchorId - Stable identity of the object or door owning these labels.
   * @param {string} name - Quest title displayed by this particular label.
   * @returns {Phaser.GameObjects.Text} Independent scene-owned box anchored above its object.
   */
  private labelFor(anchorId: string, name: string): Phaser.GameObjects.Text {
    const key = JSON.stringify([anchorId, name])
    let label = this.labels.get(key)
    if (!label) {
      label = createWorldHint(this.scene, 0, 0, name)
        .setWordWrapWidth(GAME_SETTINGS.interaction.hintWidth)
      this.labels.set(key, label)
    }
    return label
  }

  /**
   * Keep titles visible above their object, lifting them above all Enter options when nearby.
   * @param {readonly Phaser.GameObjects.Text[]} labels - Titles in top-to-bottom display order.
   * @param {QuestMarkerAnchor} anchor - Object position and its currently available Enter prompt.
   * @param {Phaser.GameObjects.Text[]} placed - Labels already positioned in this frame.
   * @returns {void} Preserves independent gaps while keeping interaction text unobstructed.
   */
  private stackAboveObject(
    labels: readonly Phaser.GameObjects.Text[], anchor: QuestMarkerAnchor,
    placed: Phaser.GameObjects.Text[],
  ): void {
    const gap = GAME_SETTINGS.interaction.hintGap
    const restingBottom = anchor.y - gap * 3
    let bottom = anchor.prompt
      ? Math.min(restingBottom, anchor.prompt.stackTop - gap) : restingBottom
    for (const label of [...labels].reverse()) {
      label.setPosition(anchor.x, bottom).setVisible(true)
      this.clearOtherLabels(label, placed, gap)
      placed.push(label)
      bottom = label.y - label.height - gap
    }
  }

  /**
   * Lift labels above neighboring quest titles and every visible interaction option.
   * @param {Phaser.GameObjects.Text} label - Current label with its desired overhead position.
   * @param {readonly Phaser.GameObjects.Text[]} placed - Other labels positioned this frame.
   * @param {number} gap - Minimum separation in world pixels.
   * @returns {void} Moves only this label, preserving its object's horizontal anchor.
   */
  private clearOtherLabels(
    label: Phaser.GameObjects.Text, placed: readonly Phaser.GameObjects.Text[], gap: number,
  ): void {
    const obstacles = [...placed.map(other => other.getBounds()), ...worldHintBounds(this.scene)]
    const ordered = obstacles.sort((a, b) => b.bottom - a.bottom)
    for (const obstacle of ordered) {
      const bounds = label.getBounds()
      if (bounds.left < obstacle.right + gap && bounds.right > obstacle.left - gap
        && bounds.top < obstacle.bottom + gap && bounds.bottom > obstacle.top - gap) {
        label.setY(obstacle.top - gap)
      }
    }
  }

  /**
   * Release every text object when the scene finishes its location visit.
   * @returns {void} Clears scene resources without touching the session's shared quest index.
   */
  private destroy = (): void => {
    for (const label of this.labels.values()) label.destroy()
    this.labels.clear()
  }
}
