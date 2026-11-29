import type Phaser from 'phaser'
import { GAME_SETTINGS } from '../../../content/runtime/rules/world'

const COLOR_CHANNEL_MAX = 255

/** Owns the glowing world marker for a readable story point or disappearance notice. */
export class StoryInteractionGlow {
  private readonly marker: Phaser.GameObjects.PointLight
  private readonly scene: Phaser.Scene

  /**
   * Place warm radiance above the investigation's authored coordinates.
   * @param {Phaser.Scene} scene - Scene owning the light and animation clock.
   * @param {Phaser.GameObjects.Text} hint - Reading prompt controlling resource lifetime.
   * @param {number} x - Investigation position in world pixels.
   * @param {number} y - Investigation floor height in world pixels.
   */
  constructor(scene: Phaser.Scene, hint: Phaser.GameObjects.Text, x: number, y: number) {
    this.scene = scene
    const style = GAME_SETTINGS.interaction.storyGlow
    // Match the byte-channel correction used by the existing object lights in Phaser 4.
    this.marker = scene.add.pointlight(
      x, y - style.offsetY, style.color, style.radius,
      style.intensity / COLOR_CHANNEL_MAX, style.attenuation,
    ).setDepth(GAME_SETTINGS.lighting.depth).setVisible(false)
      .setName('story-interaction-glow')
    hint.once('destroy', this.destroy)
  }

  /**
   * Show distant notices in the correct context and emphasize the selected nearby action.
   * @param {boolean} visible - Whether the story point belongs to the current world context.
   * @param {boolean} selected - Whether its reading prompt is selected and within reach.
   * @returns {void} Updates a gentle alpha pulse without drawing a ground marker.
   */
  update(visible: boolean, selected: boolean): void {
    this.marker.setVisible(visible)
    if (!visible) return

    const style = GAME_SETTINGS.interaction.storyGlow
    const pulse = (Math.sin(this.scene.time.now / style.periodMs * Math.PI * 2) + 1) / 2
    this.marker.setAlpha(style.minAlpha + (style.maxAlpha - style.minAlpha) * pulse)
      .setScale(selected ? style.selectedScale : 1)
  }

  /**
   * Release the light together with the owning reading prompt.
   * @returns {void} Safe to call while Phaser tears down the scene.
   */
  private destroy = (): void => {
    this.marker.destroy()
  }
}
