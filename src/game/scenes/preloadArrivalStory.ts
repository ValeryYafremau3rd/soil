/** Image-loading capabilities used without exposing scene state to narrative rules. */
interface StoryImageLoader {
  textures: { exists(key: string): boolean }
  load: { image(key: string, url: string): unknown }
}

/** Destination and illustrations authored for the opening arrival story. */
interface ArrivalStoryImages {
  destinationLocationId: string
  slides: readonly { image: string }[]
}

/**
 * Include every arrival illustration in the destination's blocking scene load.
 * @param {StoryImageLoader} scene - Scene texture cache and foreground image queue.
 * @param {string} locationId - Destination being loaded, including restored sessions.
 * @param {ArrivalStoryImages} story - Authored destination and ordered slide images.
 * @param {string} baseUrl - Public asset prefix shared with the React slide images.
 * @returns {void} Queues uncached images only at the story destination.
 */
export function preloadArrivalStory(
  scene: StoryImageLoader,
  locationId: string,
  story: ArrivalStoryImages,
  baseUrl: string,
): void {
  if (locationId !== story.destinationLocationId) return

  for (const image of new Set(story.slides.map(slide => slide.image))) {
    const key = `arrival-story:${image}`
    if (!scene.textures.exists(key)) scene.load.image(key, `${baseUrl}${image}`)
  }
}
