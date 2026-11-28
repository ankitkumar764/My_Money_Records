/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/services/sqliteDriver.native.js
 * Layer: Layer 2 — Services (Platform SQLite Driver — iOS & Android)
 *
 * MOTO:
 * Export the native `expo-sqlite` module exclusively for iOS and Android builds
 * via Metro's `.native.js` platform extension resolution.
 * ============================================================================
 */

// === 1. Native Expo SQLite Export ===
export * as SQLite from 'expo-sqlite';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (services/sqliteDriver.native.js)
 * ============================================================================
 * - Native Resolution (`.native.js`): Bundled only for Android & iOS native runtimes, keeping Web builds free of native WASM workers.
 * ============================================================================
 */
