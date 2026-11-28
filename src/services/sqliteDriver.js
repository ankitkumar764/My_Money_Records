/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/services/sqliteDriver.js
 * Layer: Layer 2 — Services (Platform SQLite Shim — Web Fallback)
 *
 * MOTO:
 * Provide a null SQLite driver on Web so Metro Web bundling never attempts to
 * load `expo-sqlite/web/worker.ts` or `wa-sqlite.wasm`; Web falls back cleanly
 * to AsyncStorage inside `sqliteStorage.js`, while iOS/Android automatically
 * resolve `sqliteDriver.native.js`.
 * ============================================================================
 */

// === 1. Web Fallback Handle ===
export const SQLite = null;

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (services/sqliteDriver.js)
 * ============================================================================
 * - Platform Extensions (`.native.js` vs `.js`): Metro resolves `.native.js` on iOS/Android and `.js` on Web automatically.
 * ============================================================================
 */
