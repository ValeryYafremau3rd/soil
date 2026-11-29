import type Phaser from 'phaser'
import { buildWorldQuestMarkers } from './buildWorldQuestMarkers'
import type { MarkerWorld } from './buildWorldQuestMarkers'
import { QuestMarkerLabels } from './QuestMarkerLabels'
import { WORLD_HINT_LAYOUT_EVENT } from '../rendering/hints/createWorldHint'

/** Scene-owned text positioning; all quest statuses and target readiness come from one service. */
export class QuestWorldMarkers {
  /**
   * Render moving object labels after the world has resolved its frame and context changes.
   * @param {Phaser.Scene} scene - Scene owning text resources and update subscriptions.
   * @param {string} locationId - District being displayed.
   * @param {MarkerWorld} world - Existing anchors and the shared quest index.
   */
  constructor(scene: Phaser.Scene, locationId: string, world: MarkerWorld) {
    const labels = new QuestMarkerLabels(scene)
    /**
     * Refresh presentation while gameplay and tracking stay with their owners.
     * @returns {void} Positions this frame's labels on existing world anchors.
     */
    const update = () => labels.update(buildWorldQuestMarkers(world, locationId))
    scene.events.on(WORLD_HINT_LAYOUT_EVENT, update)
    scene.events.once('shutdown', () => scene.events.off(WORLD_HINT_LAYOUT_EVENT, update))
  }
}
