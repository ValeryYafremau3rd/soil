import type { Plugin } from 'vite'

/**
 * Fingerprint emitted or public file bytes for deployment-independent cache reuse.
 * @param {string | Uint8Array} bytes - Complete file contents.
 * @returns {string} SHA-256 content revision.
 */
export function assetRevision(bytes: string | Uint8Array): string

/**
 * Build the production worker from final asset URLs and authored download settings.
 * @returns {Plugin} Vite plugin that emits service-worker.js.
 */
export function assetCachePlugin(): Plugin
