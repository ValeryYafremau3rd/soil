export type LoadingPhase = 'idle' | 'fade-out' | 'loading' | 'fade-in'

/** Page-wide background asset counts; failures never count as successful downloads. */
export interface AssetLoadingSnapshot {
  readonly active: boolean
  readonly completed: number
  readonly total: number
  readonly failed: number
}

/** Read-only progress observed by the non-blocking background loading indicator. */
export interface BackgroundLoadingController {
  getSnapshot(): AssetLoadingSnapshot
  subscribe(listener: () => void): () => void
}
/**
 * Observable loading state exposed to service subscribers.
 */
export interface LoadingSnapshot {
  readonly phase: LoadingPhase
  readonly locationName: string
  readonly progress: number
}
/**
 * Typed loading actions and queries exposed across application layers.
 */
export interface LoadingController {
  readonly fadeMs: number
  readonly remainingMs: number
  getSnapshot(): LoadingSnapshot
  subscribe(listener: () => void): () => void
  begin(locationName: string, fade?: boolean, minimumMs?: number, fadeMs?: number): boolean
  covered(): void
  updateProgress(completed: number, total: number): void
  ready(): void
  finish(): void
}
