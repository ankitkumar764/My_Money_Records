/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/index.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the root tab route (`/`) in Expo Router to the HomeScreen module in
 * Layer 6, keeping routing files thin and free of business or UI logic.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/HomeScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/index.js)
 * ============================================================================
 * - File-Based Routing (`index.js`): Expo Router treats `index.js` inside a layout folder as the default initial route (`/`).
 * - Thin Route Wrapper (`export { default } from ...`): Re-exports the Layer 6 screen directly so route config and UI stay decoupled.
 * ============================================================================
 */
